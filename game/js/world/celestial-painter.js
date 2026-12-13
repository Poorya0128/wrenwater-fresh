// Paints twinkling stars, sun, moon, and aurora curtains (§3.6).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { rgba, shadeHex } from '../core/color-kit.js';
import { STAGE_WIDTH, WY } from '../data/waters.js';

const STAR_FIELD = (() => {
  const rng = createRandom(hashSeed('sky', 'stars'));
  const stars = [];
  for (let i = 0; i < 140; i++) {
    stars.push({
      x: rng.range(4, STAGE_WIDTH - 4),
      y: rng.range(4, WY - 42),
      r: rng.range(0.6, 1.6),
      blueTint: i % 5 === 0,
      baseAlpha: rng.range(0.4, 1.0),
      speed: rng.range(0.5, 2.0),
      phase: rng.range(0, Math.PI * 2),
      sparkle: i < 8,
    });
  }
  return stars;
})();

/**
 * Draws the 140 seeded stars with twinkling and 8 four-point sparkles (§3.6 step 2).
 */
export function drawStars(ctx, palette, animTime, reduceMotion = false) {
  if (palette.stars <= 0.01) return;
  const speedScale = reduceMotion ? 0.5 : 1.0;
  const rangeScale = reduceMotion ? 0.2 : 0.4;
  const baseOsc = reduceMotion ? 0.8 : 0.6;

  ctx.save();
  for (const [isBlue, hex] of [[false, '#FFF8E7'], [true, '#CFE0FF']]) {
    ctx.fillStyle = hex;
    ctx.beginPath();
    for (const s of STAR_FIELD) {
      if (s.blueTint !== isBlue) continue;
      const twinkle = baseOsc + rangeScale * Math.sin(animTime * s.speed * speedScale + s.phase);
      const alpha = Math.min(1, palette.stars * s.baseAlpha * twinkle);
      if (alpha <= 0.12) continue;
      ctx.moveTo(s.x + s.r, s.y);
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    }
    ctx.globalAlpha = palette.stars * 0.85;
    ctx.fill();
  }
  ctx.strokeStyle = rgba('#FFF8E7', palette.stars * 0.3);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const s = STAR_FIELD[i];
    ctx.moveTo(s.x - 3, s.y);
    ctx.lineTo(s.x + 3, s.y);
    ctx.moveTo(s.x, s.y - 3);
    ctx.lineTo(s.x, s.y + 3);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the sun or moon with controlled additive glow and craters/edge (§3.6 steps 3–4).
 */
export function drawCelestialBody(ctx, palette) {
  const { sun, moon } = palette.celestial;

  if (sun && sun.alpha > 0.02) {
    const r = sun.radius;
    ctx.save();
    ctx.globalAlpha = sun.alpha;

    // Outer atmospheric sunset/daylight halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const outer = ctx.createRadialGradient(sun.x, sun.y, r * 0.2, sun.x, sun.y, r * 9.5);
    outer.addColorStop(0, rgba(palette.core, 0.58));
    outer.addColorStop(0.22, rgba(palette.glow, 0.42));
    outer.addColorStop(0.55, rgba(palette.glow, 0.14));
    outer.addColorStop(1, rgba(palette.glow, 0));
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, r * 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sun disc with warm luminous corona gradient
    const discGrad = ctx.createRadialGradient(sun.x, sun.y, r * 0.1, sun.x, sun.y, r);
    discGrad.addColorStop(0, '#FFFDF5');
    discGrad.addColorStop(0.75, palette.core);
    discGrad.addColorStop(1, rgba(palette.glow, 0.9));
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(palette.glow, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Small tight bright inner glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const inner = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r * 2.1);
    inner.addColorStop(0, rgba('#FFFDF2', 0.65));
    inner.addColorStop(1, rgba(palette.core, 0));
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  if (moon && moon.alpha > 0.02) {
    const r = moon.radius;
    ctx.save();
    ctx.globalAlpha = moon.alpha;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mGlow = ctx.createRadialGradient(moon.x, moon.y, r * 0.3, moon.x, moon.y, r * 5);
    mGlow.addColorStop(0, rgba(palette.glow, 0.4));
    mGlow.addColorStop(0.5, rgba(palette.glow, 0.12));
    mGlow.addColorStop(1, rgba(palette.glow, 0));
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, r * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.core;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle moon craters
    ctx.fillStyle = shadeHex(palette.core, 0.12);
    ctx.beginPath();
    ctx.arc(moon.x - 4, moon.y - 3, 3.6, 0, Math.PI * 2);
    ctx.arc(moon.x + 5, moon.y + 4, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

const AURORA_CURTAINS = [
  { color: '#5CFFB0', peakAlpha: 0.44, base: 138 },
  { color: '#3FD6E0', peakAlpha: 0.34, base: 162 },
  { color: '#9A7BFF', peakAlpha: 0.28, base: 186 },
];

const auroraStripCache = new Map();

function getAuroraStrip(color) {
  if (auroraStripCache.has(color)) return auroraStripCache.get(color);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 128;
  const sCtx = c.getContext('2d');
  const g = sCtx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.08, rgba(color, 1));
  g.addColorStop(1, rgba(color, 0));
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 1, 128);
  auroraStripCache.set(color, c);
  return c;
}

/**
 * Draws the three rippling aurora curtains over the sky (Frostlight night, §3.6 step 5).
 */
export function drawAurora(ctx, strength, animTime, reduceMotion = false) {
  if (strength <= 0.01) return;
  const t = reduceMotion ? animTime * 0.5 : animTime;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let k = 0; k < AURORA_CURTAINS.length; k++) {
    const c = AURORA_CURTAINS[k];
    const strip = getAuroraStrip(c.color);
    for (let x = 0; x < STAGE_WIDTH; x += 16) {
      const yb = c.base + 22 * Math.sin(0.006 * x + 1.7 * k + 0.05 * t) + 8 * Math.sin(0.017 * x - 0.11 * t);
      const h = 115 + 25 * Math.sin(0.009 * x + k);
      const topY = Math.max(10, yb - h);
      const ripple = 0.55 + 0.45 * Math.sin(0.011 * x + 0.07 * t + k);
      const stripAlpha = Math.min(0.45, c.peakAlpha * strength * ripple);
      if (stripAlpha <= 0.01) continue;

      if (strip) {
        ctx.globalAlpha = stripAlpha;
        ctx.drawImage(strip, x, topY, 16, yb - topY);
      } else {
        ctx.fillStyle = rgba(c.color, stripAlpha);
        ctx.fillRect(x, topY, 16, yb - topY);
      }
    }
  }

  ctx.restore();
}
