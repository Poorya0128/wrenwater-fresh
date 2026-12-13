// Definitions and geometry queries for Willow Dock and Frostlight Shelf (§2.4).

import { clamp } from '../core/math-kit.js';

export const STAGE_WIDTH = 960;
export const STAGE_HEIGHT = 664;
export const WY = 280;
export const ORIGIN_X = 120;
export const PX_PER_M = 20;
export const PX_PER_DEPTH_M = 34;

export const WATERS = [
  {
    id: 'willow',
    name: 'Willow Dock',
    type: 'lake',
    playable: true,
    unlockItem: null,
    floatNoise: 1.0,
    coldFactor: 1.0,
    waveBase: 1.0,
    dockTopY: 268,
    iceTopY: null,
    iceBottomY: null,
    floor: [
      [0, 1.0],
      [200, 1.0],
      [260, 1.2],
      [440, 2.4],
      [520, 3.6],
      [640, 5.4],
      [720, 8.0],
      [860, 9.6],
      [960, 9.2],
    ],
    zones: [
      { id: 'lily', name: 'Lily Shallows', short: 'Lily', xMin: 260, xMax: 440, startM: 7, endM: 16 },
      { id: 'reeds', name: 'Reed Drop-off', short: 'Reeds', xMin: 440, xMax: 640, startM: 16, endM: 26 },
      { id: 'hollow', name: 'Sunken Hollow', short: 'Hollow', xMin: 640, xMax: 940, startM: 26, endM: 41 },
    ],
    holes: [],
    climates: { clear: 35, breezy: 20, drizzle: 20, fog: 15, storm: 10, snow: 0 },
  },
  {
    id: 'frostlight',
    name: 'Frostlight Shelf',
    type: 'frozen lake',
    playable: false,
    unlockItem: 'frostlight-sled',
    floatNoise: 0,
    coldFactor: 0.8,
    waveBase: 0,
    dockTopY: 266,
    iceTopY: 266,
    iceBottomY: 292,
    floor: [
      [0, 1.8],
      [260, 2.6],
      [400, 3.2],
      [480, 4.4],
      [600, 6.2],
      [700, 7.4],
      [800, 10.2],
      [960, 10.6],
    ],
    zones: [
      { id: 'shelf', name: 'Shallow Shelf', short: 'Shelf', xMin: 300, xMax: 360, startM: 10.5, endM: 10.5 },
      { id: 'ledge', name: 'Weed Ledge', short: 'Ledge', xMin: 530, xMax: 590, startM: 22, endM: 22 },
      { id: 'deep', name: 'Black Deep', short: 'Deep', xMin: 770, xMax: 830, startM: 34, endM: 34 },
    ],
    holes: [
      { id: 'shelf', name: 'Shallow Shelf', short: 'Shelf', x: 330, distM: 10.5, widthPx: 36, snapPx: 30 },
      { id: 'ledge', name: 'Weed Ledge', short: 'Ledge', x: 560, distM: 22, widthPx: 36, snapPx: 30 },
      { id: 'deep', name: 'Black Deep', short: 'Deep', x: 800, distM: 34, widthPx: 36, snapPx: 30 },
    ],
    climates: { clear: 35, breezy: 0, drizzle: 0, fog: 10, storm: 10, snow: 45 },
  },
];

export function distanceToStageX(distM) {
  return ORIGIN_X + PX_PER_M * distM;
}

export function stageXToDistance(x) {
  return (x - ORIGIN_X) / PX_PER_M;
}

export function depthToStageY(depthM) {
  return WY + PX_PER_DEPTH_M * depthM;
}

export function waterById(id) {
  return WATERS.find((w) => w.id === id) || null;
}

export function playableWaters() {
  return WATERS.filter((w) => w.playable);
}

/**
 * Linearly interpolates lakebed depth (in metres) at stage coordinate x.
 */
export function floorDepthAt(water, x) {
  const w = typeof water === 'string' ? waterById(water) : water;
  if (!w || w.floor.length === 0) return 1.0;
  const pts = w.floor;
  const cx = clamp(x, pts[0][0], pts[pts.length - 1][0]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, d0] = pts[i];
    const [x1, d1] = pts[i + 1];
    if (cx >= x0 && cx <= x1) {
      const t = x1 === x0 ? 0 : (cx - x0) / (x1 - x0);
      return d0 + (d1 - d0) * t;
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Returns the ice hole within snap range (±30 px) of stage x, or null.
 */
export function holeAt(water, x) {
  const w = typeof water === 'string' ? waterById(water) : water;
  if (!w || !w.holes || w.holes.length === 0) return null;
  for (const h of w.holes) {
    if (Math.abs(x - h.x) <= (h.snapPx || 30)) {
      return h;
    }
  }
  return null;
}

/**
 * Returns the zone covering stage x (or the snapped ice hole's zone at Frostlight), or null.
 */
export function zoneAt(water, x) {
  const w = typeof water === 'string' ? waterById(water) : water;
  if (!w) return null;
  if (w.holes && w.holes.length > 0) {
    const hole = holeAt(w, x);
    if (!hole) return null;
    return w.zones.find((z) => z.id === hole.id) || null;
  }
  const cx = clamp(x, 260, 940);
  for (let i = 0; i < w.zones.length; i++) {
    const z = w.zones[i];
    const isLast = i === w.zones.length - 1;
    if (cx >= z.xMin && (isLast ? cx <= z.xMax : cx < z.xMax)) {
      return z;
    }
  }
  return null;
}
