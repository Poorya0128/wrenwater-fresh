// Paints Frostlight Shelf jagged peaks, snowy pines, snowbanks, ice slab, three holes, hut, bucket, and underwater ice details (§3.9).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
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

// Crisp alpine massif: tall jagged glacier peaks framing a central frozen creek pass
const HERO_PEAKS = [
  { x: -10, y: 120 },
  { x: 58, y: 98 },
  { x: 112, y: 126 },
  { x: 188, y: 74 },
  { x: 256, y: 132 },
  { x: 318, y: 116 },
  { x: 392, y: 184 },
  { x: 465, y: 196 },
  { x: 538, y: 190 },
  { x: 615, y: 162 },
  { x: 694, y: 112 },
  { x: 760, y: 142 },
  { x: 836, y: 90 },
  { x: 910, y: 122 },
  { x: 970, y: 104 },
];

function peakY(x) {
  for (let i = 0; i < HERO_PEAKS.length - 1; i++) {
    const a = HERO_PEAKS[i];
    const b = HERO_PEAKS[i + 1];
    if (x >= a.x && x <= b.x) {
      const f = (x - a.x) / (b.x - a.x);
      return a.y + (b.y - a.y) * f + Math.sin(0.07 * x) * 3;
    }
  }
  return 140;
}

function farPeakY(x) {
  return 162 - triWave(0.0028 * x + 0.4) * 52 - triWave(0.0072 * x + 0.1) * 18;
}

function bankY(x) {
  const pass = Math.exp(-Math.pow((x - 465) / 140, 2));
  return 246 - (1 - pass) * 10 + 5 * Math.sin(0.009 * x + 0.7) + 3 * Math.sin(0.024 * x + 1.4);
}

const PINES = (() => {
  const rng = createRandom(hashSeed('frostlight-v3', 'pines'));
  const list = [];
  const xs = [10, 34, 62, 118, 146, 174, 204, 642, 672, 704, 738, 768, 798, 828, 856, 886, 916, 944];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] + rng.range(-5, 5);
    const isTallEdge = x < 95 || x > 815;
    const baseY = bankY(x) + rng.range(1, 7);
    const h = isTallEdge ? rng.range(70, 116) : rng.range(42, 82);
    const kind = i % 5 === 2 ? 'spruce' : i % 4 === 1 ? 'hemlock' : 'pine';
    const w = kind === 'spruce' ? h * rng.range(0.28, 0.35) : kind === 'hemlock' ? h * rng.range(0.48, 0.58) : h * rng.range(0.38, 0.48);
    const tiers = kind === 'spruce' ? 6 : isTallEdge ? 5 : 4;
    const boughs = [];
    for (let t = 0; t < tiers; t++) {
      boughs.push({
        lMult: rng.range(0.76, 1.18),
        rMult: rng.range(0.76, 1.18),
        droop: rng.range(-2, 4),
      });
    }
    list.push({
      x,
      baseY,
      h,
      w,
      kind,
      tiers,
      lean: rng.range(-4, 4),
      shadeTone: i % 3,
      boughs,
    });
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
  const rng = createRandom(hashSeed('frostlight-v2', 'rocks'));
  return Array.from({ length: 12 }, (_, i) => ({
    x: 205 + i * 64 + rng.range(-12, 12),
    rx: rng.range(12, 26),
    ry: rng.range(7, 14),
    hasCrystal: i % 3 === 0,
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
  const rng = createRandom(hashSeed('frostlight-v3', 'ice-facets'));
  const list = [];
  let sx = 12;
  while (sx < STAGE_WIDTH - 24) {
    const w = rng.range(18, 34);
    if (!HOLES.some((h) => Math.abs(sx + w * 0.5 - h.x) < 28)) {
      list.push({
        x: sx,
        w,
        skew: rng.range(-14, -4),
        bright: rng.next() > 0.45,
      });
    }
    sx += w + rng.range(8, 22);
  }
  return list;
})();

const ICE_BUBBLES = (() => {
  const rng = createRandom(hashSeed('frostlight-v3', 'ice-bubbles'));
  const list = [];
  for (let i = 0; i < 42; i++) {
    const x = rng.range(24, STAGE_WIDTH - 24);
    if (HOLES.some((h) => Math.abs(x - h.x) < 26)) continue;
    list.push({
      x,
      y: ICE_TOP + rng.range(5, 20),
      r: rng.range(0.7, 1.6),
    });
  }
  return list;
})();

const SNOW_SPARKLES = (() => {
  const rng = createRandom(hashSeed('frostlight-v3', 'snow-sparkles'));
  return Array.from({ length: 38 }, () => ({
    x: rng.range(12, STAGE_WIDTH - 12),
    y: rng.range(244, 265),
    r: rng.range(0.8, 1.5),
  }));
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
  let backCol = landLayerColor(palette.isNight ? '#243656' : '#8BA4C8', palette.haze, palette.light, 0.32);
  let rockLit = landLayerColor(palette.isNight ? '#4F6C9B' : '#9EB7D9', palette.haze, palette.light, 0.44);
  let rockShade = landLayerColor(palette.isNight ? '#243658' : '#526B94', palette.haze, palette.light, 0.44);
  let snowLit = landLayerColor(palette.isNight ? '#C0D8F4' : '#F6FAFF', palette.haze, palette.light, 0.56);
  let snowShade = landLayerColor(palette.isNight ? '#5876A2' : '#AEC6DF', palette.haze, palette.light, 0.56);
  if (aurLevel > 0.1) {
    snowLit = mixHex(snowLit, '#6FFFD0', aurLevel * 0.22);
    rockLit = mixHex(rockLit, '#4ED8C0', aurLevel * 0.12);
  }
  if (weatherId === 'fog') {
    backCol = mixHex(backCol, palette.haze, 0.35);
    rockLit = mixHex(rockLit, palette.haze, 0.3);
    rockShade = mixHex(rockShade, palette.haze, 0.3);
    snowLit = mixHex(snowLit, palette.haze, 0.3);
    snowShade = mixHex(snowShade, palette.haze, 0.3);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // Distant atmospheric ridge silhouette + valley mist separating back ridge from hero massif
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= STAGE_WIDTH; x += 8) {
    ctx.lineTo(x, farPeakY(x));
  }
  ctx.lineTo(STAGE_WIDTH, WY + 2);
  ctx.closePath();
  ctx.fillStyle = backCol;
  ctx.fill();

  const farMist = ctx.createLinearGradient(0, 148, 0, 210);
  farMist.addColorStop(0, rgba(palette.haze, 0));
  farMist.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.26 : 0.32));
  ctx.fillStyle = farMist;
  ctx.fillRect(0, 148, STAGE_WIDTH, 62);

  // Foreground faceted alpine massif
  ctx.beginPath();
  ctx.moveTo(HERO_PEAKS[0].x, WY + 2);
  for (const p of HERO_PEAKS) {
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineTo(HERO_PEAKS[HERO_PEAKS.length - 1].x, WY + 2);
  ctx.closePath();
  ctx.fillStyle = rockShade;
  ctx.fill();

  // Clip facets cleanly to the mountain silhouette so no polygon seams ever show below peaks
  ctx.save();
  ctx.clip();

  // Directional mountain ridge facets: side facing lightX gets sunlit/moonlit snow & rock, away side gets alpine blue shadow
  for (let i = 1; i < HERO_PEAKS.length - 1; i += 2) {
    const prev = HERO_PEAKS[i - 1];
    const peak = HERO_PEAKS[i];
    const next = HERO_PEAKS[i + 1];
    const baseLine = WY + 4;
    const lightOnLeft = lightX <= peak.x;
    const spineX = peak.x + (lightOnLeft ? 1 : -1) * (next.x - prev.x) * 0.08;

    const leftSnow = lightOnLeft ? snowLit : snowShade;
    const rightSnow = lightOnLeft ? snowShade : snowLit;
    const leftRock = lightOnLeft ? rockLit : rockShade;
    const rightRock = lightOnLeft ? rockShade : rockLit;

    // Left slope snowfield + granite spur
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(spineX, baseLine);
    ctx.lineTo(prev.x, baseLine);
    ctx.closePath();
    ctx.fillStyle = leftSnow;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y + 36);
    ctx.lineTo(peak.x - 4, peak.y + 46);
    ctx.lineTo(spineX, baseLine);
    ctx.lineTo(prev.x, baseLine);
    ctx.closePath();
    ctx.fillStyle = leftRock;
    ctx.fill();

    // Right slope snowfield + granite spur
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y);
    ctx.lineTo(next.x, next.y);
    ctx.lineTo(next.x, baseLine);
    ctx.lineTo(spineX, baseLine);
    ctx.closePath();
    ctx.fillStyle = rightSnow;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(peak.x + 6, peak.y + 44);
    ctx.lineTo(next.x, next.y + 30);
    ctx.lineTo(next.x, baseLine);
    ctx.lineTo(spineX, baseLine);
    ctx.closePath();
    ctx.fillStyle = rightRock;
    ctx.fill();
  }

  // Horizon misty veil blending mountain base smoothly into frozen creek valley
  const veil = ctx.createLinearGradient(0, 178, 0, 250);
  veil.addColorStop(0, rgba(palette.haze, 0));
  veil.addColorStop(1, rgba(palette.haze, palette.isNight ? 0.42 : 0.36));
  ctx.fillStyle = veil;
  ctx.fillRect(0, 178, STAGE_WIDTH, 72);
  ctx.restore();

  drawRimCurve(ctx, peakY, palette);
}

function drawMidPines(ctx, palette, weatherId) {
  let pineDark = landLayerColor('#102338', palette.haze, palette.light, 0.68);
  let pineMid = landLayerColor('#1D3D58', palette.haze, palette.light, 0.68);
  let pineLit = landLayerColor('#2D5674', palette.haze, palette.light, 0.68);
  let snowCol = landLayerColor('#E2EFFC', palette.haze, palette.light, 0.76);
  let snowShade = landLayerColor('#86A7CA', palette.haze, palette.light, 0.76);
  if (weatherId === 'fog') {
    pineDark = mixHex(pineDark, palette.haze, 0.3);
    pineMid = mixHex(pineMid, palette.haze, 0.3);
    pineLit = mixHex(pineLit, palette.haze, 0.3);
    snowCol = mixHex(snowCol, palette.haze, 0.3);
    snowShade = mixHex(snowShade, palette.haze, 0.3);
  }
  const lightX = palette.celestial?.lightX ?? 480;

  // 0. Cast pine shadows stretching across the snowbank away from lightX (single batched fill)
  ctx.fillStyle = rgba(snowShade, 0.42);
  ctx.beginPath();
  for (const p of PINES) {
    const shDir = lightX >= p.x ? -1 : 1;
    const len = p.w * 0.75;
    ctx.moveTo(p.x + len, p.baseY + 4);
    ctx.ellipse(p.x + shDir * len * 0.45, p.baseY + 4, len * 0.72, 3.2, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // 1. All conifer trunks (subtle natural lean)
  ctx.strokeStyle = shadeHex(pineDark, 0.42);
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const p of PINES) {
    ctx.moveTo(p.x, p.baseY + 6);
    ctx.lineTo(p.x + p.lean * 0.4, p.baseY - p.h * 0.22);
  }
  ctx.stroke();

  // Bare winter birch trunks with frosty twigs near shore edges
  ctx.strokeStyle = landLayerColor(palette.isNight ? '#7E95B4' : '#DCE7F2', palette.haze, palette.light, 0.72);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (const [bx, by, bh, bLean] of [[196, 240, 46, 5], [666, 238, 52, -6]]) {
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + bLean * 0.5, by - bh * 0.5, bx + bLean, by - bh);
    ctx.moveTo(bx + bLean * 0.45, by - bh * 0.45);
    ctx.lineTo(bx - 8, by - bh * 0.72);
    ctx.moveTo(bx + bLean * 0.65, by - bh * 0.65);
    ctx.lineTo(bx + 9, by - bh * 0.88);
  }
  ctx.stroke();

  // 2. All dark evergreen boughs (asymmetrical natural branches per tier)
  ctx.fillStyle = pineDark;
  ctx.beginPath();
  for (const p of PINES) {
    const tiers = p.tiers || 4;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const lw = halfW * b.lMult;
      const rw = halfW * b.rMult;
      ctx.moveTo(cx, tierTopY);
      ctx.quadraticCurveTo(cx - lw * 0.58, (tierTopY + tierBaseY) * 0.62, cx - lw, tierBaseY + 2 + b.droop);
      ctx.quadraticCurveTo(cx - lw * 0.35, tierBaseY - 2, cx, tierBaseY + 1);
      ctx.quadraticCurveTo(cx + rw * 0.35, tierBaseY - 2, cx + rw, tierBaseY + 2 + b.droop * 0.7);
      ctx.quadraticCurveTo(cx + rw * 0.58, (tierTopY + tierBaseY) * 0.62, cx, tierTopY);
    }
  }
  ctx.fill();

  // 3. Mid needle triangles + directional light-facing needle sheen
  ctx.fillStyle = pineMid;
  ctx.beginPath();
  for (const p of PINES) {
    const tiers = p.tiers || 4;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const midY = tierTopY + (tierBaseY - tierTopY) * 0.62;
      ctx.moveTo(cx, tierTopY);
      ctx.lineTo(cx - halfW * b.lMult * 0.72, midY);
      ctx.lineTo(cx + halfW * b.rMult * 0.72, midY);
      ctx.closePath();
    }
  }
  ctx.fill();

  ctx.fillStyle = rgba(pineLit, 0.55);
  ctx.beginPath();
  for (const p of PINES) {
    const litSign = lightX >= p.x ? 1 : -1;
    const tiers = p.tiers || 4;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const midY = tierTopY + (tierBaseY - tierTopY) * 0.60;
      const edgeX = cx + litSign * halfW * (litSign > 0 ? b.rMult : b.lMult) * 0.68;
      ctx.moveTo(cx, tierTopY);
      ctx.lineTo(edgeX, midY);
      ctx.lineTo(cx, midY + 1);
      ctx.closePath();
    }
  }
  ctx.fill();

  // 4. All asymmetrical scalloped snow caps
  ctx.fillStyle = rgba(snowCol, palette.isNight ? 0.72 : 0.95);
  ctx.beginPath();
  for (const p of PINES) {
    const tiers = p.tiers || 4;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const b = p.boughs[t];
      const cx = p.x + p.lean * f;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const lw = halfW * b.lMult;
      const rw = halfW * b.rMult;
      const dH = tierBaseY - tierTopY;
      ctx.moveTo(cx, tierTopY);
      ctx.quadraticCurveTo(cx - lw * 0.55, tierTopY + dH * 0.35, cx - lw * 0.78, tierTopY + dH * 0.56 + b.droop * 0.4);
      ctx.quadraticCurveTo(cx - lw * 0.35, tierTopY + dH * 0.42, cx, tierTopY + dH * 0.54);
      ctx.quadraticCurveTo(cx + rw * 0.35, tierTopY + dH * 0.42, cx + rw * 0.78, tierTopY + dH * 0.56 + b.droop * 0.3);
      ctx.quadraticCurveTo(cx + rw * 0.55, tierTopY + dH * 0.35, cx, tierTopY);
    }
  }
  ctx.fill();

  // 5. All cool snow underside shadows
  ctx.fillStyle = rgba(snowShade, 0.38);
  ctx.beginPath();
  for (const p of PINES) {
    const tiers = p.tiers || 4;
    for (let t = 0; t < tiers; t++) {
      const f = t / Math.max(1, tiers - 1);
      const cx = p.x + p.lean * f;
      const tierBaseY = p.baseY - t * (p.h * (p.kind === 'spruce' ? 0.17 : 0.21));
      const tierTopY = tierBaseY - p.h * (0.34 - f * 0.10);
      const halfW = p.w * (0.58 - f * 0.34);
      const sy = tierTopY + (tierBaseY - tierTopY) * 0.52;
      ctx.moveTo(cx + halfW * 0.55, sy);
      ctx.ellipse(cx, sy, halfW * 0.55, 2.2, 0, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

function drawNearSnowbanks(ctx, palette, weatherId, aurLevel = 0) {
  let snowTop = landLayerColor(palette.isNight ? '#CDE0F5' : '#F0F6FD', palette.haze, palette.light, 0.86);
  let snowShade = landLayerColor(palette.isNight ? '#7E9DC4' : '#B2C8E0', palette.haze, palette.light, 0.86);
  if (aurLevel > 0.1) {
    snowTop = mixHex(snowTop, '#7EFFD4', aurLevel * 0.12);
  }
  if (weatherId === 'fog') {
    snowTop = mixHex(snowTop, palette.haze, 0.22);
    snowShade = mixHex(snowShade, palette.haze, 0.22);
  }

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

  // Rolling snowbanks framing both shores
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

  // Gentle sweeping snowdrift shadow contours & crisp crystalline snow sparkles
  ctx.fillStyle = rgba(snowShade, 0.46);
  ctx.beginPath();
  ctx.ellipse(240, 258, 125, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(690, 256, 150, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle snow-to-ice contact shadow along ICE_TOP
  ctx.fillStyle = rgba(shadeHex(snowShade, 0.28), 0.36);
  ctx.fillRect(0, ICE_TOP - 3, STAGE_WIDTH, 3);

  // Seeded crystalline snow sparkles catching sun/moon/aurora
  ctx.fillStyle = rgba('#FFFFFF', palette.isNight ? 0.55 : 0.78);
  ctx.beginPath();
  for (const sp of SNOW_SPARKLES) {
    if (sp.y < bankY(sp.x) + 2) continue;
    ctx.rect(sp.x - sp.r * 0.5, sp.y - sp.r * 0.5, sp.r, sp.r);
  }
  ctx.fill();

  drawRimCurve(ctx, bankY, palette);
}

function paintFrostlightUnderwaterStatic(ctx, palette) {
  // Note: slanted light cones come solely from drawLightShafts (no duplicate vertical trapezoids here!)

  // Faceted translucent under-ice crystal formations with lit & shadow faces
  const cryLit = palette.isNight ? '#82B0DC' : '#BCE2FA';
  const cryShade = palette.isNight ? '#446892' : '#73A2C8';
  for (const c of UNDER_CRYSTALS) {
    ctx.fillStyle = rgba(cryLit, 0.44);
    ctx.beginPath();
    ctx.moveTo(c.x - c.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(c.x, ICE_BOTTOM);
    ctx.lineTo(c.x, ICE_BOTTOM + c.len);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgba(cryShade, 0.46);
    ctx.beginPath();
    ctx.moveTo(c.x, ICE_BOTTOM);
    ctx.lineTo(c.x + c.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(c.x, ICE_BOTTOM + c.len);
    ctx.closePath();
    ctx.fill();
  }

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
  const rockShade = mulLight('#475F75', 0.45 + 0.55 * palette.light);
  const rockMain = mulLight('#7D97AB', 0.45 + 0.55 * palette.light);
  const rockHi = mulLight('#CDE0EE', 0.45 + 0.55 * palette.light);
  for (const r of PALE_ROCKS) {
    const fy = depthToStageY(floorDepthAt(FROSTLIGHT_WATER, r.x), FROSTLIGHT_WATER);
    const shDir = lightX >= r.x ? -1 : 1;

    // Directional silt cast shadow away from lightX
    ctx.fillStyle = rgba('#081220', 0.42);
    ctx.beginPath();
    ctx.ellipse(r.x + shDir * r.rx * 0.35, fy + 2, r.rx * 1.15, r.ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rockMain;
    ctx.beginPath();
    ctx.moveTo(r.x - r.rx, fy + 1);
    ctx.lineTo(r.x - r.rx * 0.55, fy - r.ry * 0.92);
    ctx.lineTo(r.x + r.rx * 0.25, fy - r.ry);
    ctx.lineTo(r.x + r.rx, fy + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rockShade;
    ctx.beginPath();
    ctx.moveTo(r.x + r.rx * 0.15, fy - r.ry * 0.98);
    ctx.lineTo(r.x + r.rx, fy + 1);
    ctx.lineTo(r.x - r.rx * 0.1, fy + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgba(rockHi, 0.85);
    ctx.beginPath();
    ctx.moveTo(r.x - r.rx * 0.88, fy - r.ry * 0.12);
    ctx.lineTo(r.x - r.rx * 0.52, fy - r.ry * 0.90);
    ctx.lineTo(r.x + r.rx * 0.22, fy - r.ry * 0.95);
    ctx.lineTo(r.x - r.rx * 0.15, fy - r.ry * 0.35);
    ctx.closePath();
    ctx.fill();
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

function drawIceSlab(ctx, palette) {
  const cTop = palette.isNight ? '#8BB0D8' : '#E6F4FD';
  const cMid = palette.isNight ? '#5C82AE' : '#C3DDF2';
  const cBot = palette.isNight ? '#2C4B73' : '#8EBAD9';
  const rimCol = palette.isNight ? '#A7C8EC' : '#E2F2FC';
  const crackCol = palette.isNight ? '#7098C6' : '#7FA6C8';
  const lightX = palette.celestial?.lightX ?? 480;

  // Main translucent ice slab broken at the three 36 px holes
  const slabGrad = ctx.createLinearGradient(0, ICE_TOP, 0, ICE_BOTTOM);
  slabGrad.addColorStop(0, cTop);
  slabGrad.addColorStop(0.36, cMid);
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

  // Seeded irregular crystalline refraction facets inside solid ice spans
  for (const f of ICE_FACETS) {
    ctx.fillStyle = f.bright ? 'rgba(226, 245, 255, 0.16)' : 'rgba(24, 52, 90, 0.14)';
    ctx.beginPath();
    ctx.moveTo(f.x, ICE_TOP + 2);
    ctx.lineTo(f.x + f.w, ICE_TOP + 2);
    ctx.lineTo(f.x + f.w + f.skew, ICE_BOTTOM - 2);
    ctx.lineTo(f.x + f.skew, ICE_BOTTOM - 2);
    ctx.closePath();
    ctx.fill();
  }

  // Batched suspended air bubbles trapped inside upper ice layer
  ctx.fillStyle = 'rgba(240, 250, 255, 0.48)';
  ctx.beginPath();
  for (const b of ICE_BUBBLES) {
    ctx.moveTo(b.x + b.r, b.y);
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  }
  ctx.fill();

  // Open carved ice holes cutting cleanly through the 3D ice slab so light & deep water shine seamlessly into underwater
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    const rightEdge = h.x + h.widthPx * 0.5;
    const shDir = lightX >= h.x ? -1 : 1;

    // Continuous water column inside the carved hole matching uwTop (y=292) seamlessly
    const holeWaterG = ctx.createLinearGradient(0, ICE_TOP, 0, ICE_BOTTOM);
    holeWaterG.addColorStop(0, shadeHex(palette.water.surface, 0.35));
    holeWaterG.addColorStop(1, palette.water.surface);
    ctx.fillStyle = holeWaterG;
    ctx.fillRect(leftEdge, ICE_TOP + 1, h.widthPx, ICE_BOTTOM - ICE_TOP);

    // Beveled translucent icy inner wall rims flanking the open water channel
    const wallGrad = ctx.createLinearGradient(0, ICE_TOP, 0, ICE_BOTTOM);
    wallGrad.addColorStop(0, palette.isNight ? '#5C82AE' : '#CBE5F7');
    wallGrad.addColorStop(1, palette.isNight ? '#2B4A70' : '#85B3D6');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(leftEdge - 3, ICE_TOP + 2, 3, ICE_BOTTOM - ICE_TOP - 2);
    ctx.fillRect(rightEdge, ICE_TOP + 2, 3, ICE_BOTTOM - ICE_TOP - 2);

    ctx.strokeStyle = rgba(rimCol, 0.88);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(leftEdge, ICE_TOP + 2);
    ctx.lineTo(leftEdge, ICE_BOTTOM);
    ctx.moveTo(rightEdge, ICE_TOP + 2);
    ctx.lineTo(rightEdge, ICE_BOTTOM);
    ctx.stroke();

    // Dark recessed surface oval sitting cleanly on top of the ice hole + directional shaved snow collar
    ctx.fillStyle = palette.isNight ? '#0B2240' : '#18446E';
    ctx.beginPath();
    ctx.ellipse(h.x, ICE_TOP + 1.2, h.widthPx * 0.56, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(rimCol, 0.9);
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = rgba(palette.isNight ? '#52739A' : '#96B8DA', 0.36);
    ctx.beginPath();
    ctx.ellipse(rightEdge + 11 + shDir * 3, ICE_TOP + 1, 11, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.isNight ? '#B2CCE8' : '#F4F9FE';
    ctx.beginPath();
    ctx.ellipse(rightEdge + 11, ICE_TOP, 11, 3.0, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(leftEdge - 8, ICE_TOP, 7, 2.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Crisp snow-to-ice bevel ridge along top edge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.70)';
  cursor = 0;
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    ctx.fillRect(cursor, ICE_TOP, leftEdge - cursor, 1.5);
    cursor = h.x + h.widthPx * 0.5;
  }
  ctx.fillRect(cursor, ICE_TOP, STAGE_WIDTH - cursor, 1.5);

  // Soft snowdrift pillows perched along the frozen top edge
  ctx.fillStyle = palette.isNight ? 'rgba(205, 224, 248, 0.52)' : 'rgba(246, 251, 255, 0.90)';
  for (const [dx, dw] of [[6, 215], [240, 62], [385, 110], [625, 105], [855, 96]]) {
    ctx.beginPath();
    ctx.ellipse(dx + dw * 0.5, ICE_TOP, dw * 0.5, 3.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Branching fracture lines with bright internal edge glint
  ctx.lineWidth = 1.1;
  for (const c of CRACKS) {
    ctx.strokeStyle = rgba(crackCol, 0.68);
    ctx.beginPath();
    ctx.moveTo(c.x0, c.y0);
    ctx.lineTo(c.x1, c.y1);
    ctx.moveTo(c.bx, c.by);
    ctx.lineTo(c.x2, c.y2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(230, 246, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(c.x0 + 1, c.y0);
    ctx.lineTo(c.x1 + 1, c.y1);
    ctx.stroke();
  }

  // Translucent cyan lower shelf edge & hanging icicles
  ctx.fillStyle = 'rgba(155, 206, 238, 0.58)';
  cursor = 0;
  for (const h of HOLES) {
    const leftEdge = h.x - h.widthPx * 0.5;
    ctx.fillRect(cursor, ICE_BOTTOM - 2, leftEdge - cursor, 3.2);
    cursor = h.x + h.widthPx * 0.5;
  }
  ctx.fillRect(cursor, ICE_BOTTOM - 2, STAGE_WIDTH - cursor, 3.2);

  ctx.fillStyle = palette.isNight ? 'rgba(156, 198, 236, 0.78)' : 'rgba(214, 238, 252, 0.88)';
  for (const ic of ICICLES) {
    ctx.beginPath();
    ctx.moveTo(ic.x - ic.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(ic.x + ic.w * 0.5, ICE_BOTTOM);
    ctx.lineTo(ic.x, ICE_BOTTOM + ic.len);
    ctx.closePath();
    ctx.fill();
  }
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

  // Rising curling chimney smoke puffs (animated per frame)
  ctx.fillStyle = 'rgba(220, 230, 242, 0.24)';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const prog = ((animTime * 0.22 + i * 0.20) % 1);
    const sx = 88 + Math.sin(prog * Math.PI * 2 + i) * 7 + prog * 20;
    const sy = 158 - prog * 56;
    const sr = 3.8 + prog * 10;
    ctx.moveTo(sx + sr, sy);
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  }
  ctx.fill();
}

/**
 * Dispatcher called by world/scene-composer.js for every Frostlight Shelf pass (§3.9).
 */
export function drawFrostlightLandscape(pass, ctx, palette, weatherId = 'clear', aurLevel = 0, animTime = 12) {
  if (pass === 'far') drawFar(ctx, palette, weatherId, aurLevel);
  else if (pass === 'mid') drawMidPines(ctx, palette, weatherId);
  else if (pass === 'near') drawNearSnowbanks(ctx, palette, weatherId, aurLevel);
  else if (pass === 'underIceBand') {
    ctx.fillStyle = palette.isNight ? 'rgba(65, 95, 140, 0.22)' : 'rgba(180, 222, 245, 0.25)';
    ctx.fillRect(0, ICE_BOTTOM, STAGE_WIDTH, 22);
  } else if (pass === 'underwaterStatic') paintFrostlightUnderwaterStatic(ctx, palette, weatherId);
  else if (pass === 'underwater') drawUnderwater(ctx, palette, weatherId, aurLevel, animTime);
  else if (pass === 'iceSlab') drawIceSlab(ctx, palette);
  else if (pass === 'foreground') drawForegroundHutAndBucket(ctx, palette, animTime);
}
