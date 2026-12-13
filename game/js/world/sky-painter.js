// Paints the sky gradient and two drifting layers of volumetric storybook clouds (§3.6).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { mixHex, rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, WY } from '../data/waters.js';

const CLOUD_COUNTS = {
  clear: 5,
  breezy: 6,
  drizzle: 8,
  fog: 4,
  storm: 10,
  snow: 7,
};

const cloudListCache = new Map();

function buildClouds(weatherId, layer, auroraOn) {
  const key = `${weatherId}|${layer}|${auroraOn ? 1 : 0}`;
  if (cloudListCache.has(key)) return cloudListCache.get(key);
  const total = auroraOn && weatherId === 'snow' ? 3 : (CLOUD_COUNTS[weatherId] ?? 5);
  const count = layer === 'far' ? Math.max(2, Math.ceil(total * 0.45)) : Math.max(2, Math.floor(total * 0.55) + 1);
  const rng = createRandom(hashSeed('clouds-v2', weatherId, layer));
  const scale = layer === 'far' ? 0.72 : 1.05;
  const yMin = layer === 'far' ? 28 : 54;
  const yMax = layer === 'far' ? 112 : 168;

  const list = [];
  for (let i = 0; i < count; i++) {
    const cx = (i / count) * (STAGE_WIDTH + 260) - 130 + rng.range(-36, 36);
    const cy = rng.range(yMin, yMax);
    const puffs = [];
    const puffCount = rng.int(6, 10);
    for (let p = 0; p < puffCount; p++) {
      const rx = rng.range(28, 66) * scale;
      const ry = rx * rng.range(0.28, 0.42);
      const offsetFrac = (p / Math.max(1, puffCount - 1) - 0.5) * 2.0;
      puffs.push({
        dx: offsetFrac * 78 * scale + rng.range(-10, 10) * scale,
        dy: -Math.abs(1 - Math.abs(offsetFrac)) * 10 * scale + rng.range(-3, 3) * scale,
        rx,
        ry,
      });
    }
    list.push({ cx, cy, puffs, scale });
  }
  cloudListCache.set(key, list);
  return list;
}

/**
 * Draws a rich layered sky gradient with warm horizon atmospheric bloom into the cached sky canvas (0..WY).
 */
export function paintSkyGradient(ctx, palette) {
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, palette.zenith);
  grad.addColorStop(0.38, palette.upper);
  grad.addColorStop(0.74, palette.horizon);
  grad.addColorStop(1.0, palette.haze);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_WIDTH, WY);

  // Directional solar / horizon glow bloom across the dusk or dawn sky
  const sun = palette.celestial?.sun;
  const lightX = palette.celestial?.lightX ?? 480;
  if (sun && sun.alpha > 0.05) {
    const rad = ctx.createRadialGradient(lightX, 206, 12, lightX, 206, 480);
    rad.addColorStop(0, rgba(palette.core, 0.36 * sun.alpha));
    rad.addColorStop(0.28, rgba(palette.glow, 0.28 * sun.alpha));
    rad.addColorStop(0.65, rgba(palette.horizon, 0.14 * sun.alpha));
    rad.addColorStop(1, rgba(palette.horizon, 0));
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, STAGE_WIDTH, WY);
  } else if (!palette.isNight) {
    const rad = ctx.createRadialGradient(lightX, 210, 20, lightX, 210, 380);
    rad.addColorStop(0, rgba(palette.haze, 0.28));
    rad.addColorStop(1, rgba(palette.haze, 0));
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, STAGE_WIDTH, WY);
  }
}

/**
 * Draws painted streaked cirrus/cumulus cloud ribbons with sunset-lit bases (§3.6).
 */
export function drawCloudLayer(ctx, palette, weatherId, layer, animTime, auroraOn = false) {
  const clouds = buildClouds(weatherId, layer, auroraOn);
  const baseSpeed = layer === 'far' ? 2.5 : 5.5;
  const speedMult = weatherId === 'storm' ? 3 : weatherId === 'breezy' ? 2 : 1;
  const speed = baseSpeed * speedMult;
  const wrapWidth = STAGE_WIDTH + 320;
  const alpha = auroraOn && weatherId === 'snow' ? 0.38 : layer === 'far' ? 0.72 : 0.85;
  const lightX = palette.celestial?.lightX ?? 480;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (const cloud of clouds) {
    const x = ((cloud.cx + animTime * speed + 160) % wrapWidth + wrapWidth) % wrapWidth - 160;
    const y = cloud.cy;
    const warmEdge = mixHex(palette.cloudLit, palette.glow, 0.35);

    ctx.beginPath();
    for (const puff of cloud.puffs) {
      ctx.moveTo(x + puff.dx + puff.rx, y + puff.dy);
      ctx.ellipse(x + puff.dx, y + puff.dy, puff.rx, puff.ry, 0, 0, Math.PI * 2);
    }

    // Painterly upper cloud shadow grading softly into sunlit golden-peach undersides
    const shadeGrad = ctx.createLinearGradient(0, y - 28, 0, y + 22);
    shadeGrad.addColorStop(0, rgba(palette.cloudShade, 0.82));
    shadeGrad.addColorStop(0.55, rgba(palette.cloudLit, 0.92));
    shadeGrad.addColorStop(1, rgba(warmEdge, 0.96));
    ctx.fillStyle = shadeGrad;
    ctx.fill();

    // Soft glowing edge nearest the sun/moon (direct unclipped ellipses without per-cloud gradient allocation)
    const towardRight = lightX >= x;
    const sc = cloud.scale || 1;
    const rxRim = 48 * sc;
    const ryRim = 11 * sc;
    const cxRim = x + (towardRight ? 24 : -24) * sc;
    const cyRim = y + 5 * sc;
    ctx.fillStyle = rgba(palette.rim, 0.16);
    ctx.beginPath();
    ctx.ellipse(cxRim, cyRim, rxRim, ryRim, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(palette.rim, 0.20);
    ctx.beginPath();
    ctx.ellipse(cxRim + (towardRight ? 6 : -6) * sc, cyRim + 2 * sc, rxRim * 0.56, ryRim * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
