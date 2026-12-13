// Draws coin flights and landing white flash on #fx-canvas (1280x800, pointer-events off) (§3.11 & §4.6).

import { clamp, lerp, easeOutCubic } from '../core/math-kit.js';

/**
 * Creates the #fx-canvas coin flight and landing flash controller.
 */
export function createCoinFlight(canvas) {
  const coins = [];
  let flashAlpha = 0;
  let hasPainted = true;
  let cachedCtx = null;

  function spawnCoins({ from, to, count = 6, delayStep = 0.045, reduceMotion = false }) {
    if (reduceMotion) return;
    hasPainted = true;
    const total = clamp(count, 3, 12);
    for (let i = 0; i < total; i++) {
      const gap = delayStep * (1 - i * 0.05);
      coins.push({
        from: { ...from },
        to: { ...to },
        ctrl: {
          x: (from.x + to.x) * 0.5 + (i % 2 === 0 ? -24 : 24),
          y: Math.min(from.y, to.y) - 42 - (i % 3) * 14,
        },
        delay: i * gap,
        t: 0,
        duration: 0.48,
      });
    }
  }

  function triggerLandingFlash(strength = 0.25) {
    flashAlpha = Math.max(flashAlpha, strength);
    hasPainted = true;
  }

  function update(dt, onArrive = null) {
    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      if (c.delay > 0) {
        c.delay -= dt;
      } else {
        c.t += dt;
        if (c.t >= c.duration) {
          coins.splice(i, 1);
          if (onArrive) onArrive();
        }
      }
    }
  }

  function render(k = 1.0) {
    if (!canvas) return;
    if (!cachedCtx) cachedCtx = canvas.getContext('2d');
    const ctx = cachedCtx;
    if (!ctx) return;

    if (coins.length === 0 && flashAlpha <= 0.005) {
      if (!hasPainted) return;
      ctx.save();
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, 1280, 800);
      ctx.restore();
      hasPainted = false;
      return;
    }

    hasPainted = true;
    ctx.save();
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, 1280, 800);

    if (flashAlpha > 0.005) {
      ctx.fillStyle = `rgba(255, 252, 240, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 64, 960, 664);
    }

    for (const c of coins) {
      if (c.delay > 0) continue;
      const u = easeOutCubic(clamp(c.t / c.duration, 0, 1));
      const inv = 1 - u;
      const x = inv * inv * c.from.x + 2 * inv * u * c.ctrl.x + u * u * c.to.x;
      const y = inv * inv * c.from.y + 2 * inv * u * c.ctrl.y + u * u * c.to.y;
      const scale = lerp(1.1, 0.72, u);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#F5C542';
      ctx.strokeStyle = '#9C7414';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF1C9';
      ctx.beginPath();
      ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  return { spawnCoins, triggerLandingFlash, update, render };
}
