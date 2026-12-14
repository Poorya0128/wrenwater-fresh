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

  // Subtle chart instrument depth gridlines & dashed waterline midline
  ctx.save();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.13)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const gy of [11, 36, 47]) {
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
  }
  ctx.stroke();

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
  let takePill = null;
  let takeBox = null;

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
      ctx.strokeStyle = 'rgba(201, 150, 43, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx1, 0);
      ctx.lineTo(bx1, H);
      ctx.moveTo(bx2, 0);
      ctx.lineTo(bx2, H);
      ctx.stroke();

      const tx = clamp(bx1, 4, W - 36);
      let traceHighInBand = false;
      for (let i = 0; i < trace.length; i++) {
        const px = xForT(trace[i].t);
        if (px >= tx - 6 && px <= tx + 36) {
          const py = clamp(midY + trace[i].downPx * 1.6, 5, H - 5);
          if (py < 20) traceHighInBand = true;
        }
      }
      const takeY = traceHighInBand ? H - 15 : 2;
      takePill = { tx, ty: takeY };
      takeBox = { x1: tx - 2, x2: tx + 32, y1: takeY - 2, y2: takeY + 15 };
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

    // Small event labels placed cleanly clear of trace peaks and TAKE pill
    ctx.font = canvasFont('condensed', 600, 13);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let lastLabelX = -999;
    for (let i = 0; i < trace.length; i++) {
      const ev = trace[i].event;
      if (!ev || ev === 'take' || ev === 'twitch') continue;
      let x = clamp(xForT(trace[i].t), 20, W - 20);
      const ptY = clamp(midY + trace[i].downPx * 1.6, 5, H - 5);
      let y = ptY < midY + 4 ? clamp(ptY + 14, 22, H - 10) : clamp(ptY - 12, 10, H - 18);
      if (takeBox && x + 16 > takeBox.x1 && x - 16 < takeBox.x2 && y + 7 > takeBox.y1 && y - 7 < takeBox.y2) {
        y = takePill.ty === 2 ? clamp(Math.max(ptY + 13, 28), 26, H - 9) : clamp(Math.min(ptY - 12, takeBox.y1 - 8), 9, H - 22);
      }
      if (Math.abs(x - lastLabelX) < 30) {
        x = clamp(lastLabelX + 32, 20, W - 20);
      }
      lastLabelX = x;
      const tw = ctx.measureText(ev).width;
      ctx.fillStyle = 'rgba(251, 245, 232, 0.86)';
      ctx.beginPath();
      ctx.roundRect(x - tw * 0.5 - 3, y - 6.5, tw + 6, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#6B5642';
      ctx.fillText(ev, x, y);
    }
  }

  // Draw TAKE pill after trace so curves never cross over its label
  if (takePill) {
    ctx.fillStyle = 'rgba(251, 245, 232, 0.94)';
    ctx.strokeStyle = 'rgba(201, 150, 43, 0.62)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(takePill.tx, takePill.ty, 30, 13, 3);
    ctx.fill();
    ctx.stroke();

    ctx.font = canvasFont('condensed', 800, 13);
    ctx.fillStyle = '#9C7414';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('TAKE', takePill.tx + 2, takePill.ty);
  } else {
    ctx.font = canvasFont('condensed', 600, 13);
    ctx.fillStyle = 'rgba(107, 86, 66, 0.55)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('waiting for movement…', W * 0.5, midY + 14);
  }

  ctx.restore();
}
