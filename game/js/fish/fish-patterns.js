// Deterministic seeded pattern painters clipped to a fish silhouette (§3.15).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { rgba } from '../core/color-kit.js';

/**
 * Draws a single species pattern pass inside an already-clipped fish body context.
 */
export function drawFishPattern(ctx, speciesId, pattern, { L, H, animTime, isNight, aurora }) {
  const rng = createRandom(hashSeed('fish-pattern', speciesId, pattern.type, pattern.count || 0));

  if (pattern.type === 'bars') {
    const n = pattern.count || 6;
    for (let i = 0; i < n; i++) {
      const s = 0.2 + (i / Math.max(1, n - 1)) * 0.6;
      const x = -0.32 * L + 0.82 * L * s;
      const w = (0.45 * L) / n;
      const grad = ctx.createLinearGradient(x, -0.5 * H, x, 0.35 * H);
      grad.addColorStop(0, rgba(pattern.color, pattern.alpha ?? 0.55));
      grad.addColorStop(0.7, rgba(pattern.color, (pattern.alpha ?? 0.55) * 0.5));
      grad.addColorStop(1, rgba(pattern.color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, -0.1 * H, w * 0.55, 0.48 * H, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (pattern.type === 'spots') {
    const n = pattern.count || 18;
    ctx.fillStyle = rgba(pattern.color, pattern.alpha ?? 0.85);
    for (let i = 0; i < n; i++) {
      const s = rng.range(0.06, pattern.region === 'all' ? 0.94 : 0.85);
      const x = -0.32 * L + 0.82 * L * s;
      const y = pattern.region === 'upper'
        ? rng.range(-0.4 * H, 0.02 * H)
        : rng.range(-0.36 * H, 0.28 * H);
      const r = pattern.bean
        ? Math.max(1.2, L * 0.018)
        : rng.range(pattern.rMin || 1.2, pattern.rMax || 2.5) * (L / 80);
      ctx.beginPath();
      if (pattern.bean) {
        ctx.ellipse(x, y, r * 1.4, r * 0.72, rng.range(-0.2, 0.2), 0, Math.PI * 2);
      } else {
        ctx.arc(x, y, Math.max(0.8, r), 0, Math.PI * 2);
      }
      ctx.fill();
    }
    return;
  }

  if (pattern.type === 'scales') {
    const rows = pattern.rows || 6;
    const cols = pattern.cols || 12;
    const dx = (0.62 * L) / cols;
    const dy = (0.68 * H) / rows;
    ctx.lineWidth = Math.max(0.7, L * 0.008);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const sx = -0.22 * L + c * dx + (r % 2) * (dx * 0.5);
        const sy = -0.3 * H + r * dy;
        ctx.strokeStyle = rgba(pattern.color, pattern.alpha ?? 0.4);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.5, dx * 0.52), -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        if (pattern.highlight) {
          ctx.strokeStyle = rgba(pattern.highlight, (pattern.alpha ?? 0.4) * 0.65);
          ctx.beginPath();
          ctx.arc(sx - 0.6, sy - 0.5, Math.max(1.2, dx * 0.46), -Math.PI * 0.35, Math.PI * 0.35);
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
      const s = 0.1 + (i / Math.max(1, n - 1)) * 0.72;
      const x = -0.32 * L + 0.82 * L * s;
      const y = i % 2 === 0 ? -0.14 * H : 0.1 * H;
      const col = aurora && speciesId === 'aurora-lanternjaw'
        ? ['#5CFFB0', '#3FD6E0', '#9A7BFF'][Math.floor((animTime * 0.8 + i) % 3)]
        : pattern.color;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, Math.max(3, L * 0.04));
      g.addColorStop(0, rgba(col, isNight ? 0.9 : 0.45));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(3, L * 0.04), 0, Math.PI * 2);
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
