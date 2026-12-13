// Applies soft-light colour grade, vignette, and optional seeded film grain over the stage (§3.12).

import { rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../data/waters.js';

let grainCanvas = null;
let grainPattern = null;
let vignetteCanvas = null;

function getVignetteCanvas() {
  if (vignetteCanvas) return vignetteCanvas;
  const vw = 240;
  const vh = 166;
  vignetteCanvas = document.createElement('canvas');
  vignetteCanvas.width = vw;
  vignetteCanvas.height = vh;
  const ctx = vignetteCanvas.getContext('2d');
  const cx = vw * 0.5;
  const cy = vh * 0.5;
  const halfDiag = Math.hypot(cx, cy);
  const vig = ctx.createRadialGradient(cx, cy, halfDiag * 0.45, cx, cy, halfDiag);
  vig.addColorStop(0, 'rgba(10, 8, 20, 0)');
  vig.addColorStop(1, 'rgba(10, 8, 20, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);
  return vignetteCanvas;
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
export function drawPostGrade(ctx, palette, { grain = true, animTime = 0 } = {}) {
  ctx.save();

  // 1. Colour grade veil (fast alpha blend instead of full-stage floating-point soft-light)
  ctx.fillStyle = rgba(palette.gradeTint, palette.gradeAlpha * 0.65);
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // 2. Corner vignette (pre-baked quarter-res upscaled smoothly)
  ctx.drawImage(getVignetteCanvas(), 0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // 3. Seeded subtle film grain (fast alpha blend over pre-baked grain tile)
  if (grain) {
    const gc = getGrainCanvas();
    if (!grainPattern) grainPattern = ctx.createPattern(gc, 'repeat');
    const ox = Math.floor((animTime * 47) % 128);
    const oy = Math.floor((animTime * 31) % 128);
    ctx.save();
    ctx.globalAlpha = 0.025;
    ctx.fillStyle = grainPattern;
    ctx.translate(-ox, -oy);
    ctx.fillRect(ox, oy, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.restore();
  }

  ctx.restore();
}
