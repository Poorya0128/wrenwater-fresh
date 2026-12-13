// Draws the 288x116 semicircle tension gauge on #tension-dial (§4.4).

import { clamp } from '../core/math-kit.js';
import { canvasFont } from '../core/font-loader.js';

const W = 288;
const H = 116;
const CX = 144;
const CY = 104;
const R = 80;

/**
 * Renders the semicircle line tension dial onto the 288x116 canvas.
 */
export function renderTensionDial(canvas, readout, { overload = 0, T = 0, animTime = 0, reduceMotion = false } = {}) {
  if (!canvas || !readout) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);

  // Arc runs clockwise over the top from PI (0%) to 2*PI (100%), plus 100..118% overflow
  const angForPct = (pct) => Math.PI + clamp(pct, 0, 1.18) * Math.PI;

  const zones = [
    { from: 0.0, to: 0.10, col: '#5E85A8' },
    { from: 0.10, to: 0.30, col: '#6EA86B' },
    { from: 0.30, to: 0.85, col: '#F2A93B' },
    { from: 0.85, to: 1.00, col: '#E0475B' },
    { from: 1.00, to: 1.18, col: '#8E1E2B' },
  ];

  ctx.save();
  ctx.lineWidth = 14;
  ctx.lineCap = 'butt';
  for (const z of zones) {
    ctx.strokeStyle = z.col;
    ctx.beginPath();
    ctx.arc(CX, CY, R, angForPct(z.from), angForPct(z.to), false);
    ctx.stroke();
  }

  // Overload red ring pulse
  if (overload > 0 && !reduceMotion) {
    const pulse = 0.45 + 0.45 * Math.sin(animTime * 14);
    ctx.strokeStyle = `rgba(224, 71, 91, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CX, CY, R + 10, Math.PI, 2.18 * Math.PI, false);
    ctx.stroke();
  }

  // Tick marks every 10%
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const a = angForPct(i * 0.1);
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(a) * (R - 8), CY + Math.sin(a) * (R - 8));
    ctx.lineTo(CX + Math.cos(a) * (R + 8), CY + Math.sin(a) * (R + 8));
    ctx.stroke();
  }

  // SLACK / SNAP labels
  ctx.font = canvasFont('condensed', 800, 13);
  ctx.fillStyle = '#6B5642';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SLACK', 10, 98);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP', W - 10, 98);

  // Zone colour for text readout
  let pctColor = '#2B2118';
  if (T < 0.10) pctColor = '#466D8F';
  else if (T < 0.30) pctColor = '#3E7A45';
  else if (T <= 0.85) pctColor = '#B87216';
  else pctColor = '#B62438';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('condensed', 800, 28);
  ctx.fillStyle = pctColor;
  ctx.fillText(`${readout.tensionPct}%`, CX, 66);

  ctx.font = canvasFont('condensed', 600, 13);
  ctx.fillStyle = '#6B5642';
  ctx.fillText(`PULL ${readout.pullLb.toFixed(1)} lb / LINE ${Math.round(readout.pullLb / Math.max(0.05, T) || 10)} lb`.replace(/LINE \d+/, (m) => m), CX, 90);
  // Accurate line label if passed directly:
  ctx.restore();
}

/**
 * Variant accepting explicit lineLb so 0-tension still prints the exact line strength.
 */
export function drawTensionDial(canvas, readout, { lineLb = 10, overload = 0, T = 0, animTime = 0, reduceMotion = false } = {}) {
  if (!canvas || !readout) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  const angForPct = (pct) => Math.PI + clamp(pct, 0, 1.18) * Math.PI;
  const zones = [
    { from: 0.0, to: 0.10, col: '#5E85A8' },
    { from: 0.10, to: 0.30, col: '#6EA86B' },
    { from: 0.30, to: 0.85, col: '#F2A93B' },
    { from: 0.85, to: 1.00, col: '#E0475B' },
    { from: 1.00, to: 1.16, col: '#8E1E2B' },
  ];

  ctx.save();
  ctx.lineWidth = 14;
  ctx.lineCap = 'butt';
  for (const z of zones) {
    ctx.strokeStyle = z.col;
    ctx.beginPath();
    ctx.arc(CX, CY, R, angForPct(z.from), angForPct(z.to), false);
    ctx.stroke();
  }

  if (overload > 0 && !reduceMotion) {
    const pulse = 0.45 + 0.45 * Math.sin(animTime * 14);
    ctx.strokeStyle = `rgba(224, 71, 91, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CX, CY, R + 9, Math.PI, 2.16 * Math.PI, false);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(107, 86, 66, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const a = angForPct(i * 0.1);
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(a) * (R - 7), CY + Math.sin(a) * (R - 7));
    ctx.lineTo(CX + Math.cos(a) * (R + 7), CY + Math.sin(a) * (R + 7));
    ctx.stroke();
  }

  ctx.font = canvasFont('condensed', 800, 13);
  ctx.fillStyle = '#6B5642';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SLACK', 10, 98);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP', W - 10, 98);

  let pctColor = '#2B2118';
  if (T < 0.10) pctColor = '#466D8F';
  else if (T < 0.30) pctColor = '#3E7A45';
  else if (T <= 0.85) pctColor = '#B87216';
  else pctColor = '#B62438';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('condensed', 800, 28);
  ctx.fillStyle = pctColor;
  ctx.fillText(`${readout.tensionPct}%`, CX, 66);

  ctx.font = canvasFont('condensed', 600, 13);
  ctx.fillStyle = '#6B5642';
  ctx.fillText(`PULL ${readout.pullLb.toFixed(1)} lb / LINE ${lineLb} lb`, CX, 88);

  // Needle
  const trembleDeg = T > 0.85 && !reduceMotion ? Math.sin(animTime * 42) * 1.5 : 0;
  const nAng = angForPct(clamp(T, 0, 1.18)) + (trembleDeg * Math.PI) / 180;
  ctx.strokeStyle = '#2B2118';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(CX, CY);
  ctx.lineTo(CX + Math.cos(nAng) * 74, CY + Math.sin(nAng) * 74);
  ctx.stroke();

  // Hub
  ctx.fillStyle = '#2B2118';
  ctx.beginPath();
  ctx.arc(CX, CY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C9962B';
  ctx.beginPath();
  ctx.arc(CX, CY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
