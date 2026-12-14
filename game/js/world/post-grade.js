// Applies soft-light colour grade, vignette, and optional seeded film grain over the stage (§3.12).

import { rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../data/waters.js';

let grainCanvas = null;
let grainPattern = null;
let gradeVignetteCanvas = null;
let gradeVignetteKey = '';

function getGradeVignetteCanvas(gradeTint, gradeAlpha, grain) {
  const key = `${gradeTint}|${Math.round(gradeAlpha * 100)}|${grain ? 1 : 0}`;
  if (gradeVignetteCanvas && gradeVignetteKey === key) return gradeVignetteCanvas;
  const vw = 240;
  const vh = 166;
  if (!gradeVignetteCanvas) {
    gradeVignetteCanvas = document.createElement('canvas');
    gradeVignetteCanvas.width = vw;
    gradeVignetteCanvas.height = vh;
  }
  const ctx = gradeVignetteCanvas.getContext('2d');
  ctx.clearRect(0, 0, vw, vh);
  ctx.fillStyle = rgba(gradeTint, gradeAlpha * 0.65);
  ctx.fillRect(0, 0, vw, vh);
  const cx = vw * 0.5;
  const cy = vh * 0.5;
  const halfDiag = Math.hypot(cx, cy);
  const vig = ctx.createRadialGradient(cx, cy, halfDiag * 0.48, cx, cy, halfDiag);
  vig.addColorStop(0, 'rgba(10, 12, 24, 0)');
  vig.addColorStop(1, 'rgba(10, 12, 24, 0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);
  if (grain) {
    const gc = getGrainCanvas();
    if (!grainPattern) grainPattern = ctx.createPattern(gc, 'repeat');
    ctx.save();
    ctx.globalAlpha = 0.025;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }
  gradeVignetteKey = key;
  return gradeVignetteCanvas;
}

function getGrainCanvas() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const ctx = grainCanvas.getContext('2d');
  const img = ctx.createImageData(128, 128);
  let state = 0x9e3779b9;
  for (let i = 0; i < img.data.length; i += 4) {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const v = ((t ^ (t >>> 14)) >>> 0) & 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return grainCanvas;
}

/**
 * Applies grade tint, corner vignette, and optional film grain across the 960x664 stage.
 */
export function drawPostGrade(ctx, palette, { grain = true } = {}) {
  ctx.drawImage(getGradeVignetteCanvas(palette.gradeTint, palette.gradeAlpha, grain), 0, 0, STAGE_WIDTH, STAGE_HEIGHT);
}
