// Paints the underwater body, blocker-aware light shafts, caustics, lakebed, motes, and depth haze (§3.8).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, mixHex, rgba, shadeHex } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT, WY, depthToStageY } from '../data/waters.js';

const CUTAWAY_STONES = (() => {
  const rng = createRandom(hashSeed('underwater-v2', 'cutaway-stones'));
  const list = [];
  for (let i = 0; i < 44; i++) {
    list.push({
      x: rng.range(10, STAGE_WIDTH - 20),
      depthFrac: Math.pow(rng.range(0.05, 0.96), 0.72),
      rx: rng.range(4, 16),
      ry: rng.range(2.5, 9.5),
      rot: rng.range(-0.35, 0.35),
      tone: rng.range(-0.18, 0.22),
      inked: i % 2 === 0,
    });
  }
  return list;
})();

const CAUSTICS = (() => {
  const rng = createRandom(hashSeed('underwater-v2', 'caustics'));
  return Array.from({ length: 34 }, (_, i) => ({
    i,
    x: rng.range(10, STAGE_WIDTH - 40),
    y: rng.range(WY + 6, WY + 84),
    len: rng.range(34, 92),
    alpha: rng.range(0.08, 0.14),
    amp: rng.range(2.5, 6.0),
  }));
})();

const FLOOR_CAUSTICS = (() => {
  const rng = createRandom(hashSeed('underwater-v2', 'floor-caustics'));
  return Array.from({ length: 16 }, (_, i) => ({
    i,
    x: rng.range(170, 620),
    w: rng.range(22, 54),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const MOTES = (() => {
  const rng = createRandom(hashSeed('underwater', 'motes'));
  return Array.from({ length: 70 }, (_, i) => ({
    i,
    x: rng.range(10, STAGE_WIDTH - 10),
    y: rng.range(WY + 12, STAGE_HEIGHT - 24),
    r: rng.range(0.7, 1.8),
    vx: rng.range(2, 6),
    alpha: rng.range(0.15, 0.35),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const BG_MINNOWS = (() => {
  const rng = createRandom(hashSeed('underwater-v2', 'bg-minnows'));
  return Array.from({ length: 8 }, (_, i) => ({
    i,
    x: rng.range(260, 880),
    y: rng.range(WY + 75, STAGE_HEIGHT - 95),
    len: rng.range(14, 22),
    speed: rng.range(7, 15) * (i % 2 === 0 ? 1 : -1),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const WILLOW_SHAFTS = (() => {
  // Gaps between dock (0..215), lily clusters (242..308, 608..766), and reed clumps (758..945)
  const xs = [218, 345, 458, 562, 672, 818];
  const rng = createRandom(hashSeed('underwater-v2', 'shafts'));
  return xs.map((x, i) => ({
    i,
    x,
    topW: rng.range(30, 58),
    botW: rng.range(84, 162),
    len: rng.range(295, 405),
  }));
})();

function getPebbles(water) {
  const rng = createRandom(hashSeed(water.id, 'pebbles-v2'));
  const list = [];
  for (let i = 0; i < 45; i++) {
    const x = rng.range(16, STAGE_WIDTH - 16);
    const rx = rng.range(2.2, 6.2);
    const ry = rx * rng.range(0.45, 0.65);
    const shade = rng.range(-0.18, 0.22);
    list.push({ x, rx, ry, shade });
  }
  return list;
}

/**
 * Draws the underwater gradient fill from WY to stage bottom (664).
 */
export function drawWaterBody(ctx, palette, topY = WY) {
  const grad = ctx.createLinearGradient(0, topY, 0, STAGE_HEIGHT);
  grad.addColorStop(0, palette.water.surface);
  grad.addColorStop(0.35, palette.water.mid);
  grad.addColorStop(1.0, palette.water.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, STAGE_WIDTH, STAGE_HEIGHT - topY);
}

let frostShaftCache = null;

/**
 * Draws slanted underwater light shafts (§3.8 step 2).
 */
export function drawLightShafts(ctx, palette, water, weatherId, animTime, aurLevel = 0) {
  if (water.id !== 'frostlight' && (weatherId === 'storm' || weatherId === 'fog')) return;
  const lightX = palette.celestial.lightX;
  const isDuskOrDawn = (palette.minute >= 300 && palette.minute < 450) || (palette.minute >= 1040 && palette.minute < 1200);
  const weatherAtten = (weatherId === 'storm' || weatherId === 'fog') ? 0.52 : 1.0;
  const baseAlpha = (water.id === 'frostlight'
    ? (palette.isNight ? 0.21 : 0.24)
    : palette.isNight
      ? 0.05
      : isDuskOrDawn
        ? 0.15
        : 0.17) * weatherAtten;

  if (water.id === 'frostlight' && typeof document !== 'undefined') {
    const aurBucket = Math.round(aurLevel * 5);
    const key = `${palette.water.ray}|${Math.round(lightX / 80)}|${aurBucket}|${palette.isNight ? 1 : 0}|${weatherId === 'storm' || weatherId === 'fog' ? 1 : 0}`;
    if (!frostShaftCache || frostShaftCache.key !== key) {
      const c = frostShaftCache ? frostShaftCache.canvas : (() => {
        const nc = document.createElement('canvas');
        nc.width = STAGE_WIDTH;
        nc.height = 264;
        return nc;
      })();
      const sCtx = frostShaftCache ? frostShaftCache.ctx : c.getContext('2d');
      sCtx.clearRect(0, 0, STAGE_WIDTH, 264);
      const beamCol = aurLevel > 0.1
        ? mixHex(palette.water.ray, '#72FFD8', aurLevel * 0.48)
        : palette.water.ray;
      for (const h of water.holes) {
        const sx = h.x;
        const shift = (sx - lightX) * 0.15 * 2.4;
        const bx = sx + shift;
        const grad = sCtx.createLinearGradient(sx, 0, bx, 258);
        grad.addColorStop(0, rgba(beamCol, baseAlpha * 1.25));
        grad.addColorStop(0.22, rgba(beamCol, baseAlpha * 0.85));
        grad.addColorStop(0.62, rgba(beamCol, baseAlpha * 0.42));
        grad.addColorStop(1, rgba(beamCol, 0));

        // Feathered outer penumbra + brighter inner core cone descending from each broken ice hole
        sCtx.fillStyle = grad;
        sCtx.beginPath();
        sCtx.moveTo(sx - 23, 0);
        sCtx.lineTo(sx + 23, 0);
        sCtx.lineTo(bx + 82, 258);
        sCtx.lineTo(bx - 82, 258);
        sCtx.closePath();
        sCtx.fill();

        sCtx.beginPath();
        sCtx.moveTo(sx - 13, 0);
        sCtx.lineTo(sx + 13, 0);
        sCtx.lineTo(bx + 44, 258);
        sCtx.lineTo(bx - 44, 258);
        sCtx.closePath();
        sCtx.fill();

        // Luminous entrance pool directly beneath the broken hole opening
        const poolG = sCtx.createRadialGradient(sx, 4, 4, sx, 16, 42);
        poolG.addColorStop(0, rgba(beamCol, baseAlpha * 0.95));
        poolG.addColorStop(1, rgba(beamCol, 0));
        sCtx.fillStyle = poolG;
        sCtx.fillRect(sx - 44, 0, 88, 56);
      }
      frostShaftCache = { key, canvas: c, ctx: sCtx };
    }
    ctx.save();
    ctx.globalAlpha = 0.80 + 0.20 * Math.sin(0.4 * animTime);
    ctx.drawImage(frostShaftCache.canvas, 0, 286);
    ctx.restore();
    return;
  }

  const shafts = water.id === 'frostlight'
    ? water.holes.map((h, i) => ({ i, x: h.x, topW: 36, botW: 126, len: 240 }))
    : WILLOW_SHAFTS;

  ctx.save();
  const topY = water.id === 'frostlight' ? 292 : WY;

  for (const s of shafts) {
    const xOff = water.id === 'frostlight' ? 0 : 10 * Math.sin(0.25 * animTime + s.i);
    const aMod = 0.72 + 0.28 * Math.sin(0.4 * animTime + 1.7 * s.i);
    const alpha = Math.min(0.22, baseAlpha * aMod);
    const sx = s.x + xOff;
    const shift = (sx - lightX) * 0.15 * (s.len / 100);
    const bx = sx + shift;
    const by = Math.min(STAGE_HEIGHT, topY + s.len);

    const grad = ctx.createLinearGradient(sx, topY, bx, by);
    grad.addColorStop(0, rgba(palette.water.ray, alpha));
    grad.addColorStop(0.55, rgba(palette.water.ray, alpha * 0.42));
    grad.addColorStop(1, rgba(palette.water.ray, 0));

    // Outer soft penumbra cone + brighter inner core cone (no sharp razor edges)
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx - s.topW * 0.65, topY);
    ctx.lineTo(sx + s.topW * 0.65, topY);
    ctx.lineTo(bx + s.botW * 0.65, by);
    ctx.lineTo(bx - s.botW * 0.65, by);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sx - s.topW * 0.34, topY);
    ctx.lineTo(sx + s.topW * 0.34, topY);
    ctx.lineTo(bx + s.botW * 0.34, by);
    ctx.lineTo(bx - s.botW * 0.34, by);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws gentle underwater caustic shimmer near the surface and dappled shelf light (§3.8 step 3).
 */
export function drawCaustics(ctx, palette, water, animTime) {
  const waterId = typeof water === 'string' ? water : water.id;
  if (waterId === 'frostlight' || palette.isNight) return;
  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  for (const c of CAUSTICS) {
    const x = ((c.x + animTime * 4) % (STAGE_WIDTH + 80)) - 40;
    if (x < 210) continue; // under dock cast shadow
    const midY = c.y + Math.sin(animTime * 1.4 + c.i) * c.amp;
    ctx.strokeStyle = rgba(palette.water.ray, c.alpha);
    ctx.beginPath();
    ctx.moveTo(x, c.y);
    ctx.quadraticCurveTo(x + c.len * 0.5, midY, x + c.len, c.y);
    ctx.stroke();
  }

  // Sunlit caustic ribbons dancing softly along the upper sandy shelf (dimmed under dock shadow)
  if (typeof water !== 'string') {
    for (const fc of FLOOR_CAUSTICS) {
      const shimmer = 0.08 + 0.08 * Math.sin(animTime * 1.8 + fc.phase);
      const sx = fc.x + Math.sin(animTime * 0.7 + fc.phase) * 8;
      if (sx < 220) continue;
      const pts = water.floor;
      let d = pts[0][1];
      for (let i = 0; i < pts.length - 1; i++) {
        if (sx >= pts[i][0] && sx <= pts[i + 1][0]) {
          const t = (sx - pts[i][0]) / Math.max(1, pts[i + 1][0] - pts[i][0]);
          d = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
          break;
        }
      }
      const sy = depthToStageY(d) + 3;
      ctx.fillStyle = rgba(palette.water.ray, shimmer);
      ctx.beginPath();
      ctx.ellipse(sx, sy, fc.w * 0.5, 4, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draws the rich textured cutaway bank, sandy shelf, geological strata, submerged roots, and river cobbles (§3.8).
 */
export function drawLakebed(ctx, palette, water, floorDepthAtFn) {
  const pts = water.floor.map(([x, d]) => ({ x, y: depthToStageY(d) }));
  const isFrost = water.id === 'frostlight';
  const lightX = palette.celestial?.lightX ?? 480;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(STAGE_WIDTH, pts[pts.length - 1].y);
  ctx.lineTo(STAGE_WIDTH, STAGE_HEIGHT);
  ctx.lineTo(0, STAGE_HEIGHT);
  ctx.closePath();

  const sandyTop = mixHex(palette.water.floorTop, isFrost ? '#607B96' : '#858256', isFrost ? 0.28 : 0.38);
  const floorGrad = ctx.createLinearGradient(0, WY + 34, 0, STAGE_HEIGHT);
  floorGrad.addColorStop(0, sandyTop);
  floorGrad.addColorStop(0.26, palette.water.floorTop);
  floorGrad.addColorStop(1, palette.water.floorBottom);
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // Geological strata, cobble texture & roots clipped strictly inside the lakebed cross-section
  ctx.save();
  ctx.clip();

  // Lit sandy/silty top rim shelf (18px thick along the slope)
  ctx.fillStyle = rgba(lightenHex(sandyTop, 0.24), 0.58);
  ctx.beginPath();
  ctx.moveTo(0, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(STAGE_WIDTH, pts[pts.length - 1].y);
  ctx.lineTo(STAGE_WIDTH, pts[pts.length - 1].y + 22);
  for (let i = pts.length - 1; i > 0; i--) {
    const mx = (pts[i].x + pts[i - 1].x) * 0.5;
    const my = (pts[i].y + pts[i - 1].y) * 0.5 + 18;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y + 18, mx, my);
  }
  ctx.lineTo(0, pts[0].y + 18);
  ctx.closePath();
  ctx.fill();

  // Layered earth/clay (Willow) or glacial slate-shale (Frostlight) cutaway strata bands
  const strataColors = isFrost
    ? [
        mixHex(palette.water.floorTop, '#3F5670', 0.45),
        mixHex(palette.water.floorTop, '#2B3E54', 0.58),
        mixHex(palette.water.floorBottom, '#1B283A', 0.52),
        shadeHex(palette.water.floorBottom, 0.28),
      ]
    : [
        mixHex(palette.water.floorTop, '#4C5E4E', 0.45),
        mixHex(palette.water.floorTop, '#36463F', 0.58),
        mixHex(palette.water.floorBottom, '#23312D', 0.52),
        shadeHex(palette.water.floorBottom, 0.26),
      ];
  for (let band = 0; band < strataColors.length; band++) {
    const dy = 24 + band * 48;
    ctx.fillStyle = rgba(strataColors[band], 0.44 + band * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, pts[0].y + dy);
    for (let i = 0; i < pts.length - 1; i++) {
      const waveY = Math.sin(i * 1.45 + band * 1.2) * 5.5;
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5 + dy + waveY;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y + dy + waveY, mx, my);
    }
    ctx.lineTo(STAGE_WIDTH, STAGE_HEIGHT);
    ctx.lineTo(0, STAGE_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  // Batched fine sediment seam highlights along top of each stratum
  ctx.strokeStyle = rgba(lightenHex(palette.water.floorTop, 0.20), 0.16);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let band = 0; band < strataColors.length; band++) {
    const dy = 24 + band * 48;
    ctx.moveTo(0, pts[0].y + dy);
    for (let i = 0; i < pts.length - 1; i++) {
      const waveY = Math.sin(i * 1.45 + band * 1.2) * 5.5;
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5 + dy + waveY;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y + dy + waveY, mx, my);
    }
  }
  ctx.stroke();

  // Dock cast shadow darkening the left bank shelf (x=0..225) at Willow
  if (!isFrost) {
    const dockShift = Math.max(-20, Math.min(35, (210 - lightX) * 0.07));
    const bankShadow = ctx.createLinearGradient(0, 290, 235 + dockShift, 390);
    bankShadow.addColorStop(0, rgba('#101916', 0.45));
    bankShadow.addColorStop(0.75, rgba('#14201C', 0.22));
    bankShadow.addColorStop(1, rgba('#14201C', 0));
    ctx.fillStyle = bankShadow;
    ctx.fillRect(0, 280, 260, 140);
  }

  // Batched underside AO pockets for embedded river cobbles
  ctx.fillStyle = rgba('#0E1614', 0.34);
  ctx.beginPath();
  for (const cs of CUTAWAY_STONES) {
    const surfaceY = depthToStageY(floorDepthAtFn(water, cs.x));
    const maxDrop = Math.max(12, STAGE_HEIGHT - surfaceY - 6);
    const cy = surfaceY + 8 + cs.depthFrac * maxDrop;
    ctx.moveTo(cs.x + 1 + cs.rx * 1.05, cy + 1.5);
    ctx.ellipse(cs.x + 1, cy + 1.5, cs.rx * 1.05, cs.ry * 0.95, cs.rot, 0, Math.PI * 2);
  }
  ctx.fill();

  // Embedded river cobbles & pebbles packed cleanly across the soil cutaway
  for (const cs of CUTAWAY_STONES) {
    const surfaceY = depthToStageY(floorDepthAtFn(water, cs.x));
    const maxDrop = Math.max(12, STAGE_HEIGHT - surfaceY - 6);
    const cy = surfaceY + 8 + cs.depthFrac * maxDrop;
    const baseStone = cs.tone >= 0
      ? lightenHex(palette.water.floorTop, cs.tone * 0.9)
      : mixHex(palette.water.floorTop, palette.water.floorBottom, 0.55 - cs.tone);

    ctx.fillStyle = rgba(baseStone, 0.68);
    ctx.beginPath();
    ctx.ellipse(cs.x, cy, cs.rx, cs.ry, cs.rot, 0, Math.PI * 2);
    ctx.fill();

    if (cs.inked) {
      ctx.strokeStyle = rgba('#141E1B', 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = rgba(lightenHex(baseStone, 0.38), 0.38);
      ctx.beginPath();
      ctx.ellipse(cs.x, cy, cs.rx * 0.72, cs.ry * 0.65, cs.rot, Math.PI * 1.1, Math.PI * 1.88);
      ctx.stroke();
    }
  }

  // Submerged gnarled tapered roots under the dock bank at Willow (forking rootlets, crevice AO, bark light)
  if (!isFrost) {
    const rootDark = mixHex('#231911', palette.water.floorBottom, 0.28);
    const rootMain = mixHex('#493627', palette.water.floorBottom, 0.32);
    const rootLit = mixHex('#75583F', palette.water.floorTop, 0.30);
    const roots = [
      { pts: [[8, 322], [44, 344], [78, 376], [116, 404], [146, 422]], w0: 11.5, w1: 1.6 },
      { pts: [[28, 332], [68, 356], [118, 374], [154, 386], [186, 396]], w0: 8.2, w1: 1.4 },
      { pts: [[82, 366], [112, 400], [156, 426], [202, 446], [238, 456]], w0: 7.0, w1: 1.2 },
      { pts: [[134, 386], [164, 422], [198, 444], [242, 474], [274, 492]], w0: 5.8, w1: 1.0 },
      { pts: [[56, 358], [76, 388], [94, 412], [118, 436]], w0: 4.6, w1: 0.9 },
      { pts: [[118, 374], [142, 386], [164, 402]], w0: 3.4, w1: 0.8 },
    ];
    for (const root of roots) {
      const p = root.pts;
      const topSide = [];
      const botSide = [];
      for (let i = 0; i < p.length; i++) {
        const t = i / (p.length - 1);
        const s = Math.pow(t, 0.78);
        const halfW = (root.w0 + (root.w1 - root.w0) * s) * 0.5;
        const prev = p[Math.max(0, i - 1)];
        const next = p[Math.min(p.length - 1, i + 1)];
        const tx = next[0] - prev[0];
        const ty = next[1] - prev[1];
        const len = Math.hypot(tx, ty) || 1;
        const nx = ty / len;
        const ny = -tx / len;
        topSide.push([p[i][0] + nx * halfW, p[i][1] + ny * halfW]);
        botSide.push([p[i][0] - nx * halfW, p[i][1] - ny * halfW]);
      }
      // Crevice contact shadow underneath root into lakebed silt
      ctx.fillStyle = rgba(rootDark, 0.58);
      ctx.beginPath();
      ctx.moveTo(topSide[0][0], topSide[0][1] + 2.2);
      for (let i = 1; i < topSide.length; i++) ctx.lineTo(topSide[i][0], topSide[i][1] + 2.2);
      for (let i = botSide.length - 1; i >= 0; i--) ctx.lineTo(botSide[i][0] - 0.5, botSide[i][1] + 2.8);
      ctx.closePath();
      ctx.fill();

      // Main tapered organic root body
      ctx.fillStyle = rgba(rootMain, 0.90);
      ctx.beginPath();
      ctx.moveTo(topSide[0][0], topSide[0][1]);
      for (let i = 1; i < topSide.length; i++) ctx.lineTo(topSide[i][0], topSide[i][1]);
      for (let i = botSide.length - 1; i >= 0; i--) ctx.lineTo(botSide[i][0], botSide[i][1]);
      ctx.closePath();
      ctx.fill();

      // Directional upper bark highlight + central wood grain crease
      ctx.strokeStyle = rgba(rootLit, 0.58);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p[0][0] + 1, p[0][1] - root.w0 * 0.22);
      for (let i = 1; i < p.length - 1; i++) {
        const t = i / (p.length - 1);
        ctx.lineTo(p[i][0], p[i][1] - (root.w0 + (root.w1 - root.w0) * t) * 0.20);
      }
      ctx.stroke();

      ctx.strokeStyle = rgba(rootDark, 0.42);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1] + root.w0 * 0.10);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Storybook dark ink + pale sandy bevel along the lakebed contour
  ctx.beginPath();
  ctx.moveTo(0, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(STAGE_WIDTH, pts[pts.length - 1].y);
  ctx.strokeStyle = rgba(lightenHex(sandyTop, 0.28), 0.78);
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.strokeStyle = rgba('#18221F', 0.62);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 45 seeded pebbles scattered along the open floor contour (batched by tone bucket)
  const pebbles = getPebbles(water);
  const pebBuckets = [palette.water.floorBottom, sandyTop, lightenHex(sandyTop, 0.16)];
  for (let b = 0; b < 3; b++) {
    ctx.fillStyle = pebBuckets[b];
    ctx.beginPath();
    for (const p of pebbles) {
      const bi = p.shade < 0 ? 0 : p.shade < 0.11 ? 1 : 2;
      if (bi !== b) continue;
      const py = depthToStageY(floorDepthAtFn(water, p.x)) + 1.5;
      ctx.moveTo(p.x + p.rx, py);
      ctx.ellipse(p.x, py, p.rx, p.ry, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.strokeStyle = rgba('#18221F', 0.44);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const p of pebbles) {
    const py = depthToStageY(floorDepthAtFn(water, p.x)) + 1.5;
    ctx.moveTo(p.x + p.rx, py);
    ctx.ellipse(p.x, py, p.rx, p.ry, 0, 0, Math.PI * 2);
  }
  ctx.stroke();

  ctx.strokeStyle = rgba(lightenHex(sandyTop, 0.36), 0.64);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const p of pebbles) {
    const py = depthToStageY(floorDepthAtFn(water, p.x)) + 1.5;
    const hr = p.rx * 0.72;
    ctx.moveTo(p.x + Math.cos(Math.PI * 1.1) * hr, py + Math.sin(Math.PI * 1.1) * hr);
    ctx.arc(p.x, py, hr, Math.PI * 1.1, Math.PI * 1.9);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws drifting underwater motes, tiny background minnow silhouettes, and bubbles (§3.8 steps 7 & 10).
 */
export function drawMotesAndBubbles(ctx, palette, animTime, bubbles = []) {
  ctx.save();

  // Distant subtle background minnow silhouettes cruising in the mid-deep water (single batched fill)
  ctx.fillStyle = rgba(mixHex(palette.water.deep, palette.water.ray, 0.16), 0.35);
  ctx.beginPath();
  for (const f of BG_MINNOWS) {
    const x = ((f.x + animTime * f.speed) % (STAGE_WIDTH - 120) + (STAGE_WIDTH - 120)) % (STAGE_WIDTH - 120) + 60;
    const y = f.y + Math.sin(animTime * 1.1 + f.phase) * 5;
    const dir = f.speed >= 0 ? 1 : -1;
    const rx = f.len * 0.45;
    const ry = f.len * 0.15;
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.moveTo(x - dir * f.len * 0.4, y);
    ctx.lineTo(x - dir * f.len * 0.68, y - f.len * 0.18);
    ctx.lineTo(x - dir * f.len * 0.64, y + f.len * 0.18);
    ctx.closePath();
  }
  ctx.fill();

  ctx.fillStyle = palette.water.ray;
  for (let band = 0; band < 2; band++) {
    ctx.globalAlpha = band === 0 ? 0.24 : 0.12;
    ctx.beginPath();
    for (let idx = band; idx < MOTES.length; idx += 2) {
      const m = MOTES[idx];
      const x = ((m.x + animTime * m.vx) % STAGE_WIDTH + STAGE_WIDTH) % STAGE_WIDTH;
      const y = m.y + Math.sin(animTime * 0.8 + m.phase) * 4;
      ctx.rect(x - m.r, y - m.r, m.r * 2, m.r * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = rgba('#E8F6FF', 0.38);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const phase = (animTime * 0.38 + i * 0.17) % 1;
    const bx = (i < 3 ? 395 + i * 26 : 755 + (i - 3) * 24) + Math.sin(animTime * 3 + i) * 3;
    const by = (i < 3 ? 430 : 540) - phase * (i < 3 ? 130 : 220);
    if (by > WY + 8) {
      const br = 1.8 + (i % 3) * 0.7;
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, Math.PI * 2);
    }
  }
  ctx.stroke();

  for (const b of bubbles) {
    ctx.strokeStyle = rgba('#E8F6FF', 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = rgba('#FFFDF2', 0.75);
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.5, b.r * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws the depth haze over the background water so active fish drawn afterwards pop cleanly (§3.8 step 8).
 */
export function drawDepthHaze(ctx, palette) {
  const grad = ctx.createLinearGradient(0, WY + 60, 0, STAGE_HEIGHT);
  grad.addColorStop(0, rgba(palette.water.deep, 0));
  grad.addColorStop(1, rgba(palette.water.deep, 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY + 60, STAGE_WIDTH, STAGE_HEIGHT - (WY + 60));
}
