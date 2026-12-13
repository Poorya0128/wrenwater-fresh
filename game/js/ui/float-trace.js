// Draws the 5-second float trace, take-window gold band, and strike tick onto #float-trace (§4.4).

import { clamp } from '../core/math-kit.js';
import { canvasFont } from '../core/font-loader.js';

const W = 288;
const H = 56;
const WINDOW_SEC = 5.0;

/**
 * Renders the float movement trace onto the 288x56 canvas.
 */
export function drawFloatTrace(canvas, { trace = [], traceWindow = null, bite = null, elapsed = 0 } = {}) {
  if (!canvas) return;
  const lastPt = trace.length > 0 ? trace[trace.length - 1] : null;
  const sig = `${trace.length}|${lastPt ? `${lastPt.t.toFixed(2)},${lastPt.downPx.toFixed(1)}` : ''}|${bite?.phase || ''}|${bite?.t ? bite.t.toFixed(2) : ''}|${traceWindow?.strikeT ?? ''}|${traceWindow?.takeStart ?? ''}`;
  if (canvas.__lastTraceSig === sig) return;
  canvas.__lastTraceSig = sig;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  const midY = 22;

  // Dashed waterline midline
  ctx.save();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(W, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  const rightT = trace.length > 0 ? trace[trace.length - 1].t : elapsed;
  const leftT = rightT - WINDOW_SEC;
  const xForT = (t) => ((t - leftT) / WINDOW_SEC) * (W - 12) + 6;

  // Shaded take window band ([takeStart, windowEnd] mapped onto hand timeline end)
  if (traceWindow || (bite && bite.phase === 'hand')) {
    const refBiteT = bite?.phase === 'hand' ? bite.t : (traceWindow?.strikeT ?? traceWindow?.windowEnd ?? 1.5);
    const handStartTraceT = rightT - refBiteT;
    const winStart = traceWindow ? traceWindow.takeStart : bite.takeStart;
    const winEnd = traceWindow ? traceWindow.windowEnd : bite.windowEnd;
    const bx1 = clamp(xForT(handStartTraceT + winStart), 0, W);
    const bx2 = clamp(xForT(handStartTraceT + winEnd), 0, W);
    if (bx2 > bx1) {
      ctx.fillStyle = 'rgba(245, 197, 66, 0.22)';
      ctx.fillRect(bx1, 0, bx2 - bx1, H);
      ctx.strokeStyle = 'rgba(201, 150, 43, 0.60)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx1, 0);
      ctx.lineTo(bx1, H);
      ctx.moveTo(bx2, 0);
      ctx.lineTo(bx2, H);
      ctx.stroke();

      ctx.font = canvasFont('condensed', 800, 13);
      ctx.fillStyle = '#9C7414';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('TAKE', clamp(bx1 + 3, 4, W - 36), 3);
    }

    if (traceWindow && traceWindow.strikeT !== null) {
      const sx = clamp(xForT(handStartTraceT + traceWindow.strikeT), 2, W - 2);
      const sCol = traceWindow.strikeResult === 'clean'
        ? '#137A72'
        : traceWindow.strikeResult === 'too-soon'
          ? '#E0475B'
          : '#2B2118';
      ctx.strokeStyle = sCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, H);
      ctx.stroke();
    }
  }

  // Float displacement polyline (1 px float offset -> 1.6 px canvas y)
  if (trace.length > 1) {
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < trace.length; i++) {
      const x = xForT(trace[i].t);
      const y = clamp(midY + trace[i].downPx * 1.6, 5, H - 5);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Small event labels above notable peaks
    ctx.font = canvasFont('condensed', 600, 13);
    ctx.fillStyle = '#6B5642';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let i = 0; i < trace.length; i++) {
      const ev = trace[i].event;
      if (!ev || ev === 'take' || ev === 'twitch') continue;
      const x = clamp(xForT(trace[i].t), 18, W - 18);
      const y = clamp(midY + trace[i].downPx * 1.6 - 4, 14, H - 18);
      ctx.fillText(ev, x, y);
    }
  } else {
    ctx.font = canvasFont('condensed', 600, 13);
    ctx.fillStyle = 'rgba(107, 86, 66, 0.55)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('waiting for movement…', W * 0.5, midY + 14);
  }

  ctx.restore();
}
