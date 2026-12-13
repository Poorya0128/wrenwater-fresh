// Fixed-pool stage particle system (splashes, rings, sparkles, hearts, smoke) (§3.11).

import { clamp } from '../core/math-kit.js';
import { createRandom } from '../core/seeded-random.js';
import { WY } from '../data/waters.js';

const MAX_PARTICLES = 600;

/**
 * Creates a bounded particle & surface-ripple pool driven by fixed simulation steps.
 */
export function createParticleField(seed = 808) {
  const rng = createRandom(seed);
  const particles = [];
  const ripples = [];

  function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(p);
  }

  function spawnRing(x, y = WY) {
    if (ripples.length >= 24) ripples.shift();
    ripples.push({ x, y, life: 0, maxLife: 1.2 });
  }

  function spawnSplash(x, y = WY, weightLb = 1, reduceMotion = false) {
    spawnRing(x, y);
    const rawCount = clamp(Math.round(12 + weightLb * 0.45), 12, 20);
    const count = reduceMotion ? Math.round(rawCount * 0.5) : rawCount;
    for (let i = 0; i < count; i++) {
      pushParticle({
        kind: 'splash',
        x,
        y,
        vx: rng.range(-120, 120),
        vy: rng.range(-320, -160),
        gravity: 900,
        size: rng.range(1.5, 3.5),
        color: '#EAF6FF',
        life: 0,
        maxLife: rng.range(0.5, 0.9),
      });
    }
  }

  function spawnSparkle(x, y, count = 8, reduceMotion = false) {
    const n = reduceMotion ? Math.max(2, Math.round(count * 0.5)) : count;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + rng.range(-0.2, 0.2);
      const spd = rng.range(24, 68);
      pushParticle({
        kind: 'sparkle',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        gravity: 30,
        size: rng.range(4, 7),
        color: '#FFF1C9',
        life: 0,
        maxLife: 0.6,
      });
    }
  }

  function spawnHeart(x, y) {
    pushParticle({
      kind: 'heart',
      x,
      y,
      vx: rng.range(-10, 10),
      vy: -34,
      gravity: 0,
      size: 6,
      color: '#E0475B',
      life: 0,
      maxLife: 1.0,
    });
  }

  function step(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].life += dt;
      if (ripples[i].life >= ripples[i].maxLife) {
        ripples.splice(i, 1);
      }
    }
  }

  function draw(ctx) {
    if (particles.length === 0) return;
    ctx.save();
    for (const p of particles) {
      const u = clamp(p.life / p.maxLife, 0, 1);
      const alpha = p.kind === 'sparkle' ? Math.sin(u * Math.PI) : 1 - u;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = p.color;

      if (p.kind === 'sparkle') {
        const s = p.size * Math.sin(u * Math.PI);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.3, p.y - s * 0.3);
        ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.3, p.y + s * 0.3);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.3, p.y + s * 0.3);
        ctx.lineTo(p.x - s, p.y);
        ctx.lineTo(p.x - s * 0.3, p.y - s * 0.3);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'heart') {
        const s = p.size;
        ctx.beginPath();
        ctx.arc(p.x - s * 0.35, p.y, s * 0.4, 0, Math.PI * 2);
        ctx.arc(p.x + s * 0.35, p.y, s * 0.4, 0, Math.PI * 2);
        ctx.lineTo(p.x, p.y + s * 0.9);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return {
    spawnRing,
    spawnSplash,
    spawnSparkle,
    spawnHeart,
    step,
    draw,
    getRipples: () => ripples,
  };
}
