// Pure landing arc (Willow Dock) and ice-hole slide (Frostlight Shelf) animations (§2.12).

import { clamp, lerp, easeOutCubic } from '../core/math-kit.js';
import { WY } from '../data/waters.js';

const WILLOW_LAND_POINT = { x: 170, y: 256 };
const FROSTLIGHT_LAND_POINT = { x: 215, y: 262 };

/**
 * Creates a Landing animation state for the caught fish (§2.12).
 */
export function startLanding(fightResult, waterId) {
  const isIce = waterId === 'frostlight';
  const weightLb = fightResult?.weightLb ?? 1;
  const startPoint = fightResult?.point || {
    x: fightResult?.holeX ?? 480,
    y: WY + 30,
  };

  if (isIce) {
    const holeX = fightResult?.holeX ?? startPoint.x;
    return {
      t: 0,
      duration: 0.95,
      popDuration: 0.35,
      slideDuration: 0.6,
      from: { x: startPoint.x, y: startPoint.y },
      holePoint: { x: holeX, y: WY - 8 },
      to: { ...FROSTLIGHT_LAND_POINT },
      point: { x: startPoint.x, y: startPoint.y },
      iceSlide: true,
      brokeSurface: false,
      done: false,
    };
  }

  const duration = clamp(0.8 + 0.02 * weightLb, 0.8, 1.4);
  return {
    t: 0,
    duration,
    from: { x: startPoint.x, y: startPoint.y },
    to: { ...WILLOW_LAND_POINT },
    apexY: WY - 90,
    point: { x: startPoint.x, y: startPoint.y },
    iceSlide: false,
    brokeSurface: startPoint.y <= WY,
    done: false,
  };
}

/**
 * Advances the Landing animation by dt seconds and returns { point, brokeSurfaceNow, done }.
 */
export function stepLanding(landing, dt) {
  if (!landing || landing.done) {
    return {
      point: landing?.to ? { ...landing.to } : { x: 170, y: 256 },
      brokeSurfaceNow: false,
      done: true,
    };
  }

  landing.t = Math.min(landing.duration, landing.t + dt);
  let brokeSurfaceNow = false;

  if (landing.iceSlide) {
    if (landing.t <= landing.popDuration) {
      const p = easeOutCubic(clamp(landing.t / landing.popDuration, 0, 1));
      landing.point = {
        x: lerp(landing.from.x, landing.holePoint.x, p),
        y: lerp(landing.from.y, landing.holePoint.y, p),
      };
      if (!landing.brokeSurface && landing.point.y <= WY) {
        landing.brokeSurface = true;
        brokeSurfaceNow = true;
      }
    } else {
      if (!landing.brokeSurface) {
        landing.brokeSurface = true;
        brokeSurfaceNow = true;
      }
      const p = easeOutCubic(clamp((landing.t - landing.popDuration) / landing.slideDuration, 0, 1));
      landing.point = {
        x: lerp(landing.holePoint.x, landing.to.x, p),
        y: lerp(landing.holePoint.y, landing.to.y, p) - Math.sin(p * Math.PI) * 14,
      };
    }
  } else {
    const u = clamp(landing.t / landing.duration, 0, 1);
    const x = lerp(landing.from.x, landing.to.x, easeOutCubic(u));
    // Parabolic lift passing cleanly above WY - 90 apex
    const inv = 1 - u;
    const ctrlY = landing.apexY * 2 - 0.5 * (landing.from.y + landing.to.y);
    const y = inv * inv * landing.from.y + 2 * inv * u * ctrlY + u * u * landing.to.y;
    landing.point = { x, y };
    if (!landing.brokeSurface && y <= WY) {
      landing.brokeSurface = true;
      brokeSurfaceNow = true;
    }
  }

  if (landing.t >= landing.duration) {
    landing.done = true;
    landing.point = { ...landing.to };
  }

  return {
    point: { ...landing.point },
    brokeSurfaceNow,
    done: landing.done,
  };
}
