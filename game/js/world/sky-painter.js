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
const cloudSpriteCache = new Map();

function qHex(hex) {
  const n = parseInt(String(hex || '#000000').slice(1), 16);
  return `${((n >> 16) & 0xf0).toString(16)},${((n >> 8) & 0xf0).toString(16)},${(n & 0xf0).toString(16)}`;
}

function paintCloudAtOrigin(ctx, cloud, palette, towardRight) {
  const warmEdge = mixHex(palette.cloudLit, palette.glow, 0.42);
  const coolShadow = mixHex(palette.cloudShade, palette.upper, 0.22);
  const sc = cloud.scale || 1;
  const dir = towardRight ? 1 : -1;

  // Trace multi-billow organic cloud silhouette with slightly flattened base
  ctx.beginPath();
  for (const puff of cloud.puffs) {
    ctx.moveTo(puff.dx + puff.rx, puff.dy);
    ctx.ellipse(puff.dx, puff.dy, puff.rx, puff.ry, 0, 0, Math.PI * 2);
  }

  // Primary vertical + directional lighting gradient
  const shadeGrad = ctx.createLinearGradient(dir * -45 * sc, -30 * sc, dir * 45 * sc, 20 * sc);
  shadeGrad.addColorStop(0, rgba(palette.cloudLit, 0.90));
  shadeGrad.addColorStop(0.42, rgba(warmEdge, 0.94));
  shadeGrad.addColorStop(0.78, rgba(palette.cloudShade, 0.88));
  shadeGrad.addColorStop(1, rgba(coolShadow, 0.82));
  ctx.fillStyle = shadeGrad;
  ctx.fill();

  // Clipped directional under-belly shadow and sunward luminous rim
  ctx.save();
  ctx.clip();

  // Soft cool underside shadow away from light source
  const bellyGrad = ctx.createRadialGradient(
    -dir * 26 * sc, 10 * sc, 4 * sc,
    -dir * 16 * sc, 12 * sc, 96 * sc,
  );
  bellyGrad.addColorStop(0, rgba(coolShadow, 0.55));
  bellyGrad.addColorStop(0.6, rgba(palette.cloudShade, 0.25));
  bellyGrad.addColorStop(1, rgba(palette.cloudShade, 0));
  ctx.fillStyle = bellyGrad;
  ctx.fillRect(-170 * sc, -52 * sc, 340 * sc, 104 * sc);

  // Soft warm rim highlight facing sun/moon
  const rimGrad = ctx.createRadialGradient(
    dir * 38 * sc, 6 * sc, 2 * sc,
    dir * 28 * sc, 4 * sc, 82 * sc,
  );
  rimGrad.addColorStop(0, rgba(palette.rim, 0.50));
  rimGrad.addColorStop(0.45, rgba(palette.glow, 0.24));
  rimGrad.addColorStop(1, rgba(palette.rim, 0));
  ctx.fillStyle = rimGrad;
  ctx.fillRect(-170 * sc, -52 * sc, 340 * sc, 104 * sc);

  // Crisp upper crown highlight puff along sunward billows
  ctx.fillStyle = rgba(palette.core, 0.08);
  for (let i = 0; i < cloud.puffs.length; i += 2) {
    const p = cloud.puffs[i];
    ctx.beginPath();
    ctx.ellipse(p.dx + dir * p.rx * 0.22, p.dy - p.ry * 0.28, p.rx * 0.72, p.ry * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function getCloudSprite(cloud, idx, weatherId, layer, auroraOn, palette, towardRight) {
  const key = `${weatherId}|${layer}|${auroraOn ? 1 : 0}|${idx}|${towardRight ? 1 : 0}|${qHex(palette.cloudShade)}|${qHex(palette.cloudLit)}|${qHex(palette.glow)}|${qHex(palette.rim)}`;
  const hit = cloudSpriteCache.get(key);
  if (hit) return hit;

  if (cloudSpriteCache.size > 64) cloudSpriteCache.clear();
  const sc = cloud.scale || 1;
  const halfW = Math.ceil(176 * sc);
  const halfH = Math.ceil(58 * sc);
  const canvas = document.createElement('canvas');
  canvas.width = halfW * 2;
  canvas.height = halfH * 2;
  const sCtx = canvas.getContext('2d');
  sCtx.translate(halfW, halfH);
  paintCloudAtOrigin(sCtx, cloud, palette, towardRight);
  const entry = { canvas, ox: halfW, oy: halfH };
  cloudSpriteCache.set(key, entry);
  return entry;
}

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
    const puffCount = rng.int(7, 11);
    const peakBias = rng.range(-0.34, 0.34);
    for (let p = 0; p < puffCount; p++) {
      const offsetFrac = (p / Math.max(1, puffCount - 1) - 0.5) * 2.0;
      const distFromCrown = Math.min(1.2, Math.abs(offsetFrac - peakBias));
      const rx = rng.range(26, 68) * scale * (1.06 - distFromCrown * 0.22);
      const isCrown = distFromCrown < 0.42;
      const ry = rx * rng.range(isCrown ? 0.42 : 0.26, isCrown ? 0.62 : 0.38);
      puffs.push({
        dx: offsetFrac * 84 * scale + rng.range(-12, 12) * scale,
        dy: -(1.0 - distFromCrown * 0.85) * 18 * scale + rng.range(-4, 3) * scale,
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
  grad.addColorStop(0.32, palette.upper);
  grad.addColorStop(0.64, mixHex(palette.upper, palette.horizon, 0.58));
  grad.addColorStop(0.84, palette.horizon);
  grad.addColorStop(1.0, palette.haze);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_WIDTH, WY);

  // Subtle upper-sky atmospheric band to avoid flat zenith banding
  const topScatter = ctx.createLinearGradient(0, 0, 0, 96);
  topScatter.addColorStop(0, rgba(palette.zenith, 0.28));
  topScatter.addColorStop(1, rgba(palette.zenith, 0));
  ctx.fillStyle = topScatter;
  ctx.fillRect(0, 0, STAGE_WIDTH, 96);

  // Directional solar / lunar atmospheric scattering bloom
  const sun = palette.celestial?.sun;
  const moon = palette.celestial?.moon;
  const lightX = palette.celestial?.lightX ?? 480;
  const lightY = palette.celestial?.lightY ?? 190;
  if (sun && sun.alpha > 0.05) {
    const rad = ctx.createRadialGradient(lightX, Math.min(212, lightY + 24), 12, lightX, 206, 520);
    rad.addColorStop(0, rgba(palette.core, 0.34 * sun.alpha));
    rad.addColorStop(0.26, rgba(palette.glow, 0.28 * sun.alpha));
    rad.addColorStop(0.62, rgba(palette.horizon, 0.14 * sun.alpha));
    rad.addColorStop(1, rgba(palette.horizon, 0));
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, STAGE_WIDTH, WY);
  } else if (moon && moon.alpha > 0.05) {
    const mRad = ctx.createRadialGradient(moon.x, moon.y, 12, moon.x, moon.y, 320);
    mRad.addColorStop(0, rgba(palette.glow, 0.22 * moon.alpha));
    mRad.addColorStop(0.45, rgba(palette.haze, 0.12 * moon.alpha));
    mRad.addColorStop(1, rgba(palette.haze, 0));
    ctx.fillStyle = mRad;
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

  for (let i = 0; i < clouds.length; i++) {
    const cloud = clouds[i];
    const x = ((cloud.cx + animTime * speed + 160) % wrapWidth + wrapWidth) % wrapWidth - 160;
    const y = cloud.cy;
    const towardRight = lightX >= x;

    if (typeof document !== 'undefined') {
      const sprite = getCloudSprite(cloud, i, weatherId, layer, auroraOn, palette, towardRight);
      ctx.drawImage(sprite.canvas, x - sprite.ox, y - sprite.oy);
    } else {
      ctx.save();
      ctx.translate(x, y);
      paintCloudAtOrigin(ctx, cloud, palette, towardRight);
      ctx.restore();
    }
  }

  ctx.restore();
}
