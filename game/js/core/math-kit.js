// Numeric utilities, easing curves, quadratic points, Catmull-Rom to Bezier, and two-bone IK.

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function formatInt(v) {
  return Math.round(Number(v) || 0).toLocaleString('en-US');
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (a === b) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(a, b, x) {
  if (b === undefined && x === undefined) {
    const t = clamp(a, 0, 1);
    return t * t * (3 - 2 * t);
  }
  const t = invLerp(a, b, x);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeOutBack(t, s = 1.70158) {
  const u = clamp(t, 0, 1) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

export function quadPoint(a, c, b, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/**
 * Converts a polyline of points into cubic Bezier segments { p0, c1, c2, p1 }.
 */
export function catmullRomToBezier(points) {
  if (!Array.isArray(points) || points.length < 2) return [];
  const segs = [];
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const pPrev = points[Math.max(0, i - 1)];
    const p0 = points[i];
    const p1 = points[i + 1];
    const pNext = points[Math.min(last, i + 2)];
    segs.push({
      p0,
      c1: {
        x: p0.x + (p1.x - pPrev.x) / 6,
        y: p0.y + (p1.y - pPrev.y) / 6,
      },
      c2: {
        x: p1.x - (pNext.x - p0.x) / 6,
        y: p1.y - (pNext.y - p0.y) / 6,
      },
      p1,
    });
  }
  return segs;
}

/**
 * Solves a two-bone elbow joint between shoulder and hand keeping upper and fore lengths exact.
 */
export function twoBoneElbow(shoulder, hand, upper, fore, downSide = true) {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(upper - fore) + 0.01;
  const maxDist = upper + fore - 0.01;
  const d = clamp(rawDist, minDist, maxDist);

  const ux = rawDist > 1e-6 ? dx / rawDist : 1;
  const uy = rawDist > 1e-6 ? dy / rawDist : 0;

  // Law of cosines projection along shoulder -> hand axis
  const along = (upper * upper - fore * fore + d * d) / (2 * d);
  const perpH = Math.sqrt(Math.max(0, upper * upper - along * along));

  // Two unit perpendiculars to (ux, uy): (-uy, ux) and (uy, -ux)
  let px = -uy;
  let py = ux;
  if ((downSide && py < 0) || (!downSide && py > 0)) {
    px = -px;
    py = -py;
  }

  return {
    x: shoulder.x + ux * along + px * perpH,
    y: shoulder.y + uy * along + py * perpH,
  };
}
