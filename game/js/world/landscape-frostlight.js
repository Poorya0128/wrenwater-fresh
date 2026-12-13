// Paints Frostlight Shelf jagged peaks, snowy pines, snowbanks, ice slab, three holes, hut, bucket, and underwater ice details (§3.9).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT, WY, depthToStageY, floorDepthAt, waterById } from '../data/waters.js';
import { landLayerColor } from './palette-clock.js';

const FROSTLIGHT_WATER = waterById('frostlight');
const ICE_TOP = 266;
const ICE_BOTTOM = 292;
const HOLES = FROSTLIGHT_WATER.holes;

function triWave(t) {
  const f = t - Math.floor(t);
  return 1 - Math.abs(f * 2 - 1);
}

function peakY(x) {
  const r1 = triWave(0.0022 * x + 0.15) * 68;
  const r2 = triWave(0.0061 * x + 0.55) * 32;
  const r3 = Math.sin(0.019 * x + 1.1) * 10;
  return 216 - r1 - r2 - r3;
}

function bankY(x) {
  return 248 + 7 * Math.sin(0.008 * x + 0.7) + 4 * Math.sin(0.021 * x + 1.4);
}

const PINES = (() => {
  const rng = createRandom(hashSeed('frostlight', 'pines'));
  const list = [];
  for (let i = 0; i < 24; i++) {
    const leftSide = i < 10;
    const x = leftSide
      ? 12 + i * 31 + rng.range(-6, 6)
      : 440 + (i - 10) * 37 + rng.range(-7, 7);
    const baseY = 250 + rng.range(-6, 5);
    const h = rng.range(40, 64);
    const w = rng.range(18, 30);
    list.push({ x, baseY, h, w });
  }
  return list;
})();

const CRACKS = (() => {
  const rng = createRandom(hashSeed('frostlight', 'cracks'));
  return Array.from({ length: 10 }, (_, i) => {
    const x0 = 140 + i * 78 + rng.range(-18, 18);
    const y0 = ICE_TOP + rng.range(3, 9);
    const x1 = x0 + rng.range(-28, 28);
    const y1 = y0 + rng.range(8, 16);
    const bx = x0 + (x1 - x0) * 0.55;
    const by = y0 + (y1 - y0) * 0.55;
    const x2 = bx + rng.range(-16, 16);
    const y2 = by + rng.range(-4, 8);
    return { x0, y0, x1, y1, bx, by, x2, y2 };
  });
})();

const ICICLES = (() => {
  const rng = createRandom(hashSeed('frostlight', 'icicles'));
  const list = [];
  for (let x = 22; x < STAGE_WIDTH - 16; x += 26) {
    if (HOLES.some((h) => Math.abs(x - h.x) < 28)) continue;
    list.push({
      x: x + rng.range(-6, 6),
      w: rng.range(3, 6),
      len: rng.range(4, 12),
    });
  }
  return list;
})();

const UNDER_CRYSTALS = (() => {
  const rng = createRandom(hashSeed('frostlight', 'crystals'));
  return Array.from({ length: 9 }, (_, i) => ({
    x: 215 + i * 82 + rng.range(-14, 14),
    len: rng.range(16, 30),
    w: rng.range(7, 13),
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
  const rng = createRandom(hashSeed('frostlight', 'rocks'));
  return Array.from({ length: 8 }, () => ({
    x: rng.range(220, 910),
    rx: rng.range(10, 22),
    ry: rng.range(6, 11),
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

function drawRimCurve(ctx, yFn, palette) {
  const lightX = palette.celestial.lightX;
  ctx.save();
  ctx.lineWidth = 1.5;
  for (let x = 0; x < STAGE_WIDTH; x += 12) {
    const dist = Math.abs(x + 6 - lightX);
    const alpha = Math.max(0, 0.35 * (1 - dist / 520));
    if (alpha <= 0.02) continue;
    ctx.strokeStyle = rgba(palette.rim, alpha);
    ctx.beginPath();
    ctx.moveTo(x, yFn(x) - 1);
    ctx.lineTo(x + 12, yFn(x + 12) - 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFar(ctx, palette, weatherId) {
  let rockCol = landLayerColor(palette.isNight ? '#34496D' : '#738DB5', palette.haze, palette.light, 0.35);
  if (weatherId === 'fog') rockCol = mixHex(rockCol, palette.haze, 0.3);

  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 6) {
    ctx.lineTo(x, peakY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  ctx.fillStyle = rockCol;
  ctx.fill();

  // Snow caps restricted strictly to the upper ~30% of each jagged peak
  let snowCol = landLayerColor('#E6F0FA', palette.haze, palette.light, 0.48);
  if (weatherId === 'fog') snowCol = mixHex(snowCol, palette.haze, 0.3);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = rgba(snowCol, palette.isNight ? 0.58 : 0.9);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(STAGE_WIDTH, 0);
  const snowCeiling = 166;
  for (let x = STAGE_WIDTH; x >= 0; x -= 6) {
    const p = peakY(x);
    const jag = 6 * Math.sin(0.055 * x) + 4 * Math.cos(0.11 * x);
    ctx.lineTo(x, Math.min(snowCeiling + jag, p + 34));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawRimCurve(ctx, peakY, palette);
}

function drawMidPines(ctx, palette, weatherId) {
  let pineCol = landLayerColor('#183049', palette.haze, palette.light, 0.6);
  let snowCol = landLayerColor('#E6F0FA', palette.haze, palette.light, 0.65);
  if (weatherId === 'fog') {
    pineCol = mixHex(pineCol, palette.haze, 0.3);
    snowCol = mixHex(snowCol, palette.haze, 0.3);
  }

  for (const p of PINES) {
    // Trunk anchor down into the snowbank
    ctx.fillStyle = shadeHex(pineCol, 0.35);
    ctx.fillRect(p.x - 2, p.baseY - 6, 4, 22);

    // Three stacked tiered bough triangles
    for (let t = 0; t < 3; t++) {
      const tierBaseY = p.baseY - t * (p.h * 0.25);
      const tierTopY = tierBaseY - p.h * (0.46 - t * 0.05);
      const halfW = p.w * (0.56 - t * 0.1);

      ctx.fillStyle = pineCol;
      ctx.beginPath();
      ctx.moveTo(p.x, tierTopY);
      ctx.quadraticCurveTo(p.x - halfW * 0.5, (tierTopY + tierBaseY) * 0.55, p.x - halfW, tierBaseY);
      ctx.lineTo(p.x + halfW, tierBaseY);
      ctx.quadraticCurveTo(p.x + halfW * 0.5, (tierTopY + tierBaseY) * 0.55, p.x, tierTopY);
      ctx.fill();

      // Upper edge snow dusting (#E6F0FA at 90%)
      ctx.fillStyle = rgba(snowCol, palette.isNight ? 0.55 : 0.9);
      ctx.beginPath();
      ctx.moveTo(p.x, tierTopY);
      ctx.lineTo(p.x - halfW * 0.72, tierTopY + (tierBaseY - tierTopY) * 0.45);
      ctx.quadraticCurveTo(p.x, tierTopY + 5, p.x + halfW * 0.72, tierTopY + (tierBaseY - tierTopY) * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawNearSnowbanks(ctx, palette, weatherId) {
  let snowTop = landLayerColor('#E6EEF7', palette.haze, palette.light, 0.85);
  let snowShade = landLayerColor('#B5C8DE', palette.haze, palette.light, 0.85);
  if (weatherId === 'fog') {
    snowTop = mixHex(snowTop, palette.haze, 0.2);
    snowShade = mixHex(snowShade, palette.haze, 0.2);
  }

  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 10) {
    ctx.lineTo(x, bankY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 240, 0, WY + 2);
  g.addColorStop(0, snowTop);
  g.addColorStop(1, snowShade);
  ctx.fillStyle = g;
  ctx.fill();

  drawRimCurve(ctx, bankY, palette);
}

function drawUnderwater(ctx, palette, weatherId, aurLevel, animTime) {
  // 1. Light cones beneath the three holes (already painted via underwater-painter drawLightShafts; add subtle frost shimmer)
  const rayAlpha = weatherId === 'snow' || weatherId === 'storm' ? 0.07 : 0.1;
  ctx.fillStyle = rgba(palette.ray, rayAlpha);
  for (const h of HOLES) {
    ctx.beginPath();
    ctx.moveTo(h.x - h.widthPx * 0.5, ICE_BOTTOM);
    ctx.lineTo(h.x + h.widthPx * 0.5, ICE_BOTTOM);
    ctx.lineTo(h.x + h.widthPx * 1.9, ICE_BOTTOM + 200);
    ctx.lineTo(h.x - h.widthPx * 1.9, ICE_BOTTOM + 200);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Hanging translucent under-ice crystals
  const cryCol = palette.isNight ? '#6892BC' : '#9CC9E8';
  ctx.fillStyle = rgba(cryCol, 0.42);
  for (const c of UNDER_CRYSTALS) {
    ctx.beginPath();
    ctx.moveTo(c.x - c.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(c.x + c.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(c.x, ICE_BOTTOM + c.len);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Pale lakebed rocks (aligned cleanly along slope depth)
  const rockMain = mulLight('#8AA0AE', 0.45 + 0.55 * palette.light);
  const rockHi = mulLight('#C2D4DF', 0.45 + 0.55 * palette.light);
  for (const r of PALE_ROCKS) {
    const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, r.x), FROSTLIGHT_WATER);
    ctx.fillStyle = rockMain;
    ctx.beginPath();
    ctx.ellipse(r.x, fy, r.rx, r.ry, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rockHi;
    ctx.beginPath();
    ctx.ellipse(r.x - 2, fy - r.ry * 0.45, r.rx * 0.6, r.ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Sparse dark underwater weeds (#2F4F4A)
  const weedCol = mulLight('#2F4F4A', 0.5 + 0.5 * palette.light);
  ctx.strokeStyle = rgba(weedCol, 0.85);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const w of UNDER_WEEDS) {
    const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, w.x), FROSTLIGHT_WATER);
    for (const b of w.items) {
      const swayX = Math.sin(animTime * 1.1 + b.phase) * 4;
      ctx.beginPath();
      ctx.moveTo(w.x + b.dx, fy + 2);
      ctx.quadraticCurveTo(w.x + b.dx + swayX * 0.6, fy - b.h * 0.55, w.x + b.dx + swayX, fy - b.h);
      ctx.stroke();
    }
  }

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
      ctx.moveTo(p.x + rPulse, p.y);
      ctx.arc(p.x, p.y, rPulse, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
}

function drawIceSlab(ctx, palette) {
  const cTop = palette.isNight ? '#6F8FB8' : '#DCEEFA';
  const cBot = palette.isNight ? '#3F5F88' : '#A9CDE6';
  const rimCol = palette.isNight ? '#8AAFD4' : '#CFE6F5';
  const crackCol = palette.isNight ? '#5C7CA6' : '#7FA6C8';

  // Main ice slab broken at the three 36 px holes
  const slabGrad = ctx.createLinearGradient(0, ICE_TOP, 0, ICE_BOTTOM);
  slabGrad.addColorStop(0, cTop);
  slabGrad.addColorStop(1, cBot);
  ctx.fillStyle = slabGrad;

  let cursor = 0;
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    const rightEdge = h.x + h.widthPx * 0.5;
    ctx.fillRect(cursor, ICE_TOP, leftEdge - cursor, ICE_BOTTOM - ICE_TOP);
    cursor = rightEdge;
  }
  ctx.fillRect(cursor, ICE_TOP, STAGE_WIDTH - cursor, ICE_BOTTOM - ICE_TOP);

  // Dark water visible through each 36 px ice hole + shaved-ice rim & heap
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    const rightEdge = h.x + h.widthPx * 0.5;

    ctx.fillStyle = '#0A1F3F';
    ctx.fillRect(leftEdge, ICE_TOP, h.widthPx, ICE_BOTTOM - ICE_TOP);

    // Subtle shimmering water surface inside the hole
    ctx.fillStyle = rgba('#CFE6F5', palette.isNight ? 0.22 : 0.35);
    ctx.fillRect(leftEdge + 2, ICE_TOP + 3, h.widthPx - 4, 2);

    // Crisp rim around the hole
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftEdge, ICE_TOP);
    ctx.lineTo(leftEdge, ICE_BOTTOM);
    ctx.moveTo(rightEdge, ICE_TOP);
    ctx.lineTo(rightEdge, ICE_BOTTOM);
    ctx.stroke();

    // Small shaved ice heap beside right rim of each hole
    ctx.fillStyle = palette.isNight ? '#9AB8D8' : '#EEF6FC';
    ctx.beginPath();
    ctx.ellipse(rightEdge + 11, ICE_TOP, 11, 3.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // 1 px top highlight at 60% along solid spans
  ctx.fillStyle = 'rgba(255, 255, 255, 0.60)';
  cursor = 0;
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    ctx.fillRect(cursor, ICE_TOP, leftEdge - cursor, 1.2);
    cursor = h.x + h.widthPx * 0.5;
  }
  ctx.fillRect(cursor, ICE_TOP, STAGE_WIDTH - cursor, 1.2);

  // Patches of snow dusting on top left and near shore
  ctx.fillStyle = palette.isNight ? 'rgba(195, 218, 244, 0.45)' : 'rgba(244, 249, 255, 0.85)';
  for (const [dx, dw] of [[8, 210], [390, 90], [630, 80], [860, 86]]) {
    ctx.beginPath();
    ctx.ellipse(dx + dw * 0.5, ICE_TOP, dw * 0.5, 2.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // 10 thin branching cracks (#7FA6C8 at 60%)
  ctx.strokeStyle = rgba(crackCol, 0.6);
  ctx.lineWidth = 1.1;
  for (const c of CRACKS) {
    ctx.beginPath();
    ctx.moveTo(c.x0, c.y0);
    ctx.lineTo(c.x1, c.y1);
    ctx.moveTo(c.bx, c.by);
    ctx.lineTo(c.x2, c.y2);
    ctx.stroke();
  }

  // Translucent bottom edge (#8FC0E0 at 50%) & hanging icicles (4-12 px)
  ctx.fillStyle = 'rgba(143, 192, 224, 0.5)';
  cursor = 0;
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    ctx.fillRect(cursor, ICE_BOTTOM - 2, leftEdge - cursor, 3);
    cursor = h.x + h.widthPx * 0.5;
  }
  ctx.fillRect(cursor, ICE_BOTTOM - 2, STAGE_WIDTH - cursor, 3);

  ctx.fillStyle = palette.isNight ? 'rgba(140, 182, 220, 0.7)' : 'rgba(205, 232, 248, 0.85)';
  for (const ic of ICICLES) {
    ctx.beginPath();
    ctx.moveTo(ic.x - ic.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(ic.x + ic.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(ic.x, ICE_BOTTOM + ic.len);
    ctx.closePath();
    ctx.fill();
  }
}

function drawForegroundHutAndBucket(ctx, palette, animTime) {
  const cScale = 0.55 + 0.45 * palette.light;
  const wallCol = mulLight('#6B4A35', cScale);
  const wallShade = shadeHex(wallCol, 0.25);
  const roofCol = mulLight('#4A3226', cScale);
  const roofSnow = palette.isNight ? '#A8C2DF' : '#EDF5FC';

  // 1. Ice hut at x 20..110 resting firmly on ICE_TOP (y 266)
  // Chimney behind roof
  ctx.fillStyle = mulLight('#553A2B', cScale);
  ctx.fillRect(82, 168, 12, 32);

  // Rising grey chimney smoke puffs
  ctx.fillStyle = 'rgba(215, 224, 234, 0.20)';
  for (let i = 0; i < 4; i++) {
    const prog = ((animTime * 0.22 + i * 0.25) % 1);
    const sx = 88 + Math.sin(prog * Math.PI * 2 + i) * 7 + prog * 18;
    const sy = 164 - prog * 54;
    const sr = 4 + prog * 10;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden cabin walls
  ctx.fillStyle = wallCol;
  ctx.fillRect(20, 200, 90, 66);
  ctx.fillStyle = wallShade;
  for (let py = 212; py < 266; py += 11) {
    ctx.fillRect(20, py, 90, 1.5);
  }
  ctx.fillStyle = wallShade;
  ctx.fillRect(92, 200, 18, 66);

  // Door frame & warm window
  ctx.fillStyle = mulLight('#4D3424', cScale);
  ctx.fillRect(30, 214, 24, 52);
  ctx.fillStyle = mulLight('#C9A04A', cScale);
  ctx.beginPath();
  ctx.arc(49, 242, 2, 0, Math.PI * 2);
  ctx.fill();

  const wx = 66;
  const wy = 216;
  ctx.fillStyle = '#FFB75E';
  ctx.fillRect(wx, wy, 22, 20);
  ctx.strokeStyle = wallShade;
  ctx.lineWidth = 2;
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
    const g = ctx.createRadialGradient(wx + 11, wy + 10, 4, wx + 11, wy + 10, 60);
    g.addColorStop(0, 'rgba(255, 183, 94, 0.50)');
    g.addColorStop(1, 'rgba(255, 183, 94, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx + 11, wy + 10, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pitched roof + snow cap
  ctx.fillStyle = roofCol;
  ctx.beginPath();
  ctx.moveTo(14, 202);
  ctx.lineTo(65, 174);
  ctx.lineTo(116, 202);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = roofSnow;
  ctx.beginPath();
  ctx.moveTo(14, 201);
  ctx.lineTo(65, 172);
  ctx.lineTo(116, 201);
  ctx.lineTo(110, 204);
  ctx.lineTo(65, 179);
  ctx.lineTo(20, 204);
  ctx.closePath();
  ctx.fill();

  // 2. Upturned bucket for Wren at x 150 (seat top y 244, base on ice y 266)
  const bucketCol = mulLight('#5A6E8A', cScale);
  const rimCol = mulLight('#8FA5C8', cScale);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(150, ICE_TOP + 1, 15, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bucketCol;
  ctx.beginPath();
  ctx.moveTo(138, 244);
  ctx.lineTo(162, 244);
  ctx.lineTo(164, ICE_TOP);
  ctx.lineTo(136, ICE_TOP);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = rimCol;
  ctx.fillRect(136, 243, 28, 4);
  ctx.fillStyle = shadeHex(bucketCol, 0.28);
  ctx.fillRect(154, 247, 8, ICE_TOP - 247);
}

/**
 * Dispatcher called by world/scene-composer.js for every Frostlight Shelf pass (§3.9).
 */
export function drawFrostlightLandscape(pass, ctx, palette, weatherId = 'clear', aurLevel = 0, animTime = 12) {
  if (pass === 'far') drawFar(ctx, palette, weatherId);
  else if (pass === 'mid') drawMidPines(ctx, palette, weatherId);
  else if (pass === 'near') drawNearSnowbanks(ctx, palette, weatherId);
  else if (pass === 'underIceBand') {
    ctx.fillStyle = palette.isNight ? 'rgba(65, 95, 140, 0.22)' : 'rgba(180, 222, 245, 0.25)';
    ctx.fillRect(0, ICE_BOTTOM, STAGE_WIDTH, 22);
  } else if (pass === 'underwater') drawUnderwater(ctx, palette, weatherId, aurLevel, animTime);
  else if (pass === 'iceSlab') drawIceSlab(ctx, palette);
  else if (pass === 'foreground') drawForegroundHutAndBucket(ctx, palette, animTime);
}
