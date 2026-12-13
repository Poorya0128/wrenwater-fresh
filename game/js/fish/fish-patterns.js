// Deterministic seeded pattern painters clipped to a fish silhouette (§3.15).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { rgba } from '../core/color-kit.js';

function clampScaleWidth(L) {
  return Math.max(0.65, Math.min(1.65, L * 0.011));
}

function clampScaleFactor(L) {
  return Math.max(0.45, Math.min(1.5, L / 105));
}

/**
 * Draws a single species pattern pass inside an already-clipped fish body context.
 */
export function drawFishPattern(ctx, speciesId, pattern, { L, H, animTime, isNight, aurora }) {
  const rng = createRandom(hashSeed('fish-pattern', speciesId, pattern.type, pattern.count || 0));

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
    const n = pattern.count || 18;
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.72);
    for (let i = 0; i < n; i++) {
      const s = rng.range(0.06, pattern.region === 'all' ? 0.94 : 0.85);
      const x = -0.32 * L + 0.82 * L * s;
      const y = pattern.region === 'upper'
        ? rng.range(-0.4 * H, 0.02 * H)
        : rng.range(-0.36 * H, 0.28 * H);
      const r = pattern.bean
        ? Math.max(1.0, L * 0.014)
        : rng.range(pattern.rMin || 1.0, pattern.rMax || 1.9) * clampScaleFactor(L);
      ctx.beginPath();
      if (pattern.bean) {
        ctx.ellipse(x, y, r * 1.45, r * 0.68, rng.range(-0.2, 0.2), 0, Math.PI * 2);
      } else {
        ctx.arc(x, y, Math.max(0.7, r), 0, Math.PI * 2);
      }
      ctx.fill();
    }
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
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const sx = -0.24 * L + c * dx + (r % 2) * (dx * 0.5);
        const sy = -0.34 * H + r * dy;
        const rowAlpha = (pattern.alpha ?? 0.42) * (1.05 - Math.abs(r / rows - 0.35) * 0.45);
        // Subtle scale shadow rim
        ctx.strokeStyle = rgba(pattern.color, rowAlpha);
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
        // Warm reflective scale crest
        if (pattern.highlight) {
          ctx.strokeStyle = rgba(pattern.highlight, rowAlpha * 0.75);
          ctx.lineWidth = lw * 0.75;
          ctx.beginPath();
          ctx.arc(sx - lw * 0.7, sy - lw * 0.3, Math.max(1.0, rad * 0.78), -Math.PI * 0.34, Math.PI * 0.24);
          ctx.stroke();
        }
      }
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
    const n = pattern.count || 10;
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.45);
    for (let i = 0; i < n; i++) {
      const s = rng.range(0.08, 0.88);
      const x = -0.32 * L + 0.82 * L * s;
      const y = rng.range(-0.35 * H, 0.25 * H);
      const rx = pattern.type === 'patches'
        ? (pattern.small ? rng.range(0.05, 0.08) * L : rng.range(0.09, 0.15) * L)
        : rng.range(0.03, 0.08) * L;
      const ry = rx * rng.range(0.45, 0.8);
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rng.range(-0.6, 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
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
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const s = 0.08 + (i / Math.max(1, n - 1)) * 0.76;
      const x = -0.32 * L + 0.82 * L * s;
      const y = (i % 3 === 0 ? -0.18 : i % 3 === 1 ? 0.14 : -0.02) * H;
      const col = aurora && speciesId === 'aurora-lanternjaw'
        ? ['#5CFFB0', '#3FD6E0', '#9A7BFF'][Math.floor((animTime * 0.8 + i) % 3)]
        : pattern.color;
      const haloR = Math.max(3.5, L * 0.048);
      const g = ctx.createRadialGradient(x, y, 0.4, x, y, haloR);
      g.addColorStop(0, rgba(col, isNight ? 0.92 : 0.55));
      g.addColorStop(0.45, rgba(col, isNight ? 0.35 : 0.18));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#F4FFFF', isNight ? 0.85 : 0.6);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8, L * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (pattern.type === 'darkBand') {
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.7);
    ctx.beginPath();
    ctx.moveTo(-0.3 * L, -0.08 * H);
    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      const x = -0.3 * L + 0.72 * L * s;
      const y = -0.08 * H + rng.range(-0.08, 0.08) * H;
      ctx.lineTo(x, y);
    }
    for (let i = 10; i >= 0; i--) {
      const s = i / 10;
      const x = -0.3 * L + 0.72 * L * s;
      const y = 0.1 * H + rng.range(-0.08, 0.08) * H;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
}
