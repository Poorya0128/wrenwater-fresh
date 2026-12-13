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
      ctx.rect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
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

let moonSpriteCache = null;

function paintMoonAtOrigin(ctx, r, palette) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const mGlow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 5);
  mGlow.addColorStop(0, rgba(palette.glow, 0.4));
  mGlow.addColorStop(0.5, rgba(palette.glow, 0.12));
  mGlow.addColorStop(1, rgba(palette.glow, 0));
  ctx.fillStyle = mGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = palette.core;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle moon craters
  ctx.fillStyle = shadeHex(palette.core, 0.12);
  ctx.beginPath();
  ctx.arc(-4, -3, 3.6, 0, Math.PI * 2);
  ctx.arc(5, 4, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function getMoonSprite(r, palette) {
  const key = `${Math.round(r)}|${palette.core}|${palette.glow}`;
  if (moonSpriteCache && moonSpriteCache.key === key) return moonSpriteCache;
  const half = Math.ceil(r * 5 + 2);
  const canvas = document.createElement('canvas');
  canvas.width = half * 2;
  canvas.height = half * 2;
  const sCtx = canvas.getContext('2d');
  sCtx.translate(half, half);
  paintMoonAtOrigin(sCtx, r, palette);
  moonSpriteCache = { key, canvas, half };
  return moonSpriteCache;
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
    if (typeof document !== 'undefined') {
      const sprite = getMoonSprite(r, palette);
      ctx.drawImage(sprite.canvas, moon.x - sprite.half, moon.y - sprite.half);
    } else {
      ctx.translate(moon.x, moon.y);
      paintMoonAtOrigin(ctx, r, palette);
    }
    ctx.restore();
  }
}

const AURORA_CURTAINS = [
  { color: '#52FFB2', peakAlpha: 0.58, base: 108 },
  { color: '#38E0F0', peakAlpha: 0.44, base: 128 },
  { color: '#A57CFF', peakAlpha: 0.34, base: 148 },
];

const auroraStripCache = new Map();

function getAuroraStrip(color) {
  if (auroraStripCache.has(color)) return auroraStripCache.get(color);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 128;
  const sCtx = c.getContext('2d');
  const g = sCtx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.16, rgba(color, 1));
  g.addColorStop(0.62, rgba(color, 0.45));
  g.addColorStop(1, rgba(color, 0));
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 48, 128);

  // Soft horizontal feathering so overlapping curtain plumes never create vertical strip seams
  sCtx.globalCompositeOperation = 'destination-in';
  const hg = sCtx.createLinearGradient(0, 0, 48, 0);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.5, 'rgba(255,255,255,1)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  sCtx.fillStyle = hg;
  sCtx.fillRect(0, 0, 48, 128);

  auroraStripCache.set(color, c);
  return c;
}

let auroraBufCanvas = null;
let auroraBufCtx = null;
let auroraLastSig = '';

/**
 * Draws the three rippling aurora curtains over the sky (Frostlight night, §3.6 step 5).
 */
export function drawAurora(ctx, strength, animTime, reduceMotion = false) {
  if (strength <= 0.01) return;
  const t = reduceMotion ? animTime * 0.5 : animTime;

  if (typeof document === 'undefined') return;
  const bw = 160;
  const bh = 36;
  const aurH = 190;
  if (!auroraBufCanvas) {
    auroraBufCanvas = document.createElement('canvas');
    auroraBufCanvas.width = bw;
    auroraBufCanvas.height = bh;
    auroraBufCtx = auroraBufCanvas.getContext('2d');
  }

  const sig = `${Math.round(strength * 20)}|${Math.floor(t * 5)}`;
  if (sig !== auroraLastSig) {
    auroraLastSig = sig;
    const ac = auroraBufCtx;
    ac.clearRect(0, 0, bw, bh);
    ac.save();
    ac.globalCompositeOperation = 'lighter';

    for (let k = 0; k < AURORA_CURTAINS.length; k++) {
      const c = AURORA_CURTAINS[k];
      const strip = getAuroraStrip(c.color);
      for (let bx = 0; bx < bw; bx += 16) {
        const x = (bx / bw) * STAGE_WIDTH;
        const ybStage = c.base + 24 * Math.sin(0.0055 * x + 1.7 * k + 0.05 * t) + 10 * Math.sin(0.015 * x - 0.11 * t);
        const hStage = 98 + 26 * Math.sin(0.009 * x + k);
        const topYStage = Math.max(6, ybStage - hStage);
        const ripple = 0.55 + 0.45 * Math.sin(0.011 * x + 0.07 * t + k);
        const stripAlpha = Math.min(0.62, c.peakAlpha * strength * ripple);
        if (stripAlpha <= 0.01 || !strip) continue;

        const by = (ybStage / aurH) * bh;
        const bTop = (topYStage / aurH) * bh;
        ac.globalAlpha = stripAlpha;
        ac.drawImage(strip, bx - 8, bTop, 32, Math.max(1, by - bTop));
      }
    }
    ac.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(auroraBufCanvas, 0, 0, STAGE_WIDTH, aurH);
  ctx.restore();
}
