// Deterministic fixed-step weather layer (rain, leaves, snow, lightning) (§3.10).

import { createRandom } from '../core/seeded-random.js';
import { clamp } from '../core/math-kit.js';
import { STAGE_WIDTH, WY } from '../data/waters.js';

const MAX_RAIN = 220;
const MAX_SNOW = 260;
const MAX_LEAVES = 10;

function makeDropList(count, seed) {
  const rng = createRandom(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x0: rng.range(0, STAGE_WIDTH + 180) - 90,
      y0: rng.range(0, WY + 40),
      len: rng.range(10, 18),
      phase: rng.range(0, 100),
      speedFactor: rng.range(0.88, 1.15),
    });
  }
  return out;
}

function makeSnowList(count, seed) {
  const rng = createRandom(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const r = rng.range(1.0, 3.0);
    out.push({
      x0: rng.range(0, STAGE_WIDTH),
      y0: rng.range(0, WY + 10),
      r,
      speed: 24 + r * 12,
      swayAmp: rng.range(8, 22),
      swayFreq: rng.range(0.6, 1.4),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return out;
}

function makeLeafList(count, seed) {
  const rng = createRandom(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x0: rng.range(0, STAGE_WIDTH),
      y0: rng.range(40, WY - 10),
      vx: rng.range(36, 72),
      vy: rng.range(8, 18),
      bobAmp: rng.range(8, 20),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return out;
}

const RAIN_POOL = makeDropList(MAX_RAIN, 3101);
const SNOW_POOL = makeSnowList(MAX_SNOW, 3102);
const LEAF_POOL = makeLeafList(MAX_LEAVES, 3103);

/**
 * Computes deterministic storm lightning flash alpha & 8-segment bolt for a timestamp (§3.10).
 */
export function stormLightningAt(animTime, reduceMotion = false) {
  const cycle = 9.6;
  const periodIdx = Math.floor(animTime / cycle);
  const localT = animTime - periodIdx * cycle;
  if (localT > 0.4) return { alpha: 0, bolt: null };

  let intensity = 0;
  if (localT < 0.25) intensity = 1 - localT / 0.25;
  else if (localT >= 0.28 && localT <= 0.4) intensity = 0.65 * (1 - (localT - 0.28) / 0.12);

  const cap = reduceMotion ? 0.15 : 0.55;
  const rng = createRandom(5000 + periodIdx);
  const bx0 = rng.range(180, 780);
  const bolt = [{ x: bx0, y: 12 }];
  for (let s = 1; s <= 8; s++) {
    bolt.push({
      x: bx0 + rng.range(-26, 26),
      y: 12 + (s / 8) * (WY - 76),
    });
  }
  return { alpha: intensity * cap, bolt };
}

/**
 * Draws active weather strokes, leaves, snowflakes, or lightning on top of the stage (§3.10).
 */
export function drawWeatherLayer(ctx, {
  waterId = 'willow',
  weatherId = 'clear',
  windSide = 1,
  animTime = 12,
  reduceMotion = false,
  photo = false,
}) {
  if (weatherId === 'clear' || weatherId === 'fog') return;

  const t = reduceMotion ? animTime * 0.45 : animTime;
  const rmScale = reduceMotion ? 0.5 : 1.0;

  ctx.save();

  // Breezy veined willow leaves (Willow only)
  if (weatherId === 'breezy' && waterId === 'willow') {
    const count = Math.max(4, Math.round(MAX_LEAVES * rmScale));
    for (let i = 0; i < count; i++) {
      const lf = LEAF_POOL[i];
      const rawX = lf.x0 + windSide * lf.vx * t;
      const x = ((rawX % STAGE_WIDTH) + STAGE_WIDTH) % STAGE_WIDTH;
      const y = ((lf.y0 + lf.vy * t) % (WY - 8)) + Math.sin(t * 2.1 + lf.phase) * lf.bobAmp;
      const ang = t * 2.2 * windSide + lf.phase;
      ctx.save();
      ctx.translate(x, clamp(y, 12, WY - 6));
      ctx.rotate(ang);
      ctx.fillStyle = i % 2 === 0 ? '#7EAB4F' : '#A0BD58';
      ctx.beginPath();
      ctx.moveTo(-6.2, 0);
      ctx.quadraticCurveTo(0, -3.2, 6.2, 0);
      ctx.quadraticCurveTo(0, 3.2, -6.2, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 66, 28, 0.48)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-5.2, 0);
      ctx.lineTo(5.2, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Rain streaks (Willow drizzle & storm)
  if (waterId === 'willow' && (weatherId === 'drizzle' || weatherId === 'storm')) {
    const isStorm = weatherId === 'storm';
    const baseCount = isStorm ? (photo ? 140 : 220) : (photo ? 70 : 90);
    const count = Math.round(baseCount * rmScale);
    const fallSpeed = isStorm ? 1100 : 700;
    const lenScale = isStorm ? 1.55 : 1.0;
    const slantRad = ((12 * windSide) * Math.PI) / 180;
    const dxNorm = Math.sin(slantRad);
    const dyNorm = Math.cos(slantRad);

    ctx.strokeStyle = isStorm ? 'rgba(220, 230, 242, 0.45)' : 'rgba(220, 230, 242, 0.35)';
    ctx.lineWidth = isStorm ? 1.4 : 1.1;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const d = RAIN_POOL[i];
      const travel = t * fallSpeed * d.speedFactor;
      const y = (d.y0 + travel) % (WY + 20);
      const x = ((d.x0 + travel * Math.tan(slantRad)) % (STAGE_WIDTH + 60) + (STAGE_WIDTH + 60)) % (STAGE_WIDTH + 60) - 30;
      const l = d.len * lenScale;
      ctx.moveTo(x, y - l * dyNorm);
      ctx.lineTo(x + l * dxNorm, y);
    }
    ctx.stroke();

    // Subtle rain splash crown ticks along the open water surface
    ctx.strokeStyle = isStorm ? 'rgba(232, 242, 255, 0.40)' : 'rgba(224, 236, 250, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const spPhase = (t * 3.8 + i * 0.37) % 1;
      if (spPhase > 0.35) continue;
      const sx = ((225 + i * 44 + Math.sin(i * 7.1) * 16) % (STAGE_WIDTH - 240)) + 220;
      const rad = 2.5 + spPhase * 12;
      ctx.moveTo(sx - rad, WY);
      ctx.lineTo(sx - rad - 1.5, WY - 2.5);
      ctx.moveTo(sx + rad, WY);
      ctx.lineTo(sx + rad + 1.5, WY - 2.5);
    }
    ctx.stroke();

    if (isStorm) {
      const { alpha, bolt } = stormLightningAt(animTime, reduceMotion);
      if (alpha > 0.01 && bolt) {
        ctx.strokeStyle = `rgba(244, 247, 255, ${(alpha * 1.4).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bolt[0].x, bolt[0].y);
        for (let b = 1; b < bolt.length; b++) ctx.lineTo(bolt[b].x, bolt[b].y);
        ctx.stroke();

        ctx.fillStyle = `rgba(244, 247, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, STAGE_WIDTH, 664);
      }
    }

    ctx.restore();
    return;
  }

  // Snowflakes in two depth planes (soft distant flakes + crisper near flakes, batched)
  if (weatherId === 'snow' || (waterId === 'frostlight' && weatherId === 'storm')) {
    const isStorm = weatherId === 'storm';
    const baseCount = isStorm ? (photo ? 160 : 200) : (photo ? 105 : 120);
    const count = Math.round(baseCount * rmScale);
    const windSpeed = isStorm ? 95 : 12;

    for (let plane = 0; plane < 2; plane++) {
      ctx.fillStyle = plane === 0 ? 'rgba(220, 234, 250, 0.48)' : 'rgba(246, 251, 255, 0.86)';
      ctx.beginPath();
      for (let i = plane; i < count; i += 2) {
        const f = SNOW_POOL[i];
        const y = (f.y0 + t * f.speed * (isStorm ? 1.8 : 1.0)) % (WY + 6);
        const drift = Math.sin(t * f.swayFreq + f.phase) * f.swayAmp + t * windSpeed * windSide;
        const x = ((f.x0 + drift) % STAGE_WIDTH + STAGE_WIDTH) % STAGE_WIDTH;
        if (f.r < 1.9) {
          ctx.rect(x - f.r, y - f.r, f.r * 2, f.r * 2);
        } else {
          ctx.moveTo(x + f.r, y);
          ctx.arc(x, y, f.r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  }

  ctx.restore();
}
