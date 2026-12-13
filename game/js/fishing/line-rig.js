// Pure rod bend geometry, sagging line control point, and tension colour interpolation (§3.14).

import { clamp } from '../core/math-kit.js';
import { mixHex } from '../core/color-kit.js';

const ROD_LEN = 150;
const CONTROL_DIST = 82;

/**
 * Computes bent rod tip and immobile lower control point (§3.14).
 */
export function rodGeometry(butt, angleDeg, tension, pullPoint, bendPx) {
  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const p0 = { x: butt.x + ROD_LEN * ux, y: butt.y + ROD_LEN * uy };
  const control = { x: butt.x + CONTROL_DIST * ux, y: butt.y + CONTROL_DIST * uy };

  let vx = 0;
  let vy = 1;
  if (pullPoint) {
    const pdx = pullPoint.x - p0.x;
    const pdy = pullPoint.y - p0.y;
    const pLen = Math.hypot(pdx, pdy);
    if (pLen > 1e-5) {
      vx = pdx / pLen;
      vy = pdy / pLen;
    }
  }

  const p1x = p0.x + bendPx * vx;
  const p1y = p0.y + bendPx * vy;
  const chord = ROD_LEN * (1 - 0.12 * clamp(tension, 0, 1));
  const dx = p1x - butt.x;
  const dy = p1y - butt.y;
  const dLen = Math.hypot(dx, dy) || 1;

  return {
    tip: {
      x: butt.x + (dx / dLen) * chord,
      y: butt.y + (dy / dLen) * chord,
    },
    control,
  };
}

/**
 * Returns the quadratic control point for a line hanging between two points with sagPx droop.
 */
export function lineCurve(from, to, sagPx) {
  return {
    x: (from.x + to.x) * 0.5,
    y: (from.y + to.y) * 0.5 + sagPx,
  };
}

/**
 * Interpolates line colour by tension T: base (<30%), amber (30-85%), red (>85%) (§3.14).
 */
export function tensionColor(T, baseHex) {
  if (T < 0.30) return baseHex;
  if (T <= 0.85) return mixHex(baseHex, '#FFD27A', (T - 0.30) / 0.55);
  return mixHex('#FFD27A', '#FF5A4E', clamp((T - 0.85) / 0.15, 0, 1));
}
