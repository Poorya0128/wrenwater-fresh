// Pure depth-stop clamping and lure default depth calculation (§2.8).

import { clamp } from '../core/math-kit.js';

/**
 * Clamps depthM to the lure's rules and current floor depth (§2.8).
 */
export function clampDepthStop(depthM, lure, floorM) {
  if (!lure) {
    return { depthM: clamp(depthM, 0.2, Math.max(0.2, floorM - 0.2)), tooShallow: false };
  }
  if (lure.surfaceOnly) {
    return { depthM: 0.2, tooShallow: false };
  }
  if (lure.bottomOnly) {
    const d = Math.max(0.2, Number((floorM - 0.05).toFixed(2)));
    return { depthM: d, tooShallow: false };
  }
  const maxD = Math.max(0.2, floorM - 0.2);
  const minD = Math.min(lure.minDepthM, maxD);
  const clamped = clamp(depthM, minD, maxD);
  const tooShallow = maxD < lure.minDepthM - 1e-6;
  return {
    depthM: Number(clamped.toFixed(2)),
    tooShallow,
  };
}

/**
 * Returns the clamped default depth stop when equipping or switching to a lure.
 */
export function defaultDepthFor(lure, floorM) {
  const target = lure?.defaultDepthM ?? 1.5;
  return clampDepthStop(target, lure, floorM).depthM;
}
