// Paints Willow Dock land, weeping willows, reeds, lily pads, dock, creel, life, and underwater props (§3.9).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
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
    h: 84,
    w: 0.78,
    lean: -12,
    crownProfile: [
      [-18, -2, 16, 13, 0],
      [12, 4, 15, 11, 0],
      [-26, 8, 13, 10, 1],
      [4, -8, 18, 14, 2],
      [-12, -12, 14, 11, 2],
      [-20, -18, 12, 9, 3],
    ],
    boughs: [
      { cx: -14, cy: -14, tx: -30, ty: -8 },
      { cx: 6, cy: -16, tx: 22, ty: -6 },
      { cx: -6, cy: -22, tx: -12, ty: -28 },
    ],
    strands: buildWillowStrands(696, 84, 0.78, 0, -12, 24),
  },
  {
    id: 'elder',
    x: 822,
    h: 126,
    w: 1.08,
    lean: 6,
    crownProfile: [
      [-32, 10, 22, 16, 0],
      [28, 12, 21, 15, 0],
      [-12, 14, 26, 17, 1],
      [14, 8, 22, 15, 1],
      [-28, -5, 20, 15, 1],
      [24, -4, 19, 14, 2],
      [-6, -12, 24, 17, 2],
      [12, -16, 18, 13, 3],
      [-18, -20, 15, 11, 3],
      [2, -25, 14, 10, 3],
    ],
    boughs: [
      { cx: -22, cy: -8, tx: -40, ty: -14 },
      { cx: 18, cy: -10, tx: 36, ty: -8 },
      { cx: -8, cy: -18, tx: -16, ty: -30 },
      { cx: 10, cy: -16, tx: 20, ty: -28 },
    ],
    strands: buildWillowStrands(822, 126, 1.08, 1, 6, 36),
  },
  {
    id: 'tall-bank',
    x: 932,
    h: 112,
    w: 0.94,
    lean: -7,
    crownProfile: [
      [-24, 12, 20, 14, 0],
      [14, 10, 22, 16, 0],
      [-18, -4, 19, 15, 1],
      [8, -2, 21, 15, 1],
      [-8, -15, 17, 12, 2],
      [12, -14, 16, 12, 2],
      [-14, -22, 13, 9, 3],
    ],
    boughs: [
      { cx: -16, cy: -8, tx: -32, ty: -12 },
      { cx: 12, cy: -8, tx: 26, ty: -4 },
      { cx: -2, cy: -18, tx: -8, ty: -26 },
    ],
    strands: buildWillowStrands(932, 112, 0.94, 2, -7, 30),
  },
];

function buildWillowStrands(tx, h, wScale, idx, leanX = 0, count = 30) {
  const rng = createRandom(hashSeed('willow-v4', 'tree', idx));
  const colors = ['#457034', '#669444', '#345528', '#83AA4E'];
  const strands = [];
  for (let i = 0; i < count; i++) {
    const norm = (i / Math.max(1, count - 1)) * 2 - 1;
    const archSpan = 46 * wScale;
    const startX = tx + leanX * 0.45 + norm * archSpan + rng.range(-5, 5);
    const crownCurve = Math.pow(norm, 2) * (18 * wScale);
    const startY = 232 - h + 12 + crownCurve + rng.range(-6, 7);
    const hangLen = h * rng.range(0.38, 0.78) * (1 - Math.abs(norm) * 0.2);
    const endY = Math.min(231, startY + hangLen);
    const endX = startX + norm * (10 * wScale) + rng.range(-6, 6);
    strands.push({
      i,
      startX,
      startY,
      endX,
      endY,
      color: colors[i % colors.length],
      lightSide: norm < 0.12,
      hasLeafTicks: i % 2 === 0 || i % 5 === 0,
    });
  }
  return strands;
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
  const passDip = 22 * Math.exp(-Math.pow((x - 610) / 145, 2));
  return 162 + passDip + 16 * Math.sin(0.0052 * x + 0.9) + 8 * Math.sin(0.015 * x + 0.3);
}

function midHillY(x) {
  const passDip = 26 * Math.exp(-Math.pow((x - 600) / 170, 2));
  return 184 + passDip + 12 * Math.sin(0.0075 * x + 1.8) + 6 * Math.sin(0.021 * x + 2.1);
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
  ctx.save();
  ctx.lineWidth = 1.6;
  for (let x = 0; x < STAGE_WIDTH; x += 12) {
    const dist = Math.abs(x + 6 - lightX);
    const alpha = Math.max(0, 0.42 * (1 - dist / 540));
    if (alpha <= 0.02) continue;
    ctx.strokeStyle = rgba(palette.rim, alpha);
    ctx.beginPath();
    ctx.moveTo(x, yFn(x) - 1);
    ctx.lineTo(x + 12, yFn(x + 12) - 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function paintWillowFarLand(ctx, palette, weatherId) {
  let topCol = landLayerColor('#6A7E78', palette.haze, palette.light, 0.34);
  let botCol = mixHex(topCol, palette.haze, 0.42);
  if (weatherId === 'fog') {
    topCol = mixHex(topCol, palette.haze, 0.32);
    botCol = mixHex(botCol, palette.haze, 0.32);
  }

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
  drawLandRim(ctx, farHillY, palette);
}

export function paintWillowMidLand(ctx, palette, weatherId) {
  let midCol = landLayerColor('#56734E', palette.haze, palette.light, 0.56);
  let midBot = mixHex(midCol, palette.haze, 0.25);
  let shoreCol = landLayerColor('#42633D', palette.haze, palette.light, 0.78);
  if (weatherId === 'fog') {
    midCol = mixHex(midCol, palette.haze, 0.3);
    midBot = mixHex(midBot, palette.haze, 0.3);
    shoreCol = mixHex(shoreCol, palette.haze, 0.28);
  }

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

  // Diverse distant hillside trees & groves (mix of spires, spreading oaks, and irregular thickets)
  const treeDark = mixHex(midCol, '#223A27', 0.44);
  const treeMid = mixHex(midCol, '#365A35', 0.34);
  const treeWarm = mixHex(midCol, '#5A783C', 0.32);
  const treeLit = mixHex(midCol, palette.rim || '#F4C87A', 0.26);
  for (const t of MID_TREES) {
    const ty = midHillY(t.x) + t.shiftY;
    if (t.kind === 'spire') {
      ctx.fillStyle = t.hueShift > 0 ? treeMid : treeDark;
      ctx.beginPath();
      ctx.moveTo(t.x + t.lean, ty - t.ry);
      ctx.quadraticCurveTo(t.x - t.rx * 0.85, ty - t.ry * 0.45, t.x - t.rx * 0.65, ty + 2);
      ctx.lineTo(t.x + t.rx * 0.65, ty + 2);
      ctx.quadraticCurveTo(t.x + t.rx * 0.9, ty - t.ry * 0.4, t.x + t.lean, ty - t.ry);
      ctx.fill();
      ctx.fillStyle = rgba(treeLit, 0.28);
      ctx.beginPath();
      ctx.ellipse(t.x + t.rx * 0.18 + t.lean * 0.5, ty - t.ry * 0.58, t.rx * 0.42, t.ry * 0.32, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.kind === 'oak') {
      for (let l = 0; l < t.lobeCount; l++) {
        const ang = (l / t.lobeCount) * Math.PI * 1.4 - Math.PI * 0.7;
        const ox = Math.sin(ang) * t.rx * 0.62 + t.lean * 0.4;
        const oy = -Math.cos(ang) * t.ry * 0.52 - t.ry * 0.22;
        ctx.fillStyle = l === 0 ? treeDark : l % 2 === 0 ? treeWarm : treeMid;
        ctx.beginPath();
        ctx.ellipse(t.x + ox, ty + oy, t.rx * (0.45 + (l % 3) * 0.1), t.ry * (0.48 + (l % 2) * 0.1), ox * 0.015, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rgba(treeLit, 0.36);
      ctx.beginPath();
      ctx.ellipse(t.x + t.rx * 0.24, ty - t.ry * 0.56, t.rx * 0.42, t.ry * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let l = 0; l < 3; l++) {
        const ox = (l - 1) * t.rx * 0.55;
        ctx.fillStyle = l === 1 ? treeMid : treeDark;
        ctx.beginPath();
        ctx.ellipse(t.x + ox, ty - t.ry * (l === 1 ? 0.45 : 0.25), t.rx * 0.52, t.ry * 0.52, 0, 0, Math.PI * 2);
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

  // Soft blurry tree & hill reflection smudges along perspective shoreline
  for (const t of MID_TREES) {
    if (t.x < 240 || t.x > 660) continue;
    const refTop = midHillY(t.x) + 18;
    if (refTop < WY - 10) {
      ctx.fillStyle = rgba(treeDark, 0.16);
      ctx.beginPath();
      ctx.ellipse(t.x, refTop + 10, t.rx * 0.7, t.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft feathered horizontal solar reflection bloom across perspective lake (zero hard polygon edges)
  const lightX = palette.celestial?.lightX ?? 600;
  for (let row = 0; row < 12; row++) {
    const f = row / 11;
    const ry = SHORE_Y + f * (WY - SHORE_Y);
    const halfW = 55 + f * 150;
    const h = 7 + f * 4;
    const rowAlpha = (palette.isNight ? 0.14 : 0.28) * (1 - f * 0.45);
    const hg = ctx.createLinearGradient(lightX - halfW, 0, lightX + halfW, 0);
    hg.addColorStop(0, rgba(palette.glow, 0));
    hg.addColorStop(0.32, rgba(palette.glow, rowAlpha * 0.65));
    hg.addColorStop(0.5, rgba(palette.core, rowAlpha));
    hg.addColorStop(0.68, rgba(palette.glow, rowAlpha * 0.65));
    hg.addColorStop(1, rgba(palette.glow, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(lightX - halfW, ry - h * 0.5, halfW * 2, h);
  }

  // Layer 3: near shore left grassy slope & right willow bank curving smoothly down to SHORE_Y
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
  lbg.addColorStop(0, shoreCol);
  lbg.addColorStop(1, shadeHex(shoreCol, 0.28));
  ctx.fillStyle = lbg;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(STAGE_WIDTH, 240);
  ctx.quadraticCurveTo(790, 238, 668, 224);
  for (let x = 668; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, nearBankY(x));
  }
  ctx.lineTo(STAGE_WIDTH, 240);
  ctx.closePath();
  const rbg = ctx.createLinearGradient(0, 196, 0, 244);
  rbg.addColorStop(0, shoreCol);
  rbg.addColorStop(1, shadeHex(shoreCol, 0.28));
  ctx.fillStyle = rbg;
  ctx.fill();

  // Left-shore distinct woodland trees (no cloned silhouettes!)
  const leafDeep = landLayerColor('#2A4926', palette.haze, palette.light, 0.86);
  const leafMid = landLayerColor('#446F35', palette.haze, palette.light, 0.86);
  const leafOlive = landLayerColor('#6A9241', palette.haze, palette.light, 0.86);
  const leafLit = landLayerColor('#8CAE52', palette.haze, palette.light, 0.86);

  // 1. Far-left slender pale-bark birch/alder framing dock lantern cleanly
  {
    const tx = 16;
    const by = 204;
    ctx.fillStyle = mulLight('#7D6B5E', palette.light);
    ctx.beginPath();
    ctx.moveTo(tx - 4, by + 2);
    ctx.quadraticCurveTo(tx - 1, by - 36, tx + 2, by - 66);
    ctx.lineTo(tx + 5, by - 66);
    ctx.quadraticCurveTo(tx + 3, by - 36, tx + 4, by + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#3A2E25', 0.55);
    ctx.lineWidth = 1.2;
    for (const ky of [-18, -32, -48]) {
      ctx.beginPath();
      ctx.moveTo(tx - 1, by + ky);
      ctx.lineTo(tx + 3.5, by + ky);
      ctx.stroke();
    }
    for (const [ox, oy, rx, ry, col] of [
      [-6, -54, 15, 11, leafDeep],
      [14, -60, 17, 12, leafMid],
      [2, -74, 19, 14, leafMid],
      [16, -72, 13, 10, leafLit],
      [-2, -82, 12, 9, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.94);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, ox * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Left cove spreading meadow oak with crooked dark trunk, visible forks & airy multi-tone canopy
  {
    const tx = 224;
    const by = 216;
    const bark = mulLight('#4B3221', palette.light);
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(tx - 5.5, by + 3);
    ctx.quadraticCurveTo(tx - 4, by - 18, tx - 1, by - 34);
    ctx.lineTo(tx + 3, by - 34);
    ctx.quadraticCurveTo(tx + 2, by - 16, tx + 5.5, by + 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = bark;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + 1, by - 26);
    ctx.quadraticCurveTo(tx - 10, by - 38, tx - 20, by - 42);
    ctx.moveTo(tx + 1, by - 30);
    ctx.quadraticCurveTo(tx + 12, by - 42, tx + 22, by - 44);
    ctx.moveTo(tx + 1, by - 32);
    ctx.lineTo(tx - 2, by - 48);
    ctx.stroke();
    for (const [ox, oy, rx, ry, col] of [
      [-18, -42, 15, 11, leafDeep],
      [19, -40, 16, 11, leafDeep],
      [-8, -50, 17, 13, leafMid],
      [10, -49, 18, 12, leafOlive],
      [2, -60, 16, 12, leafOlive],
      [15, -56, 12, 9, leafLit],
      [-4, -63, 10, 8, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.94);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, ox * 0.015, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Slim leaning waterside sapling curving delicately over the left cove bank (x ~ 266)
  {
    const tx = 266;
    const by = 222;
    ctx.strokeStyle = mulLight('#5B412D', palette.light);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, by + 1);
    ctx.quadraticCurveTo(tx + 6, by - 16, tx + 11, by - 30);
    ctx.moveTo(tx + 5, by - 16);
    ctx.lineTo(tx - 4, by - 25);
    ctx.stroke();
    for (const [ox, oy, rx, ry, col] of [
      [-4, -26, 7, 5.5, leafMid],
      [11, -30, 9.5, 6.5, leafOlive],
      [15, -35, 6.5, 5, leafLit],
    ]) {
      ctx.fillStyle = rgba(col, 0.92);
      ctx.beginPath();
      ctx.ellipse(tx + ox, by + oy, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Varied irregular creekside shrubs (no repeated 3-bubble symmetry)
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
    ctx.fillStyle = leafDeep;
    ctx.beginPath();
    ctx.ellipse(bx - br * 0.48, by - br * 0.22, br * 0.74, br * 0.52, skew, 0, Math.PI * 2);
    ctx.ellipse(bx + br * 0.42, by - br * 0.18, br * 0.64, br * 0.48, -skew, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = leafMid;
    ctx.beginPath();
    ctx.ellipse(bx + br * skew * 0.3, by - br * 0.46, br * 0.78, br * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(leafLit, 0.76);
    ctx.beginPath();
    ctx.ellipse(bx + br * 0.22, by - br * 0.64, br * 0.42, br * 0.28, skew * 0.5, 0, Math.PI * 2);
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

    // Ground bank shadow pool
    ctx.fillStyle = rgba('#1D2E1A', 0.24);
    ctx.beginPath();
    ctx.ellipse(tree.x + 2, bankBaseY + 2, 26 * sc, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Unique curved gnarled bark trunk & flared surface roots per willow
    ctx.fillStyle = trunkDark;
    ctx.beginPath();
    ctx.moveTo(tree.x - 10 * sc, bankBaseY + 5);
    ctx.quadraticCurveTo(tree.x - 4 * sc + leanX * 0.15, bankBaseY - tree.h * 0.24, forkX - 4 * sc, topY + 12);
    ctx.lineTo(forkX + 4 * sc, topY + 12);
    ctx.quadraticCurveTo(tree.x + 5 * sc + leanX * 0.2, bankBaseY - tree.h * 0.26, tree.x + 11 * sc, bankBaseY + 5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = trunkMid;
    ctx.lineWidth = 2.0 * sc;
    ctx.beginPath();
    ctx.moveTo(tree.x - 1.5 * sc, bankBaseY + 2);
    ctx.quadraticCurveTo(tree.x + leanX * 0.2, bankBaseY - tree.h * 0.3, forkX - 1 * sc, topY + 14);
    ctx.stroke();
    ctx.strokeStyle = rgba(trunkRim, 0.56);
    ctx.lineWidth = 1.2 * sc;
    ctx.beginPath();
    ctx.moveTo(tree.x - 3.5 * sc, bankBaseY + 2);
    ctx.quadraticCurveTo(tree.x - 2 * sc + leanX * 0.2, bankBaseY - tree.h * 0.28, forkX - 2.8 * sc, topY + 16);
    ctx.stroke();

    // Custom branching limbs visible cleanly through airy crown gaps
    ctx.strokeStyle = trunkDark;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.8 * sc;
    ctx.beginPath();
    for (const b of tree.boughs) {
      ctx.moveTo(forkX, topY + 14);
      ctx.quadraticCurveTo(forkX + b.cx * sc, topY + b.cy * sc, forkX + b.tx * sc, topY + b.ty * sc);
    }
    ctx.stroke();

    // Asymmetrical painterly 4-tone foliage lobes (unique per tree!)
    const domeY = bankBaseY - tree.h + 18;
    const crownSway = 2.0 * sway * Math.sin(0.7 * animTime + tree.x * 0.02);
    const litSign = lightX < tree.x ? -1 : 1;

    for (const [ox, oy, rx, ry, tIdx] of tree.crownProfile) {
      ctx.fillStyle = rgba(tones[tIdx], 0.94);
      ctx.beginPath();
      ctx.ellipse(forkX + ox * sc + crownSway, domeY + oy * sc, rx * sc, ry * sc, ox * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle sunlit rim arcs hugging irregular top lobes
    ctx.strokeStyle = rgba(palette.rim || '#F4CA74', 0.32);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(forkX + litSign * 10 * sc + crownSway, domeY - 14 * sc, 16 * sc, -Math.PI * 0.85, -Math.PI * 0.2);
    ctx.stroke();

    // Cascading hanging willow vines with varied leaf ticks
    for (const s of tree.strands) {
      const dxSway = 3.6 * sway * Math.sin(0.7 * animTime + s.i * 0.37);
      const col = landLayerColor(s.color, palette.haze, palette.light, 0.86);
      const midX = (s.startX + s.endX) * 0.5 + dxSway;
      const midY = (s.startY + s.endY) * 0.5;
      const tipX = s.endX + dxSway * 1.15;

      ctx.strokeStyle = rgba(col, 0.88);
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(s.startX + crownSway * 0.5, s.startY);
      ctx.quadraticCurveTo(midX, midY, tipX, s.endY);
      ctx.stroke();

      if (s.hasLeafTicks) {
        const onLightSide = lightX < tree.x ? s.lightSide : !s.lightSide;
        ctx.fillStyle = onLightSide
          ? rgba(mulLight('#9FC264', palette.light), 0.78)
          : rgba(col, 0.86);
        for (let k = 1; k <= 3; k++) {
          const tf = k * 0.25;
          const lx = (1 - tf) * (1 - tf) * (s.startX + crownSway * 0.5) + 2 * (1 - tf) * tf * midX + tf * tf * tipX;
          const ly = (1 - tf) * (1 - tf) * s.startY + 2 * (1 - tf) * tf * midY + tf * tf * s.endY;
          ctx.beginPath();
          ctx.ellipse(lx + (k % 2 === 0 ? 1.8 : -1.8), ly, 1.3, 2.8, k % 2 === 0 ? 0.35 : -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

/**
 * Cached heavy static Willow underwater rocks and detailed sunken wooden rowboat (§3.9 step 9).
 */
export function paintWillowUnderwaterStatic(ctx, palette) {
  ctx.save();

  // 12 detailed river boulders with ink silhouettes, top bevels, and moss cushions
  for (const st of STONES) {
    const sy = depthToStageY(floorDepthAt(WILLOW_WATER, st.x)) + 2;
    const baseCol = mulLight('#475E5E', 0.48 + 0.52 * palette.light);
    const topCol = mulLight('#6F8D86', 0.48 + 0.52 * palette.light);
    const stoneGrad = ctx.createLinearGradient(st.x, sy - st.ry, st.x, sy + 2);
    stoneGrad.addColorStop(0, topCol);
    stoneGrad.addColorStop(0.55, baseCol);
    stoneGrad.addColorStop(1, mixHex(baseCol, palette.water.floorTop, 0.65));

    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    ctx.ellipse(st.x, sy, st.rx, st.ry, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba('#182422', 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (st.hasMoss) {
      ctx.fillStyle = rgba(mulLight('#4F7F42', 0.55 + 0.45 * palette.light), 0.72);
      ctx.beginPath();
      ctx.ellipse(st.x - st.rx * 0.18, sy - st.ry * 0.72, st.rx * 0.48, st.ry * 0.25, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hero Sunken Wooden Rowboat resting visibly in the Sunken Hollow (x ~ 765, tilted -8 deg)
  const boatX = 768;
  const boatY = depthToStageY(floorDepthAt(WILLOW_WATER, boatX)) - 14;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.rotate((-7 * Math.PI) / 180);

  const plankMain = mixHex('#5D4735', palette.water.deep, 0.32);
  const plankDark = mixHex('#382B21', palette.water.deep, 0.4);
  const plankHi = mixHex('#85684D', palette.water.mid, 0.35);

  // Soft sediment shadow under keel
  ctx.fillStyle = rgba('#14201E', 0.52);
  ctx.beginPath();
  ctx.ellipse(0, 22, 86, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Interior cavity behind front gunwale
  ctx.fillStyle = plankDark;
  ctx.beginPath();
  ctx.moveTo(-78, -12);
  ctx.quadraticCurveTo(0, -24, 82, -10);
  ctx.quadraticCurveTo(2, 6, -78, -12);
  ctx.closePath();
  ctx.fill();

  // 5 internal curved oak ribs + cross bench seat
  ctx.strokeStyle = rgba(plankHi, 0.55);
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
  ctx.strokeStyle = rgba('#1C1612', 0.72);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Clinker horizontal plank seams along hull
  ctx.strokeStyle = rgba('#251C16', 0.52);
  ctx.lineWidth = 1.1;
  for (const py of [-4, 4, 12]) {
    ctx.beginPath();
    ctx.moveTo(-70 + Math.abs(py), py);
    ctx.quadraticCurveTo(2, py + 7, 72 - Math.abs(py), py + 2);
    ctx.stroke();
  }

  // Gunwale top rim highlight + broken oar leaning across
  ctx.strokeStyle = rgba(plankHi, 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-82, -12);
  ctx.quadraticCurveTo(4, -1, 86, -10);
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
  ctx.fillStyle = rgba('#49793D', 0.72);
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

    // Underwater water tint veil fading toward lakebed
    const wg = ctx.createLinearGradient(0, WY, 0, floorY);
    wg.addColorStop(0, rgba(palette.water.mid, 0.34));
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
  for (const pad of LILY_PADS) {
    const py = surfaceY(pad.x, animTime, wave);
    ctx.save();
    ctx.translate(pad.x, py);

    // Subtle water shadow ellipse
    ctx.fillStyle = rgba('#183635', 0.34);
    ctx.beginPath();
    ctx.ellipse(0, 1.5, pad.rx + 1.5, pad.ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich green notched pad with pale center-to-rim gradient
    const pg = ctx.createRadialGradient(0, -0.4, 1, 0, 0, pad.rx);
    pg.addColorStop(0, mulLight('#6EA657', l));
    pg.addColorStop(0.75, mulLight('#488240', l));
    pg.addColorStop(1, mulLight('#346331', l));
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, pad.rx, pad.ry, 0, pad.notchAngle, Math.PI * 2 + pad.notchAngle - 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(mulLight('#8EC775', l), 0.82);
    ctx.lineWidth = 0.9;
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
  const lanternLit = minute >= 1020 || minute < 420;
  const flicker = (lanternLit && !reduceMotion)
    ? (0.95 + 0.05 * Math.sin(animTime * 4.7) + 0.025 * Math.cos(animTime * 11.3))
    : 1.0;
  ctx.save();

  // Above-water timber piling heads meeting dock underside (x 30, 105, 180)
  for (const px of [30, 105, 180]) {
    const pg = ctx.createLinearGradient(px - 7, 0, px + 7, 0);
    pg.addColorStop(0, mulLight('#3B271A', l));
    pg.addColorStop(0.35, mulLight('#684630', l));
    pg.addColorStop(1, mulLight('#301F15', l));
    ctx.fillStyle = pg;
    ctx.fillRect(px - 7, 274, 14, 10);
    ctx.fillStyle = rgba('#4F6B3A', 0.82);
    ctx.beginPath();
    ctx.ellipse(px, 281, 8, 3.2, 0, 0, Math.PI * 2);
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

  // 10 weathered timber deck planks with wood grain, nail heads, and dusk/lantern top highlights
  const plankColors = ['#8B5A3C', '#966343', '#7E5035', '#905E3E'];
  for (let i = 0; i < 10; i++) {
    const bx = i * 21;
    const bw = Math.min(19.5, 210 - bx);
    if (bw <= 0) break;
    const baseHex = mulLight(plankColors[i % plankColors.length], l);
    ctx.fillStyle = baseHex;
    ctx.fillRect(bx, 267, bw, 6);

    // Warm edge highlight (stronger under the brass lantern x < 90)
    const warmBoost = lanternLit && bx < 105 ? 0.35 : 0.14;
    ctx.fillStyle = mixHex(mulLight('#C48A5A', l), '#FFD282', warmBoost);
    ctx.fillRect(bx, 267, bw, 1.5);

    // Wood grain stroke + dark plank seam
    ctx.strokeStyle = rgba(mulLight('#523220', l), 0.52);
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
    // Two dragonflies darting over the reeds
    for (let i = 0; i < 2; i++) {
      const dx = 520 + i * 58 + Math.sin(animTime * (1.7 + i * 0.4) + i) * 32;
      const dy = 236 + Math.cos(animTime * (2.3 + i * 0.5) + i * 2) * 14;
      ctx.strokeStyle = '#4FA3D9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx - 5, dy);
      ctx.lineTo(dx + 5, dy);
      ctx.stroke();
      ctx.fillStyle = rgba('#F4F9FF', 0.35);
      const wingTilt = Math.sin(animTime * 28 + i) * 0.25;
      ctx.beginPath();
      ctx.ellipse(dx - 1, dy - 3, 4, 1.6, -0.4 + wingTilt, 0, Math.PI * 2);
      ctx.ellipse(dx + 1, dy - 3, 4, 1.6, 0.4 - wingTilt, 0, Math.PI * 2);
      ctx.fill();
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
