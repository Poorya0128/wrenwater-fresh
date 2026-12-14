// Parametric Canvas 2D fish painter, bounding box fitter, and underwater clamping (§3.15).

import { clamp, catmullRomToBezier } from '../core/math-kit.js';
import { lightenHex, mixHex, mulLight, rgba, shadeHex } from '../core/color-kit.js';
import { WY, STAGE_WIDTH, floorDepthAt, depthToStageY } from '../data/waters.js';
import { S_SAMPLES, archetypeById } from './fish-archetypes.js';
import { lookById } from './fish-looks.js';
import { drawFishPattern } from './fish-patterns.js';

const fishColorCache = new Map();

function getFishColors(speciesId, look, lightFactor, rollBright) {
  const lf = Math.round(lightFactor * 50) / 50;
  const key = `${speciesId}|${lf}|${rollBright ? 1 : 0}`;
  let c = fishColorCache.get(key);
  if (c) return c;
  const backCol = mulLight(look.back, lf);
  const sideCol = mulLight(rollBright ? lightenHex(look.belly, 0.2) : look.side, lf);
  const bellyCol = mulLight(rollBright ? lightenHex(look.belly, 0.35) : look.belly, lf);
  const finCol = mulLight(look.fin, lf);
  const lowerFinCol = look.lowerFinColor ? mulLight(look.lowerFinColor, lf) : finCol;
  const cheekCol = look.cheekLines ? rgba(mulLight(look.cheekLines, lf), 0.72) : null;
  c = {
    backCol,
    backDeep: shadeHex(backCol, 0.18),
    sideCol,
    bellyCol,
    midBellyCol: mixHex(sideCol, bellyCol, 0.65),
    finCol,
    finFillSmall: rgba(finCol, 0.84),
    finRayCol: rgba(shadeHex(finCol, 0.44), 0.46),
    finInkCol: outlineColor(finCol, 0.74),
    pecFillSmall: rgba(finCol, 0.78),
    lowerFinCol,
    lowerFinFillSmall: rgba(lowerFinCol, 0.82),
    lowerFinRayCol: rgba(shadeHex(lowerFinCol, 0.42), 0.40),
    lowerFinInkCol: outlineColor(lowerFinCol, 0.72),
    lateralCol: rgba(lightenHex(sideCol, 0.28), 0.45),
    gillHiCol: rgba(lightenHex(sideCol, 0.22), 0.42),
    gillInkCol: outlineColor(sideCol, 0.68),
    mouthInkCol: outlineColor(sideCol, 0.82),
    barbelInkCol: outlineColor(sideCol, 0.85),
    eyeSocketCol: rgba(shadeHex(sideCol, 0.35), 0.32),
    cheekCol,
    bodyInkCol75: outlineColor(sideCol, 0.75),
    bodyInkCol85: outlineColor(sideCol, 0.85),
  };
  if (fishColorCache.size > 256) fishColorCache.clear();
  fishColorCache.set(key, c);
  return c;
}

function outlineColor(hex, alpha = 0.78) {
  return rgba(mixHex(hex, '#1E140E', 0.62), alpha);
}

/**
 * Returns the drawn length in px on the stage for a species and weight (§3.15).
 */
export function drawnFishLength(species, weightLb) {
  const arch = archetypeById(species.archetype);
  const look = lookById(species.id);
  const basePx = look?.px ?? arch?.px ?? 80;
  const med = species.median || 1;
  const raw = basePx * Math.cbrt(Math.max(0.02, weightLb) / med);
  return clamp(raw, 28, 240);
}

/**
 * Computes the uncropped bounding box of a fish in local coordinates around (0, 0) (§3.15).
 */
export function fishBoundingBox(species, L) {
  const arch = archetypeById(species.archetype);
  const look = lookById(species.id);
  const aspect = look?.aspect ?? arch.aspect;
  const H = L * aspect;

  let maxDorsal = 0;
  for (const d of arch.dorsals) {
    maxDorsal = Math.max(maxDorsal, d.h * H);
  }
  const tailExt = Math.max(0.36 * H, 0.3 * H);
  const top = -(0.56 * H + maxDorsal + (arch.lureStalk ? 0.35 * H : 0));
  const analH = arch.anal ? arch.anal.h * H : 0;
  const pecH = (look?.pectoralLen ?? arch.pectoral.len) * H;
  const bottom = Math.max(0.56 * H + analH, tailExt, 0.25 * H + pecH);

  const left = -0.53 * L;
  const right = 0.50 * L + (arch.lureStalk ? 0.16 * L : 0);

  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
    cx: (left + right) * 0.5,
    cy: (top + bottom) * 0.5,
  };
}

/**
 * Solves length L and center offset so the whole bounding box fits in boxW x boxH with padding.
 */
export function fitFishInBox(species, boxW, boxH, padding = 0.06) {
  const unitBox = fishBoundingBox(species, 100);
  const availW = boxW * (1 - 2 * padding);
  const availH = boxH * (1 - 2 * padding);
  const scale = Math.min(availW / unitBox.width, availH / unitBox.height);
  const L = 100 * scale;
  const box = fishBoundingBox(species, L);
  return { L, box };
}

/**
 * Keeps an underwater fish wholly inside the water bounds ("Never cut a fish", §3.15).
 */
export function clampFishInWater(x, y, species, L, water) {
  const box = fishBoundingBox(species, L);
  const halfW = box.width * 0.5;
  const topBound = water.id === 'frostlight' ? 296 : WY + 6;
  const cx = clamp(x, 8 + halfW, STAGE_WIDTH - 8 - halfW);
  const floorY = depthToStageY(floorDepthAt(water, cx));
  const minY = topBound - box.top;
  const maxY = floorY - 2 - box.bottom;
  const cy = maxY >= minY ? clamp(y, minY, maxY) : (topBound + floorY) * 0.5;
  return { x: cx, y: cy };
}

function buildBodyPoints(arch, aspect, L, H, bend, phase) {
  const n = S_SAMPLES.length;
  const pts = new Array((n - 1) * 2 + 1);
  let k = 0;
  for (let i = 0; i < n - 1; i++) {
    const s = S_SAMPLES[i];
    const x = -0.32 * L + 0.82 * L * s;
    const dy = bend * Math.sin(phase - 2.2 * s) * Math.pow(1 - s, 1.5);
    pts[k++] = { x, y: -arch.top[i] * H + dy };
  }
  pts[k++] = { x: 0.5 * L, y: arch.snoutY * H };
  for (let i = n - 2; i >= 0; i--) {
    const s = S_SAMPLES[i];
    const x = -0.32 * L + 0.82 * L * s;
    const dy = bend * Math.sin(phase - 2.2 * s) * Math.pow(1 - s, 1.5);
    pts[k++] = { x, y: arch.bottom[i] * H + dy };
  }
  return pts;
}

function traceClosedCatmull(ctx, pts) {
  const closed = pts;
  const n = closed.length;
  ctx.beginPath();
  ctx.moveTo(closed[0].x, closed[0].y);
  for (let i = 0; i < n; i++) {
    const p0 = closed[(i - 1 + n) % n];
    const p1 = closed[i];
    const p2 = closed[(i + 1) % n];
    const p3 = closed[(i + 2) % n];
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
  ctx.closePath();
}

function drawTail(ctx, tailKind, L, H, finColor, peduncleY, tailRot, silhouetteBlack, whiteEdges) {
  ctx.save();
  ctx.translate(-0.32 * L, peduncleY);
  ctx.rotate(tailRot);
  ctx.beginPath();
  if (tailKind === 'forked') {
    ctx.moveTo(0, -0.1 * H);
    ctx.quadraticCurveTo(-0.1 * L, -0.26 * H, -0.18 * L, -0.36 * H);
    ctx.quadraticCurveTo(-0.13 * L, -0.14 * H, -0.10 * L, 0);
    ctx.quadraticCurveTo(-0.13 * L, 0.14 * H, -0.18 * L, 0.34 * H);
    ctx.quadraticCurveTo(-0.1 * L, 0.25 * H, 0, 0.1 * H);
  } else if (tailKind === 'emarginate') {
    ctx.moveTo(0, -0.1 * H);
    ctx.quadraticCurveTo(-0.09 * L, -0.22 * H, -0.17 * L, -0.30 * H);
    ctx.quadraticCurveTo(-0.14 * L, 0, -0.17 * L, 0.30 * H);
    ctx.quadraticCurveTo(-0.09 * L, 0.22 * H, 0, 0.1 * H);
  } else if (tailKind === 'rounded') {
    ctx.moveTo(0, -0.11 * H);
    ctx.quadraticCurveTo(-0.13 * L, -0.30 * H, -0.17 * L, -0.22 * H);
    ctx.quadraticCurveTo(-0.22 * L, 0, -0.17 * L, 0.22 * H);
    ctx.quadraticCurveTo(-0.13 * L, 0.30 * H, 0, 0.11 * H);
  } else if (tailKind === 'square') {
    ctx.moveTo(0, -0.09 * H);
    ctx.lineTo(-0.16 * L, -0.22 * H);
    ctx.lineTo(-0.16 * L, 0.22 * H);
    ctx.lineTo(0, 0.09 * H);
  } else {
    // pointed
    ctx.moveTo(0, -0.18 * H);
    ctx.quadraticCurveTo(-0.12 * L, -0.12 * H, -0.18 * L, 0);
    ctx.quadraticCurveTo(-0.12 * L, 0.12 * H, 0, 0.18 * H);
  }
  ctx.closePath();

  if (silhouetteBlack) {
    ctx.fillStyle = '#0A0A0C';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (L >= 95) {
    const tg = ctx.createLinearGradient(0, 0, -0.20 * L, 0);
    tg.addColorStop(0, rgba(shadeHex(finColor, 0.16), 0.92));
    tg.addColorStop(0.55, rgba(finColor, 0.84));
    tg.addColorStop(1, rgba(lightenHex(finColor, 0.22), 0.72));
    ctx.fillStyle = tg;
  } else {
    ctx.fillStyle = rgba(finColor, 0.84);
  }
  ctx.fill();

  ctx.strokeStyle = outlineColor(finColor, 0.76);
  ctx.lineWidth = clamp(L * 0.011, 0.65, 1.5);
  ctx.stroke();

  if (whiteEdges) {
    ctx.strokeStyle = 'rgba(244, 248, 250, 0.85)';
    ctx.lineWidth = clamp(L * 0.014, 0.9, 1.7);
    ctx.stroke();
  }

  ctx.strokeStyle = rgba(shadeHex(finColor, 0.44), 0.46);
  ctx.lineWidth = clamp(L * 0.0085, 0.55, 1.35);
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.moveTo(0, i * 0.022 * H);
    ctx.quadraticCurveTo(-0.06 * L, i * 0.048 * H, -0.13 * L, i * 0.08 * H);
  }
  ctx.stroke();
  ctx.restore();
}

function interpContour(samples, s) {
  for (let i = 0; i < S_SAMPLES.length - 1; i++) {
    if (s >= S_SAMPLES[i] && s <= S_SAMPLES[i + 1]) {
      const f = (s - S_SAMPLES[i]) / (S_SAMPLES[i + 1] - S_SAMPLES[i]);
      return samples[i] + (samples[i + 1] - samples[i]) * f;
    }
  }
  return samples[0];
}

function drawDorsalFin(ctx, d, arch, L, H, bend, phase, finColor, spinyEdge, silhouetteBlack, roundedFins, sailGlowDots) {
  const x0 = -0.32 * L + 0.82 * L * d.s0;
  const x1 = -0.32 * L + 0.82 * L * d.s1;
  const y0 = -interpContour(arch.top, d.s0) * H + bend * Math.sin(phase - 2.2 * d.s0) * Math.pow(1 - d.s0, 1.5);
  const y1 = -interpContour(arch.top, d.s1) * H + bend * Math.sin(phase - 2.2 * d.s1) * Math.pow(1 - d.s1, 1.5);
  const peakY = Math.min(y0, y1) - d.h * H;
  const span = x1 - x0;

  ctx.beginPath();
  ctx.moveTo(x0, y0 + 1.5);
  if (d.kind === 'spiny' && !roundedFins) {
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) {
      const f = i / spikes;
      const sx = x0 + span * f;
      const archEnv = Math.sin(Math.PI * (0.15 + 0.75 * f));
      const sy = y0 + (y1 - y0) * f - d.h * H * archEnv;
      ctx.lineTo(sx, sy);
      if (i < spikes) {
        const nx = x0 + span * ((i + 0.5) / spikes);
        ctx.lineTo(nx, sy + 0.14 * d.h * H);
      }
    }
    ctx.lineTo(x1, y1 + 1.5);
  } else if (d.kind === 'continuous') {
    ctx.quadraticCurveTo(x0 + span * 0.08, y0 - d.h * H, x0 + span * 0.5, (y0 + y1) * 0.5 - d.h * H * 0.8);
    ctx.quadraticCurveTo(x0 + span * 0.88, y1 - d.h * H * 0.7, x1, y1 + 1);
  } else {
    ctx.quadraticCurveTo(x0 + span * 0.25, peakY, x0 + span * 0.65, peakY * 0.96);
    ctx.quadraticCurveTo(x1 + 0.02 * L, y1 - 0.25 * d.h * H, x1, y1 + 1.5);
  }
  ctx.closePath();

  if (silhouetteBlack) {
    ctx.fillStyle = '#0A0A0C';
    ctx.fill();
    return;
  }

  ctx.save();
  if (L >= 95) {
    const dg = ctx.createLinearGradient(x0, (y0 + y1) * 0.5, x0, peakY);
    dg.addColorStop(0, rgba(shadeHex(finColor, 0.18), 0.92));
    dg.addColorStop(0.55, rgba(finColor, 0.84));
    dg.addColorStop(1, rgba(lightenHex(finColor, 0.2), 0.74));
    ctx.fillStyle = dg;
  } else {
    ctx.fillStyle = rgba(finColor, 0.84);
  }
  ctx.fill();

  ctx.strokeStyle = spinyEdge && d.kind === 'spiny' ? spinyEdge : outlineColor(finColor, 0.74);
  ctx.lineWidth = spinyEdge && d.kind === 'spiny' ? clamp(L * 0.015, 0.9, 1.8) : clamp(L * 0.010, 0.65, 1.4);
  ctx.stroke();

  ctx.strokeStyle = rgba(shadeHex(finColor, 0.42), 0.44);
  ctx.lineWidth = clamp(L * 0.0085, 0.55, 1.35);
  const rayCount = Math.max(4, Math.round(span / Math.max(5, L * 0.065)));
  ctx.beginPath();
  for (let i = 1; i < rayCount; i++) {
    const f = i / rayCount;
    const rx = x0 + span * f;
    const baseRy = y0 + (y1 - y0) * f + 1.5;
    const rayTopY = baseRy - (baseRy - peakY) * 0.76;
    ctx.moveTo(rx, baseRy);
    ctx.quadraticCurveTo(rx - 0.012 * L, (baseRy + rayTopY) * 0.5, rx - 0.022 * L, rayTopY);
  }
  ctx.stroke();
  ctx.restore();

  if (sailGlowDots && d.kind === 'sail') {
    ctx.fillStyle = 'rgba(244, 248, 255, 0.88)';
    for (let i = 0; i < sailGlowDots; i++) {
      const gx = x0 + span * (0.14 + (i % 5) * 0.17);
      const gy = (y0 + peakY) * 0.52 + (i >= 5 ? 0.12 : -0.1) * d.h * H;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(1, L * 0.013), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Draws any species in local space centred at (0, 0) facing +x (or flipped with dir = -1).
 */
export function drawFish(ctx, {
  species,
  L,
  dir = 1,
  phase = 0,
  bendAmp = 0.06,
  palette = null,
  animTime = 0,
  depthFrac = 0,
  squashY = 1.0,
  rollBright = false,
  shakeHeadDeg = 0,
  aurora = false,
  silhouetteBlack = false,
  withShadow = false,
  isHero = false,
}) {
  const arch = archetypeById(species.archetype);
  const look = lookById(species.id);
  const aspect = look?.aspect ?? arch.aspect;
  const H = L * aspect * squashY;
  const bend = bendAmp * H;
  const lightFactor = palette
    ? (isHero ? 0.78 + 0.22 * palette.light : palette.isNight ? 0.70 + 0.30 * palette.light : 0.64 + 0.36 * palette.light)
    : 1.0;
  const cols = getFishColors(species.id, look, lightFactor, rollBright);
  const { backCol, sideCol, bellyCol, finCol } = cols;
  const tailKind = look.tail || arch.tail;
  const mouthStyle = look.mouthStyle || arch.mouth.style;
  const barbels = look.barbels !== undefined ? look.barbels : arch.barbels;
  const pecLen = look.pectoralLen ?? arch.pectoral.len;

  ctx.save();
  if (dir < 0) ctx.scale(-1, 1);

  if (withShadow) {
    ctx.fillStyle = palette?.isNight ? 'rgba(6, 14, 28, 0.42)' : 'rgba(14, 18, 24, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 0.60 * H, L * 0.40, Math.max(3.0, H * 0.18), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional subtle outer glow (Old Gilt-Jaw, Starlit Grayling at night)
  if (!silhouetteBlack && (look.glowColor || (look.nightGlow && palette?.isNight))) {
    const gCol = look.glowColor || look.nightGlow;
    const gAlpha = look.glowAlpha || 0.2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.85);
    g.addColorStop(0, rgba(gCol, gAlpha));
    g.addColorStop(1, rgba(gCol, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Far-side pectoral & pelvic fins first
  const peduncleY = bend * Math.sin(phase);
  const tailRot = 0.35 * Math.sin(phase);
  drawTail(ctx, tailKind, L, H, finCol, peduncleY, tailRot, silhouetteBlack, look.whiteFinEdges);

  // Dorsal fins
  for (const d of arch.dorsals) {
    drawDorsalFin(
      ctx,
      d,
      arch,
      L,
      H,
      bend,
      phase,
      finCol,
      look.spinyEdge,
      silhouetteBlack,
      look.roundedFins,
      look.sailGlowDots,
    );
  }

  // Adipose fin
  if (arch.adipose) {
    const ax = -0.32 * L + 0.82 * L * 0.12;
    const ay = -interpContour(arch.top, 0.12) * H + bend * Math.sin(phase - 2.2 * 0.12);
    ctx.fillStyle = silhouetteBlack ? '#0A0A0C' : rgba(finCol, 0.85);
    ctx.beginPath();
    ctx.ellipse(ax, ay - 0.06 * H, 0.04 * L, 0.1 * H, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Anal fin
  if (arch.anal) {
    const ax0 = -0.32 * L + 0.82 * L * arch.anal.s0;
    const ax1 = -0.32 * L + 0.82 * L * arch.anal.s1;
    const ay0 = interpContour(arch.bottom, arch.anal.s0) * H;
    const ay1 = interpContour(arch.bottom, arch.anal.s1) * H;
    const lowerFin = look.lowerFinColor ? mulLight(look.lowerFinColor, lightFactor) : finCol;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ax0, ay0 - 1);
    ctx.quadraticCurveTo((ax0 + ax1) * 0.44, Math.max(ay0, ay1) + arch.anal.h * H, ax1, ay1 - 1);
    ctx.closePath();
    if (silhouetteBlack) {
      ctx.fillStyle = '#0A0A0C';
      ctx.fill();
    } else {
      if (L >= 95) {
        const ag = ctx.createLinearGradient(ax0, ay0, ax0, Math.max(ay0, ay1) + arch.anal.h * H);
        ag.addColorStop(0, rgba(shadeHex(lowerFin, 0.14), 0.90));
        ag.addColorStop(1, rgba(lightenHex(lowerFin, 0.18), 0.72));
        ctx.fillStyle = ag;
      } else {
        ctx.fillStyle = rgba(lowerFin, 0.82);
      }
      ctx.fill();

      ctx.strokeStyle = look.whiteFinEdges ? 'rgba(244, 248, 250, 0.85)' : outlineColor(lowerFin, 0.72);
      ctx.lineWidth = clamp(L * 0.011, 0.6, 1.35);
      ctx.stroke();

      ctx.strokeStyle = rgba(shadeHex(lowerFin, 0.42), 0.40);
      ctx.lineWidth = clamp(L * 0.008, 0.5, 1.2);
      ctx.beginPath();
      for (let i = 1; i <= 3; i++) {
        const f = i / 4;
        const rx = ax0 + (ax1 - ax0) * f;
        const ryBase = (ay0 + ay1) * 0.5 - 1;
        ctx.moveTo(rx, ryBase);
        ctx.lineTo(rx - 0.02 * L, ryBase + arch.anal.h * H * 0.74);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Angler forehead lure stalk
  if (arch.lureStalk) {
    const baseX = 0.34 * L;
    const baseY = -0.44 * H;
    const tipX = 0.61 * L;
    const tipY = -0.36 * H + Math.sin(animTime * 3) * 2;
    ctx.strokeStyle = silhouetteBlack ? '#0A0A0C' : '#3C548A';
    ctx.lineWidth = clamp(L * 0.022, 1.6, 3.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.bezierCurveTo(0.42 * L, -0.82 * H, 0.62 * L, -0.66 * H, tipX, tipY);
    ctx.stroke();

    if (!silhouetteBlack) {
      const pulse = 0.82 + 0.18 * Math.sin(animTime * 4);
      const glowR = Math.max(10, L * 0.18);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, glowR);
      g.addColorStop(0, rgba('#E8FFFF', 0.92 * pulse));
      g.addColorStop(0.28, rgba(look.bulbColor || '#7FFFD0', 0.72 * pulse));
      g.addColorStop(0.65, rgba('#52A8FF', 0.24 * pulse));
      g.addColorStop(1, rgba(look.bulbColor || '#7FFFD0', 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tipX, tipY, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#E8FFFF';
      ctx.strokeStyle = '#2A90AA';
      ctx.lineWidth = Math.max(1.0, L * 0.014);
      ctx.beginPath();
      ctx.arc(tipX, tipY, Math.max(2.6, L * 0.036), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Body outline + head shake rotation
  ctx.save();
  if (shakeHeadDeg !== 0) {
    ctx.rotate((shakeHeadDeg * Math.PI) / 180);
  }
  const pts = buildBodyPoints(arch, aspect, L, H, bend, phase);
  traceClosedCatmull(ctx, pts);

  if (silhouetteBlack) {
    ctx.fillStyle = '#0A0A0C';
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.save();
  if (look.bodyAlpha && look.bodyAlpha < 1) {
    ctx.globalAlpha = look.bodyAlpha;
  }

  const bodyGrad = ctx.createLinearGradient(0, -0.54 * H, 0, 0.54 * H);
  bodyGrad.addColorStop(0, cols.backDeep);
  bodyGrad.addColorStop(0.24, backCol);
  bodyGrad.addColorStop(0.56, sideCol);
  bodyGrad.addColorStop(0.84, cols.midBellyCol);
  bodyGrad.addColorStop(1, bellyCol);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Clip patterns, lateral line, highlight, and depth tint inside body
  ctx.save();
  ctx.clip();

  for (const pat of look.patterns || []) {
    drawFishPattern(ctx, species.id, pat, {
      L,
      H,
      animTime,
      isNight: Boolean(palette?.isNight),
      aurora,
    });
  }

  // Subtle shaded lower belly contour, sunlit upper flank ribbon & dorsal specular sheen
  if (L >= 55) {
    const bellyCore = ctx.createLinearGradient(0, 0.14 * H, 0, 0.54 * H);
    bellyCore.addColorStop(0, 'rgba(18, 22, 28, 0)');
    bellyCore.addColorStop(0.65, rgba(shadeHex(sideCol, 0.45), 0.22));
    bellyCore.addColorStop(1, 'rgba(235, 244, 240, 0.12)');
    ctx.fillStyle = bellyCore;
    ctx.fillRect(-0.36 * L, 0.12 * H, 0.88 * L, 0.46 * H);
  }

  if (L >= 90) {
    const flankSheen = ctx.createLinearGradient(0, -0.38 * H, 0, 0.10 * H);
    flankSheen.addColorStop(0, 'rgba(255, 252, 236, 0.28)');
    flankSheen.addColorStop(0.5, 'rgba(255, 248, 224, 0.10)');
    flankSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = flankSheen;
  } else {
    ctx.fillStyle = 'rgba(255, 250, 232, 0.16)';
  }
  ctx.beginPath();
  ctx.ellipse(0.06 * L, -0.22 * H, 0.34 * L, 0.14 * H, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fin-root ambient occlusion at dorsal, anal & caudal joints
  if (L >= 55) {
    ctx.fillStyle = rgba(shadeHex(backCol, 0.48), 0.22);
    ctx.beginPath();
    ctx.ellipse(-0.31 * L, peduncleY, 0.045 * L, 0.11 * H, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curved natural lateral line
  ctx.strokeStyle = cols.lateralCol;
  ctx.lineWidth = clamp(L * 0.0085, 0.65, 1.35);
  if (L >= 90) ctx.setLineDash([Math.max(2, L * 0.025), Math.max(1.5, L * 0.014)]);
  ctx.beginPath();
  ctx.moveTo(-0.29 * L, -0.02 * H);
  ctx.quadraticCurveTo(0.02 * L, -0.14 * H, 0.27 * L, -0.07 * H);
  ctx.stroke();
  if (L >= 90) ctx.setLineDash([]);

  // Underwater depth tint (§3.8 step 9) — softer for Frostlight & hero fish so patterns stay crisp
  if (depthFrac > 0 && palette?.water?.deep) {
    const tintCap = isHero ? 0.08 : 0.14;
    ctx.fillStyle = rgba(palette.water.deep, tintCap * clamp(depthFrac, 0, 1));
    ctx.fillRect(-0.4 * L, -0.6 * H, L, 1.2 * H);
  }

  // Species body extras (Old Gilt-Jaw moss blobs and pale scar)
  if (look.mossBlobs) {
    ctx.fillStyle = rgba('#5E7F45', 0.78);
    for (const [mx, my, rx, ry] of [[-0.14, -0.34, 0.05, 0.08], [0.02, -0.44, 0.06, 0.08], [0.16, -0.38, 0.04, 0.07], [-0.04, -0.28, 0.04, 0.06]]) {
      ctx.beginPath();
      ctx.ellipse(mx * L, my * H, rx * L, ry * H, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (look.scarLine) {
    ctx.strokeStyle = rgba('#FFF4DC', 0.75);
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    ctx.beginPath();
    ctx.moveTo(0.14 * L, -0.14 * H);
    ctx.lineTo(0.24 * L, 0.08 * H);
    ctx.stroke();
  }
  ctx.restore(); // clip

  // Crisp inked contour & rim sheen (slightly stronger separation in deep/night water)
  ctx.strokeStyle = L >= 85 ? cols.bodyInkCol85 : cols.bodyInkCol75;
  ctx.lineWidth = clamp(L * (isHero ? 0.015 : 0.013), 0.9, 1.9);
  ctx.stroke();

  // Sunward / ice-hole backlight rim along upper back & tail edge + soft pale contrast rim for deep-water readability
  const rimCol = aurora ? '#9EFFDF' : (palette?.rim || lightenHex(sideCol, 0.36));
  ctx.strokeStyle = rgba(rimCol, isHero ? 0.74 : palette?.isNight ? 0.60 : 0.50);
  ctx.lineWidth = clamp(L * (isHero ? 0.015 : 0.013), 1.0, 1.9);
  ctx.beginPath();
  ctx.moveTo(-0.26 * L, -0.26 * H);
  ctx.quadraticCurveTo(0.1 * L, -0.53 * H, 0.45 * L, -0.14 * H);
  ctx.stroke();

  if (palette?.isNight || isHero) {
    ctx.strokeStyle = rgba(lightenHex(bellyCol, 0.25), isHero ? 0.38 : 0.26);
    ctx.lineWidth = clamp(L * 0.010, 0.75, 1.3);
    ctx.beginPath();
    ctx.moveTo(-0.18 * L, 0.34 * H);
    ctx.quadraticCurveTo(0.12 * L, 0.44 * H, 0.38 * L, 0.16 * H);
    ctx.stroke();
  }

  // Sculpted gill operculum collar, cheek lines, eye, mouth, barbels
  const gillX = -0.32 * L + 0.82 * L * 0.74;
  ctx.strokeStyle = cols.gillHiCol;
  ctx.lineWidth = clamp(L * 0.011, 0.8, 1.4);
  ctx.beginPath();
  ctx.arc(gillX - 0.025 * L, 0.01 * H, 0.29 * H, -Math.PI * 0.36, Math.PI * 0.36);
  ctx.stroke();

  ctx.strokeStyle = cols.gillInkCol;
  ctx.lineWidth = clamp(L * 0.012, 0.9, 1.55);
  ctx.beginPath();
  ctx.arc(gillX - 0.034 * L, 0.01 * H, 0.29 * H, -Math.PI * 0.37, Math.PI * 0.37);
  ctx.stroke();

  if (cols.cheekCol) {
    ctx.strokeStyle = cols.cheekCol;
    ctx.lineWidth = clamp(L * 0.011, 0.75, 1.35);
    for (let cl = 0; cl < 2; cl++) {
      const cy = (0.04 + cl * 0.09) * H;
      ctx.beginPath();
      ctx.moveTo(gillX + 0.01 * L, cy);
      ctx.quadraticCurveTo(gillX + 0.08 * L, cy + 0.04 * H, gillX + 0.13 * L, cy - 0.02 * H);
      ctx.stroke();
    }
  }

  if (look.earFlap) {
    ctx.fillStyle = look.earFlap.fill;
    ctx.strokeStyle = look.earFlap.rim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(gillX - 0.03 * L, -0.05 * H, 0.038 * L, 0.08 * H, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Expressive mouth & lip fold
  const mouthEndX = -0.32 * L + 0.82 * L * arch.mouth.sEnd;
  const mouthStartY = arch.snoutY * H + (mouthStyle === 'downturned' ? 0.05 * H : 0.02 * H);
  const mouthEndY = arch.snoutY * H + (mouthStyle === 'jaw' ? 0.17 * H : 0.09 * H);
  ctx.strokeStyle = cols.mouthInkCol;
  ctx.lineWidth = clamp(L * 0.012, 0.9, 1.6);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.492 * L, mouthStartY);
  ctx.quadraticCurveTo((0.49 * L + mouthEndX) * 0.5, mouthEndY + 0.02 * H, mouthEndX, mouthEndY);
  ctx.stroke();

  if (look.teethColor) {
    ctx.fillStyle = look.teethColor;
    for (let t = 0; t < 5; t++) {
      const f = (t + 0.4) / 5;
      const tx = mouthEndX + (0.485 * L - mouthEndX) * f;
      const ty = mouthStartY + (mouthEndY - mouthStartY) * (1 - f) + 0.01 * H;
      const th = Math.max(2.5, L * 0.045);
      ctx.beginPath();
      ctx.moveTo(tx - 1.5, ty);
      ctx.lineTo(tx + 0.2, ty - th);
      ctx.lineTo(tx + 1.5, ty);
      ctx.closePath();
      ctx.fill();
      if (t % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(tx - 1.2, ty - th * 1.15);
        ctx.lineTo(tx, ty - th * 0.25);
        ctx.lineTo(tx + 1.2, ty - th * 1.15);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Barbels
  if (barbels > 0) {
    ctx.strokeStyle = cols.barbelInkCol;
    ctx.lineWidth = clamp(L * 0.012, 1.0, 1.7);
    if (barbels === 1) {
      ctx.beginPath();
      ctx.moveTo(0.42 * L, 0.18 * H);
      ctx.quadraticCurveTo(0.45 * L, 0.33 * H, 0.39 * L, 0.39 * H);
      ctx.stroke();
    } else {
      const count = barbels === 6 ? 3 : 2;
      for (let b = 0; b < count; b++) {
        const bx = 0.45 * L - b * 0.03 * L;
        const by = 0.08 * H + b * 0.05 * H;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + 0.05 * L, by + 0.14 * H, bx + 0.02 * L, by + 0.25 * H);
        ctx.stroke();
      }
    }
  }

  // Eye with metallic iris, dark pupil, and bright catchlight
  const eyeX = -0.32 * L + 0.82 * L * 0.87;
  const eyeY = -0.10 * H;
  const eyeR = clamp(0.075 * H, 1.7, 9.5);
  ctx.fillStyle = cols.eyeSocketCol;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR * 1.18, 0, Math.PI * 2);
  ctx.fill();

  if (L >= 90) {
    const eyeGrad = ctx.createRadialGradient(eyeX - eyeR * 0.2, eyeY - eyeR * 0.2, 0.5, eyeX, eyeY, eyeR);
    eyeGrad.addColorStop(0, lightenHex(look.iris, 0.25));
    eyeGrad.addColorStop(0.75, look.iris);
    eyeGrad.addColorStop(1, shadeHex(look.iris, 0.35));
    ctx.fillStyle = eyeGrad;
  } else {
    ctx.fillStyle = look.iris;
  }
  ctx.strokeStyle = cols.bodyInkCol85;
  ctx.lineWidth = clamp(L * 0.010, 0.75, 1.3);
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#12151C';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.08, eyeY, eyeR * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(eyeX - eyeR * 0.24, eyeY - eyeR * 0.24, Math.max(0.65, eyeR * 0.28), 0, Math.PI * 2);
  ctx.fill();
  if (L >= 75) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(eyeX + eyeR * 0.26, eyeY + eyeR * 0.24, Math.max(0.45, eyeR * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft pectoral fin-root shadow on body behind fin
  if (L >= 55) {
    const pRootX = -0.32 * L + 0.82 * L * arch.pectoral.s;
    ctx.fillStyle = rgba(shadeHex(sideCol, 0.45), 0.24);
    ctx.beginPath();
    ctx.ellipse(pRootX - 0.02 * L, 0.15 * H, 0.03 * L, 0.07 * H, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Near-side pelvic & pectoral fins on top with outline and fin rays
  if (arch.pelvic) {
    const px = -0.32 * L + 0.82 * L * arch.pelvic.s;
    const py = interpContour(arch.bottom, arch.pelvic.s) * H;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py - 1);
    ctx.quadraticCurveTo(px - 0.04 * L, py + arch.pelvic.h * H * 0.7, px - 0.09 * L, py + arch.pelvic.h * H);
    ctx.quadraticCurveTo(px - 0.04 * L, py + arch.pelvic.h * H * 0.35, px - 0.01 * L, py);
    ctx.closePath();
    ctx.fillStyle = cols.lowerFinFillSmall;
    ctx.fill();
    ctx.strokeStyle = look.whiteFinEdges ? 'rgba(244, 248, 250, 0.85)' : cols.lowerFinInkCol;
    ctx.lineWidth = clamp(L * 0.010, 0.6, 1.3);
    ctx.stroke();
    ctx.restore();
  }

  const pecX = -0.32 * L + 0.82 * L * arch.pectoral.s;
  const pecY = 0.12 * H;
  const pecRot = 0.22 * Math.sin(phase + 1.4);
  ctx.save();
  ctx.translate(pecX, pecY);
  ctx.rotate(pecRot);
  if (L >= 95) {
    const pg = ctx.createLinearGradient(0, 0, -pecLen * H, 0.1 * H);
    pg.addColorStop(0, rgba(shadeHex(finCol, 0.15), 0.88));
    pg.addColorStop(1, rgba(lightenHex(finCol, 0.22), 0.70));
    ctx.fillStyle = pg;
  } else {
    ctx.fillStyle = cols.pecFillSmall;
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-pecLen * H * 0.68, -0.15 * H, -pecLen * H * 1.04, 0.09 * H);
  ctx.quadraticCurveTo(-pecLen * H * 0.48, 0.24 * H, 0, 0.05 * H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = cols.finInkCol;
  ctx.lineWidth = clamp(L * 0.010, 0.6, 1.3);
  ctx.stroke();
  ctx.strokeStyle = cols.finRayCol;
  ctx.lineWidth = clamp(L * 0.007, 0.5, 1.1);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(0, 0.02 * H);
    ctx.lineTo(-pecLen * H * 0.72, (-0.02 + i * 0.06) * H);
  }
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // bodyAlpha
  ctx.restore(); // head shake
  ctx.restore(); // mirror
}
