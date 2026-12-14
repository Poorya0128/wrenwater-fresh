// Paints the water surface wave, sky/shore reflections, glitter path, and ripples (§3.7).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, mixHex, rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, WY } from '../data/waters.js';

const GLITTER_MAIN = (() => {
  const rng = createRandom(hashSeed('water', 'glitter-main'));
  return Array.from({ length: 18 }, (_, i) => ({
    i,
    dy: rng.range(3, 38),
    dxNorm: rng.range(-1, 1),
    len: rng.range(10, 60),
    thick: rng.range(1.5, 2.5),
    baseAlpha: rng.range(0.5, 0.8),
  }));
})();

const GLITTER_HAZE = (() => {
  const rng = createRandom(hashSeed('water', 'glitter-haze'));
  return Array.from({ length: 20 }, (_, i) => ({
    i,
    x: rng.range(20, STAGE_WIDTH - 20),
    dy: rng.range(5, 38),
    len: rng.range(14, 48),
    alpha: rng.range(0.15, 0.25),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

/**
 * Shared water surface height at stage x, animation time t, and wave factor (§3.7 step 3).
 */
export function surfaceY(x, animTime, wave = 1.0) {
  if (wave <= 0) return WY;
  return (
    WY +
    1.6 * wave * Math.sin(0.021 * x + 1.3 * animTime) +
    0.9 * wave * Math.sin(0.053 * x - 0.9 * animTime)
  );
}

/**
 * Draws animated broken reflections and perspective shimmer across the far lake surface (216..WY).
 */
export function drawPerspectiveLakeShimmer(ctx, palette, waterId, animTime) {
  if (waterId !== 'willow') return;
  const lightX = palette.celestial?.lightX ?? 600;
  ctx.save();
  ctx.lineCap = 'round';

  // Isolated grazing sun/moon sparkle glints that widen and fade toward foreground
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const y = 219 + t * 57;
    const spread = 14 + t * 108;
    const jitter = Math.sin(animTime * 1.4 + i * 2.1) * (3 + t * 9);
    const x = lightX + Math.sin(i * 3.7) * spread + jitter;
    const w = 8 + t * 32;
    const gate = Math.max(0, Math.sin(animTime * 2.1 + i * 1.3));
    const alpha = (0.12 + 0.34 * gate) * (palette.isNight ? 0.50 : 0.92);
    if (alpha > 0.03) {
      ctx.strokeStyle = rgba(palette.core, alpha);
      ctx.lineWidth = 1.0 + t * 1.0;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, y);
      ctx.lineTo(x + w * 0.5, y);
      ctx.stroke();
    }
  }

  // Soft distance-attenuated broken tree & bank reflections (round-ended ripple strokes, no flat bars)
  const treeReflectCol = mixHex('#2F4F28', palette.water.surface, 0.32);
  const hillReflectCol = mixHex('#446446', palette.water.surface, 0.40);
  const isLanternLit = palette.minute >= 1020 || palette.minute < 420;
  for (let i = 0; i < 7; i++) {
    const f = i / 6;
    const y = 232 + i * 6.5;
    const fade = 1 - f * 0.85;
    const sway = Math.sin(animTime * 1.15 + i * 0.95) * (2.5 + i * 0.9);
    const alphaScale = (0.52 + 0.48 * palette.light) * fade;

    // Right-bank willow canopy reflection broken into organic segments
    ctx.strokeStyle = rgba(treeReflectCol, 0.24 * alphaScale);
    ctx.lineWidth = 2.6 - f * 0.8;
    ctx.beginPath();
    ctx.moveTo(695 + sway, y);
    ctx.lineTo(790 + sway * 0.6, y);
    ctx.moveTo(812 - sway * 0.5, y + 1.5);
    ctx.lineTo(942 + sway * 0.4, y + 1.5);
    ctx.stroke();

    // Left-cove meadow oak & dock-bank reflection
    ctx.strokeStyle = rgba(hillReflectCol, 0.16 * alphaScale);
    ctx.lineWidth = 2.2 - f * 0.6;
    ctx.beginPath();
    ctx.moveTo(205 + sway * 0.5, y + 4);
    ctx.lineTo(318 - sway * 0.4, y + 4);
    ctx.stroke();
  }

  // Warm lantern shimmer ripple on the far surface beside the dock at dusk/night
  if (isLanternLit) {
    for (let i = 0; i < 4; i++) {
      const y = 266 + i * 3.5;
      const sway = Math.sin(animTime * 2.4 + i * 1.4) * 3;
      ctx.strokeStyle = rgba('#FFC76B', 0.22 - i * 0.04);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(32 + sway, y);
      ctx.lineTo(54 + sway, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws the underwater surface reflection band (WY..WY+40), dock cast shadow, and piling shadows.
 */
export function drawReflectionBand(ctx, palette, waterId, animTime) {
  const topColor = mixHex(palette.water.surface, palette.horizon, 0.36);
  const grad = ctx.createLinearGradient(0, WY, 0, WY + 44);
  grad.addColorStop(0, rgba(topColor, 0.86));
  grad.addColorStop(1, rgba(palette.water.surface, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, STAGE_WIDTH, 44);

  if (waterId === 'willow') {
    const lightX = palette.celestial?.lightX ?? 480;
    const dockShift = Math.max(-24, Math.min(34, (210 - lightX) * 0.08));
    ctx.save();
    // Cast shadow & ambient occlusion under the timber dock overhanging the water
    const dockAO = ctx.createLinearGradient(0, WY, 0, WY + 56);
    dockAO.addColorStop(0, rgba('#0E1B1F', 0.52));
    dockAO.addColorStop(0.5, rgba('#112328', 0.24));
    dockAO.addColorStop(1, rgba('#112328', 0));
    ctx.fillStyle = dockAO;
    ctx.beginPath();
    ctx.moveTo(0, WY);
    ctx.lineTo(212, WY);
    ctx.lineTo(Math.max(120, 212 + dockShift), WY + 56);
    ctx.lineTo(0, WY + 56);
    ctx.closePath();
    ctx.fill();

    // Wavy timber piling surface reflections
    for (const px of [30, 105, 180]) {
      const pGrad = ctx.createLinearGradient(0, WY, 0, WY + 30);
      pGrad.addColorStop(0, rgba('#241B14', 0.42));
      pGrad.addColorStop(1, rgba('#241B14', 0));
      ctx.fillStyle = pGrad;
      const sway = Math.sin(animTime * 2.0 + px * 0.05) * 1.5;
      ctx.fillRect(px - 6 + sway, WY, 12, 30);
    }

    // Warm lantern shimmer dipping beneath the surface at dusk/night
    if (palette.minute >= 1020 || palette.minute < 420) {
      const lg = ctx.createRadialGradient(42, WY + 4, 1, 42, WY + 8, 28);
      lg.addColorStop(0, rgba('#FFD07A', 0.28));
      lg.addColorStop(1, rgba('#FFB84A', 0));
      ctx.fillStyle = lg;
      ctx.fillRect(14, WY, 56, 36);
    }
    ctx.restore();
  }
}

/**
 * Draws isolated sun/moon glitter dashes and subtle wide haze dashes (§3.7 step 2).
 */
export function drawGlitterPath(ctx, palette, waterId, animTime, weatherId) {
  if (waterId === 'frostlight' || weatherId === 'storm' || weatherId === 'fog') return;
  const lightX = palette.celestial.lightX;
  const nightScale = palette.isNight ? 0.6 : 1.0;

  ctx.save();
  ctx.lineCap = 'round';
  for (const g of GLITTER_HAZE) {
    const x = g.x + Math.sin(animTime * 0.35 + g.phase) * 14;
    ctx.strokeStyle = rgba(palette.haze, g.alpha * 0.7);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - g.len * 0.5, WY + g.dy);
    ctx.lineTo(x + g.len * 0.5, WY + g.dy);
    ctx.stroke();
  }

  for (const g of GLITTER_MAIN) {
    const spread = 30 + (40 * g.dy) / 40;
    const x = lightX + g.dxNorm * spread;
    const pulse = 0.5 + 0.5 * Math.sin(3 * animTime + g.i);
    const distFade = 1 - (g.dy / 45) * 0.45;
    const alpha = g.baseAlpha * nightScale * pulse * distFade;
    if (alpha <= 0.05) continue;
    ctx.strokeStyle = rgba(palette.core, alpha);
    ctx.lineWidth = g.thick;
    ctx.beginPath();
    ctx.moveTo(x - g.len * 0.5, WY + g.dy);
    ctx.lineTo(x + g.len * 0.5, WY + g.dy);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws the open-water wave line and active ripple rings (§3.7 steps 3–4).
 */
export function drawSurfaceLineAndRipples(ctx, palette, waterId, animTime, wave, ripples = []) {
  ctx.save();
  if (waterId !== 'frostlight') {
    const meniscus = ctx.createLinearGradient(0, WY - 3, 0, WY + 6);
    meniscus.addColorStop(0, rgba(lightenHex(palette.water.surface, 0.4), 0));
    meniscus.addColorStop(0.45, rgba(lightenHex(palette.water.surface, 0.45), 0.36));
    meniscus.addColorStop(0.75, rgba(palette.water.mid, 0.28));
    meniscus.addColorStop(1, rgba(palette.water.mid, 0));
    ctx.fillStyle = meniscus;
    ctx.fillRect(0, WY - 3, STAGE_WIDTH, 9);

    ctx.beginPath();
    for (let x = 0; x <= STAGE_WIDTH; x += 8) {
      const y = surfaceY(x, animTime, wave);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(lightenHex(palette.rim, 0.32), 0.86);
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    for (let x = 0; x <= STAGE_WIDTH; x += 8) {
      const y = surfaceY(x, animTime, wave) + 1.8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(palette.water.deep, 0.42);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  for (const r of ripples) {
    const p = Math.min(1, Math.max(0, r.age / (r.maxAge || 1.2)));
    const rx = 4 + 36 * p;
    const ry = rx * 0.28;
    const alpha = 0.6 * (1 - p);
    if (alpha <= 0.02) continue;
    ctx.strokeStyle = rgba('#F4F9FF', alpha);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
