// Pure casting triangle wave, landing/drift/Frostlight-hole resolution, and parabolic flight (§2.7).

import { clamp, lerp } from '../core/math-kit.js';
import { distanceToStageX, holeAt } from '../data/waters.js';

/**
 * Triangle wave 0 -> 1 -> 0 over periodSeconds for charge power (§2.7).
 */
export function powerAt(heldSeconds, periodSeconds = 1.2) {
  const period = Math.max(0.1, periodSeconds);
  const phase = (((heldSeconds % period) + period) % period) / period;
  return phase <= 0.5 ? phase * 2 : 2 * (1 - phase);
}

/**
 * Resolves cast landing distance, perfect mark hit, and Frostlight ice-hole snap/skitter (§2.7 & §2.4).
 */
export function resolveCast({ aimM, power, reachM, markWidth, windDriftM = 0, water }) {
  const pNeed = clamp(aimM / Math.max(1, reachM), 0, 1);
  const perfect = Math.abs(power - pNeed) <= markWidth / 2;
  const rawM = perfect ? aimM : power * reachM;
  const landingM = clamp(rawM + windDriftM, 7, reachM);

  if (water && water.holes && water.holes.length > 0) {
    const landingX = distanceToStageX(landingM);
    const hole = holeAt(water, landingX);
    if (hole) {
      return {
        landingM: hole.distM,
        perfect,
        skitter: false,
        holeX: hole.x,
      };
    }
    return {
      landingM,
      perfect,
      skitter: true,
      holeX: null,
    };
  }

  return {
    landingM,
    perfect,
    skitter: false,
    holeX: null,
  };
}

/**
 * Computes parabolic flight point from rod tip to landing point with apexPx lift (§2.7).
 */
export function castFlightPoint(from, to, apexPx, t01) {
  const t = clamp(t01, 0, 1);
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t) - 4 * apexPx * t * (1 - t),
  };
}

export function castFlightDuration(landingM) {
  return 0.45 + 0.012 * landingM;
}

export function castApexPx(landingM) {
  return 60 + 2.2 * landingM;
}
