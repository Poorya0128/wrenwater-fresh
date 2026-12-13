// Paints the underwater body, blocker-aware light shafts, caustics, lakebed, motes, and depth haze (§3.8).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { lightenHex, rgba } from '../core/color-kit.js';
import { STAGE_WIDTH, STAGE_HEIGHT, WY, depthToStageY } from '../data/waters.js';

const CAUSTICS = (() => {
  const rng = createRandom(hashSeed('underwater', 'caustics'));
  return Array.from({ length: 28 }, (_, i) => ({
    i,
    x: rng.range(10, STAGE_WIDTH - 40),
    y: rng.range(WY + 6, WY + 70),
    len: rng.range(30, 80),
    alpha: rng.range(0.05, 0.08),
    amp: rng.range(2.5, 5.5),
  }));
})();

const MOTES = (() => {
  const rng = createRandom(hashSeed('underwater', 'motes'));
  return Array.from({ length: 70 }, (_, i) => ({
    i,
    x: rng.range(10, STAGE_WIDTH - 10),
    y: rng.range(WY + 12, STAGE_HEIGHT - 24),
    r: rng.range(0.6, 1.6),
    vx: rng.range(2, 6),
    alpha: rng.range(0.15, 0.35),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const WILLOW_SHAFTS = (() => {
  // Shafts positioned at light gaps beside pilings/reeds/willows
  const xs = [145, 290, 420, 540, 680, 825];
  const rng = createRandom(hashSeed('underwater', 'shafts'));
  return xs.map((x, i) => ({
    i,
    x,
    topW: rng.range(24, 60),
    botW: rng.range(70, 150),
    len: rng.range(260, 380),
  }));
})();

function getPebbles(water) {
  const rng = createRandom(hashSeed(water.id, 'pebbles'));
  const list = [];
  for (let i = 0; i < 40; i++) {
    const x = rng.range(16, STAGE_WIDTH - 16);
    const rx = rng.range(1.5, 4.5);
    const ry = rx * rng.range(0.45, 0.65);
    const shade = rng.range(-0.15, 0.15);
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

/**
 * Draws slanted underwater light shafts (§3.8 step 2).
 */
export function drawLightShafts(ctx, palette, water, weatherId, animTime) {
  if (weatherId === 'storm' || weatherId === 'fog') return;
  const lightX = palette.celestial.lightX;
  const isDuskOrDawn = (palette.minute >= 300 && palette.minute < 450) || (palette.minute >= 1040 && palette.minute < 1200);
  const baseAlpha = water.id === 'frostlight'
    ? 0.14
    : palette.isNight
      ? 0.04
      : isDuskOrDawn
        ? 0.09
        : 0.12;

  const shafts = water.id === 'frostlight'
    ? water.holes.map((h, i) => ({ i, x: h.x, topW: 34, botW: 118, len: 220 }))
    : WILLOW_SHAFTS;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const topY = water.id === 'frostlight' ? 292 : WY;

  for (const s of shafts) {
    const xOff = water.id === 'frostlight' ? 0 : 10 * Math.sin(0.25 * animTime + s.i);
    const aMod = 0.7 + 0.3 * Math.sin(0.4 * animTime + 1.7 * s.i);
    const alpha = Math.min(0.18, baseAlpha * aMod);
    const sx = s.x + xOff;
    const shift = (sx - lightX) * 0.15 * (s.len / 100);
    const bx = sx + shift;
    const by = Math.min(STAGE_HEIGHT, topY + s.len);

    const grad = ctx.createLinearGradient(sx, topY, bx, by);
    grad.addColorStop(0, rgba(palette.water.ray, alpha));
    grad.addColorStop(1, rgba(palette.water.ray, 0));
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(sx - s.topW * 0.5, topY);
    ctx.lineTo(sx + s.topW * 0.5, topY);
    ctx.lineTo(bx + s.botW * 0.5, by);
    ctx.lineTo(bx - s.botW * 0.5, by);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws gentle underwater caustic shimmer near the surface (§3.8 step 3).
 */
export function drawCaustics(ctx, palette, waterId, animTime) {
  if (waterId === 'frostlight' || palette.isNight) return;
  ctx.save();
  ctx.lineWidth = 1;
  for (const c of CAUSTICS) {
    const x = ((c.x + animTime * 4) % (STAGE_WIDTH + 80)) - 40;
    const midY = c.y + Math.sin(animTime * 1.4 + c.i) * c.amp;
    ctx.strokeStyle = rgba(palette.water.ray, c.alpha);
    ctx.beginPath();
    ctx.moveTo(x, c.y);
    ctx.quadraticCurveTo(x + c.len * 0.5, midY, x + c.len, c.y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws the smoothed lakebed polygon and 40 seeded pebbles (§3.8 step 4).
 */
export function drawLakebed(ctx, palette, water, floorDepthAtFn) {
  const pts = water.floor.map(([x, d]) => ({ x, y: depthToStageY(d) }));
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

  const floorGrad = ctx.createLinearGradient(0, WY + 34, 0, STAGE_HEIGHT);
  floorGrad.addColorStop(0, palette.water.floorTop);
  floorGrad.addColorStop(1, palette.water.floorBottom);
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // Subtle seeded sediment contours inside the lakebed silhouette
  ctx.save();
  ctx.clip();
  for (let band = 0; band < 3; band++) {
    const dy = 24 + band * 38;
    ctx.fillStyle = rgba(palette.water.floorBottom, 0.22 + band * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, pts[0].y + dy);
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5 + dy;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y + dy, mx, my);
    }
    ctx.lineTo(STAGE_WIDTH, STAGE_HEIGHT);
    ctx.lineTo(0, STAGE_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Top edge highlight along the floor contour
  ctx.beginPath();
  ctx.moveTo(0, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(STAGE_WIDTH, pts[pts.length - 1].y);
  ctx.strokeStyle = rgba(lightenHex(palette.water.floorTop, 0.15), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();

  // 40 seeded pebbles
  const pebbles = getPebbles(water);
  for (const p of pebbles) {
    const py = depthToStageY(floorDepthAtFn(water, p.x)) + 1.5;
    const col = p.shade >= 0
      ? lightenHex(palette.water.floorTop, p.shade)
      : palette.water.floorBottom;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(p.x, py, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgba(lightenHex(palette.water.floorTop, 0.28), 0.65);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, py, p.rx * 0.75, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws drifting underwater motes and bubbles (§3.8 steps 7 & 10).
 */
export function drawMotesAndBubbles(ctx, palette, animTime, bubbles = []) {
  ctx.save();
  ctx.fillStyle = palette.water.ray;
  for (let band = 0; band < 2; band++) {
    ctx.globalAlpha = band === 0 ? 0.24 : 0.12;
    ctx.beginPath();
    for (let idx = band; idx < MOTES.length; idx += 2) {
      const m = MOTES[idx];
      const x = ((m.x + animTime * m.vx) % STAGE_WIDTH + STAGE_WIDTH) % STAGE_WIDTH;
      const y = m.y + Math.sin(animTime * 0.8 + m.phase) * 4;
      ctx.moveTo(x + m.r, y);
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;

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
