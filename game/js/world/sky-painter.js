// Paints the sky gradient and two drifting layers of volumetric storybook clouds (§3.6).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, WY } from '../data/waters.js';

const CLOUD_COUNTS = {
  clear: 3,
  breezy: 5,
  drizzle: 8,
  fog: 4,
  storm: 10,
  snow: 7,
};

function buildClouds(weatherId, layer, auroraOn) {
  const total = auroraOn && weatherId === 'snow' ? 3 : (CLOUD_COUNTS[weatherId] ?? 3);
  const count = layer === 'far' ? Math.max(1, Math.ceil(total * 0.45)) : Math.max(1, Math.floor(total * 0.55) + 1);
  const rng = createRandom(hashSeed('clouds', weatherId, layer));
  const scale = layer === 'far' ? 0.6 : 1.0;
  const yMin = layer === 'far' ? 40 : 80;
  const yMax = layer === 'far' ? 120 : 200;

  const list = [];
  for (let i = 0; i < count; i++) {
    const cx = (i / count) * (STAGE_WIDTH + 220) - 110 + rng.range(-40, 40);
    const cy = rng.range(yMin, yMax);
    const puffs = [];
    const puffCount = rng.int(5, 9);
    for (let p = 0; p < puffCount; p++) {
      const rx = rng.range(24, 58) * scale;
      const ry = rx * 0.55;
      const offsetFrac = (p / Math.max(1, puffCount - 1) - 0.5) * 2.0;
      puffs.push({
        dx: offsetFrac * 56 * scale + rng.range(-8, 8) * scale,
        dy: -Math.abs(1 - Math.abs(offsetFrac)) * 14 * scale + rng.range(-4, 4) * scale,
        rx,
        ry,
      });
    }
    list.push({ cx, cy, puffs, span: 150 * scale });
  }
  return list;
}

/**
 * Draws the vertical sky gradient into the cached sky canvas (0..WY).
 */
export function paintSkyGradient(ctx, palette) {
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, palette.zenith);
  grad.addColorStop(0.45, palette.upper);
  grad.addColorStop(0.85, palette.horizon);
  grad.addColorStop(1.0, palette.haze);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_WIDTH, WY);
}

/**
 * Draws far or near clouds drifting across the sky with lit/shade faces and sunward rim (§3.6).
 */
export function drawCloudLayer(ctx, palette, weatherId, layer, animTime, auroraOn = false) {
  const clouds = buildClouds(weatherId, layer, auroraOn);
  const baseSpeed = layer === 'far' ? 3 : 7;
  const speedMult = weatherId === 'storm' ? 3 : weatherId === 'breezy' ? 2 : 1;
  const speed = baseSpeed * speedMult;
  const wrapWidth = STAGE_WIDTH + 260;
  const alpha = auroraOn && weatherId === 'snow' ? 0.5 : 0.92;
  const lightX = palette.celestial?.lightX ?? 480;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (const cloud of clouds) {
    const x = ((cloud.cx + animTime * speed + 130) % wrapWidth + wrapWidth) % wrapWidth - 130;
    const y = cloud.cy;

    // 1. Base lit cloud mass
    ctx.beginPath();
    for (const puff of cloud.puffs) {
      ctx.moveTo(x + puff.dx + puff.rx, y + puff.dy);
      ctx.ellipse(x + puff.dx, y + puff.dy, puff.rx, puff.ry, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = palette.cloudLit;
    ctx.fill();

    // 2. Vertical shade from transparent top to cloudShade at 75%
    const shadeGrad = ctx.createLinearGradient(0, y - 34, 0, y + 26);
    shadeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shadeGrad.addColorStop(1, rgba(palette.cloudShade, 0.75));
    ctx.fillStyle = shadeGrad;
    ctx.fill();

    // 3. Soft sunward highlight wash on upper edge (no internal wireframe arcs)
    const towardRight = lightX >= x;
    ctx.save();
    ctx.clip();
    const rimGrad = ctx.createRadialGradient(
      x + (towardRight ? 18 : -18),
      y - 22,
      4,
      x,
      y - 6,
      78,
    );
    rimGrad.addColorStop(0, rgba(palette.rim, 0.42));
    rimGrad.addColorStop(0.65, rgba(palette.rim, 0.10));
    rimGrad.addColorStop(1, rgba(palette.rim, 0));
    ctx.fillStyle = rimGrad;
    ctx.fillRect(x - 95, y - 50, 190, 60);
    ctx.restore();
  }

  ctx.restore();
}
