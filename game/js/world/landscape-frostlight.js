// Paints Frostlight Shelf jagged peaks, snowy pines, snowbanks, ice slab, three holes, hut, bucket, and underwater ice details (§3.9).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT, WY, depthToStageY, floorDepthAt, waterById } from '../data/waters.js';
import { landLayerColor } from './palette-clock.js';

const FROSTLIGHT_WATER = waterById('frostlight');
const ICE_TOP = 266;
const ICE_BOTTOM = 292;
const HOLES = FROSTLIGHT_WATER.holes;

// Geological alpine massif: asymmetric jagged peaks framing a central frozen pass (apexes stay >= y 68)
const HERO_PEAKS = [
  { x: -16, y: 126 },
  { x: 24, y: 102 },
  { x: 58, y: 112 },
  { x: 104, y: 94 },
  { x: 146, y: 118 },
  { x: 196, y: 69 },
  { x: 242, y: 108 },
  { x: 288, y: 98 },
  { x: 344, y: 146 },
  { x: 408, y: 184 },
  { x: 468, y: 198 },
  { x: 536, y: 186 },
  { x: 602, y: 152 },
  { x: 646, y: 138 },
  { x: 698, y: 104 },
  { x: 748, y: 130 },
  { x: 794, y: 110 },
  { x: 838, y: 82 },
  { x: 888, y: 116 },
  { x: 932, y: 96 },
  { x: 976, y: 118 },
];

const MOUNTAIN_SPURS = [
  { px: 104, py: 94, tx: 148, ty: 222, w: 64, dir: 1 },
  { px: 196, py: 69, tx: 168, ty: 228, w: 86, dir: -1 },
  { px: 196, py: 69, tx: 266, ty: 232, w: 84, dir: 1 },
  { px: 288, py: 98, tx: 332, ty: 234, w: 72, dir: 1 },
  { px: 698, py: 104, tx: 642, ty: 232, w: 78, dir: -1 },
  { px: 698, py: 104, tx: 752, ty: 236, w: 68, dir: 1 },
  { px: 838, py: 82, tx: 792, ty: 234, w: 88, dir: -1 },
  { px: 838, py: 82, tx: 904, ty: 234, w: 86, dir: 1 },
  { px: 932, py: 96, tx: 956, ty: 234, w: 64, dir: 1 },
];

function peakY(x) {
  for (let i = 0; i < HERO_PEAKS.length - 1; i++) {
    const a = HERO_PEAKS[i];
    const b = HERO_PEAKS[i + 1];
    if (x >= a.x && x <= b.x) {
      const f = (x - a.x) / (b.x - a.x);
      return a.y + (b.y - a.y) * f + Math.sin(0.085 * x) * 2.4 + Math.sin(0.21 * x + 1.1) * 1.1;
    }
  }
  return 136;
}

function farPeakY(x) {
  // Asymmetric distant glacial sierra with varied horns & cirques
  return (
    144
    - Math.sin(0.0052 * x + 0.4) * 32
    - Math.sin(0.0135 * x + 1.8) * 16
    - Math.abs(Math.sin(0.023 * x + 0.7)) * 12
    + 18 * Math.exp(-Math.pow((x - 465) / 110, 2))
  );
}

function bankY(x) {
  const pass = Math.exp(-Math.pow((x - 465) / 140, 2));
  return 244 - (1 - pass) * 9 + 4.5 * Math.sin(0.009 * x + 0.7) + 2.5 * Math.sin(0.024 * x + 1.4);
}

function shoreEdgeY(x) {
  // Shore snowbank extends down to 266 under the cabin, Biscuit & Wren (x < 175),
  // then curves back naturally to expose the frozen lake surface plane (y ~ 255..266) across x = 185..960.
  if (x <= 160) return ICE_TOP + 1;
  const t = Math.min(1, (x - 160) / 70);
  const s = t * t * (3 - 2 * t);
  const farEdge = 255 + Math.sin(0.013 * x + 0.8) * 1.8 + Math.sin(0.037 * x) * 0.9;
  return (ICE_TOP + 1) * (1 - s) + farEdge * s;
}

const PINES = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'pines'));
  const list = [];
  const xs = [12, 34, 58, 122, 152, 180, 206, 636, 666, 694, 728, 756, 788, 818, 846, 878, 910, 942];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] + rng.range(-6, 6);
    const isTallEdge = x < 92 || x > 822;
    const baseY = bankY(x) + rng.range(1, 7);
    const h = isTallEdge ? rng.range(72, 118) : rng.range(42, 84);
    const kind = i % 5 === 2 ? 'spruce' : i % 4 === 1 ? 'hemlock' : 'pine';
    const w = kind === 'spruce' ? h * rng.range(0.28, 0.36) : kind === 'hemlock' ? h * rng.range(0.46, 0.58) : h * rng.range(0.38, 0.48);
    const tiers = kind === 'spruce' ? 6 : isTallEdge ? 5 : 4;
    const boughs = [];
    for (let t = 0; t < tiers; t++) {
      boughs.push({
        lMult: rng.range(0.72, 1.22),
        rMult: rng.range(0.72, 1.22),
        droop: rng.range(-1, 5),
        shiftX: rng.range(-2.2, 2.2),
        snowLoad: rng.range(0.65, 1.1),
      });
    }
    list.push({
      x,
      baseY,
      h,
      w,
      kind,
      tiers,
      lean: rng.range(-5, 5),
      shadeTone: i % 3,
      boughs,
    });
  }
  return list;
})();

const SNOW_DRIFTS = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'snow-drifts'));
  const specs = [
    { x: 18, w: 96, h: 6.0, onIce: false },
    { x: 162, w: 118, h: 5.0, onIce: false },
    { x: 215, w: 74, h: 3.4, onIce: true },
    { x: 382, w: 94, h: 3.8, onIce: true },
    { x: 484, w: 68, h: 3.0, onIce: true },
    { x: 626, w: 102, h: 4.0, onIce: true },
    { x: 856, w: 86, h: 3.6, onIce: true },
  ];
  return specs.map((s) => ({
    ...s,
    crestFrac: rng.range(0.28, 0.42),
    tailDrop: rng.range(0.6, 1.4),
  }));
})();

const REFROZEN_PATCHES = [
  { x: 248, w: 62, yOff: -4.5 },
  { x: 416, w: 58, yOff: -3.5 },
  { x: 505, w: 46, yOff: -5.0 },
  { x: 642, w: 66, yOff: -4.0 },
  { x: 734, w: 44, yOff: -4.5 },
  { x: 882, w: 56, yOff: -3.5 },
];

const PRESSURE_RIDGES = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'pressure-ridges'));
  return [444, 678, 898].map((rx, idx) => {
    const plates = [];
    const count = idx === 1 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      plates.push({
        dx: (i - (count - 1) * 0.5) * rng.range(6.5, 10) + rng.range(-2, 2),
        w: rng.range(9, 15),
        h: rng.range(3.6, 6.4) * (i === 1 ? 1.15 : 0.85),
        tilt: rng.range(-0.35, 0.35),
      });
    }
    return { x: rx, plates, snowW: rng.range(26, 38) };
  });
})();

const ICE_FRACTURES = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'ice-fractures'));
  const xs = [132, 188, 252, 396, 444, 502, 624, 678, 738, 862, 902];
  return xs.map((x0) => {
    const y0 = ICE_TOP + rng.range(1.5, 5.5);
    const xm = x0 + rng.range(-12, 12);
    const ym = y0 + rng.range(6, 11);
    const x1 = xm + rng.range(-16, 16);
    const y1 = ym + rng.range(6, 13);
    const hasFork = rng.next() > 0.35;
    const fx = xm + rng.range(-14, 14);
    const fy = ym + rng.range(3, 9);
    return { x0, y0, xm, ym, x1, y1, hasFork, fx, fy };
  });
})();

const ICE_BUBBLE_COLS = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'bubble-cols'));
  const cols = [];
  for (let i = 0; i < 24; i++) {
    const x = rng.range(36, STAGE_WIDTH - 28);
    if (HOLES.some((h) => Math.abs(x - h.x) < 28)) continue;
    const bubbles = [];
    const count = rng.int(3, 6);
    for (let b = 0; b < count; b++) {
      const f = (b + 0.4) / count;
      bubbles.push({
        dx: rng.range(-3.2, 3.2),
        y: ICE_TOP + 3.5 + f * 18,
        rx: rng.range(1.1, 3.6) * (0.55 + f * 0.55),
        ry: rng.range(0.55, 1.3),
        bright: rng.range(0.32, 0.72),
      });
    }
    cols.push({ x, bubbles });
  }
  return cols;
})();

const ICE_MICRO_BUBBLES = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'micro-bubbles'));
  const list = [];
  for (let i = 0; i < 65; i++) {
    const x = rng.range(20, STAGE_WIDTH - 20);
    if (HOLES.some((h) => Math.abs(x - h.x) < 26)) continue;
    list.push({
      x,
      y: ICE_TOP + rng.range(2.5, 22),
      r: rng.range(0.45, 1.15),
    });
  }
  return list;
})();

const UNDER_ICE_SHELVES = (() => {
  const rng = createRandom(hashSeed('frostlight-v5', 'under-shelves'));
  const clusters = [];
  const xs = [72, 146, 220, 276, 398, 462, 514, 620, 684, 748, 864, 922];
  for (const cx of xs) {
    if (HOLES.some((h) => Math.abs(cx - h.x) < 28)) continue;
    const ledges = [];
    const count = rng.int(2, 4);
    for (let t = 0; t < count; t++) {
      ledges.push({
        dx: (t - (count - 1) * 0.5) * rng.range(7, 11),
        w: rng.range(6, 12),
        len: rng.range(2.2, 5.2),
        skew: rng.range(-2.0, 2.0),
      });
    }
    clusters.push({ cx, ledges });
  }
  return clusters;
})();

const BROKEN_HOLES = HOLES.map((h, hi) => {
  const rng = createRandom(hashSeed('frostlight-hole-v4', h.id));
  const halfW = h.widthPx * 0.5;
  const rxBack = halfW * (hi === 0 ? 0.96 : hi === 1 ? 1.08 : 1.02);
  const backY = ICE_TOP - (hi === 0 ? 4.4 : hi === 1 ? 5.6 : 5.0);

  // Back broken rim arc (left corner -> back jagged edge -> right corner) in true 2.5D cross-section:
  // NO front rim line cutting across the water column!
  const backRimPts = [];
  const segs = 11;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = Math.PI + f * Math.PI; // PI (left) -> 1.5*PI (back) -> 2*PI (right)
    const jagR = i === 0 || i === segs ? 1.0 : (i % 2 === 0 ? 1.06 : 0.92) * rng.range(0.93, 1.08);
    const rx = rxBack * jagR;
    const depth = (ICE_TOP - backY) * rng.range(0.84, 1.18);
    backRimPts.push({
      x: h.x + Math.cos(ang) * rx,
      y: ICE_TOP + 1.0 + Math.sin(ang) * depth,
    });
  }

  // Irregular chipped left & right vertical cross-section walls descending from the back corners
  const leftWallPts = [];
  const rightWallPts = [];
  const wallSteps = 6;
  for (let s = 0; s <= wallSteps; s++) {
    const f = s / wallSteps;
    const wy = ICE_TOP + 0.5 + f * 25.5;
    leftWallPts.push({
      innerX: (s === 0 ? backRimPts[0].x : h.x - halfW + rng.range(-2.6, 2.4)),
      outerX: h.x - halfW - rng.range(3.5, 7.5),
      y: wy,
    });
    rightWallPts.push({
      innerX: (s === 0 ? backRimPts[segs].x : h.x + halfW + rng.range(-2.4, 2.6)),
      outerX: h.x + halfW + rng.range(3.5, 7.5),
      y: wy,
    });
  }

  // Natural asymmetric radial cracks: some creeping back onto the ice plane, some down into the vertical ice wall
  const radialCracks = [];
  const crackAngles = hi === 0
    ? [-2.55, -0.55, 2.25]
    : hi === 1
      ? [-2.35, -0.82, -0.35, 1.10]
      : [-2.70, -1.95, -0.48, 2.05];
  for (let c = 0; c < crackAngles.length; c++) {
    const ang = crackAngles[c] + rng.range(-0.1, 0.1);
    const isDown = Math.sin(ang) > 0;
    const startX = h.x + Math.cos(ang) * rxBack * (isDown ? 1.04 : 0.95);
    const startY = ICE_TOP + (isDown ? 3.5 : Math.sin(ang) * (ICE_TOP - backY) * 0.9);
    const len = isDown ? rng.range(10, 18) : rng.range(8, 16);
    const yScale = isDown ? 0.95 : 0.42;
    const mx = startX + Math.cos(ang) * len * 0.5 + rng.range(-1.5, 1.5);
    const my = startY + Math.sin(ang) * len * yScale * 0.5;
    const ex = startX + Math.cos(ang) * len;
    const ey = startY + Math.sin(ang) * len * yScale;
    radialCracks.push({ startX, startY, mx, my, ex, ey });
  }

  // Small broken ice chunks & chips resting around the hole on the horizontal surface
  const shards = [];
  const shardCount = 5 + hi;
  for (let s = 0; s < shardCount; s++) {
    const side = s < shardCount * 0.6 ? 1 : -1;
    const sx = h.x + side * rng.range(halfW * 1.05, halfW * 1.78);
    const sy = ICE_TOP - rng.range(0.5, 4.2);
    shards.push({
      x: sx,
      y: sy,
      w: rng.range(3.0, 6.4),
      h: rng.range(1.6, 3.4),
      rot: rng.range(-0.45, 0.45),
    });
  }

  return { h, hi, backY, rxBack, backRimPts, leftWallPts, rightWallPts, radialCracks, shards };
});

function iceTopY(x) {
  // Keep flat grounded contact under cabin (x<=120), Biscuit (114), and bucket (150)
  if (x <= 165) return ICE_TOP;
  const nearHoleDip = HOLES.reduce((acc, h) => {
    const d = Math.abs(x - h.x);
    return d < 28 ? acc + (1 - d / 28) * 1.1 : acc;
  }, 0);
  return ICE_TOP + Math.sin(0.017 * x + 0.5) * 0.85 + Math.sin(0.049 * x + 1.9) * 0.45 + nearHoleDip;
}

function iceBotY(x) {
  const ridgeBulge = PRESSURE_RIDGES.reduce((acc, r) => {
    const d = Math.abs(x - r.x);
    return d < 36 ? acc + (1 - d / 36) * 4.5 : acc;
  }, 0);
  const holeThin = HOLES.reduce((acc, h) => {
    const d = Math.abs(x - h.x);
    return d < 34 ? acc + (1 - d / 34) * 4.2 : acc;
  }, 0);
  return ICE_BOTTOM + Math.sin(0.014 * x + 1.1) * 2.4 + Math.sin(0.041 * x + 0.3) * 1.3 + ridgeBulge - holeThin;
}

const SNOW_SPARKLES = (() => {
  const rng = createRandom(hashSeed('frostlight-v4', 'snow-sparkles'));
  return Array.from({ length: 48 }, (_, i) => ({
    x: rng.range(12, STAGE_WIDTH - 12),
    y: rng.range(242, 267),
    r: rng.range(0.75, 1.45),
    cross: i < 8,
  }));
})();

const UNDER_WEEDS = (() => {
  const rng = createRandom(hashSeed('frostlight', 'weeds'));
  return Array.from({ length: 7 }, (_, i) => {
    const x = 290 + i * 95 + rng.range(-18, 18);
    const blades = rng.int(4, 6);
    const items = [];
    for (let b = 0; b < blades; b++) {
      items.push({ dx: rng.range(-8, 8), h: rng.range(26, 62), phase: rng.range(0, Math.PI * 2) });
    }
    return { x, items };
  });
})();

const PALE_ROCKS = (() => {
  const rng = createRandom(hashSeed('frostlight-v4', 'rocks'));
  const xs = [212, 268, 342, 412, 496, 568, 654, 736, 822, 898];
  return xs.map((bx, i) => ({
    x: bx + rng.range(-12, 12),
    rx: rng.range(11, 24),
    ry: rng.range(5, 11),
    flatTop: rng.range(-0.35, 0.35),
    skew: rng.range(-0.22, 0.22),
    embedded: i % 2 === 0,
  }));
})();

const FROST_PEBBLES = (() => {
  const rng = createRandom(hashSeed('frostlight-v2', 'pebbles'));
  return Array.from({ length: 48 }, () => ({
    x: rng.range(18, STAGE_WIDTH - 18),
    rx: rng.range(2.2, 6.2),
    ry: rng.range(1.1, 2.8),
    tone: rng.int(0, 2),
  }));
})();

const PLANKTON = (() => {
  const rng = createRandom(hashSeed('frostlight', 'plankton'));
  return Array.from({ length: 30 }, () => ({
    x: rng.range(210, 935),
    y: rng.range(310, 620),
    r: rng.range(1.1, 2.2),
    phase: rng.range(0, Math.PI * 2),
    speed: rng.range(0.9, 2.2),
  }));
})();

const ICE_FACETS = (() => {
  const rng = createRandom(hashSeed('frostlight-v4', 'ice-facets'));
  const list = [];
  let sx = 18;
  while (sx < STAGE_WIDTH - 24) {
    const w = rng.range(24, 52);
    if (!HOLES.some((h) => Math.abs(sx + w * 0.5 - h.x) < 26)) {
      list.push({
        x: sx,
        w,
        skew: rng.range(-18, 14),
        bright: rng.next() > 0.48,
        alpha: rng.range(0.06, 0.14),
      });
    }
    sx += w + rng.range(10, 26);
  }
  return list;
})();

function drawRimCurve(ctx, yFn, palette) {
  const lightX = palette.celestial?.lightX ?? 480;
  const maxAlpha = palette.isNight ? 0.16 : 0.30;
  const rimGrad = ctx.createLinearGradient(lightX - 420, 0, lightX + 420, 0);
  rimGrad.addColorStop(0, rgba(palette.rim, 0));
  rimGrad.addColorStop(0.5, rgba(palette.rim, maxAlpha));
  rimGrad.addColorStop(1, rgba(palette.rim, 0));

  ctx.save();
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    const y = yFn(x) - 0.8;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFar(ctx, palette, weatherId, aurLevel = 0) {
  let backCol = landLayerColor(palette.isNight ? '#213352' : '#8BA4C8', palette.haze, palette.light, 0.30);
  let rockLit = landLayerColor(palette.isNight ? '#4F6C9B' : '#99B2D4', palette.haze, palette.light, 0.46);
  let rockShade = landLayerColor(palette.isNight ? '#213250' : '#4E678E', palette.haze, palette.light, 0.46);
  let snowLit = landLayerColor(palette.isNight ? '#C2DAF5' : '#F6FAFF', palette.haze, palette.light, 0.58);
  let snowShade = landLayerColor(palette.isNight ? '#54739F' : '#A9C2DD', palette.haze, palette.light, 0.58);
  let foothillCol = landLayerColor(palette.isNight ? '#2A4064' : '#7B96B8', palette.haze, palette.light, 0.62);
  if (aurLevel > 0.1) {
    snowLit = mixHex(snowLit, '#6FFFD0', aurLevel * 0.22);
    rockLit = mixHex(rockLit, '#4ED8C0', aurLevel * 0.12);
  }
  if (weatherId === 'fog') {
    backCol = mixHex(backCol, palette.haze, 0.36);
    rockLit = mixHex(rockLit, palette.haze, 0.32);
    rockShade = mixHex(rockShade, palette.haze, 0.32);
    snowLit = mixHex(snowLit, palette.haze, 0.32);
    snowShade = mixHex(snowShade, palette.haze, 0.32);
    foothillCol = mixHex(foothillCol, palette.haze, 0.32);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // 1. Far misty glacial sierra with atmospheric separation mist
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, farPeakY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  const farG = ctx.createLinearGradient(0, 90, 0, 220);
  farG.addColorStop(0, mixHex(backCol, snowShade, 0.25));
  farG.addColorStop(1, mixHex(backCol, palette.haze, 0.42));
  ctx.fillStyle = farG;
  ctx.fill();

  const farMist = ctx.createLinearGradient(0, 144, 0, 214);
  farMist.addColorStop(0, rgba(palette.haze, 0));
  farMist.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.32 : 0.38));
  ctx.fillStyle = farMist;
  ctx.fillRect(0, 144, STAGE_WIDTH, 70);

  // 2. Hero geological alpine massif (asymmetric arêtes, curved ridge spurs, stratified rock cliffs & snow cornices)
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 6) {
    ctx.lineTo(x, peakY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  ctx.fillStyle = rockShade;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Base asymmetric slope light across the massif
  for (const s of MOUNTAIN_SPURS) {
    const lightOnLeft = lightX <= s.px;
    const isLitFace = (s.dir < 0 && lightOnLeft) || (s.dir > 0 && !lightOnLeft);
    const snowCol = isLitFace ? snowLit : snowShade;
    const rockCol = isLitFace ? rockLit : rockShade;
    const cx = (s.px + s.tx) * 0.5 + s.dir * s.w * 0.14;
    const cy = (s.py + s.ty) * 0.5 - 6;

    // Curved diagonal rock buttress/spur
    ctx.fillStyle = rockCol;
    ctx.beginPath();
    ctx.moveTo(s.px, s.py);
    ctx.quadraticCurveTo(cx, cy, s.tx + s.dir * s.w, s.ty);
    ctx.lineTo(s.tx - s.dir * s.w * 0.35, s.ty);
    ctx.quadraticCurveTo(cx - s.dir * 10, cy + 10, s.px, s.py + 8);
    ctx.closePath();
    ctx.fill();

    // Wind-loaded snowfield draped across upper flank & ridge shoulder (leaving steep granite cliff bands exposed)
    ctx.fillStyle = rgba(snowCol, isLitFace ? 0.94 : 0.78);
    ctx.beginPath();
    ctx.moveTo(s.px, s.py);
    ctx.quadraticCurveTo(cx + s.dir * 6, cy - 4, s.tx + s.dir * s.w * 0.72, s.ty - 24);
    ctx.quadraticCurveTo(cx - s.dir * 12, cy + 2, s.px - s.dir * 4, s.py + 26);
    ctx.closePath();
    ctx.fill();

    // Dark couloir gully shadow beside spur
    ctx.strokeStyle = rgba(shadeHex(rockShade, 0.34), 0.42);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.px, s.py + 4);
    ctx.quadraticCurveTo(cx - s.dir * 6, cy + 8, s.tx, s.ty - 10);
    ctx.stroke();
  }

  // Stratified alpine rock ledges & scree/talus aprons at mountain bases
  ctx.strokeStyle = rgba(shadeHex(rockShade, 0.28), 0.32);
  ctx.lineWidth = 1.2;
  for (const [lx, ly, lw, tilt] of [
    [62, 152, 48, 0.14], [156, 134, 62, -0.18], [228, 148, 54, 0.20],
    [682, 160, 52, -0.16], [798, 138, 66, 0.15], [878, 156, 58, -0.14],
  ]) {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + lw, ly + lw * tilt);
    ctx.stroke();
  }

  // Soft snow cornices catching light along upper mountain ridges
  ctx.strokeStyle = rgba(snowLit, palette.isNight ? 0.48 : 0.78);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    const y = peakY(x) + 1.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Valley mist veil separating high peaks from lower foothills & treeline
  const veil = ctx.createLinearGradient(0, 174, 0, 246);
  veil.addColorStop(0, rgba(palette.haze, 0));
  veil.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.44 : 0.38));
  ctx.fillStyle = veil;
  ctx.fillRect(0, 174, STAGE_WIDTH, 72);
  ctx.restore();

  // 3. Lower undulating snow-and-scree moraine ridge anchoring the pine treeline
  const moraineY = (x) => 228 + Math.sin(0.011 * x + 0.4) * 7 + Math.sin(0.029 * x + 1.2) * 3 - Math.exp(-Math.pow((x - 465) / 140, 2)) * 8;
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, moraineY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  const mg = ctx.createLinearGradient(0, 212, 0, 248);
  mg.addColorStop(0, mixHex(snowShade, foothillCol, 0.45));
  mg.addColorStop(1, palette.haze);
  ctx.fillStyle = mg;
  ctx.fill();

  drawRimCurve(ctx, peakY, palette);
}

function drawMidPines(ctx, palette, weatherId) {
  let pineDark = landLayerColor('#0F2236', palette.haze, palette.light, 0.70);
  let pineMid = landLayerColor('#1C3C57', palette.haze, palette.light, 0.70);
  let pineLit = landLayerColor('#2E5978', palette.haze, palette.light, 0.70);
  let snowCol = landLayerColor('#E5F2FD', palette.haze, palette.light, 0.78);
  let snowShade = landLayerColor('#7F9FC3', palette.haze, palette.light, 0.78);
  if (weatherId === 'fog') {
    pineDark = mixHex(pineDark, palette.haze, 0.3);
    pineMid = mixHex(pineMid, palette.haze, 0.3);
    pineLit = mixHex(pineLit, palette.haze, 0.3);
    snowCol = mixHex(snowCol, palette.haze, 0.3);
    snowShade = mixHex(snowShade, palette.haze, 0.3);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // 0. Cast pine shadows stretching across the snowbank away from lightX
  ctx.fillStyle = rgba(snowShade, 0.40);
  ctx.beginPath();
  for (const p of PINES) {
    const shDir = lightX >= p.x ? -1 : 1;
    const len = p.w * 0.72;
    ctx.moveTo(p.x + len, p.baseY + 4);
    ctx.ellipse(p.x + shDir * len * 0.45, p.baseY + 4, len * 0.68, 3.0, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // 1. Tapered bark trunks extending smoothly up through the crown + dark basal snow pocket
  const barkDark = shadeHex(pineDark, 0.45);
  const barkLit = mixHex(barkDark, '#7C624A', 0.38);
  for (const p of PINES) {
    const topX = p.x + p.lean;
    const topY = p.baseY - p.h * 0.86;
    const bw = Math.max(2.6, p.w * 0.085);
    ctx.fillStyle = barkDark;
    ctx.beginPath();
    ctx.moveTo(p.x - bw, p.baseY + 5);
    ctx.quadraticCurveTo(p.x + p.lean * 0.3 - bw * 0.6, p.baseY - p.h * 0.4, topX - 0.6, topY);
    ctx.lineTo(topX + 0.6, topY);
    ctx.quadraticCurveTo(p.x + p.lean * 0.3 + bw * 0.6, p.baseY - p.h * 0.4, p.x + bw, p.baseY + 5);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit trunk edge
    const litSign = lightX >= p.x ? 1 : -1;
    ctx.strokeStyle = rgba(barkLit, 0.55);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(p.x + litSign * bw * 0.55, p.baseY + 4);
    ctx.lineTo(topX + litSign * 0.4, p.baseY - p.h * 0.36);
    ctx.stroke();
  }

  // Bare winter birch trees with tapered pale bark, dark lenticel notches & forked twigs
  const birchBark = landLayerColor(palette.isNight ? '#8299B8' : '#E2ECF5', palette.haze, palette.light, 0.74);
  const birchTwig = landLayerColor(palette.isNight ? '#607898' : '#7B8FA8', palette.haze, palette.light, 0.74);
  for (const [bx, by, bh, bLean] of [[194, 240, 48, 5], [666, 238, 54, -6]]) {
    ctx.fillStyle = birchBark;
    ctx.beginPath();
    ctx.moveTo(bx - 2.4, by + 2);
    ctx.quadraticCurveTo(bx + bLean * 0.5 - 1.4, by - bh * 0.5, bx + bLean - 0.5, by - bh);
    ctx.lineTo(bx + bLean + 0.6, by - bh);
    ctx.quadraticCurveTo(bx + bLean * 0.5 + 1.4, by - bh * 0.5, bx + 2.4, by + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = birchTwig;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [f, dx, dy] of [[0.42, -9, -12], [0.58, 10, -14], [0.74, -8, -11], [0.85, 7, -9]]) {
      const sx = bx + bLean * f;
      const sy = by - bh * f;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + dx * 0.5, sy + dy * 0.4, sx + dx, sy + dy);
      ctx.moveTo(sx + dx * 0.55, sy + dy * 0.5);
      ctx.lineTo(sx + dx * 0.85, sy + dy * 1.15);
    }
    ctx.stroke();
  }

  // 2. Branch-by-branch tiered conifer bough fans (scalloped needle clusters, NO uniform triangle cones)
  for (const p of PINES) {
    const tiers = p.tiers || 4;
    const litSign = lightX >= p.x ? 1 : -1;

    // 2a. Internal dark woody boughs splitting outward from trunk
    ctx.strokeStyle = barkDark;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let t = 0; t < tiers - 1; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f;
      const cy = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21)) - 2;
      const halfW = p.w * (0.56 - f * 0.34);
      ctx.moveTo(cx, cy - 4);
      ctx.quadraticCurveTo(cx - halfW * 0.4, cy - 1, cx - halfW * b.lMult * 0.72, cy + 3 + b.droop * 0.5);
      ctx.moveTo(cx, cy - 4);
      ctx.quadraticCurveTo(cx + halfW * 0.4, cy - 1, cx + halfW * b.rMult * 0.72, cy + 3 + b.droop * 0.5);
    }
    ctx.stroke();

    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f + b.shiftX;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const lw = halfW * b.lMult;
      const rw = halfW * b.rMult;
      const midY = (tierTopY + tierBaseY) * 0.55;

      // Scalloped dark underside bough fan (left sub-fan, center tuft, right sub-fan)
      ctx.fillStyle = pineDark;
      ctx.beginPath();
      ctx.moveTo(cx, tierTopY);
      ctx.quadraticCurveTo(cx - lw * 0.52, midY - 2, cx - lw, tierBaseY + 2 + b.droop);
      ctx.quadraticCurveTo(cx - lw * 0.65, tierBaseY + 4, cx - lw * 0.36, tierBaseY + 1);
      ctx.quadraticCurveTo(cx - lw * 0.15, tierBaseY + 5, cx, tierBaseY + 2);
      ctx.quadraticCurveTo(cx + rw * 0.18, tierBaseY + 5, cx + rw * 0.42, tierBaseY + 1);
      ctx.quadraticCurveTo(cx + rw * 0.68, tierBaseY + 4, cx + rw, tierBaseY + 2 + b.droop * 0.7);
      ctx.quadraticCurveTo(cx + rw * 0.52, midY - 2, cx, tierTopY);
      ctx.closePath();
      ctx.fill();

      // Mid-tone needle clusters
      ctx.fillStyle = pineMid;
      ctx.beginPath();
      ctx.moveTo(cx, tierTopY);
      ctx.quadraticCurveTo(cx - lw * 0.45, midY - 2, cx - lw * 0.72, midY + 3);
      ctx.quadraticCurveTo(cx, midY + 6, cx + rw * 0.72, midY + 3);
      ctx.quadraticCurveTo(cx + rw * 0.45, midY - 2, cx, tierTopY);
      ctx.closePath();
      ctx.fill();

      // Lit-side needle cluster catching directional light
      const edgeX = cx + litSign * (litSign > 0 ? rw : lw) * 0.68;
      ctx.fillStyle = rgba(pineLit, 0.62);
      ctx.beginPath();
      ctx.moveTo(cx, tierTopY);
      ctx.quadraticCurveTo((cx + edgeX) * 0.5, midY - 2, edgeX, midY + 2);
      ctx.quadraticCurveTo(cx + litSign * halfW * 0.2, midY + 4, cx, midY + 2);
      ctx.closePath();
      ctx.fill();

      // Asymmetric drifted snow pillow resting on upper boughs with cool blue shade underside
      const dH = tierBaseY - tierTopY;
      ctx.fillStyle = rgba(snowShade, 0.40);
      ctx.beginPath();
      ctx.ellipse(cx, tierTopY + dH * 0.52, halfW * 0.54, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(snowCol, palette.isNight ? 0.74 : 0.94);
      ctx.beginPath();
      ctx.moveTo(cx, tierTopY - 0.5);
      ctx.quadraticCurveTo(cx - lw * 0.48, tierTopY + dH * 0.30, cx - lw * 0.76 * b.snowLoad, tierTopY + dH * 0.54 + b.droop * 0.3);
      ctx.quadraticCurveTo(cx - lw * 0.32, tierTopY + dH * 0.38, cx, tierTopY + dH * 0.48);
      ctx.quadraticCurveTo(cx + rw * 0.32, tierTopY + dH * 0.38, cx + rw * 0.74 * b.snowLoad, tierTopY + dH * 0.52 + b.droop * 0.2);
      ctx.quadraticCurveTo(cx + rw * 0.48, tierTopY + dH * 0.28, cx, tierTopY - 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWindDrift(ctx, x, baseY, w, h, crestFrac, lightOnLeft, snowLit, snowShade, alphaLit = 0.92, alphaShade = 0.48) {
  const cx = x + w * (lightOnLeft ? crestFrac : 1 - crestFrac);
  const topY = baseY - h;
  ctx.save();
  // Soft cool lee shadow under drift tail
  ctx.fillStyle = rgba(snowShade, alphaShade * 0.65);
  ctx.beginPath();
  ctx.moveTo(x, baseY + 1.5);
  ctx.quadraticCurveTo(cx, topY + h * 0.45, x + w + (lightOnLeft ? 4 : -4), baseY + 1.5);
  ctx.closePath();
  ctx.fill();

  // Main wind-sculpted drift body
  const dg = ctx.createLinearGradient(lightOnLeft ? x : x + w, topY, lightOnLeft ? x + w : x, baseY + 1);
  dg.addColorStop(0, rgba(snowLit, alphaLit));
  dg.addColorStop(0.55, rgba(mixHex(snowLit, snowShade, 0.35), alphaLit * 0.92));
  dg.addColorStop(1, rgba(snowShade, alphaShade));
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(x, baseY + 1);
  ctx.bezierCurveTo(x + w * 0.14, topY + h * 0.18, cx - w * 0.10, topY, cx, topY);
  ctx.bezierCurveTo(cx + w * 0.24, topY + h * 0.15, x + w * 0.84, baseY - h * 0.15, x + w, baseY + 1);
  ctx.closePath();
  ctx.fill();

  // Crisp bright wind-carved crest highlight facing light
  ctx.strokeStyle = rgba(snowLit, Math.min(0.95, alphaLit * 0.95));
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, baseY - h * 0.25);
  ctx.quadraticCurveTo(cx - w * 0.06, topY + 0.3, cx + w * 0.16, topY + h * 0.22);
  ctx.stroke();
  ctx.restore();
}

function drawNearSnowbanks(ctx, palette, weatherId, aurLevel = 0) {
  let snowTop = landLayerColor(palette.isNight ? '#C8DCF2' : '#EFF6FD', palette.haze, palette.light, 0.86);
  let snowShade = landLayerColor(palette.isNight ? '#6E8FB8' : '#A9C2DD', palette.haze, palette.light, 0.86);
  if (aurLevel > 0.1) {
    snowTop = mixHex(snowTop, '#7EFFD4', aurLevel * 0.12);
  }
  if (weatherId === 'fog') {
    snowTop = mixHex(snowTop, palette.haze, 0.22);
    snowShade = mixHex(snowShade, palette.haze, 0.22);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // Distant frozen valley river winding softly through the mountain pass
  const riverGrad = ctx.createLinearGradient(0, 224, 0, 252);
  riverGrad.addColorStop(0, rgba(palette.isNight ? '#365076' : '#8BA9CA', 0.72));
  riverGrad.addColorStop(1, rgba(palette.isNight ? '#213452' : '#6485AC', 0.85));
  ctx.fillStyle = riverGrad;
  ctx.beginPath();
  ctx.moveTo(415, 226);
  ctx.lineTo(520, 226);
  ctx.quadraticCurveTo(585, 238, 665, 252);
  ctx.lineTo(295, 252);
  ctx.quadraticCurveTo(360, 238, 415, 226);
  ctx.closePath();
  ctx.fill();

  // Rolling snowbanks framing both shores down to shoreEdgeY(x)
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 10) {
    ctx.lineTo(x, bankY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 232, 0, WY + 2);
  g.addColorStop(0, snowTop);
  g.addColorStop(1, snowShade);
  ctx.fillStyle = g;
  ctx.fill();

  // Sweeping wind-carved snowdrifts (sastrugi) on the bank slopes
  for (const d of SNOW_DRIFTS) {
    if (d.onIce) continue;
    drawWindDrift(ctx, d.x, ICE_TOP - 1, d.w, d.h, d.crestFrac, lightX < d.x + d.w * 0.5, snowTop, snowShade, palette.isNight ? 0.65 : 0.88, 0.42);
  }

  // Seeded crystalline snow sparkles catching sun/moon/aurora
  ctx.fillStyle = rgba('#FFFFFF', palette.isNight ? 0.52 : 0.82);
  ctx.beginPath();
  for (const sp of SNOW_SPARKLES) {
    if (sp.y < bankY(sp.x) + 2 || sp.y > shoreEdgeY(sp.x)) continue;
    ctx.rect(sp.x - sp.r * 0.5, sp.y - sp.r * 0.5, sp.r, sp.r);
  }
  ctx.fill();

  drawRimCurve(ctx, bankY, palette);
}

function paintFrostlightUnderwaterStatic(ctx, palette) {
  // Under-ice crystal clusters are drawn right on the organic underside of the ice slab (drawIceSlab)
  // so no detached triangles float below ICE_BOTTOM.

  const pebTones = [
    mulLight('#4F667E', 0.45 + 0.55 * palette.light),
    mulLight('#6D869E', 0.45 + 0.55 * palette.light),
    mulLight('#8DA6BC', 0.45 + 0.55 * palette.light),
  ];
  for (let b = 0; b < 3; b++) {
    ctx.fillStyle = pebTones[b];
    ctx.beginPath();
    for (const pb of FROST_PEBBLES) {
      if (pb.tone !== b) continue;
      const py = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, pb.x), FROSTLIGHT_WATER) + 3;
      ctx.moveTo(pb.x + pb.rx, py);
      ctx.ellipse(pb.x, py, pb.rx, pb.ry, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  const lightX = palette.celestial?.lightX ?? 480;
  const rockShade = mulLight('#435A70', 0.48 + 0.52 * palette.light);
  const rockMain = mulLight('#6F899E', 0.48 + 0.52 * palette.light);
  const rockHi = mulLight('#AFC5D8', 0.48 + 0.52 * palette.light);
  for (const r of PALE_ROCKS) {
    const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, r.x), FROSTLIGHT_WATER) + (r.embedded ? 2 : 1);
    const shDir = lightX >= r.x ? -1 : 1;

    // Soft underwater silt cast shadow away from lightX
    ctx.fillStyle = rgba('#081220', 0.38);
    ctx.beginPath();
    ctx.ellipse(r.x + shDir * r.rx * 0.35, fy + 1.5, r.rx * 1.12, r.ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    const rg = ctx.createLinearGradient(r.x - shDir * r.rx * 0.4, fy - r.ry, r.x + shDir * r.rx * 0.5, fy + 2);
    rg.addColorStop(0, rockHi);
    rg.addColorStop(0.55, rockMain);
    rg.addColorStop(1, rockShade);

    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(r.x - r.rx, fy + 1);
    ctx.quadraticCurveTo(r.x - r.rx * (0.7 + r.skew), fy - r.ry * 0.95, r.x + r.rx * r.flatTop, fy - r.ry);
    ctx.quadraticCurveTo(r.x + r.rx * (0.75 - r.skew), fy - r.ry * 0.85, r.x + r.rx, fy + 1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba('#121E2C', 0.48);
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.strokeStyle = rgba(rockHi, 0.52);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(r.x - r.rx * 0.72, fy - r.ry * 0.42);
    ctx.quadraticCurveTo(r.x - r.rx * 0.15, fy - r.ry * 0.96, r.x + r.rx * 0.35, fy - r.ry * 0.78);
    ctx.stroke();
  }
}

function drawUnderwater(ctx, palette, _weatherId, aurLevel, animTime) {
  // Sparse dark underwater weeds (#2F4F4A, batched single stroke)
  const weedCol = mulLight('#2F4F4A', 0.5 + 0.5 * palette.light);
  ctx.strokeStyle = rgba(weedCol, 0.85);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const w of UNDER_WEEDS) {
    const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, w.x), FROSTLIGHT_WATER);
    for (const b of w.items) {
      const swayX = Math.sin(animTime * 1.1 + b.phase) * 4;
      ctx.moveTo(w.x + b.dx, fy + 2);
      ctx.quadraticCurveTo(w.x + b.dx + swayX * 0.6, fy - b.h * 0.55, w.x + b.dx + swayX, fy - b.h);
    }
  }
  ctx.stroke();

  // 5. Night bioluminescent plankton (30 pulsing #7FF6FF dots, batched fill)
  if (palette.isNight || aurLevel > 0.1) {
    ctx.save();
    ctx.fillStyle = '#7FF6FF';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (const p of PLANKTON) {
      const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, p.x), FROSTLIGHT_WATER);
      if (p.y > fy - 8) continue;
      const rPulse = p.r * (0.75 + 0.35 * Math.sin(animTime * p.speed + p.phase));
      ctx.rect(p.x - rPulse, p.y - rPulse, rPulse * 2, rPulse * 2);
    }
    ctx.fill();
    ctx.restore();
  }
}

function drawIceSlab(ctx, palette, weatherId = 'clear', aurLevel = 0) {
  const lightX = palette.celestial?.lightX ?? 480;
  const skyTint = palette.horizon || '#7AB2E0';
  const rimCol = palette.rim || '#E6F4FD';
  const cTop = mixHex(palette.isNight ? '#8AB0D8' : '#E7F5FE', skyTint, 0.22);
  const cMid = mixHex(palette.isNight ? '#4C76A4' : '#B7D9F2', palette.water.surface, 0.24);
  const cBot = mixHex(palette.isNight ? '#214068' : '#75AAD1', palette.water.surface, 0.42);
  const snowLit = landLayerColor(palette.isNight ? '#C8DCF2' : '#F4F9FE', palette.haze, palette.light, 0.88);
  const snowShade = landLayerColor(palette.isNight ? '#6E8FB8' : '#A4BEDB', palette.haze, palette.light, 0.88);
  const crackDark = palette.isNight ? '#1D395C' : '#3C6A92';
  const crackLit = mixHex(palette.isNight ? '#B8DCFA' : '#F4FBFF', rimCol, 0.35);

  // 0. Perspective top frozen-lake surface plane between shoreEdgeY(x) and iceTopY(x) (y ~ 255..267)
  const traceTopPlane = () => {
    ctx.beginPath();
    ctx.moveTo(160, shoreEdgeY(160));
    for (let x = 168; x <= STAGE_WIDTH; x += 8) {
      ctx.lineTo(x, shoreEdgeY(x));
    }
    for (let x = STAGE_WIDTH; x >= 160; x -= 8) {
      ctx.lineTo(x, iceTopY(x) + 1.5);
    }
    ctx.closePath();
  };

  const surfPlaneG = ctx.createLinearGradient(0, 254, 0, ICE_TOP + 2);
  surfPlaneG.addColorStop(0, mixHex(snowShade, cTop, 0.38));
  surfPlaneG.addColorStop(0.45, mixHex(cTop, snowLit, 0.35));
  surfPlaneG.addColorStop(1, cTop);
  traceTopPlane();
  ctx.fillStyle = surfPlaneG;
  ctx.fill();

  ctx.save();
  traceTopPlane();
  ctx.clip();

  // Refrozen clear "black ice" patches on the top frozen lake surface (irregular angled panes, NOT oval eggs!)
  for (const p of REFROZEN_PATCHES) {
    const py = ICE_TOP + p.yOff;
    const pg = ctx.createLinearGradient(p.x - p.w * 0.5, py - 5, p.x + p.w * 0.5, py + 4);
    pg.addColorStop(0, rgba(palette.water.deep, 0));
    pg.addColorStop(0.22, rgba(palette.water.surface, palette.isNight ? 0.42 : 0.32));
    pg.addColorStop(0.55, rgba(palette.water.deep, palette.isNight ? 0.50 : 0.36));
    pg.addColorStop(0.85, rgba(palette.water.surface, palette.isNight ? 0.34 : 0.24));
    pg.addColorStop(1, rgba(palette.water.deep, 0));
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(p.x - p.w * 0.52, py + 3);
    ctx.lineTo(p.x - p.w * 0.28, py - 4);
    ctx.lineTo(p.x + p.w * 0.34, py - 3.5);
    ctx.lineTo(p.x + p.w * 0.54, py + 2.5);
    ctx.lineTo(p.x + p.w * 0.12, py + 4.8);
    ctx.closePath();
    ctx.fill();

    // Grazing sky/aurora reflection streak on glassy refrozen surface
    const gloss = ctx.createLinearGradient(p.x - p.w * 0.42, 0, p.x + p.w * 0.42, 0);
    gloss.addColorStop(0, rgba(skyTint, 0));
    gloss.addColorStop(0.5, rgba(aurLevel > 0.15 ? '#8AFFD8' : rimCol, palette.isNight ? 0.26 : 0.38));
    gloss.addColorStop(1, rgba(skyTint, 0));
    ctx.fillStyle = gloss;
    ctx.fillRect(p.x - p.w * 0.42, py - 1.5, p.w * 0.84, 2.4);
  }

  // Grazing celestial light sheen across the frozen lake top plane
  const topSheen = ctx.createRadialGradient(lightX, 260, 12, lightX, 260, 290);
  topSheen.addColorStop(0, rgba(aurLevel > 0.15 ? '#7DFFD8' : rimCol, palette.isNight ? 0.20 : 0.34));
  topSheen.addColorStop(1, rgba(rimCol, 0));
  ctx.fillStyle = topSheen;
  ctx.fillRect(160, 253, STAGE_WIDTH - 160, 16);

  // Snow-bank shore shadow softly meeting the back edge of the ice plane
  ctx.strokeStyle = rgba(snowShade, 0.55);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 160; x <= STAGE_WIDTH; x += 10) {
    const sy = shoreEdgeY(x);
    if (x === 160) ctx.moveTo(x, sy);
    else ctx.lineTo(x, sy);
  }
  ctx.stroke();
  ctx.restore();

  // 1. Continuous organic vertical ice cross-section (iceTopY -> iceBotY)
  const traceIceSlab = () => {
    ctx.beginPath();
    ctx.moveTo(0, iceTopY(0));
    for (let x = 8; x <= STAGE_WIDTH; x += 8) {
      ctx.lineTo(x, iceTopY(x));
    }
    for (let x = STAGE_WIDTH; x >= 0; x -= 8) {
      ctx.lineTo(x, iceBotY(x));
    }
    ctx.closePath();
  };

  const slabGrad = ctx.createLinearGradient(0, ICE_TOP - 1, 0, ICE_BOTTOM + 6);
  slabGrad.addColorStop(0, cTop);
  slabGrad.addColorStop(0.24, mixHex(cTop, cMid, 0.55));
  slabGrad.addColorStop(0.62, cMid);
  slabGrad.addColorStop(1, cBot);
  traceIceSlab();
  ctx.fillStyle = slabGrad;
  ctx.fill();

  // 2. Internal frozen-lake material clipped strictly inside the vertical ice cross-section
  ctx.save();
  traceIceSlab();
  ctx.clip();

  // Subtle translucent deeper-water show-through beneath refrozen zones (vertical bands, no circular blobs!)
  for (const p of REFROZEN_PATCHES) {
    const pg = ctx.createLinearGradient(p.x - p.w * 0.45, 0, p.x + p.w * 0.45, 0);
    pg.addColorStop(0, rgba(palette.water.deep, 0));
    pg.addColorStop(0.5, rgba(palette.water.deep, palette.isNight ? 0.34 : 0.24));
    pg.addColorStop(1, rgba(palette.water.deep, 0));
    ctx.fillStyle = pg;
    ctx.fillRect(p.x - p.w * 0.45, ICE_TOP, p.w * 0.9, 32);
  }

  // Cold subsurface light scattering from celestial lightX + aurora emerald scatter + cabin hearth glow
  const scatterAlpha = weatherId === 'storm' ? 0.12 : palette.isNight ? 0.22 : 0.30;
  const scatterG = ctx.createRadialGradient(lightX, ICE_TOP + 6, 12, lightX, ICE_TOP + 12, 260);
  scatterG.addColorStop(0, rgba(aurLevel > 0.15 ? '#7DFFD8' : rimCol, scatterAlpha));
  scatterG.addColorStop(0.45, rgba(palette.isNight ? '#5EB2E8' : '#CBEBFF', scatterAlpha * 0.48));
  scatterG.addColorStop(1, rgba('#8CD0F5', 0));
  ctx.fillStyle = scatterG;
  ctx.fillRect(0, ICE_TOP - 4, STAGE_WIDTH, 42);

  if (palette.isNight) {
    const hearthG = ctx.createRadialGradient(78, ICE_TOP + 4, 2, 78, ICE_TOP + 8, 56);
    hearthG.addColorStop(0, 'rgba(255, 198, 108, 0.24)');
    hearthG.addColorStop(1, 'rgba(255, 198, 108, 0)');
    ctx.fillStyle = hearthG;
    ctx.fillRect(16, ICE_TOP - 2, 124, 34);
  }

  // Subtle internal crystalline refraction planes
  for (const f of ICE_FACETS) {
    ctx.fillStyle = f.bright ? rgba(crackLit, f.alpha) : rgba(crackDark, f.alpha * 0.85);
    ctx.beginPath();
    ctx.moveTo(f.x, ICE_TOP);
    ctx.lineTo(f.x + f.w, ICE_TOP);
    ctx.lineTo(f.x + f.w + f.skew, ICE_BOTTOM + 4);
    ctx.lineTo(f.x + f.skew, ICE_BOTTOM + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Multi-depth horizontal frozen strata shimmer inside the slab
  ctx.strokeStyle = rgba('#E6F6FF', palette.isNight ? 0.12 : 0.24);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  for (const dy of [7, 15]) {
    for (let x = 0; x <= STAGE_WIDTH; x += 24) {
      const y = ICE_TOP + dy + Math.sin(0.025 * x + dy) * 1.3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();

  // Trapped methane/air bubble columns (flattened silvery discs stacked by freeze depth)
  for (const col of ICE_BUBBLE_COLS) {
    for (const b of col.bubbles) {
      ctx.fillStyle = rgba('#EAF7FF', palette.isNight ? b.bright * 0.68 : b.bright);
      ctx.beginPath();
      ctx.ellipse(col.x + b.dx, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pinprick suspended micro-bubbles
  ctx.fillStyle = rgba('#F4FBFF', palette.isNight ? 0.36 : 0.56);
  ctx.beginPath();
  for (const mb of ICE_MICRO_BUBBLES) {
    ctx.moveTo(mb.x + mb.r, mb.y);
    ctx.arc(mb.x, mb.y, mb.r, 0, Math.PI * 2);
  }
  ctx.fill();

  // Internal branching stress fractures (paired dark fissure + bright crystalline refraction edge)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const c of ICE_FRACTURES) {
    ctx.strokeStyle = rgba(crackDark, 0.52);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(c.x0, c.y0);
    ctx.lineTo(c.xm, c.ym);
    ctx.lineTo(c.x1, c.y1);
    if (c.hasFork) {
      ctx.moveTo(c.xm, c.ym);
      ctx.lineTo(c.fx, c.fy);
    }
    ctx.stroke();

    ctx.strokeStyle = rgba(crackLit, 0.48);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(c.x0 + 1.1, c.y0);
    ctx.lineTo(c.xm + 1.1, c.ym);
    ctx.lineTo(c.x1 + 1.1, c.y1);
    ctx.stroke();
  }

  // Translucent cyan lower shelf band + darker underside AO edge
  const botGlow = ctx.createLinearGradient(0, ICE_BOTTOM - 8, 0, ICE_BOTTOM + 6);
  botGlow.addColorStop(0, 'rgba(135, 200, 238, 0)');
  botGlow.addColorStop(0.65, rgba(palette.isNight ? '#5C98C8' : '#A6DCF7', 0.42));
  botGlow.addColorStop(1, rgba(palette.isNight ? '#2B5680' : '#74B2D8', 0.72));
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, ICE_BOTTOM - 8, STAGE_WIDTH, 16);

  ctx.restore(); // end ice slab clip

  // 3. Subtle stepped crystal ledges hugging the organic underside (no sharp picket-fence spikes)
  const cryLit = palette.isNight ? '#7AA8D6' : '#BFE4FA';
  const cryShade = palette.isNight ? '#2D527A' : '#6A9FC8';
  for (const cl of UNDER_ICE_SHELVES) {
    for (const t of cl.ledges) {
      const tx = cl.cx + t.dx;
      const baseY = iceBotY(tx) - 1.2;
      const tipX = tx + t.skew;
      const tipY = baseY + t.len;
      const litLeft = lightX <= tx;
      ctx.fillStyle = rgba(litLeft ? cryLit : cryShade, 0.56);
      ctx.beginPath();
      ctx.moveTo(tx - t.w * 0.5, baseY);
      ctx.lineTo(tx, baseY);
      ctx.lineTo(tipX + t.w * 0.1, tipY);
      ctx.lineTo(tx - t.w * 0.25, tipY * 0.6 + baseY * 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgba(litLeft ? cryShade : cryLit, 0.50);
      ctx.beginPath();
      ctx.moveTo(tx, baseY);
      ctx.lineTo(tx + t.w * 0.5, baseY);
      ctx.lineTo(tx + t.w * 0.25, tipY * 0.6 + baseY * 0.4);
      ctx.lineTo(tipX + t.w * 0.1, tipY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 4. Organic bright snow-to-ice bevel ridge along top edge (skipped cleanly inside holes)
  ctx.strokeStyle = rgba(crackLit, palette.isNight ? 0.46 : 0.72);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  let penDown = false;
  for (let x = 0; x <= STAGE_WIDTH; x += 6) {
    const inHole = HOLES.some((h) => Math.abs(x - h.x) < h.widthPx * 0.5);
    if (inHole) {
      penDown = false;
      continue;
    }
    const y = iceTopY(x) + 0.4;
    if (!penDown) {
      ctx.moveTo(x, y);
      penDown = true;
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();

  // 5. Buckled pressure ridges on the frozen surface plane
  for (const pr of PRESSURE_RIDGES) {
    const baseY = iceTopY(pr.x) - 1.5;
    const lightOnLeft = lightX <= pr.x;
    const shDir = lightOnLeft ? 1 : -1;

    ctx.fillStyle = rgba(crackDark, 0.24);
    ctx.beginPath();
    ctx.ellipse(pr.x + shDir * 4, baseY + 1.2, 20, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const pl of pr.plates) {
      const px = pr.x + pl.dx;
      const py = iceTopY(px) - 1.0;
      const apexX = px + pl.tilt * pl.w;
      const apexY = py - pl.h;

      ctx.fillStyle = rgba(lightOnLeft ? snowLit : cMid, 0.90);
      ctx.beginPath();
      ctx.moveTo(px - pl.w * 0.55, py);
      ctx.lineTo(apexX, apexY);
      ctx.lineTo(px + pl.w * 0.08, py + 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgba(lightOnLeft ? cBot : snowLit, 0.88);
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(px + pl.w * 0.55, py);
      ctx.lineTo(px + pl.w * 0.08, py + 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rgba(crackLit, 0.68);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(px - pl.w * 0.55, py);
      ctx.lineTo(apexX, apexY);
      ctx.lineTo(px + pl.w * 0.55, py);
      ctx.stroke();
    }

    drawWindDrift(ctx, pr.x + shDir * 4 - pr.snowW * 0.4, baseY + 0.8, pr.snowW, 3.2, 0.34, lightOnLeft, snowLit, snowShade, palette.isNight ? 0.62 : 0.90, 0.45);
  }

  // 6. Wind-sculpted snowdrifts on the frozen lake surface plane
  for (const d of SNOW_DRIFTS) {
    if (!d.onIce) continue;
    drawWindDrift(ctx, d.x, iceTopY(d.x + d.w * 0.5) - 1.8, d.w, d.h, d.crestFrac, lightX < d.x + d.w * 0.5, snowLit, snowShade, palette.isNight ? 0.56 : 0.86, 0.40);
  }

  // 7. Three uniquely broken fishing holes (true cross-section cutouts: jagged back rim, uneven vertical ice walls, continuous dark water column, radial cracks & shards)
  for (const bh of BROKEN_HOLES) {
    const { h, hi, backY, rxBack, backRimPts, leftWallPts, rightWallPts, radialCracks, shards } = bh;
    const shDir = lightX >= h.x ? -1 : 1;
    const lightOnLeft = lightX <= h.x;
    const midY = (backY + ICE_TOP) * 0.5;

    // 7a. Wet melt sheen collar on the ice surface behind and beside the broken opening
    const wetCol = palette.isNight ? '#19365B' : '#4E7EA8';
    ctx.fillStyle = rgba(wetCol, 0.34);
    ctx.beginPath();
    ctx.ellipse(h.x + (hi - 1) * 1.5, midY + 1.0, rxBack * 1.38, (ICE_TOP - backY) * 1.15, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();

    // 7b. Continuous dark cold water filling from the jagged back rim straight down through the ice slab into uwTop
    const holeBotY = ICE_BOTTOM + 7;
    const holeWaterG = ctx.createLinearGradient(0, backY, 0, holeBotY);
    holeWaterG.addColorStop(0, palette.isNight ? '#061529' : '#0D2A4A');
    holeWaterG.addColorStop(0.24, shadeHex(palette.water.surface, 0.46));
    holeWaterG.addColorStop(0.58, shadeHex(palette.water.surface, 0.20));
    holeWaterG.addColorStop(0.84, palette.water.surface);
    holeWaterG.addColorStop(1, rgba(palette.water.surface, 0));

    ctx.fillStyle = holeWaterG;
    ctx.beginPath();
    ctx.moveTo(backRimPts[0].x, backRimPts[0].y);
    for (let i = 1; i < backRimPts.length; i++) {
      ctx.lineTo(backRimPts[i].x, backRimPts[i].y);
    }
    for (let s = 1; s < rightWallPts.length; s++) {
      ctx.lineTo(rightWallPts[s].innerX, rightWallPts[s].y);
    }
    ctx.lineTo(rightWallPts[rightWallPts.length - 1].innerX, holeBotY);
    ctx.lineTo(leftWallPts[leftWallPts.length - 1].innerX, holeBotY);
    for (let s = leftWallPts.length - 1; s >= 1; s--) {
      ctx.lineTo(leftWallPts[s].innerX, leftWallPts[s].y);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle sky/aurora reflection meniscus hugging the back edge of the broken water opening
    const holeRefCol = aurLevel > 0.15 ? '#6FFFD0' : skyTint;
    ctx.strokeStyle = rgba(holeRefCol, palette.isNight ? 0.24 : 0.34);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(h.x - rxBack * 0.55, backY + 2.4);
    ctx.lineTo(h.x + rxBack * 0.45, backY + 2.4);
    ctx.moveTo(h.x - rxBack * 0.35, ICE_TOP + 0.5);
    ctx.lineTo(h.x + rxBack * 0.52, ICE_TOP + 0.5);
    ctx.stroke();

    // 7c. Uneven fractured cross-section walls flanking the open water channel
    const litWallTop = palette.isNight ? '#82ADD8' : '#E2F3FD';
    const litWallBot = palette.isNight ? '#3C6694' : '#8FC0E3';
    const shWallTop = palette.isNight ? '#446A94' : '#9CC4E2';
    const shWallBot = palette.isNight ? '#1E395B' : '#588BB4';

    for (const [wallPts, isLitWall] of [[leftWallPts, !lightOnLeft], [rightWallPts, lightOnLeft]]) {
      const wg = ctx.createLinearGradient(0, ICE_TOP, 0, ICE_BOTTOM);
      wg.addColorStop(0, isLitWall ? litWallTop : shWallTop);
      wg.addColorStop(1, isLitWall ? litWallBot : shWallBot);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wallPts[0].outerX, wallPts[0].y);
      for (let s = 1; s < wallPts.length; s++) ctx.lineTo(wallPts[s].outerX, wallPts[s].y);
      for (let s = wallPts.length - 1; s >= 0; s--) ctx.lineTo(wallPts[s].innerX, wallPts[s].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rgba(isLitWall ? crackLit : crackDark, isLitWall ? 0.80 : 0.52);
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(wallPts[0].innerX, wallPts[0].y);
      for (let s = 1; s < wallPts.length; s++) ctx.lineTo(wallPts[s].innerX, wallPts[s].y);
      ctx.stroke();
    }

    // 7d. Jagged broken back-rim ice ledge & subtle inner thickness shadow (NO front saucer ring!)
    ctx.strokeStyle = rgba(cMid, 0.78);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(backRimPts[0].x, backRimPts[0].y + 1.0);
    for (let i = 1; i < backRimPts.length; i++) {
      ctx.lineTo(backRimPts[i].x, backRimPts[i].y + 1.0);
    }
    ctx.stroke();

    ctx.strokeStyle = rgba(crackLit, 0.78);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(backRimPts[0].x, backRimPts[0].y);
    for (let i = 1; i < backRimPts.length; i++) {
      ctx.lineTo(backRimPts[i].x, backRimPts[i].y);
    }
    ctx.stroke();

    // 7e. Short radial fractures radiating onto the ice plane & down into the fractured wall
    for (const rc of radialCracks) {
      ctx.strokeStyle = rgba(crackDark, 0.52);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(rc.startX, rc.startY);
      ctx.lineTo(rc.mx, rc.my);
      ctx.lineTo(rc.ex, rc.ey);
      ctx.stroke();

      ctx.strokeStyle = rgba(crackLit, 0.42);
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(rc.startX + 0.7, rc.startY + 0.5);
      ctx.lineTo(rc.mx + 0.7, rc.my + 0.5);
      ctx.stroke();
    }

    // 7f. Asymmetric shaved snow/slush pile & small broken ice shards around rim
    const slushX = h.x + shDir * (rxBack * 1.18);
    drawWindDrift(ctx, slushX - 9, ICE_TOP - 0.6, 18, 2.5, 0.4, lightOnLeft, snowLit, snowShade, palette.isNight ? 0.62 : 0.88, 0.40);
    drawWindDrift(ctx, h.x - shDir * (rxBack * 1.22) - 5, ICE_TOP - 0.8, 11, 1.8, 0.45, lightOnLeft, snowLit, snowShade, palette.isNight ? 0.52 : 0.80, 0.36);

    for (const sh of shards) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillStyle = rgba(crackDark, 0.28);
      ctx.beginPath();
      ctx.ellipse(shDir * 1.0, 0.9, sh.w * 0.48, sh.h * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(crackLit, 0.84);
      ctx.strokeStyle = rgba(crackDark, 0.46);
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-sh.w * 0.5, 0.4);
      ctx.lineTo(-sh.w * 0.15, -sh.h);
      ctx.lineTo(sh.w * 0.45, -sh.h * 0.4);
      ctx.lineTo(sh.w * 0.5, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 8. Sparkling snow grains catching sun/moonlight on top crusts
  ctx.fillStyle = rgba('#FFFFFF', palette.isNight ? 0.60 : 0.86);
  ctx.beginPath();
  for (const sp of SNOW_SPARKLES) {
    if (HOLES.some((h) => Math.abs(sp.x - h.x) < h.widthPx * 0.55)) continue;
    ctx.rect(sp.x - sp.r * 0.5, sp.y - sp.r * 0.5, sp.r, sp.r);
  }
  ctx.fill();
  ctx.strokeStyle = rgba('#FFFFFF', palette.isNight ? 0.42 : 0.65);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const sp of SNOW_SPARKLES) {
    if (!sp.cross || HOLES.some((h) => Math.abs(sp.x - h.x) < h.widthPx * 0.55)) continue;
    ctx.moveTo(sp.x - 2.2, sp.y);
    ctx.lineTo(sp.x + 2.2, sp.y);
    ctx.moveTo(sp.x, sp.y - 2.2);
    ctx.lineTo(sp.x, sp.y + 2.2);
  }
  ctx.stroke();
}

let frostHutStaticCache = { key: '', canvas: null };

function paintStaticHutAndBucket(ctx, palette) {
  const cScale = 0.55 + 0.45 * palette.light;
  const wallCol = mulLight('#76513A', cScale);
  const wallLit = mulLight('#93684B', cScale);
  const wallShade = shadeHex(wallCol, 0.32);
  const roofCol = mulLight('#4A3226', cScale);
  const roofSnow = palette.isNight ? '#C0D6EE' : '#F3F8FD';
  const roofSnowShade = palette.isNight ? '#7696BE' : '#ACC4DE';
  const lightX = palette.celestial?.lightX ?? 480;
  const shDir = lightX >= 65 ? -1 : 1;

  // Grounded cool-blue cast shadow from cabin onto snow/ice
  ctx.fillStyle = rgba(palette.isNight ? '#162844' : '#6A88AE', 0.44);
  ctx.beginPath();
  ctx.ellipse(65 + shDir * 14, ICE_TOP + 1, 56, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone/iron chimney behind roof
  ctx.fillStyle = mulLight('#4B372D', cScale);
  ctx.strokeStyle = rgba('#181412', 0.65);
  ctx.lineWidth = 1;
  ctx.fillRect(82, 164, 12, 34);
  ctx.strokeRect(82, 164, 12, 34);
  ctx.fillStyle = roofSnow;
  ctx.fillRect(81, 162, 14, 3);

  // Horizontal round timber logs with cylindrical shading & notched end-grain rings
  ctx.fillStyle = wallCol;
  ctx.fillRect(20, 200, 90, 66);
  for (let py = 200; py < 264; py += 9) {
    const logG = ctx.createLinearGradient(0, py, 0, py + 9);
    logG.addColorStop(0, wallLit);
    logG.addColorStop(0.55, wallCol);
    logG.addColorStop(1, wallShade);
    ctx.fillStyle = logG;
    ctx.fillRect(20, py, 90, 9);

    // Corner log ends jutting slightly past left & right wall edges
    ctx.fillStyle = mulLight('#A47958', cScale);
    ctx.beginPath();
    ctx.arc(20, py + 4.5, 3.6, 0, Math.PI * 2);
    ctx.arc(110, py + 4.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba('#2A1B12', 0.65);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  // Deep roof eaves overhang shadow + right wall corner depth shadow
  const eavesSh = ctx.createLinearGradient(0, 200, 0, 214);
  eavesSh.addColorStop(0, rgba('#180E08', 0.52));
  eavesSh.addColorStop(1, rgba('#180E08', 0));
  ctx.fillStyle = eavesSh;
  ctx.fillRect(20, 200, 90, 14);

  ctx.fillStyle = rgba(wallShade, 0.58);
  ctx.fillRect(94, 200, 16, 66);

  // Plank timber door with iron hinges, snow sill, and brass latch
  ctx.fillStyle = mulLight('#4B3222', cScale);
  ctx.strokeStyle = rgba('#22150D', 0.78);
  ctx.lineWidth = 1.2;
  ctx.fillRect(29, 214, 24, 52);
  ctx.strokeRect(29, 214, 24, 52);
  ctx.strokeStyle = rgba('#22150D', 0.45);
  for (const dx of [35, 41, 47]) {
    ctx.beginPath();
    ctx.moveTo(dx, 215);
    ctx.lineTo(dx, 265);
    ctx.stroke();
  }
  ctx.fillStyle = '#332C28';
  ctx.fillRect(29, 225, 9, 2.2);
  ctx.fillRect(29, 250, 9, 2.2);
  ctx.fillStyle = mulLight('#D9AE4E', cScale);
  ctx.beginPath();
  ctx.arc(48, 242, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm glowing cabin window + golden snow spill at night
  const wx = 66;
  const wy = 216;
  const wg = ctx.createRadialGradient(wx + 11, wy + 10, 2, wx + 11, wy + 10, 16);
  wg.addColorStop(0, '#FFF5C4');
  wg.addColorStop(0.65, '#FFB852');
  wg.addColorStop(1, '#E07D26');
  ctx.fillStyle = wg;
  ctx.fillRect(wx, wy, 22, 20);
  ctx.strokeStyle = wallShade;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(wx, wy, 22, 20);
  ctx.beginPath();
  ctx.moveTo(wx + 11, wy);
  ctx.lineTo(wx + 11, wy + 20);
  ctx.moveTo(wx, wy + 10);
  ctx.lineTo(wx + 22, wy + 10);
  ctx.stroke();

  if (palette.isNight) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(wx + 11, wy + 10, 4, wx + 11, wy + 10, 78);
    g.addColorStop(0, 'rgba(255, 192, 98, 0.56)');
    g.addColorStop(0.45, 'rgba(255, 162, 68, 0.20)');
    g.addColorStop(1, 'rgba(255, 183, 94, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx + 11, wy + 10, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Warm golden glow spill resting on the snowbank & ice right below the window
    ctx.fillStyle = 'rgba(255, 194, 102, 0.30)';
    ctx.beginPath();
    ctx.ellipse(wx + 11, ICE_TOP, 32, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pitched roof + thick sculpted snow cap with shaded underside eaves + icicles
  ctx.fillStyle = roofCol;
  ctx.beginPath();
  ctx.moveTo(12, 203);
  ctx.lineTo(65, 171);
  ctx.lineTo(118, 203);
  ctx.closePath();
  ctx.fill();

  const roofG = ctx.createLinearGradient(0, 169, 0, 206);
  roofG.addColorStop(0, roofSnow);
  roofG.addColorStop(0.65, roofSnow);
  roofG.addColorStop(1, roofSnowShade);
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(11, 201);
  ctx.quadraticCurveTo(38, 184, 65, 169);
  ctx.quadraticCurveTo(92, 184, 119, 201);
  ctx.lineTo(112, 206);
  ctx.quadraticCurveTo(88, 191, 65, 179);
  ctx.quadraticCurveTo(42, 191, 18, 206);
  ctx.closePath();
  ctx.fill();

  // Eaves icicles along roof overhang
  ctx.fillStyle = rgba(roofSnow, 0.85);
  for (const [ix, ilen] of [[20, 6], [30, 4], [98, 5], [108, 7]]) {
    ctx.beginPath();
    ctx.moveTo(ix - 2, 204);
    ctx.lineTo(ix + 2, 204);
    ctx.lineTo(ix, 204 + ilen);
    ctx.closePath();
    ctx.fill();
  }

  // Banked snowdrift nestled against cabin foundation so log walls sit naturally in snow
  drawWindDrift(ctx, 11, ICE_TOP + 0.5, 42, 4.5, 0.65, false, roofSnow, roofSnowShade, palette.isNight ? 0.72 : 0.92, 0.45);
  drawWindDrift(ctx, 88, ICE_TOP + 0.5, 34, 4.2, 0.32, true, roofSnow, roofSnowShade, palette.isNight ? 0.68 : 0.90, 0.45);

  // 2. Upturned ribbed ice-fishing bucket for Wren at x 150 (seat top y 244, base on ice y 266)
  const bucketCol = mulLight('#556B88', cScale);
  const rimCol = mulLight('#9DB4D4', cScale);
  ctx.fillStyle = rgba(palette.isNight ? '#122238' : '#58789E', 0.42);
  ctx.beginPath();
  ctx.ellipse(150 + shDir * 5, ICE_TOP + 1, 18, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bucketCol;
  ctx.strokeStyle = rgba('#182433', 0.72);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(138, 244);
  ctx.lineTo(162, 244);
  ctx.lineTo(164.5, ICE_TOP);
  ctx.lineTo(135.5, ICE_TOP);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = shadeHex(bucketCol, 0.28);
  ctx.fillRect(154, 247, 8.5, ICE_TOP - 247);
  // Metal ribs & hanging wire bail handle
  ctx.strokeStyle = rgba(rimCol, 0.72);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(137, 253);
  ctx.lineTo(163, 253);
  ctx.moveTo(136.2, 259);
  ctx.lineTo(163.8, 259);
  ctx.stroke();

  ctx.fillStyle = rimCol;
  ctx.fillRect(135.5, 243, 29, 4.2);
  ctx.strokeRect(135.5, 243, 29, 4.2);
  ctx.strokeStyle = rimCol;
  ctx.beginPath();
  ctx.arc(150, 248, 12, 0.25, Math.PI - 0.25);
  ctx.stroke();
}

function drawForegroundHutAndBucket(ctx, palette, animTime) {
  const lxBucket = Math.round((palette.celestial?.lightX ?? 480) / 160);
  const staticKey = `${Math.round(palette.light * 20)}|${palette.isNight}|${lxBucket}`;
  if (typeof document !== 'undefined') {
    if (frostHutStaticCache.key !== staticKey || !frostHutStaticCache.canvas) {
      const c = document.createElement('canvas');
      c.width = 210;
      c.height = 290;
      paintStaticHutAndBucket(c.getContext('2d'), palette);
      frostHutStaticCache = { key: staticKey, canvas: c };
    }
    ctx.drawImage(frostHutStaticCache.canvas, 0, 0);
  } else {
    paintStaticHutAndBucket(ctx, palette);
  }

  // Rising curling chimney smoke wisps (tapered ribbon puffs, no uniform circles)
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const prog = ((animTime * 0.20 + i * 0.165) % 1);
    const sx = 88 + Math.sin(prog * Math.PI * 2 + i * 1.1) * 7 + prog * 22;
    const sy = 158 - prog * 58;
    const rx = 3.2 + prog * 8.5;
    const ry = 2.0 + prog * 4.5;
    ctx.fillStyle = rgba('#DCE6F2', 0.24 * (1 - prog * 0.78));
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, -0.25 + prog * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Dispatcher called by world/scene-composer.js for every Frostlight Shelf pass (§3.9).
 */
export function drawFrostlightLandscape(pass, ctx, palette, weatherId = 'clear', aurLevel = 0, animTime = 12) {
  if (pass === 'far') drawFar(ctx, palette, weatherId, aurLevel);
  else if (pass === 'mid') drawMidPines(ctx, palette, weatherId);
  else if (pass === 'near') drawNearSnowbanks(ctx, palette, weatherId, aurLevel);
  else if (pass === 'underIceBand') {
    const bandG = ctx.createLinearGradient(0, ICE_BOTTOM - 4, 0, ICE_BOTTOM + 36);
    const bandCol = palette.isNight ? '#5C8CC2' : '#BFE4FA';
    bandG.addColorStop(0, rgba(bandCol, palette.isNight ? 0.26 : 0.30));
    bandG.addColorStop(0.5, rgba(bandCol, palette.isNight ? 0.10 : 0.14));
    bandG.addColorStop(1, rgba(bandCol, 0));
    ctx.fillStyle = bandG;
    ctx.fillRect(0, ICE_BOTTOM - 4, STAGE_WIDTH, 40);
  } else if (pass === 'underwaterStatic') paintFrostlightUnderwaterStatic(ctx, palette, weatherId);
  else if (pass === 'underwater') drawUnderwater(ctx, palette, weatherId, aurLevel, animTime);
  else if (pass === 'iceSlab') drawIceSlab(ctx, palette, weatherId, aurLevel);
  else if (pass === 'foreground') drawForegroundHutAndBucket(ctx, palette, animTime);
}
