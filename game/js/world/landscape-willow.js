// Paints Willow Dock land, weeping willows, reeds, lily pads, dock, creel, life, and underwater props (§3.9).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
import { STAGE_WIDTH, WY, depthToStageY, floorDepthAt, waterById } from '../data/waters.js';
import { landLayerColor } from './palette-clock.js';
import { surfaceY } from './water-surface.js';

const WILLOW_WATER = waterById('willow');

const MID_TREES = (() => {
  const rng = createRandom(hashSeed('willow-v4', 'mid-trees'));
  const clusters = [];
  let cursorX = 18;
  while (cursorX < STAGE_WIDTH - 20) {
    // Leave clean sunset valley horizon gap between x=440 and x=650
    if (cursorX > 445 && cursorX < 645) {
      cursorX = 648;
      continue;
    }
    const roll = rng.next();
    const kind = roll < 0.28 ? 'spire' : roll < 0.68 ? 'oak' : 'thicket';
    const rx = kind === 'spire' ? rng.range(8, 12) : kind === 'oak' ? rng.range(16, 26) : rng.range(11, 18);
    const ry = kind === 'spire' ? rng.range(24, 38) : kind === 'oak' ? rng.range(12, 20) : rng.range(7, 11);
    clusters.push({
      x: cursorX + rng.range(-5, 5),
      kind,
      rx,
      ry,
      lean: rng.range(-3, 3),
      shiftY: rng.range(-2, 4),
      lobeCount: rng.int(4, 6),
      hueShift: rng.range(-0.14, 0.16),
      seed: clusters.length * 19,
    });
    cursorX += rng.range(20, 36);
  }
  return clusters;
})();

const WILLOW_TREES = [
  {
    id: 'sapling',
    x: 696,
    h: 86,
    w: 0.78,
    lean: -11,
    crownClusters: [
      { ox: -18, oy: -1, rx: 14, ry: 10, tone: 0 },
      { ox: 11, oy: 4, rx: 13, ry: 9.5, tone: 0 },
      { ox: -25, oy: 7, rx: 11, ry: 8.5, tone: 1 },
      { ox: 3, oy: -8, rx: 15, ry: 11, tone: 2 },
      { ox: -11, oy: -12, rx: 12, ry: 9, tone: 2 },
      { ox: -18, oy: -17, rx: 9.5, ry: 7.5, tone: 3 },
      { ox: 12, oy: -6, rx: 10, ry: 8, tone: 1 },
    ],
    boughs: [
      { cx: -12, cy: -13, tx: -28, ty: -7, w: 3.0, twig: [-34, -2] },
      { cx: 7, cy: -15, tx: 22, ty: -5, w: 2.8, twig: [26, 1] },
      { cx: -5, cy: -21, tx: -12, ty: -27, w: 2.2, twig: [-18, -23] },
    ],
    curtains: buildWillowCurtains(696, 86, 0.78, 0, -11, 14),
  },
  {
    id: 'elder',
    x: 822,
    h: 128,
    w: 1.08,
    lean: 6,
    crownClusters: [
      { ox: -32, oy: 9, rx: 19, ry: 13, tone: 0 },
      { ox: 28, oy: 11, rx: 18, ry: 12.5, tone: 0 },
      { ox: -12, oy: 13, rx: 22, ry: 14, tone: 1 },
      { ox: 14, oy: 7, rx: 19, ry: 13, tone: 1 },
      { ox: -27, oy: -5, rx: 17, ry: 12, tone: 1 },
      { ox: 24, oy: -4, rx: 16, ry: 11.5, tone: 2 },
      { ox: -6, oy: -12, rx: 20, ry: 13.5, tone: 2 },
      { ox: 12, oy: -16, rx: 15, ry: 10.5, tone: 3 },
      { ox: -18, oy: -20, rx: 13, ry: 9.5, tone: 3 },
      { ox: 2, oy: -24, rx: 12, ry: 8.5, tone: 3 },
    ],
    boughs: [
      { cx: -21, cy: -8, tx: -39, ty: -13, w: 4.2, twig: [-46, -6] },
      { cx: 18, cy: -10, tx: 36, ty: -7, w: 4.0, twig: [43, -1] },
      { cx: -8, cy: -18, tx: -17, ty: -29, w: 3.0, twig: [-24, -24] },
      { cx: 10, cy: -16, tx: 21, ty: -27, w: 3.0, twig: [28, -21] },
    ],
    curtains: buildWillowCurtains(822, 128, 1.08, 1, 6, 20),
  },
  {
    id: 'tall-bank',
    x: 932,
    h: 114,
    w: 0.94,
    lean: -7,
    crownClusters: [
      { ox: -24, oy: 11, rx: 17, ry: 12, tone: 0 },
      { ox: 14, oy: 9, rx: 18, ry: 13, tone: 0 },
      { ox: -18, oy: -4, rx: 16, ry: 12, tone: 1 },
      { ox: 8, oy: -2, rx: 18, ry: 12.5, tone: 1 },
      { ox: -8, oy: -15, rx: 14, ry: 10, tone: 2 },
      { ox: 12, oy: -14, rx: 13, ry: 9.5, tone: 2 },
      { ox: -14, oy: -22, rx: 11, ry: 8, tone: 3 },
    ],
    boughs: [
      { cx: -16, cy: -8, tx: -31, ty: -11, w: 3.6, twig: [-38, -5] },
      { cx: 12, cy: -8, tx: 26, ty: -4, w: 3.4, twig: [32, 2] },
      { cx: -2, cy: -18, tx: -9, ty: -25, w: 2.6, twig: [-16, -21] },
    ],
    curtains: buildWillowCurtains(932, 114, 0.94, 2, -7, 17),
  },
];

function buildWillowCurtains(tx, h, wScale, idx, leanX = 0, count = 18) {
  const rng = createRandom(hashSeed('willow-v6', 'curtains', idx));
  const curtains = [];
  for (let i = 0; i < count; i++) {
    const norm = (i / Math.max(1, count - 1)) * 2 - 1;
    const archSpan = 46 * wScale;
    const startX = tx + leanX * 0.45 + norm * archSpan + rng.range(-4, 4);
    const crownCurve = Math.pow(norm, 2) * (16 * wScale);
    const startY = 232 - h + 15 + crownCurve + rng.range(-5, 6);
    const hangLen = h * rng.range(0.32, 0.62) * (1 - Math.abs(norm) * 0.16);
    const endY = Math.min(228, startY + hangLen);
    const endX = startX + norm * (7 * wScale) + rng.range(-4, 4);
    const topW = rng.range(7.8, 12.6) * wScale;
    const midW = topW * rng.range(0.72, 0.96);
    const layer = i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2;
    const lobes = [];
    const lobeN = rng.int(4, 6);
    for (let k = 0; k < lobeN; k++) {
      const f = (k + 0.5) / lobeN;
      lobes.push({
        f,
        side: (k % 2 === 0 ? -1 : 1) * rng.range(0.18, 0.42),
        rx: (topW * (0.48 - f * 0.22)) * rng.range(0.85, 1.15),
        ry: rng.range(4.6, 8.2) * wScale * (1.0 - f * 0.28),
      });
    }
    curtains.push({
      i,
      startX,
      startY,
      endX,
      endY,
      topW,
      midW,
      layer,
      lightSide: norm < 0.12,
      lobes,
    });
  }
  return curtains;
}

const REEDS = (() => {
  const rng = createRandom(hashSeed('willow-v3', 'reeds'));
  // Organic clusters framed along the right shore bank & a small edge clump, leaving the center sun reflection clear
  const specs = [];
  for (let i = 0; i < 32; i++) {
    const inMainRight = i >= 6;
    const x = inMainRight
      ? 758 + ((i - 6) / 25) * 188 + rng.range(-5, 5)
      : 694 + (i / 5) * 42 + rng.range(-4, 4);
    specs.push({
      i,
      x,
      h: inMainRight ? rng.range(42, 92) : rng.range(28, 56),
      lean: rng.range(-9, 9),
      cattail: i % 4 === 1 && i > 4,
      blade: i % 3 !== 0,
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return specs;
})();

const LILY_PADS = (() => {
  const rng = createRandom(hashSeed('willow-v3', 'lilypads'));
  const xs = [242, 276, 308, 608, 650, 686, 728, 766];
  return xs.map((bx, i) => ({
    i,
    x: bx + rng.range(-4, 4),
    rx: i >= 3 ? rng.range(13, 18) : rng.range(9, 13),
    ry: i >= 3 ? rng.range(3.2, 4.4) : rng.range(2.3, 3.1),
    hasFlower: i === 1 || i === 4 || i === 6,
    notchAngle: rng.range(0.15, 0.95),
  }));
})();

const EELGRASS = (() => {
  const rng = createRandom(hashSeed('willow-v3', 'eelgrass'));
  const xs = [195, 255, 315, 385, 455, 520, 585, 645, 695, 865, 915];
  return xs.map((bx) => {
    const x = bx + rng.range(-8, 8);
    const blades = rng.int(5, 9);
    const list = [];
    for (let b = 0; b < blades; b++) {
      list.push({
        dx: rng.range(-12, 12),
        h: rng.range(42, 118),
        w: rng.range(2.2, 3.8),
        phase: rng.range(0, Math.PI * 2),
      });
    }
    return { x, list };
  });
})();

const BG_PONDWEED = (() => {
  const rng = createRandom(hashSeed('willow-v2', 'pondweed'));
  return Array.from({ length: 10 }, (_, i) => ({
    x: 240 + i * 68 + rng.range(-14, 14),
    h: rng.range(60, 145),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const STONES = (() => {
  const rng = createRandom(hashSeed('willow-v2', 'stones'));
  return Array.from({ length: 12 }, (_, i) => ({
    x: 130 + i * 68 + rng.range(-18, 18),
    rx: rng.range(13, 28),
    ry: rng.range(7, 15),
    hasMoss: i % 2 === 0,
  }));
})();

const FIREFLIES = (() => {
  const rng = createRandom(hashSeed('willow-v2', 'fireflies'));
  return Array.from({ length: 20 }, (_, i) => ({
    i,
    x: i < 4 ? rng.range(72, 240) : rng.range(520, 945),
    y: i < 4 ? rng.range(175, 250) : rng.range(125, 242),
    phase: rng.range(0, Math.PI * 2),
    speed: rng.range(0.6, 1.4),
  }));
})();

const SHORE_GRASS = (() => {
  const rng = createRandom(hashSeed('willow-v2', 'shore-grass'));
  const tufts = [];
  for (let i = 0; i < 24; i++) {
    const onLeft = i < 11;
    const x = onLeft ? 8 + i * 24 + rng.range(-6, 6) : 675 + (i - 11) * 22 + rng.range(-6, 6);
    tufts.push({
      x,
      h: rng.range(7, 15),
      lean: rng.range(-4, 4),
      hasFlower: i % 4 === 1,
      flowerColor: ['#F7DF7A', '#F9E6EA', '#FFF5D6'][i % 3],
    });
  }
  return tufts;
})();

export const SHORE_Y = 216;

function farHillY(x) {
  // Asymmetric rolling valley ridges & saddle pass (no single-frequency sine wave)
  const passDip = 26 * Math.exp(-Math.pow((x - 595) / 140, 2));
  const westKnoll = -14 * Math.exp(-Math.pow((x - 210) / 135, 2));
  const eastRidge = -18 * Math.exp(-Math.pow((x - 845) / 150, 2));
  return 164 + passDip + westKnoll + eastRidge + 6 * Math.sin(0.014 * x + 0.6) + 3.5 * Math.sin(0.032 * x + 1.9);
}

function midHillY(x) {
  const passDip = 24 * Math.exp(-Math.pow((x - 590) / 155, 2));
  const leftBluff = -12 * Math.exp(-Math.pow((x - 135) / 120, 2));
  const rightBluff = -10 * Math.exp(-Math.pow((x - 790) / 145, 2));
  return 184 + passDip + leftBluff + rightBluff + 5.5 * Math.sin(0.011 * x + 2.0) + 3 * Math.sin(0.027 * x + 0.8);
}

function nearBankY(x) {
  const leftSlope = x < 310 ? (1 - smoothstep01(x / 310)) * 22 : 0;
  const rightSlope = x > 660 ? smoothstep01((x - 660) / 300) * 18 : 0;
  return SHORE_Y - leftSlope - rightSlope + 2.5 * Math.sin(0.018 * x);
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function drawLandRim(ctx, yFn, palette) {
  const lightX = palette.celestial.lightX;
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

export function paintWillowFarLand(ctx, palette, weatherId) {
  let topCol = landLayerColor('#6A7E78', palette.haze, palette.light, 0.34);
  let botCol = mixHex(topCol, palette.haze, 0.46);
  const backRidgeCol = mixHex(topCol, palette.haze, 0.56);
  if (weatherId === 'fog') {
    topCol = mixHex(topCol, palette.haze, 0.34);
    botCol = mixHex(botCol, palette.haze, 0.34);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // Faint upper atmospheric ridge behind the main far hills for multi-plane depth
  ctx.beginPath();
  ctx.moveTo(0, SHORE_Y + 8);
  for (let x = 0; x <= STAGE_WIDTH; x += 10) {
    const ry = farHillY(x + 95) - 10 + 4 * Math.sin(0.009 * x);
    ctx.lineTo(x, ry);
  }
  ctx.lineTo(STAGE_WIDTH, SHORE_Y + 8);
  ctx.closePath();
  ctx.fillStyle = backRidgeCol;
  ctx.fill();

  // Main distant valley hill range
  ctx.beginPath();
  ctx.moveTo(0, SHORE_Y + 8);
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, farHillY(x));
  }
  ctx.lineTo(STAGE_WIDTH, SHORE_Y + 8);
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, 145, 0, SHORE_Y + 6);
  fg.addColorStop(0, topCol);
  fg.addColorStop(1, botCol);
  ctx.fillStyle = fg;
  ctx.fill();

  // Smooth directional atmospheric light gradient & valley mist veil separating far hills from mid hills
  ctx.save();
  ctx.clip();
  const sideGrad = ctx.createLinearGradient(lightX - 420, 0, lightX + 420, 0);
  sideGrad.addColorStop(0, rgba(palette.zenith || '#2B2A5A', 0.14));
  sideGrad.addColorStop(0.5, rgba(palette.rim, 0.14));
  sideGrad.addColorStop(1, rgba(palette.zenith || '#2B2A5A', 0.14));
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 120, STAGE_WIDTH, SHORE_Y + 10 - 120);

  const valleyMist = ctx.createLinearGradient(0, 184, 0, SHORE_Y + 6);
  valleyMist.addColorStop(0, rgba(palette.haze, 0));
  valleyMist.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.34 : 0.42));
  ctx.fillStyle = valleyMist;
  ctx.fillRect(0, 184, STAGE_WIDTH, SHORE_Y + 6 - 184);
  ctx.restore();

  drawLandRim(ctx, farHillY, palette);
}

export function paintWillowMidLand(ctx, palette, weatherId) {
  let midCol = landLayerColor('#56734E', palette.haze, palette.light, 0.56);
  let midBot = mixHex(midCol, palette.haze, 0.28);
  let shoreCol = landLayerColor('#42633D', palette.haze, palette.light, 0.80);
  if (weatherId === 'fog') {
    midCol = mixHex(midCol, palette.haze, 0.3);
    midBot = mixHex(midBot, palette.haze, 0.3);
    shoreCol = mixHex(shoreCol, palette.haze, 0.28);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // Layer 2: rolling valley foothills
  ctx.beginPath();
  ctx.moveTo(0, SHORE_Y + 4);
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, midHillY(x));
  }
  ctx.lineTo(STAGE_WIDTH, SHORE_Y + 4);
  ctx.closePath();
  const mg = ctx.createLinearGradient(0, 175, 0, SHORE_Y + 4);
  mg.addColorStop(0, midCol);
  mg.addColorStop(1, midBot);
  ctx.fillStyle = mg;
  ctx.fill();

  // Smooth directional hillside shade & shoreline mist separating foothills from near bank
  ctx.save();
  ctx.clip();
  const hillSide = ctx.createLinearGradient(lightX - 420, 0, lightX + 420, 0);
  hillSide.addColorStop(0, rgba(shadeHex(midCol, 0.22), 0.24));
  hillSide.addColorStop(0.5, rgba(palette.rim, 0.08));
  hillSide.addColorStop(1, rgba(shadeHex(midCol, 0.22), 0.24));
  ctx.fillStyle = hillSide;
  ctx.fillRect(0, 165, STAGE_WIDTH, SHORE_Y + 4 - 165);

  const midMist = ctx.createLinearGradient(0, 196, 0, SHORE_Y + 4);
  midMist.addColorStop(0, rgba(palette.haze, 0));
  midMist.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.22 : 0.26));
  ctx.fillStyle = midMist;
  ctx.fillRect(0, 196, STAGE_WIDTH, SHORE_Y + 4 - 196);
  ctx.restore();

  // Diverse distant hillside trees & groves with organic multi-tuft silhouettes (no identical cones/blobs)
  const treeDark = mixHex(midCol, '#1D3322', 0.48);
  const treeMid = mixHex(midCol, '#365A35', 0.36);
  const treeWarm = mixHex(midCol, '#5A783C', 0.34);
  const treeLit = mixHex(midCol, palette.rim || '#F4C87A', 0.30);
  for (const t of MID_TREES) {
    const ty = midHillY(t.x) + t.shiftY;
    const litDir = lightX >= t.x ? 1 : -1;

    ctx.fillStyle = rgba('#18281D', 0.22);
    ctx.beginPath();
    ctx.ellipse(t.x - litDir * t.rx * 0.35, ty + 2.5, t.rx * 0.82, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    if (t.kind === 'spire') {
      // Tiered distant cypress/spruce silhouette with asymmetric bough steps
      ctx.fillStyle = t.hueShift > 0 ? treeMid : treeDark;
      ctx.beginPath();
      ctx.moveTo(t.x + t.lean, ty - t.ry);
      ctx.lineTo(t.x - t.rx * 0.55 + t.lean * 0.5, ty - t.ry * 0.62);
      ctx.lineTo(t.x - t.rx * 0.35, ty - t.ry * 0.60);
      ctx.lineTo(t.x - t.rx * 0.82, ty - t.ry * 0.22);
      ctx.lineTo(t.x - t.rx * 0.50, ty - t.ry * 0.20);
      ctx.lineTo(t.x - t.rx * 0.72, ty + 2);
      ctx.lineTo(t.x + t.rx * 0.72, ty + 2);
      ctx.lineTo(t.x + t.rx * 0.48, ty - t.ry * 0.18);
      ctx.lineTo(t.x + t.rx * 0.84, ty - t.ry * 0.24);
      ctx.lineTo(t.x + t.rx * 0.36, ty - t.ry * 0.58);
      ctx.lineTo(t.x + t.rx * 0.58 + t.lean * 0.5, ty - t.ry * 0.64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgba(treeLit, 0.36);
      ctx.beginPath();
      ctx.moveTo(t.x + t.lean, ty - t.ry);
      ctx.lineTo(t.x + litDir * t.rx * 0.58, ty - t.ry * 0.62);
      ctx.lineTo(t.x + litDir * t.rx * 0.74, ty - t.ry * 0.22);
      ctx.lineTo(t.x, ty - t.ry * 0.18);
      ctx.closePath();
      ctx.fill();
    } else if (t.kind === 'oak') {
      const tufts = [
        [-0.58, -0.26, 0.46, 0.42],
        [0.54, -0.22, 0.44, 0.40],
        [-0.22, -0.52, 0.52, 0.48],
        [0.26, -0.48, 0.48, 0.44],
        [0, -0.68, 0.42, 0.38],
      ];
      for (let l = 0; l < tufts.length; l++) {
        const [fx, fy, frx, fry] = tufts[l];
        const ox = fx * t.rx + t.lean * 0.4;
        const oy = fy * t.ry;
        const isShadowSide = ox * litDir < -t.rx * 0.12;
        ctx.fillStyle = isShadowSide ? treeDark : l >= 3 ? treeWarm : treeMid;
        ctx.beginPath();
        ctx.ellipse(t.x + ox, ty + oy, t.rx * frx, t.ry * fry, ox * 0.015, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rgba(treeLit, 0.36);
      ctx.beginPath();
      ctx.ellipse(t.x + litDir * t.rx * 0.26, ty - t.ry * 0.58, t.rx * 0.38, t.ry * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let l = 0; l < 4; l++) {
        const ox = (l - 1.5) * t.rx * 0.42;
        const oy = -t.ry * (0.28 + (l === 1 || l === 2 ? 0.22 : 0));
        ctx.fillStyle = ox * litDir < 0 ? treeDark : l === 2 ? treeWarm : treeMid;
        ctx.beginPath();
        ctx.ellipse(t.x + ox, ty + oy, t.rx * 0.44, t.ry * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawLandRim(ctx, midHillY, palette);

  // Perspective surface lake plane from far shoreline (y~216) down to cutaway waterline (WY=280)
  const topSurf = mixHex(palette.horizon, palette.water.surface, 0.42);
  const botSurf = palette.water.surface;
  const lakeGrad = ctx.createLinearGradient(0, SHORE_Y - 10, 0, WY + 2);
  lakeGrad.addColorStop(0, topSurf);
  lakeGrad.addColorStop(0.35, mixHex(topSurf, botSurf, 0.45));
  lakeGrad.addColorStop(1, botSurf);
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, SHORE_Y - 12, STAGE_WIDTH, WY + 14 - SHORE_Y);

  // Far-shore hill & grove reflections anchored at each landform's own waterline (broken horizontal bands)
  ctx.save();
  ctx.lineCap = 'round';
  for (let x = 250; x <= 685; x += 22) {
    const hillH = Math.max(8, (SHORE_Y - midHillY(x)) * 0.55);
    const refCol = mixHex(midCol, topSurf, 0.38);
    for (let row = 0; row < 4; row++) {
      const f = row / 3;
      const ry = SHORE_Y + 3 + f * hillH;
      if (ry >= WY - 4) break;
      ctx.strokeStyle = rgba(refCol, 0.20 * (1 - f * 0.72));
      ctx.lineWidth = 2.4 - f * 0.7;
      ctx.beginPath();
      ctx.moveTo(x - 9 + row * 2, ry);
      ctx.lineTo(x + 9 - row * 2, ry);
      ctx.stroke();
    }
  }
  for (const t of MID_TREES) {
    if (t.x < 245 || t.x > 665) continue;
    const baseShore = midHillY(t.x) + 12;
    const refBase = Math.max(SHORE_Y + 2, baseShore);
    if (refBase < WY - 8) {
      for (let s = 0; s < 3; s++) {
        const sy = refBase + s * 4.5;
        if (sy > WY - 4) break;
        ctx.strokeStyle = rgba(treeDark, 0.16 * (1 - s * 0.28));
        ctx.lineWidth = 2.6 - s * 0.6;
        ctx.beginPath();
        ctx.moveTo(t.x - t.rx * (0.55 - s * 0.12), sy);
        ctx.lineTo(t.x + t.rx * (0.55 - s * 0.12), sy);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Soft feathered horizontal solar/lunar reflection bloom across perspective lake
  for (let row = 0; row < 12; row++) {
    const f = row / 11;
    const ry = SHORE_Y + f * (WY - SHORE_Y);
    const halfW = 55 + f * 150;
    const h = 7 + f * 4;
    const rowAlpha = (palette.isNight ? 0.15 : 0.28) * (1 - f * 0.45);
    const hg = ctx.createLinearGradient(lightX - halfW, 0, lightX + halfW, 0);
    hg.addColorStop(0, rgba(palette.glow, 0));
    hg.addColorStop(0.32, rgba(palette.glow, rowAlpha * 0.65));
    hg.addColorStop(0.5, rgba(palette.core, rowAlpha));
    hg.addColorStop(0.68, rgba(palette.glow, rowAlpha * 0.65));
    hg.addColorStop(1, rgba(palette.glow, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(lightX - halfW, ry - h * 0.5, halfW * 2, h);
  }

  // Layer 3: near shore left grassy slope & right willow bank with lit grass crest, shaded bank, & water-edge AO
  const shoreLit = lightenHex(shoreCol, 0.20);
  const shoreShadow = shadeHex(shoreCol, 0.34);
  const earthLedge = mulLight('#4B3D2C', 0.45 + 0.55 * palette.light);

  // Left shore bank
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  ctx.lineTo(0, nearBankY(0));
  for (let x = 0; x <= 300; x += 8) {
    ctx.lineTo(x, nearBankY(x));
  }
  ctx.quadraticCurveTo(235, 248, 130, 276);
  ctx.lineTo(0, WY + 2);
  ctx.closePath();
  const lbg = ctx.createLinearGradient(0, 190, 0, 276);
  lbg.addColorStop(0, shoreLit);
  lbg.addColorStop(0.42, shoreCol);
  lbg.addColorStop(1, shoreShadow);
  ctx.fillStyle = lbg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Warm earthy bank edge + dark under-dock shadow on left slope
  ctx.strokeStyle = rgba(earthLedge, 0.72);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(300, nearBankY(300));
  ctx.quadraticCurveTo(235, 248, 130, 276);
  ctx.stroke();

  const leftDockShadow = ctx.createLinearGradient(0, 245, 215, 278);
  leftDockShadow.addColorStop(0, rgba('#152216', 0.48));
  leftDockShadow.addColorStop(1, rgba('#152216', 0));
  ctx.fillStyle = leftDockShadow;
  ctx.fillRect(0, 250, 220, 32);
  ctx.restore();

  // Right willow shore bank
  ctx.beginPath();
  ctx.moveTo(STAGE_WIDTH, 240);
  ctx.quadraticCurveTo(790, 238, 668, 224);
  for (let x = 668; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, nearBankY(x));
  }
  ctx.lineTo(STAGE_WIDTH, 240);
  ctx.closePath();
  const rbg = ctx.createLinearGradient(0, 196, 0, 244);
  rbg.addColorStop(0, shoreLit);
  rbg.addColorStop(0.45, shoreCol);
  rbg.addColorStop(1, shoreShadow);
  ctx.fillStyle = rbg;
  ctx.fill();

  // Waterline contact shadow along right bank edge
  ctx.strokeStyle = rgba('#182A22', 0.48);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(668, 224);
  ctx.quadraticCurveTo(790, 238, STAGE_WIDTH, 240);
  ctx.stroke();

  // Left-shore distinct woodland trees with directional lighting & cast bank shadows
  const leafDeep = landLayerColor('#254222', palette.haze, palette.light, 0.86);
  const leafMid = landLayerColor('#446F35', palette.haze, palette.light, 0.86);
  const leafOlive = landLayerColor('#6A9241', palette.haze, palette.light, 0.86);
  const leafLit = landLayerColor('#95B85A', palette.haze, palette.light, 0.86);

  const castAway = (tx) => (lightX >= tx ? -1 : 1);

  // 1. Far-left slender pale-bark birch/alder with flared roots, forked twigs & layered leaf tufts
  {
    const tx = 16;
    const by = 204;
    const shDir = castAway(tx);
    const litSign = -shDir;
    ctx.fillStyle = rgba('#182916', 0.28);
    ctx.beginPath();
    ctx.ellipse(tx + shDir * 12, by + 2, 16, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const birchLit = mulLight('#9B897B', palette.light);
    const birchShade = mulLight('#5D4D42', palette.light);
    const bg = ctx.createLinearGradient(tx - 5, 0, tx + 5, 0);
    bg.addColorStop(0, shDir < 0 ? birchLit : birchShade);
    bg.addColorStop(1, shDir < 0 ? birchShade : birchLit);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(tx - 6.5, by + 3);
    ctx.quadraticCurveTo(tx - 4, by - 4, tx - 3.5, by - 22);
    ctx.quadraticCurveTo(tx - 1, by - 44, tx + 1.5, by - 66);
    ctx.lineTo(tx + 4.5, by - 66);
    ctx.quadraticCurveTo(tx + 3, by - 42, tx + 4, by - 8);
    ctx.quadraticCurveTo(tx + 5, by - 2, tx + 6.5, by + 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = birchShade;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + 1.5, by - 46);
    ctx.quadraticCurveTo(tx - 7, by - 54, tx - 14, by - 58);
    ctx.moveTo(tx + 3, by - 52);
    ctx.quadraticCurveTo(tx + 11, by - 60, tx + 18, by - 64);
    ctx.stroke();

    ctx.strokeStyle = rgba('#3A2E25', 0.58);
    ctx.lineWidth = 1.2;
    for (const ky of [-18, -32, -48]) {
      ctx.beginPath();
      ctx.moveTo(tx - 1, by + ky);
      ctx.lineTo(tx + 3.5, by + ky);
      ctx.stroke();
    }
    for (const [ox, oy, rx, ry, col] of [
      [-9, -54, 11, 8, leafDeep],
      [13, -58, 13, 9, leafDeep],
      [-2, -66, 14, 10, leafMid],
      [9, -68, 12, 8.5, leafMid],
      [litSign * 8, -73, 11, 8, leafOlive],
      [litSign * 4, -80, 9, 6.5, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.95);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, ox * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Left cove spreading meadow oak with flared surface roots, split limbs & scalloped leaf-cluster crown
  {
    const tx = 224;
    const by = 216;
    const shDir = castAway(tx);
    const litSign = -shDir;
    ctx.fillStyle = rgba('#182916', 0.30);
    ctx.beginPath();
    ctx.ellipse(tx + shDir * 14, by + 2.5, 25, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    const barkDark = mulLight('#3B2618', palette.light);
    const barkLit = mulLight('#6B4A32', palette.light);
    const tg = ctx.createLinearGradient(tx - 6, 0, tx + 6, 0);
    tg.addColorStop(0, litSign < 0 ? barkLit : barkDark);
    tg.addColorStop(1, litSign < 0 ? barkDark : barkLit);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx - 9.5, by + 3);
    ctx.quadraticCurveTo(tx - 5, by - 4, tx - 4.2, by - 16);
    ctx.quadraticCurveTo(tx - 3.5, by - 26, tx - 1.2, by - 35);
    ctx.lineTo(tx + 2.8, by - 35);
    ctx.quadraticCurveTo(tx + 2.5, by - 22, tx + 4.2, by - 10);
    ctx.quadraticCurveTo(tx + 5.5, by - 3, tx + 9.5, by + 3);
    ctx.closePath();
    ctx.fill();

    // Primary boughs splitting into secondary twigs
    ctx.strokeStyle = barkDark;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + 0.5, by - 27);
    ctx.quadraticCurveTo(tx - 11, by - 38, tx - 22, by - 42);
    ctx.moveTo(tx + 1.5, by - 30);
    ctx.quadraticCurveTo(tx + 13, by - 41, tx + 23, by - 44);
    ctx.moveTo(tx + 1, by - 33);
    ctx.quadraticCurveTo(tx - 2, by - 43, tx - 4, by - 50);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx - 14, by - 39);
    ctx.lineTo(tx - 24, by - 48);
    ctx.moveTo(tx + 14, by - 40);
    ctx.lineTo(tx + 24, by - 50);
    ctx.stroke();

    for (const [ox, oy, rx, ry, col] of [
      [-21, -41, 12, 8.5, leafDeep],
      [21, -40, 12.5, 8.5, leafDeep],
      [shDir * 11, -48, 13, 9.5, leafDeep],
      [-10, -49, 13, 10, leafMid],
      [9, -49, 14, 9.5, leafMid],
      [-2, -56, 13, 9.5, leafOlive],
      [litSign * 11, -55, 11.5, 8.5, leafOlive],
      [litSign * 15, -52, 9, 7, leafLit],
      [litSign * 4, -63, 9.5, 7, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.96);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, ox * 0.015, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = rgba(palette.rim, 0.34);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(tx + litSign * 6, by - 55, 13, -Math.PI * 0.8, -Math.PI * 0.25);
    ctx.stroke();
  }

  // 3. Slim leaning waterside sapling curving delicately over the left cove bank (x ~ 266)
  {
    const tx = 266;
    const by = 222;
    const shDir = castAway(tx);
    ctx.fillStyle = rgba('#182916', 0.24);
    ctx.beginPath();
    ctx.ellipse(tx + shDir * 6, by + 2, 10, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mulLight('#5B412D', palette.light);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, by + 1);
    ctx.quadraticCurveTo(tx + 6, by - 16, tx + 12, by - 31);
    ctx.moveTo(tx + 5, by - 16);
    ctx.lineTo(tx - 5, by - 25);
    ctx.moveTo(tx + 9, by - 23);
    ctx.lineTo(tx + 17, by - 28);
    ctx.stroke();
    for (const [ox, oy, rx, ry, col] of [
      [-6, -26, 6.5, 5, leafDeep],
      [10, -29, 8.5, 5.8, leafMid],
      [16, -33, 6.5, 4.8, leafOlive],
      [13, -36, 5.0, 3.8, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.94);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Varied irregular creekside shrubs with directional shade + contact shadow
  const bushSpecs = [
    [54, 206, 16, -0.3],
    [104, 208, 11, 0.4],
    [176, 214, 15, -0.2],
    [244, 222, 10, 0.25],
    [728, 226, 14, -0.3],
    [790, 232, 18, 0.2],
    [886, 234, 15, -0.15],
  ];
  for (const [bx, by, br, skew] of bushSpecs) {
    const shDir = castAway(bx);
    const litSign = -shDir;
    ctx.fillStyle = rgba('#182916', 0.24);
    ctx.beginPath();
    ctx.ellipse(bx + shDir * 5, by + 1.5, br * 0.9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = leafDeep;
    ctx.beginPath();
    ctx.ellipse(bx - br * 0.48, by - br * 0.22, br * 0.74, br * 0.52, skew, 0, Math.PI * 2);
    ctx.ellipse(bx + br * 0.42, by - br * 0.18, br * 0.64, br * 0.48, -skew, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = leafMid;
    ctx.beginPath();
    ctx.ellipse(bx + br * skew * 0.3, by - br * 0.46, br * 0.78, br * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(leafLit, 0.80);
    ctx.beginPath();
    ctx.ellipse(bx + litSign * br * 0.28, by - br * 0.64, br * 0.42, br * 0.28, skew * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shore grass tufts & tiny creekside wildflowers
  ctx.lineCap = 'round';
  for (const tg of SHORE_GRASS) {
    const ty = nearBankY(tg.x) + 3;
    ctx.strokeStyle = mulLight('#4B7238', palette.light);
    ctx.lineWidth = 1.4;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(tg.x + b * 2.5, ty);
      ctx.quadraticCurveTo(tg.x + b * 3.5 + tg.lean * 0.5, ty - tg.h * 0.6, tg.x + b * 4.5 + tg.lean, ty - tg.h);
      ctx.stroke();
    }
    if (tg.hasFlower) {
      ctx.fillStyle = mulLight(tg.flowerColor, 0.55 + 0.45 * palette.light);
      ctx.beginPath();
      ctx.arc(tg.x + tg.lean, ty - tg.h - 1, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft mossy creekside shore stones along left bank curve
  for (const [sx, sy, sr] of [[194, 248, 8], [216, 250, 6], [244, 244, 5], [755, 232, 7], [860, 234, 9]]) {
    ctx.fillStyle = mulLight('#5F645B', palette.light);
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr, sr * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(mulLight('#8D9A82', palette.light), 0.55);
    ctx.beginPath();
    ctx.ellipse(sx - sr * 0.18, sy - sr * 0.16, sr * 0.55, sr * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp subtle far-shore waterline edge shadow
  ctx.strokeStyle = rgba('#253A2E', 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(285, nearBankY(285));
  ctx.lineTo(668, nearBankY(668));
  ctx.stroke();
}

/**
 * Draws the three weeping willows on the far right bank (§3.9 Willow step 3).
 */
export function drawWeepingWillows(ctx, palette, animTime, sway = 1.0) {
  const lightX = palette.celestial.lightX;
  const tones = [
    landLayerColor('#284620', palette.haze, palette.light, 0.86),
    landLayerColor('#3D642D', palette.haze, palette.light, 0.86),
    landLayerColor('#59843D', palette.haze, palette.light, 0.86),
    landLayerColor('#88AC4F', palette.haze, palette.light, 0.86),
  ];

  ctx.save();

  // Companion back-bank red-alder accent peeking between Willow 1 & Willow 2 (x ~ 762)
  {
    const ax = 762;
    const ay = 229;
    ctx.strokeStyle = mulLight('#4B3322', palette.light);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay + 2);
    ctx.quadraticCurveTo(ax + 3, ay - 26, ax - 2, ay - 46);
    ctx.stroke();
    for (const [ox, oy, rx, ry, tIdx] of [
      [-10, -42, 13, 10, 0],
      [10, -44, 14, 10, 1],
      [0, -54, 15, 11, 2],
      [6, -60, 10, 8, 3],
    ]) {
      ctx.fillStyle = rgba(tones[tIdx], 0.92);
      ctx.beginPath();
      ctx.ellipse(ax + ox, ay + oy, rx, ry, ox * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const tree of WILLOW_TREES) {
    const bankBaseY = 232;
    const sc = tree.w || 1;
    const leanX = tree.lean || 0;
    const trunkDark = mulLight('#3B271C', palette.light);
    const trunkMid = mulLight('#5B3D29', palette.light);
    const trunkRim = mulLight('#835C3C', palette.light);
    const topY = bankBaseY - tree.h * 0.72;
    const forkX = tree.x + leanX * 0.45;
    const litSign = lightX < tree.x ? -1 : 1;
    const domeY = bankBaseY - tree.h + 18;
    const crownSway = 2.0 * sway * Math.sin(0.7 * animTime + tree.x * 0.02);

    // Directional bank cast shadow pointing away from lightX + root-collar ambient occlusion
    ctx.fillStyle = rgba('#182817', 0.28);
    ctx.beginPath();
    ctx.ellipse(tree.x - litSign * 14 * sc, bankBaseY + 2.5, 36 * sc, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba('#111D11', 0.36);
    ctx.beginPath();
    ctx.ellipse(tree.x, bankBaseY + 2.2, 15 * sc, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clustered drooping willow leaf boughs (overlapping multi-lobe leaf curtains, ZERO wire strokes)
    const drawCurtain = (c, colHex, alpha = 0.92) => {
      const dxSway = 3.0 * sway * Math.sin(0.7 * animTime + c.i * 0.42);
      const sx = c.startX + crownSway * 0.5;
      const sy = c.startY;
      const mx = (sx + c.endX) * 0.5 + dxSway * 0.55;
      const my = (sy + c.endY) * 0.5;
      const tx = c.endX + dxSway * 1.12;
      const ty = c.endY;

      ctx.fillStyle = rgba(colHex, alpha);
      ctx.beginPath();
      ctx.moveTo(sx - c.topW * 0.56, sy);
      ctx.quadraticCurveTo(mx - c.midW * 0.58, my, tx - 1.6, ty - 2);
      ctx.quadraticCurveTo(tx, ty + 2.4, tx + 1.6, ty - 2);
      ctx.quadraticCurveTo(mx + c.midW * 0.58, my, sx + c.topW * 0.56, sy);
      ctx.closePath();
      ctx.fill();

      // Overlapping scalloped willow leaf tufts down the hanging spray
      for (const lb of c.lobes) {
        const t = lb.f;
        const omt = 1 - t;
        const lx = omt * omt * sx + 2 * omt * t * mx + t * t * tx + lb.side * c.topW * 0.55;
        const ly = omt * omt * sy + 2 * omt * t * my + t * t * ty;
        ctx.beginPath();
        ctx.ellipse(lx, ly, Math.max(2.1, lb.rx), Math.max(3.2, lb.ry), lb.side * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    for (const c of tree.curtains) {
      if (c.layer === 0) drawCurtain(c, tones[0], 0.86);
    }

    // Tapered gnarled bark trunk & gripping surface roots
    const trunkG = ctx.createLinearGradient(tree.x - 10 * sc, 0, tree.x + 11 * sc, 0);
    trunkG.addColorStop(0, litSign < 0 ? trunkMid : trunkDark);
    trunkG.addColorStop(0.5, trunkMid);
    trunkG.addColorStop(1, litSign < 0 ? trunkDark : trunkMid);
    ctx.fillStyle = trunkG;
    ctx.beginPath();
    ctx.moveTo(tree.x - 13 * sc, bankBaseY + 5);
    ctx.quadraticCurveTo(tree.x - 8 * sc, bankBaseY - 2, tree.x - 6.5 * sc, bankBaseY - 14);
    ctx.quadraticCurveTo(tree.x - 4 * sc + leanX * 0.15, bankBaseY - tree.h * 0.28, forkX - 3.6 * sc, topY + 12);
    ctx.lineTo(forkX + 3.6 * sc, topY + 12);
    ctx.quadraticCurveTo(tree.x + 4.5 * sc + leanX * 0.2, bankBaseY - tree.h * 0.28, tree.x + 7 * sc, bankBaseY - 12);
    ctx.quadraticCurveTo(tree.x + 9 * sc, bankBaseY - 2, tree.x + 13.5 * sc, bankBaseY + 5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(trunkDark, 0.65);
    ctx.lineWidth = 1.5 * sc;
    ctx.beginPath();
    ctx.moveTo(tree.x - litSign * 3 * sc, bankBaseY + 2);
    ctx.quadraticCurveTo(tree.x - litSign * 2 * sc + leanX * 0.2, bankBaseY - tree.h * 0.28, forkX - litSign * 2 * sc, topY + 14);
    ctx.stroke();

    ctx.strokeStyle = rgba(trunkRim, 0.65);
    ctx.lineWidth = 1.2 * sc;
    ctx.beginPath();
    ctx.moveTo(tree.x + litSign * 3.5 * sc, bankBaseY + 2);
    ctx.quadraticCurveTo(tree.x + litSign * 2.5 * sc + leanX * 0.2, bankBaseY - tree.h * 0.28, forkX + litSign * 2.5 * sc, topY + 16);
    ctx.stroke();

    // Tapered primary & secondary boughs visible through airy crown gaps
    ctx.strokeStyle = trunkDark;
    ctx.lineCap = 'round';
    for (const b of tree.boughs) {
      ctx.lineWidth = b.w * sc;
      ctx.beginPath();
      ctx.moveTo(forkX, topY + 14);
      ctx.quadraticCurveTo(forkX + b.cx * sc, topY + b.cy * sc, forkX + b.tx * sc, topY + b.ty * sc);
      ctx.stroke();

      if (b.twig) {
        ctx.lineWidth = Math.max(1.2, b.w * 0.48 * sc);
        ctx.beginPath();
        ctx.moveTo(forkX + b.tx * sc, topY + b.ty * sc);
        ctx.lineTo(forkX + b.twig[0] * sc, topY + b.twig[1] * sc);
        ctx.stroke();
      }
    }

    // Core underside shadow mass
    ctx.fillStyle = rgba(tones[0], 0.86);
    ctx.beginPath();
    ctx.ellipse(forkX - litSign * 7 * sc + crownSway, domeY + 7 * sc, 29 * sc, 14 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mid-layer hanging leaf curtains
    for (const c of tree.curtains) {
      if (c.layer === 1) {
        const onLightSide = lightX < tree.x ? c.lightSide : !c.lightSide;
        drawCurtain(c, onLightSide ? tones[2] : tones[1], 0.90);
      }
    }

    // Irregular scalloped crown foliage clusters (4 directional tones)
    for (const cl of tree.crownClusters) {
      let colIdx = cl.tone;
      if (cl.ox * litSign < -12 && colIdx > 0) colIdx -= 1;
      else if (cl.ox * litSign > 10 && colIdx < 3) colIdx += 1;
      ctx.fillStyle = rgba(tones[colIdx], 0.95);
      ctx.beginPath();
      ctx.ellipse(forkX + cl.ox * sc + crownSway, domeY + cl.oy * sc, cl.rx * sc, cl.ry * sc, cl.ox * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front sunlit hanging willow leaf curtains cascading from the upper canopy (ZERO straight wire lines!)
    for (const c of tree.curtains) {
      if (c.layer === 2) {
        const onLightSide = lightX < tree.x ? c.lightSide : !c.lightSide;
        drawCurtain(c, onLightSide ? tones[3] : tones[2], 0.88);
      }
    }

    // Subtle sunlit rim arcs hugging irregular top foliage clusters on sunward side
    ctx.strokeStyle = rgba(palette.rim || '#F4CA74', 0.44);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(forkX + litSign * 10 * sc + crownSway, domeY - 14 * sc, 15 * sc, litSign < 0 ? -Math.PI * 0.88 : -Math.PI * 0.65, litSign < 0 ? -Math.PI * 0.35 : -Math.PI * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Cached heavy static Willow underwater rocks and detailed sunken wooden rowboat (§3.9 step 9).
 */
export function paintWillowUnderwaterStatic(ctx, palette) {
  ctx.save();
  const lightX = palette.celestial?.lightX ?? 480;

  // 12 detailed river boulders anchored firmly in silt with directional cast shadows & mossy cushions
  for (const st of STONES) {
    const sy = depthToStageY(floorDepthAt(WILLOW_WATER, st.x)) + 2;
    const shDir = lightX >= st.x ? -1 : 1;
    const baseCol = mulLight('#475E5E', 0.48 + 0.52 * palette.light);
    const topCol = mulLight('#76968E', 0.48 + 0.52 * palette.light);
    const shadeCol = mixHex(baseCol, palette.water.floorTop, 0.65);

    // Directional silt cast shadow away from lightX
    ctx.fillStyle = rgba('#0F1917', 0.36);
    ctx.beginPath();
    ctx.ellipse(st.x + shDir * st.rx * 0.35, sy + 1.5, st.rx * 1.16, st.ry * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    const stoneGrad = ctx.createLinearGradient(st.x - shDir * st.rx * 0.4, sy - st.ry, st.x + shDir * st.rx * 0.4, sy + 2);
    stoneGrad.addColorStop(0, topCol);
    stoneGrad.addColorStop(0.55, baseCol);
    stoneGrad.addColorStop(1, shadeCol);

    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    ctx.ellipse(st.x, sy, st.rx, st.ry, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();

    // Soft top rim highlight toward lightX + faded lower silt blend (never floating bowls)
    ctx.strokeStyle = rgba(lightenHex(topCol, 0.25), 0.42);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(st.x, sy, st.rx * 0.86, st.ry * 0.82, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.strokeStyle = rgba('#15201E', 0.52);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(st.x, sy, st.rx, st.ry, 0, Math.PI * 0.96, Math.PI * 2.04);
    ctx.stroke();

    if (st.hasMoss) {
      ctx.fillStyle = rgba(mulLight('#4F7F42', 0.55 + 0.45 * palette.light), 0.78);
      ctx.beginPath();
      ctx.ellipse(st.x - shDir * st.rx * 0.16, sy - st.ry * 0.72, st.rx * 0.48, st.ry * 0.25, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hero Sunken Wooden Rowboat resting visibly in the Sunken Hollow (x ~ 768, tilted -7 deg)
  const boatX = 768;
  const boatY = depthToStageY(floorDepthAt(WILLOW_WATER, boatX)) - 14;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.rotate((-7 * Math.PI) / 180);

  const plankMain = mixHex('#5D4735', palette.water.deep, 0.32);
  const plankDark = mixHex('#32251C', palette.water.deep, 0.42);
  const plankHi = mixHex('#8E6E51', palette.water.mid, 0.32);

  // Soft sediment shadow under keel shifted slightly away from lightX
  const boatSh = lightX >= boatX ? -10 : 10;
  ctx.fillStyle = rgba('#0E1917', 0.58);
  ctx.beginPath();
  ctx.ellipse(boatSh, 22, 92, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Interior cavity behind front gunwale (deep AO pocket)
  const cavGrad = ctx.createLinearGradient(0, -24, 0, 4);
  cavGrad.addColorStop(0, plankDark);
  cavGrad.addColorStop(1, '#1A1614');
  ctx.fillStyle = cavGrad;
  ctx.beginPath();
  ctx.moveTo(-78, -12);
  ctx.quadraticCurveTo(0, -24, 82, -10);
  ctx.quadraticCurveTo(2, 6, -78, -12);
  ctx.closePath();
  ctx.fill();

  // 5 internal curved oak ribs + cross bench seat
  ctx.strokeStyle = rgba(plankHi, 0.58);
  ctx.lineWidth = 2.2;
  for (const rx of [-50, -26, 0, 26, 52]) {
    ctx.beginPath();
    ctx.moveTo(rx, -17);
    ctx.quadraticCurveTo(rx - 3, -6, rx, -1);
    ctx.stroke();
  }
  ctx.fillStyle = plankHi;
  ctx.beginPath();
  ctx.roundRect(-24, -14, 46, 5, 2);
  ctx.fill();

  // Outer clinker hull
  const hullGrad = ctx.createLinearGradient(0, -14, 0, 22);
  hullGrad.addColorStop(0, plankHi);
  hullGrad.addColorStop(0.5, plankMain);
  hullGrad.addColorStop(1, plankDark);
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-82, -12);
  ctx.quadraticCurveTo(-62, 20, -22, 22);
  ctx.lineTo(48, 20);
  ctx.quadraticCurveTo(76, 14, 86, -10);
  ctx.quadraticCurveTo(6, -1, -82, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba('#181310', 0.75);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Clinker horizontal plank seams with faint upper bevel + lower shadow
  for (const py of [-4, 4, 12]) {
    ctx.strokeStyle = rgba('#1B1410', 0.56);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-70 + Math.abs(py), py);
    ctx.quadraticCurveTo(2, py + 7, 72 - Math.abs(py), py + 2);
    ctx.stroke();

    ctx.strokeStyle = rgba(plankHi, 0.28);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-69 + Math.abs(py), py + 1.1);
    ctx.quadraticCurveTo(2, py + 8.1, 71 - Math.abs(py), py + 3.1);
    ctx.stroke();
  }

  // Gunwale top rim highlight + broken oar leaning across
  ctx.strokeStyle = rgba(plankHi, 0.88);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-82, -12);
  ctx.quadraticCurveTo(4, -1, 86, -10);
  ctx.stroke();

  ctx.strokeStyle = rgba('#141816', 0.45);
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-42, -22.5);
  ctx.lineTo(28, 13.5);
  ctx.stroke();

  ctx.strokeStyle = plankHi;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-42, -24);
  ctx.lineTo(28, 12);
  ctx.stroke();
  ctx.fillStyle = plankDark;
  ctx.beginPath();
  ctx.ellipse(-48, -27, 13, 4.2, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba('#1C1612', 0.6);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Moss patches on bow and transom
  ctx.fillStyle = rgba('#49793D', 0.74);
  ctx.beginPath();
  ctx.ellipse(-44, -6, 16, 4.5, 0.15, 0, Math.PI * 2);
  ctx.ellipse(38, 11, 20, 5, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

/**
 * Draws swaying deep background pondweed, mid-ground eelgrass, ambient night glow, reed stems, and lily stems (§3.9 step 9).
 */
export function drawWillowUnderwaterProps(ctx, palette, animTime, sway = 1.0) {
  ctx.save();
  const l = 0.45 + 0.55 * palette.light;

  // Submerged cylindrical timber dock pilings planted firmly into the underwater slope
  for (const px of [30, 105, 180]) {
    const floorY = depthToStageY(floorDepthAt(WILLOW_WATER, px)) + 6;
    const postH = Math.max(18, floorY - (WY - 2));
    const pg = ctx.createLinearGradient(px - 7, 0, px + 7, 0);
    pg.addColorStop(0, mulLight('#33251B', l));
    pg.addColorStop(0.35, mulLight('#56402E', l));
    pg.addColorStop(0.8, mulLight('#3B2C20', l));
    pg.addColorStop(1, mulLight('#261C14', l));
    ctx.fillStyle = pg;
    ctx.fillRect(px - 7, WY - 2, 14, postH);

    // Overhead dock shadow + underwater water tint veil fading toward lakebed
    const wg = ctx.createLinearGradient(0, WY, 0, floorY);
    wg.addColorStop(0, rgba('#0C181B', 0.56));
    wg.addColorStop(0.35, rgba(palette.water.mid, 0.36));
    wg.addColorStop(1, rgba(palette.water.deep, 0.68));
    ctx.fillStyle = wg;
    ctx.fillRect(px - 7, WY, 14, postH);

    // Fuzzy green moss & algae waterline band + wet vertical drip streaks
    ctx.fillStyle = rgba(mulLight('#4F6F37', l), 0.85);
    ctx.beginPath();
    ctx.ellipse(px, WY + 3, 8.2, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base bed silt mound around post foot
    ctx.fillStyle = rgba('#1D1E18', 0.48);
    ctx.beginPath();
    ctx.ellipse(px, floorY - 2, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep hazy background pondweed stalks for mid-water parallax
  const hazyWeed = mixHex('#2F4F4A', palette.water.mid, 0.45);
  ctx.strokeStyle = rgba(hazyWeed, 0.45);
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (const pw of BG_PONDWEED) {
    const fy = depthToStageY(floorDepthAt(WILLOW_WATER, pw.x));
    const sw = Math.sin(0.6 * animTime + pw.phase) * 6 * sway;
    ctx.beginPath();
    ctx.moveTo(pw.x, fy + 2);
    ctx.quadraticCurveTo(pw.x + sw * 0.5, fy - pw.h * 0.5, pw.x + sw, fy - pw.h);
    ctx.stroke();
  }

  // Night bioluminescent specks near the sunken rowboat (x ~ 768)
  if (palette.isNight) {
    const boatY = depthToStageY(floorDepthAt(WILLOW_WATER, 768)) - 14;
    ctx.fillStyle = rgba('#7FF6FF', 0.65 + 0.35 * Math.sin(animTime * 2));
    for (const [dx, dy] of [[-52, -4], [-24, 8], [-2, 3], [22, 10], [44, -2], [60, 6]]) {
      ctx.beginPath();
      ctx.arc(768 + dx, boatY + dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Submerged reed bases tapering gracefully beneath the bank surface (never long bars over deep water)
  ctx.lineWidth = 1.7;
  for (const r of REEDS) {
    const fy = depthToStageY(floorDepthAt(WILLOW_WATER, r.x));
    const endY = Math.min(fy, WY + 46 + (r.i % 5) * 12);
    const rg = ctx.createLinearGradient(0, WY, 0, endY);
    rg.addColorStop(0, rgba(mulLight('#3E5A28', 0.45 + 0.55 * palette.light), 0.52));
    rg.addColorStop(1, rgba(palette.water.mid, 0));
    ctx.strokeStyle = rg;
    ctx.beginPath();
    ctx.moveTo(r.x, WY);
    ctx.quadraticCurveTo(r.x + r.lean * 0.15, (WY + endY) * 0.5, r.x + r.lean * 0.25, endY);
    ctx.stroke();
  }

  // Lily pad stems gently fading down into depth
  ctx.lineWidth = 1.1;
  for (const pad of LILY_PADS) {
    const fy = depthToStageY(floorDepthAt(WILLOW_WATER, pad.x));
    const endY = Math.min(fy, WY + 135);
    const lg = ctx.createLinearGradient(0, WY + 2, 0, endY);
    lg.addColorStop(0, rgba('#5E8F4A', 0.65));
    lg.addColorStop(1, rgba('#5E8F4A', fy <= endY ? 0.45 : 0));
    ctx.strokeStyle = lg;
    ctx.beginPath();
    ctx.moveTo(pad.x, WY + 2);
    ctx.quadraticCurveTo(pad.x - 6, (WY + endY) * 0.5, pad.x + 2, endY);
    ctx.stroke();
  }

  // 12 lush eelgrass clumps with inked silhouettes and soft leaf highlights
  const grassBase = mulLight('#3B6D38', 0.48 + 0.52 * palette.light);
  const grassTip = mulLight('#76B55A', 0.48 + 0.52 * palette.light);
  for (const clump of EELGRASS) {
    const fy = depthToStageY(floorDepthAt(WILLOW_WATER, clump.x));
    for (const blade of clump.list) {
      const bx = clump.x + blade.dx;
      const tipSw = Math.sin(0.8 * animTime + blade.phase) * 7 * sway;
      ctx.strokeStyle = rgba('#1D321C', 0.45);
      ctx.lineWidth = blade.w + 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, fy + 2);
      ctx.quadraticCurveTo(bx + tipSw * 0.4, fy - blade.h * 0.5, bx + tipSw, fy - blade.h);
      ctx.stroke();

      ctx.strokeStyle = blade.h > 80 ? grassTip : grassBase;
      ctx.lineWidth = blade.w * 0.82;
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws surface lily pads, lilies, and above-water reeds/cattails (§3.9 steps 4–5).
 */
export function drawWillowSurfacePlants(ctx, palette, animTime, wave = 1.0, sway = 1.0) {
  ctx.save();
  const l = 0.48 + 0.52 * palette.light;

  // Swaying curved reeds, flat marsh blades, and velvety cattails
  ctx.lineCap = 'round';
  for (const r of REEDS) {
    const angle = Math.sin(0.8 * animTime + r.phase) * 0.11 * sway;
    const tipX = r.x + r.lean + Math.sin(angle) * r.h;
    const tipY = WY - r.h * Math.cos(angle);
    const midX = r.x + (tipX - r.x) * 0.42;
    const midY = WY - r.h * 0.52;

    // Dark soft reed outline + shaded olive stem
    ctx.strokeStyle = rgba('#203116', 0.55);
    ctx.lineWidth = r.cattail ? 3.0 : 2.3;
    ctx.beginPath();
    ctx.moveTo(r.x, WY + 2);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = mulLight(r.i % 2 === 0 ? '#6A8A3C' : '#7E9D49', l);
    ctx.lineWidth = r.cattail ? 2.0 : 1.5;
    ctx.stroke();

    // Secondary curving marsh leaf blade beside base
    if (r.blade) {
      const bTipX = r.x + r.lean * 1.45 + (r.i % 2 === 0 ? 11 : -11);
      const bTipY = WY - r.h * 0.56;
      ctx.strokeStyle = mulLight('#557732', l);
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(r.x, WY + 1);
      ctx.quadraticCurveTo(r.x + (bTipX - r.x) * 0.35, WY - r.h * 0.45, bTipX, bTipY);
      ctx.stroke();
    }

    if (r.cattail) {
      const t = 0.74;
      const cx = (1 - t) * (1 - t) * r.x + 2 * (1 - t) * t * midX + t * t * tipX;
      const cy = (1 - t) * (1 - t) * (WY + 2) + 2 * (1 - t) * t * midY + t * t * tipY;
      ctx.fillStyle = mulLight('#5A3B22', l);
      ctx.strokeStyle = rgba('#2A1A0E', 0.65);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(cx - 2.8, cy - 9, 5.6, 17, 2.8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = rgba(mulLight('#B58456', l), 0.72);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 1.1, cy - 6.5);
      ctx.lineTo(cx - 1.1, cy + 5.5);
      ctx.stroke();
    }
  }

  // Scalloped veined lily pads & layered pink-and-cream water lilies
  const lightX = palette.celestial?.lightX ?? 480;
  for (const pad of LILY_PADS) {
    const py = surfaceY(pad.x, animTime, wave);
    const litSign = lightX >= pad.x ? 1 : -1;
    ctx.save();
    ctx.translate(pad.x, py);

    // Subtle directional water shadow ellipse under pad
    ctx.fillStyle = rgba('#112828', 0.42);
    ctx.beginPath();
    ctx.ellipse(-litSign * 1.6, 1.8, pad.rx + 1.6, pad.ry + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich green notched pad with directional highlight-to-shadow gradient
    const pg = ctx.createRadialGradient(litSign * pad.rx * 0.25, -0.6, 1, 0, 0, pad.rx);
    pg.addColorStop(0, mulLight('#76B15D', l));
    pg.addColorStop(0.72, mulLight('#488240', l));
    pg.addColorStop(1, mulLight('#2D572B', l));
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, pad.rx, pad.ry, 0, pad.notchAngle, Math.PI * 2 + pad.notchAngle - 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(mulLight('#93CF79', l), 0.84);
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Subtle radial leaf veins
    ctx.strokeStyle = rgba(mulLight('#A8DF8C', l), 0.32);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (const va of [pad.notchAngle + 1.0, pad.notchAngle + 2.4, pad.notchAngle + 3.8]) {
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(va) * pad.rx * 0.72, Math.sin(va) * pad.ry * 0.72);
    }
    ctx.stroke();

    if (pad.hasFlower) {
      // Back cream/rose sepals + front cupped petals + glowing golden stamen center
      const outerPetals = 7;
      for (let p = 0; p < outerPetals; p++) {
        const ang = -Math.PI + (p / (outerPetals - 1)) * Math.PI;
        const px = Math.cos(ang) * 5.2;
        const pyOff = Math.sin(ang) * 2.2 - 2.6;
        ctx.fillStyle = p % 2 === 0 ? '#E88EB0' : '#FAD5E4';
        ctx.strokeStyle = rgba('#8E4663', 0.45);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(px, pyOff, 3.6, 1.8, ang * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      for (let p = 0; p < 5; p++) {
        const ang = -Math.PI * 0.88 + (p / 4) * Math.PI * 0.76;
        const px = Math.cos(ang) * 3.0;
        const pyOff = Math.sin(ang) * 1.4 - 4.0;
        ctx.fillStyle = p % 2 === 0 ? '#FFF2F7' : '#F8BBD0';
        ctx.beginPath();
        ctx.ellipse(px, pyOff, 2.5, 1.4, ang * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.arc(0, -4.1, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws the wooden dock, lantern post, and woven creel basket (§3.9 steps 6–7).
 */
export function drawWillowDockForeground(ctx, palette, minute, catches = [], animTime = 12, reduceMotion = false) {
  const l = 0.45 + 0.55 * palette.light;
  const lightX = palette.celestial?.lightX ?? 480;
  const shDir = lightX >= 105 ? -1 : 1;
  const lanternLit = minute >= 1020 || minute < 420;
  const flicker = (lanternLit && !reduceMotion)
    ? (0.95 + 0.05 * Math.sin(animTime * 4.7) + 0.025 * Math.cos(animTime * 11.3))
    : 1.0;
  ctx.save();

  // Above-water timber piling heads meeting dock underside (x 30, 105, 180) with top AO shadow
  for (const px of [30, 105, 180]) {
    const pg = ctx.createLinearGradient(px - 7, 0, px + 7, 0);
    pg.addColorStop(0, mulLight('#3B271A', l));
    pg.addColorStop(0.35, mulLight('#684630', l));
    pg.addColorStop(1, mulLight('#301F15', l));
    ctx.fillStyle = pg;
    ctx.fillRect(px - 7, 274, 14, 10);
    // Contact AO directly under fascia beam
    ctx.fillStyle = rgba('#180E08', 0.52);
    ctx.fillRect(px - 7.5, 279, 15, 3.5);
    ctx.fillStyle = rgba('#4F6B3A', 0.82);
    ctx.beginPath();
    ctx.ellipse(px, 282, 8, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front chamfered dock fascia beam with deep shadow & wood grain
  const fg = ctx.createLinearGradient(0, 271, 0, 282);
  fg.addColorStop(0, mulLight('#4A2E1E', l));
  fg.addColorStop(0.35, mulLight('#6D452D', l));
  fg.addColorStop(1, mulLight('#382216', l));
  ctx.fillStyle = fg;
  ctx.fillRect(0, 271, 211, 10);
  ctx.strokeStyle = rgba('#25160E', 0.75);
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 271, 211, 10);

  // 10 weathered timber deck planks with wood grain, wet outer edge, nail heads, & lantern warmth
  const plankColors = ['#8B5A3C', '#966343', '#7E5035', '#905E3E'];
  for (let i = 0; i < 10; i++) {
    const bx = i * 21;
    const bw = Math.min(19.5, 210 - bx);
    if (bw <= 0) break;
    let baseHex = mulLight(plankColors[i % plankColors.length], l);
    if (i >= 8) baseHex = shadeHex(baseHex, 0.12); // damp weathered dock end
    ctx.fillStyle = baseHex;
    ctx.fillRect(bx, 267, bw, 6);

    // Warm edge highlight (stronger under the brass lantern x < 105)
    const warmBoost = lanternLit && bx < 105 ? 0.38 : 0.16;
    ctx.fillStyle = mixHex(mulLight('#C48A5A', l), '#FFD282', warmBoost);
    ctx.fillRect(bx, 267, bw, 1.5);

    // Wood grain stroke + dark plank seam
    ctx.strokeStyle = rgba(mulLight('#523220', l), 0.56);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(bx + 2, 270);
    ctx.lineTo(bx + bw - 3, 270);
    ctx.stroke();

    // Twin nail heads
    ctx.fillStyle = mulLight('#2B1D16', l);
    ctx.beginPath();
    ctx.arc(bx + 3, 269.5, 0.9, 0, Math.PI * 2);
    ctx.arc(bx + bw - 3, 269.5, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Seam shadow notch
    ctx.fillStyle = mulLight('#2F1D13', l);
    ctx.fillRect(bx + bw, 267, 1.5, 14);
  }

  // Directional deck cast shadows from lantern post and creel basket
  ctx.fillStyle = rgba('#1D120B', 0.36);
  ctx.beginPath();
  ctx.ellipse(18 + shDir * 8, 268.2, 11, 2.0, 0, 0, Math.PI * 2);
  ctx.ellipse(61 + shDir * 9, 268.2, 19, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tall notched timber lantern post + diagonal brace (x = 18, top y = 148)
  const postGrad = ctx.createLinearGradient(14, 0, 23, 0);
  postGrad.addColorStop(0, mulLight('#3B2619', l));
  postGrad.addColorStop(0.5, mulLight('#5D3D29', l));
  postGrad.addColorStop(1, mulLight('#2C1C12', l));
  ctx.fillStyle = postGrad;
  ctx.fillRect(14, 148, 8, 120);
  ctx.strokeStyle = rgba('#1E130C', 0.72);
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 148, 8, 120);
  // Post cap & cross arm
  ctx.fillStyle = mulLight('#4A3020', l);
  ctx.fillRect(12, 145, 12, 4);
  ctx.fillRect(14, 152, 34, 5);
  ctx.strokeRect(14, 152, 34, 5);
  // Diagonal support brace
  ctx.strokeStyle = mulLight('#4A3020', l);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(21, 173);
  ctx.lineTo(36, 156);
  ctx.stroke();

  // Warm ambient amber lantern halo washing dock, creel & Wren's shoulder
  if (lanternLit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloR = 118 * flicker;
    const g = ctx.createRadialGradient(42, 174, 3, 42, 178, haloR);
    g.addColorStop(0, rgba('#FFE08A', Math.min(0.62, 0.56 * flicker)));
    g.addColorStop(0.28, rgba('#FFAE48', 0.24 * flicker));
    g.addColorStop(0.65, rgba('#FF9B38', 0.08 * flicker));
    g.addColorStop(1, rgba('#FFC46B', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(42, 178, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hanging brass hook & chain
  ctx.strokeStyle = mulLight('#2D2018', l);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(42, 157);
  ctx.lineTo(42, 165);
  ctx.stroke();

  // Detailed brass & glass oil lantern (x ~ 34..50, y ~ 166..190)
  const brassDark = mulLight('#8A6624', l);
  const brassLit = mulLight('#E2B857', l);
  // Lantern glass body
  const glassGrad = ctx.createRadialGradient(42, 178, 1, 42, 178, 10);
  if (lanternLit) {
    glassGrad.addColorStop(0, '#FFF8D4');
    glassGrad.addColorStop(0.55, '#FFB84A');
    glassGrad.addColorStop(1, '#D67824');
  } else {
    glassGrad.addColorStop(0, '#CFE2EC');
    glassGrad.addColorStop(1, mulLight('#7D95A5', l));
  }
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.roundRect(35, 169, 14, 17, 2.5);
  ctx.fill();

  // Brass frame, side cage struts, dome cap, base saucer
  ctx.strokeStyle = brassDark;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(35, 169, 14, 17);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(39, 169);
  ctx.lineTo(39, 186);
  ctx.moveTo(45, 169);
  ctx.lineTo(45, 186);
  ctx.stroke();

  ctx.fillStyle = brassLit;
  ctx.beginPath();
  ctx.moveTo(32, 169);
  ctx.lineTo(42, 163);
  ctx.lineTo(52, 169);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = brassDark;
  ctx.stroke();

  ctx.fillStyle = brassLit;
  ctx.fillRect(33, 186, 18, 3.5);
  ctx.strokeRect(33, 186, 18, 3.5);

  // Inner teardrop wick flame
  if (lanternLit) {
    ctx.fillStyle = '#FFFCE6';
    ctx.beginPath();
    ctx.ellipse(42, 178, 2.2 * (0.94 + 0.06 * flicker), 4.2 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-woven rattan wicker creel basket (x = 46..78, y = 244..268)
  const creelGrad = ctx.createLinearGradient(46, 245, 78, 267);
  creelGrad.addColorStop(0, mulLight('#C79E5C', l));
  creelGrad.addColorStop(0.6, mulLight('#A47C42', l));
  creelGrad.addColorStop(1, mulLight('#7C5B2E', l));
  ctx.fillStyle = creelGrad;
  ctx.strokeStyle = rgba('#2B1D12', 0.78);
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.roundRect(46, 247, 31, 20, 4.5);
  ctx.fill();
  ctx.stroke();

  // Basketweave horizontal & vertical cane slats + leather shoulder strap
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(mulLight('#6E4E24', l), 0.72);
  ctx.lineWidth = 1.0;
  for (let y = 251; y <= 264; y += 4.5) {
    ctx.beginPath();
    ctx.moveTo(46, y);
    ctx.lineTo(77, y);
    ctx.stroke();
  }
  for (let x = 51; x <= 73; x += 5.5) {
    ctx.beginPath();
    ctx.moveTo(x, 247);
    ctx.lineTo(x, 267);
    ctx.stroke();
  }
  ctx.restore();

  // Up to 3 painted fish tails sticking out when the day has catches (drawn before front rim of lid!)
  const tailColors = ['#7CC0A8', '#D89238', '#C9B24A'];
  const shown = Math.min(3, catches.length);
  for (let i = 0; i < shown; i++) {
    const tx = 53 + i * 7.5;
    const tCol = tailColors[i % tailColors.length];
    ctx.fillStyle = mulLight(tCol, l);
    ctx.strokeStyle = rgba('#2B1D12', 0.65);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(tx, 246);
    ctx.lineTo(tx - 4.5, 236 + (i % 2) * 2);
    ctx.lineTo(tx, 239 + (i % 2) * 2);
    ctx.lineTo(tx + 4.5, 236 + (i % 2) * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Slightly ajar wicker lid + leather buckle strap
  ctx.save();
  ctx.translate(45, 245);
  ctx.rotate(-0.08);
  ctx.fillStyle = mulLight('#BA8E4E', l);
  ctx.strokeStyle = rgba('#2B1D12', 0.78);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(0, -1, 33, 5.5, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = mulLight('#5E3B22', l);
  ctx.fillRect(60, 248, 4.5, 8);
  ctx.fillStyle = '#D8B45A';
  ctx.fillRect(60.6, 252, 3.3, 2.2);

  ctx.restore();
}

/**
 * Draws day dragonflies and dusk/night fireflies over Willow Dock (§3.9 step 8).
 */
export function drawWillowLife(ctx, minute, animTime, reduceMotion = false) {
  ctx.save();
  // Distant gliding V-wing valley birds in day and dusk
  if (minute >= 340 && minute <= 1160) {
    ctx.strokeStyle = rgba('#2B2630', 0.45);
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    for (let b = 0; b < 4; b++) {
      const bx = 430 + b * 24 + Math.sin(animTime * 0.25 + b) * 10;
      const by = 96 - b * 8 + Math.cos(animTime * 0.5 + b) * 4;
      const flap = Math.sin(animTime * 3.8 + b * 1.3) * 1.6;
      const span = 5.5 - b * 0.6;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - flap);
      ctx.quadraticCurveTo(bx - span * 0.4, by - 2.5, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.4, by - 2.5, bx + span, by - flap);
      ctx.stroke();
    }
  }

  if (minute >= 360 && minute < 1020) {
    // Two delicate dragonflies darting over the right-side reeds (never blurry ovals in open water)
    for (let i = 0; i < 2; i++) {
      const dx = 678 + i * 74 + Math.sin(animTime * (1.7 + i * 0.4) + i) * 26;
      const dy = 240 + Math.cos(animTime * (2.3 + i * 0.5) + i * 2) * 11;
      ctx.strokeStyle = '#2B6E8C';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dx - 4.5, dy);
      ctx.lineTo(dx + 4.5, dy);
      ctx.stroke();
      ctx.fillStyle = '#38A2B8';
      ctx.beginPath();
      ctx.arc(dx + 3.2, dy, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba('#F4F9FF', 0.65);
      ctx.lineWidth = 0.8;
      const wingTilt = Math.sin(animTime * 28 + i) * 0.22;
      ctx.beginPath();
      ctx.ellipse(dx - 0.5, dy - 2.4, 3.6, 1.1, -0.42 + wingTilt, 0, Math.PI * 2);
      ctx.ellipse(dx + 1.2, dy - 2.4, 3.6, 1.1, 0.42 - wingTilt, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (minute >= 1020) {
    const blinkScale = reduceMotion ? 0.5 : 1.0;
    for (const f of FIREFLIES) {
      const fx = f.x + Math.sin(animTime * 0.55 * f.speed + f.phase) * 18;
      const fy = f.y + Math.cos(animTime * 0.7 * f.speed + f.phase) * 10;
      const blink = Math.max(0, Math.sin(animTime * 2.2 * blinkScale + f.phase * 2));
      if (blink <= 0.15) continue;

      const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 8);
      g.addColorStop(0, rgba('#E8FF8A', 0.5 * blink));
      g.addColorStop(1, rgba('#E8FF8A', 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba('#E8FF8A', blink);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
