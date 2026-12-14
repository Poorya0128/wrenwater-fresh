// Deterministic seeded pattern painters clipped to a fish silhouette (§3.15).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { rgba } from '../core/color-kit.js';

function clampScaleWidth(L) {
  return Math.max(0.65, Math.min(1.65, L * 0.011));
}

function clampScaleFactor(L) {
  return Math.max(0.45, Math.min(1.5, L / 105));
}

const patternCache = new Map();

function getPatternSamples(speciesId, pattern) {
  const k = `${speciesId}|${pattern.type}|${pattern.count || 0}|${pattern.region || ''}|${pattern.small ? 1 : 0}`;
  let cached = patternCache.get(k);
  if (cached) return cached;
  const rng = createRandom(hashSeed('fish-pattern', speciesId, pattern.type, pattern.count || 0));
  if (pattern.type === 'spots') {
    const n = pattern.count || 18;
    cached = Array.from({ length: n }, () => ({
      s: rng.range(0.06, pattern.region === 'all' ? 0.94 : 0.85),
      yf: pattern.region === 'upper' ? rng.range(-0.4, 0.02) : rng.range(-0.36, 0.28),
      rf: pattern.bean ? 0 : rng.range(pattern.rMin || 1.0, pattern.rMax || 1.9),
      rot: rng.range(-0.2, 0.2),
    }));
  } else if (pattern.type === 'mottled' || pattern.type === 'patches') {
    const n = pattern.count || 10;
    cached = Array.from({ length: n }, () => {
      const rxF = pattern.type === 'patches'
        ? (pattern.small ? rng.range(0.05, 0.08) : rng.range(0.09, 0.15))
        : rng.range(0.03, 0.08);
      return {
        s: rng.range(0.08, 0.88),
        yf: rng.range(-0.35, 0.25),
        rxF,
        ryF: rxF * rng.range(0.45, 0.8),
        rot: rng.range(-0.6, 0.6),
      };
    });
  } else if (pattern.type === 'darkBand') {
    cached = {
      top: Array.from({ length: 11 }, (_, i) => ({ s: i / 10, yf: -0.08 + rng.range(-0.08, 0.08) })),
      bot: Array.from({ length: 11 }, (_, i) => ({ s: (10 - i) / 10, yf: 0.1 + rng.range(-0.08, 0.08) })),
    };
  }
  if (patternCache.size > 256) patternCache.clear();
  patternCache.set(k, cached || []);
  return cached;
}

/**
 * Draws a single species pattern pass inside an already-clipped fish body context.
 */
export function drawFishPattern(ctx, speciesId, pattern, { L, H, animTime, isNight, aurora }) {

  if (pattern.type === 'bars') {
    const n = pattern.count || 6;
    for (let i = 0; i < n; i++) {
      const s = 0.2 + (i / Math.max(1, n - 1)) * 0.62;
      const x = -0.32 * L + 0.82 * L * s;
      const w = (0.42 * L) / n;
      const grad = ctx.createLinearGradient(x, -0.5 * H, x, 0.32 * H);
      grad.addColorStop(0, rgba(pattern.color, pattern.alpha ?? 0.58));
      grad.addColorStop(0.55, rgba(pattern.color, (pattern.alpha ?? 0.58) * 0.65));
      grad.addColorStop(1, rgba(pattern.color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.6, -0.52 * H);
      ctx.quadraticCurveTo(x - w * 0.2, -0.1 * H, x - w * 0.12, 0.22 * H);
      ctx.lineTo(x + w * 0.12, 0.22 * H);
      ctx.quadraticCurveTo(x + w * 0.2, -0.1 * H, x + w * 0.6, -0.52 * H);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (pattern.type === 'spots') {
    const samples = getPatternSamples(speciesId, pattern);
    const lFactor = clampScaleFactor(L);
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.72);
    ctx.beginPath();
    for (const sp of samples) {
      const x = -0.32 * L + 0.82 * L * sp.s;
      const y = sp.yf * H;
      const r = pattern.bean ? Math.max(1.0, L * 0.014) : sp.rf * lFactor;
      if (pattern.bean) {
        ctx.moveTo(x + r * 1.45, y);
        ctx.ellipse(x, y, r * 1.45, r * 0.68, sp.rot, 0, Math.PI * 2);
      } else {
        const rad = Math.max(0.7, r);
        ctx.moveTo(x + rad, y);
        ctx.arc(x, y, rad, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    return;
  }

  if (pattern.type === 'scales') {
    const rows = pattern.rows || 6;
    const cols = pattern.cols || 12;
    const dx = (0.64 * L) / cols;
    const dy = (0.72 * H) / rows;
    const rad = Math.max(1.4, Math.min(dx * 0.60, dy * 0.72));
    const lw = clampScaleWidth(L);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(pattern.color, pattern.alpha ?? 0.42);
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const sx = -0.24 * L + c * dx + (r % 2) * (dx * 0.5);
        const sy = -0.34 * H + r * dy;
        ctx.moveTo(sx + Math.cos(-Math.PI * 0.44) * rad, sy + Math.sin(-Math.PI * 0.44) * rad);
        ctx.arc(sx, sy, rad, -Math.PI * 0.44, Math.PI * 0.44);
      }
    }
    ctx.stroke();

    if (pattern.highlight) {
      const hr = Math.max(1.0, rad * 0.78);
      ctx.strokeStyle = rgba(pattern.highlight, (pattern.alpha ?? 0.42) * 0.78);
      ctx.lineWidth = lw * 0.75;
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (r > rows * 0.65) continue; // sunlit upper & mid flank scales catch highlights
          const sx = -0.24 * L + c * dx + (r % 2) * (dx * 0.5) - lw * 0.7;
          const sy = -0.34 * H + r * dy - lw * 0.3;
          ctx.moveTo(sx + Math.cos(-Math.PI * 0.34) * hr, sy + Math.sin(-Math.PI * 0.34) * hr);
          ctx.arc(sx, sy, hr, -Math.PI * 0.34, Math.PI * 0.24);
        }
      }
      ctx.stroke();
    }
    return;
  }

  if (pattern.type === 'stripe') {
    const y = (pattern.yFrac ?? -0.04) * H;
    const h = (pattern.thick ?? 0.16) * H;
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.7);
    ctx.fillRect(-0.34 * L, y - h * 0.5, 0.82 * L, h);
    return;
  }

  if (pattern.type === 'mottled' || pattern.type === 'patches') {
    const samples = getPatternSamples(speciesId, pattern);
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.45);
    ctx.beginPath();
    for (const mp of samples) {
      const x = -0.32 * L + 0.82 * L * mp.s;
      const y = mp.yf * H;
      const rx = mp.rxF * L;
      const ry = mp.ryF * L;
      ctx.moveTo(x + Math.cos(mp.rot) * rx, y + Math.sin(mp.rot) * rx);
      ctx.ellipse(x, y, rx, ry, mp.rot, 0, Math.PI * 2);
    }
    ctx.fill();
    return;
  }

  if (pattern.type === 'sheen') {
    const shift = ((animTime * 0.18) % 1) * L * 0.8 - L * 0.4;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(-0.3 * L + shift, -0.5 * H, 0.3 * L + shift, 0.5 * H);
    grad.addColorStop(0, rgba(pattern.from, 0));
    grad.addColorStop(0.5, rgba(pattern.to || pattern.from, pattern.alpha ?? 0.2));
    grad.addColorStop(1, rgba(pattern.from, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(-0.4 * L, -0.6 * H, L, 1.2 * H);
    ctx.restore();
    return;
  }

  if (pattern.type === 'glowdots') {
    if (pattern.nightOnly && !isNight) return;
    const n = pattern.count || 8;
    const haloR = Math.max(3.5, L * 0.048);
    const coreR = Math.max(0.8, L * 0.012);
    const baseA = isNight ? 0.92 : 0.55;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const s = 0.08 + (i / Math.max(1, n - 1)) * 0.76;
      const x = -0.32 * L + 0.82 * L * s;
      const y = (i % 3 === 0 ? -0.18 : i % 3 === 1 ? 0.14 : -0.02) * H;
      const col = aurora && speciesId === 'aurora-lanternjaw'
        ? ['#5CFFB0', '#3FD6E0', '#9A7BFF'][Math.floor((animTime * 0.8 + i) % 3)]
        : pattern.color;
      ctx.fillStyle = rgba(col, baseA * 0.28);
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(col, baseA * 0.55);
      ctx.beginPath();
      ctx.arc(x, y, haloR * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#F4FFFF', isNight ? 0.85 : 0.6);
      ctx.beginPath();
      ctx.arc(x, y, coreR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (pattern.type === 'darkBand') {
    const band = getPatternSamples(speciesId, pattern);
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.7);
    ctx.beginPath();
    ctx.moveTo(-0.3 * L, -0.08 * H);
    for (const pt of band.top) {
      ctx.lineTo(-0.3 * L + 0.72 * L * pt.s, pt.yf * H);
    }
    for (const pt of band.bot) {
      ctx.lineTo(-0.3 * L + 0.72 * L * pt.s, pt.yf * H);
    }
    ctx.closePath();
    ctx.fill();
  }
}
