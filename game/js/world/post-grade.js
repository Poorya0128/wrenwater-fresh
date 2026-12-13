// Applies soft-light colour grade, vignette, and optional seeded film grain over the stage (§3.12).

import { rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT } from '../data/waters.js';

let grainCanvas = null;

function getGrainCanvas() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = 256;
  grainCanvas.height = 256;
  const ctx = grainCanvas.getContext('2d');
  const img = ctx.createImageData(256, 256);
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

  // 1. Soft-light grade tint
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = rgba(palette.gradeTint, palette.gradeAlpha);
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  ctx.restore();

  // 2. Corner vignette
  const cx = STAGE_WIDTH * 0.5;
  const cy = STAGE_HEIGHT * 0.5;
  const halfDiag = Math.hypot(cx, cy);
  const vig = ctx.createRadialGradient(cx, cy, halfDiag * 0.45, cx, cy, halfDiag);
  vig.addColorStop(0, 'rgba(10, 8, 20, 0)');
  vig.addColorStop(1, 'rgba(10, 8, 20, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // 3. Seeded overlay grain (switched off in photo scenes)
  if (grain) {
    const gc = getGrainCanvas();
    const ox = Math.floor((animTime * 47) % 256);
    const oy = Math.floor((animTime * 31) % 256);
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.globalCompositeOperation = 'overlay';
    for (let x = -ox; x < STAGE_WIDTH; x += 256) {
      for (let y = -oy; y < STAGE_HEIGHT; y += 256) {
        ctx.drawImage(gc, x, y);
      }
    }
    ctx.restore();
  }

  ctx.restore();
}
