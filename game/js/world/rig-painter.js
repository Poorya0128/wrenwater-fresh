// Draws rod, line, float, all 10 lures, active fish, aim ring, landing fish, and take mark (§3.14–§3.15).

import { clamp, lerp } from '../core/math-kit.js';
import { mixHex, mulLight, rgba } from '../core/color-kit.js';
import { canvasFont } from '../core/font-loader.js';
import { WY, STAGE_WIDTH, floorDepthAt, depthToStageY, distanceToStageX, waterById } from '../data/waters.js';
import { itemById } from '../data/tackle-catalog.js';
import { speciesById } from '../data/species-roster.js';
import { rodGeometry, lineCurve, tensionColor } from '../fishing/line-rig.js';
import { archetypeById } from '../fish/fish-archetypes.js';
import { lookById } from '../fish/fish-looks.js';
import { drawnFishLength, fishBoundingBox, drawFish } from '../fish/fish-painter.js';

/**
 * Draws the custom bent rod attached to Wren's hands inside drawWren's transformed space.
 */
export function makeRodDrawer(rodItem, reelItem, palette, tension = 0, pullPointStage = null, buttStage = { x: 112, y: 212 }) {
  const cScale = 0.52 + 0.48 * (palette?.light ?? 0.8);
  const blankCol = mulLight(rodItem?.blankHex || '#B98B5A', cScale);
  const wrapCol = mulLight(rodItem?.wrapHex || '#6B4426', cScale);
  const reelCol = mulLight(reelItem?.colorHex || '#B4BAC4', cScale);
  const isBamboo = rodItem?.id === 'reedcane';
  const isCarbon = rodItem?.id === 'heron-carbon' || rodItem?.id === 'starlit-spey';
  const isStarlit = rodItem?.id === 'starlit-spey';
  const handleCol = mulLight(isCarbon ? '#2E3440' : '#D4B185', cScale);
  const foregripCol = mulLight(isStarlit ? '#D8BA7C' : isCarbon ? '#1FA6A6' : '#C89E6E', cScale);
  const seatMetal = mulLight(isStarlit ? '#E6C978' : isCarbon ? '#8FA2B4' : '#C9A04A', cScale);

  return function drawRodInLocal(ctx, { butt, angleRad, u }) {
    const angleDeg = (angleRad * 180) / Math.PI;
    const bendPx = tension > 0.01 ? 8 + clamp(tension, 0, 1.2) * 34 : 0;
    const localPull = pullPointStage
      ? { x: butt.x + (pullPointStage.x - buttStage.x), y: butt.y + (pullPointStage.y - buttStage.y) }
      : { x: butt.x + 150, y: butt.y + 80 };
    const geom = rodGeometry(butt, angleDeg, tension, localPull, bendPx);
    const ptAt = (t) => {
      const m = 1 - t;
      return {
        x: m * m * butt.x + 2 * m * t * geom.control.x + t * t * geom.tip.x,
        y: m * m * butt.y + 2 * m * t * geom.control.y + t * t * geom.tip.y,
      };
    };
    const tanAt = (t) => {
      const m = 1 - t;
      const dx = 2 * m * (geom.control.x - butt.x) + 2 * t * (geom.tip.x - geom.control.x);
      const dy = 2 * m * (geom.control.y - butt.y) + 2 * t * (geom.tip.y - geom.control.y);
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Dark outline & tapered multi-segment rod blank (butt -> tip)
    const segs = 6;
    const outlineCol = rgba(mixHex(blankCol, '#0D0805', 0.65), 0.78);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const p0 = ptAt(t0);
      const p1 = ptAt(t1);
      const w = lerp(3.4, 1.05, t0);
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = w + 1.5;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const p0 = ptAt(t0);
      const p1 = ptAt(t1);
      const w = lerp(3.2, 1.0, t0);
      ctx.strokeStyle = blankCol;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Subtle glossy top highlight along blank
      ctx.strokeStyle = rgba(mixHex(blankCol, '#FFFFFF', 0.45), 0.42);
      ctx.lineWidth = Math.max(0.55, w * 0.28);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 0.6);
      ctx.lineTo(p1.x, p1.y - 0.5);
      ctx.stroke();
    }

    // 2. Bamboo nodes or metallic wrap rings + line guide rings along blank
    const guideTs = [0.26, 0.42, 0.58, 0.73, 0.87, 1.0];
    for (let gi = 0; gi < guideTs.length; gi++) {
      const t = guideTs[gi];
      const gp = ptAt(t);
      const gt = tanAt(t);
      // Normal pointing down/right away from top side
      const nx = -gt.y;
      const ny = gt.x;
      const sideSign = ny >= 0 ? 1 : -1;
      const stand = lerp(4.2, 1.8, t) * sideSign;
      const ringR = lerp(2.0, 1.15, t);

      // Decorative thread wrap collar
      ctx.strokeStyle = wrapCol;
      ctx.lineWidth = lerp(3.6, 1.6, t);
      ctx.beginPath();
      ctx.moveTo(gp.x - gt.x * 1.5, gp.y - gt.y * 1.5);
      ctx.lineTo(gp.x + gt.x * 1.5, gp.y + gt.y * 1.5);
      ctx.stroke();

      if (isBamboo && gi < guideTs.length - 1) {
        ctx.strokeStyle = rgba('#3A2410', 0.65);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gp.x - nx * 1.8, gp.y - ny * 1.8);
        ctx.lineTo(gp.x + nx * 1.8, gp.y + ny * 1.8);
        ctx.stroke();
      }

      // Guide foot + metallic O-ring
      const rx = gp.x + nx * stand;
      const ry = gp.y + ny * stand;
      ctx.strokeStyle = seatMetal;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(gp.x, gp.y);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.strokeStyle = mulLight('#E8EDF5', cScale);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(rx, ry, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Contoured rear handle, metallic reel seat, and foregrip
    const buttBack = { x: butt.x - u.x * 10, y: butt.y - u.y * 10 };
    const gripEnd = { x: butt.x + u.x * 8, y: butt.y + u.y * 8 };
    const seatEnd = { x: butt.x + u.x * 18, y: butt.y + u.y * 18 };
    const foreEnd = { x: butt.x + u.x * 27, y: butt.y + u.y * 27 };

    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(buttBack.x, buttBack.y);
    ctx.lineTo(gripEnd.x, gripEnd.y);
    ctx.stroke();
    ctx.strokeStyle = handleCol;
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Brass / chrome butt cap
    ctx.fillStyle = seatMetal;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(buttBack.x, buttBack.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic reel seat & foregrip collar
    ctx.strokeStyle = seatMetal;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(gripEnd.x, gripEnd.y);
    ctx.lineTo(seatEnd.x, seatEnd.y);
    ctx.stroke();

    ctx.strokeStyle = foregripCol;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(seatEnd.x, seatEnd.y);
    ctx.lineTo(foreEnd.x, foreEnd.y);
    ctx.stroke();

    // 4. Detailed spinning/centrepin reel clamped beneath the reel seat
    const seatMidX = (gripEnd.x + seatEnd.x) * 0.5;
    const seatMidY = (gripEnd.y + seatEnd.y) * 0.5;
    const reelNormX = -u.y;
    const reelNormY = u.x;
    const rx = seatMidX + reelNormX * 7.2;
    const ry = seatMidY + reelNormY * 7.2;

    // Reel foot stem
    ctx.strokeStyle = seatMetal;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(seatMidX, seatMidY);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    // Outer spool drum + wound line + inner arbor + crank arm
    ctx.fillStyle = reelCol;
    ctx.strokeStyle = rgba(mixHex(reelCol, '#0D0906', 0.62), 0.85);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(rx, ry, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = rgba('#F4F0E0', 0.55);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(rx, ry, 3.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = seatMetal;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Crank arm & knob
    ctx.strokeStyle = mulLight('#4A3628', cScale);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 4.8, ry + 2.8);
    ctx.stroke();
    ctx.fillStyle = mulLight('#2B1D14', cScale);
    ctx.beginPath();
    ctx.arc(rx + 5.2, ry + 3.0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return geom.tip;
  };
}

/**
 * Computes stage-space rod tip coordinates matching makeRodDrawer geometry.
 */
export function computeStageRodTip({ wrenResult, view }) {
  if (wrenResult?.tipStage) return wrenResult.tipStage;
  const butt = wrenResult?.buttStage || { x: 112, y: 212 };
  const angleDeg = ((wrenResult?.angleRad ?? -0.55) * 180) / Math.PI;
  const T = view?.fight?.T || 0;
  const bendPx = view?.state === 'fighting' ? 8 + clamp(T, 0, 1.2) * 34 : 0;
  let pull = null;
  if (view?.fightFishPos && view.state === 'fighting') {
    pull = { x: view.fightFishPos.x, y: view.fightFishPos.y };
  } else if (view?.state === 'landing' && view.landing?.point) {
    pull = view.landing.point;
  }
  return rodGeometry(butt, angleDeg, T, pull, bendPx).tip;
}

/**
 * Draws the 10 lures underwater at (x, y) (§3.14).
 */
export function drawLure(ctx, lureId, x, y, palette, animTime = 0) {
  const cScale = 0.52 + 0.48 * (palette?.light ?? 0.8);
  const depthFactor = clamp((y - WY) / 280, 0, 1);
  const tintCol = (hex) => mulLight(mixHex(hex, palette?.waterMid || '#2F6F74', depthFactor * 0.35), cScale);

  ctx.save();
  ctx.translate(x, y);

  // Sinker above sinking lures + subtle vertical shank
  const isFloating = lureId === 'cricket' || lureId === 'bread';
  if (!isFloating) {
    ctx.fillStyle = mulLight('#6A7280', cScale);
    ctx.beginPath();
    ctx.arc(0, -8, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny J hook
  ctx.strokeStyle = mulLight('#C9D3E6', cScale);
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(0, 5);
  ctx.arc(2.5, 5, 2.5, Math.PI, 0, true);
  ctx.stroke();

  if (lureId === 'glow') {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
    g.addColorStop(0, 'rgba(127, 255, 208, 0.72)');
    g.addColorStop(1, 'rgba(127, 255, 208, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7FFFD0';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (lureId === 'worm') {
    ctx.strokeStyle = tintCol('#C9756A');
    ctx.lineWidth = 3;
    ctx.beginPath();
    const w = Math.sin(animTime * 4.5) * 2;
    ctx.moveTo(-4, -2);
    ctx.bezierCurveTo(-1, 3 + w, 3, -3 - w, 6, 3);
    ctx.stroke();
  } else if (lureId === 'grub') {
    ctx.fillStyle = tintCol('#D9544D');
    ctx.beginPath();
    ctx.roundRect(-4, -2, 8, 5, 2.5);
    ctx.fill();
  } else if (lureId === 'corn' || lureId === 'gold') {
    if (lureId === 'gold') {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
      g.addColorStop(0, 'rgba(255, 212, 90, 0.45)');
      g.addColorStop(1, 'rgba(255, 212, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = tintCol('#FFD45A');
    for (const [ox, oy] of [[-2, -1], [2, -1], [-1, 2], [2, 2]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (lureId === 'bread') {
    ctx.fillStyle = tintCol('#F4ECD8');
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 3.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (lureId === 'cricket') {
    ctx.fillStyle = tintCol('#6B4426');
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tintCol('#4B2F18');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, 1);
    ctx.lineTo(-5, 5);
    ctx.moveTo(2, 1);
    ctx.lineTo(5, 5);
    ctx.stroke();
  } else if (lureId === 'spoon') {
    ctx.fillStyle = tintCol('#D8DEE8');
    ctx.beginPath();
    ctx.ellipse(0, 1, 3.5, 6.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-1, -1, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (lureId === 'plug') {
    ctx.fillStyle = tintCol('#4FA3D9');
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tintCol('#E8F0F8');
    ctx.beginPath();
    ctx.ellipse(0, 1.3, 5.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (lureId === 'shrimp') {
    ctx.strokeStyle = tintCol('#F29B8B');
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 1, 4.5, Math.PI * 0.15, Math.PI * 1.45);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the surface float (Cork, Feather, Slider, Lantern) (§3.14).
 */
export function drawFloat(ctx, floatId, x, y, tiltDeg, palette, takeFlash = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((tiltDeg * Math.PI) / 180);

  if (floatId === 'lantern' && (palette?.isNight || takeFlash)) {
    const r = takeFlash ? 70 : 40;
    const g = ctx.createRadialGradient(0, -3, 2, 0, -3, r);
    g.addColorStop(0, takeFlash ? 'rgba(255, 211, 138, 0.85)' : 'rgba(255, 211, 138, 0.50)');
    g.addColorStop(1, 'rgba(255, 211, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -3, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (floatId === 'feather') {
    ctx.fillStyle = '#F2C14E';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(3.8, -3, 0, 7);
    ctx.quadraticCurveTo(-3.8, -3, 0, -11);
    ctx.fill();
    ctx.fillStyle = mixHex('#F4F1EA', palette?.waterSurface || '#5FA7A0', 0.4);
    ctx.beginPath();
    ctx.moveTo(-2.3, 0);
    ctx.lineTo(2.3, 0);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFDF6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(-2, -16);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, -17);
    ctx.moveTo(0, -11);
    ctx.lineTo(2, -16);
    ctx.stroke();
  } else if (floatId === 'slider') {
    ctx.strokeStyle = '#1E2530';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 8);
    ctx.stroke();
    ctx.fillStyle = '#FF6A3D';
    ctx.beginPath();
    ctx.roundRect(-3, -10, 6, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#45B56A';
    ctx.fillRect(-3, -2, 6, 3);
  } else if (floatId === 'lantern') {
    ctx.fillStyle = '#FFD38A';
    ctx.strokeStyle = '#C9A04A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-4, -8, 8, 10, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9A04A';
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(0, -12);
    ctx.lineTo(5, -8);
    ctx.closePath();
    ctx.fill();
  } else {
    // Cork Classic
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -13);
    ctx.stroke();
    ctx.fillStyle = '#E8443A';
    ctx.beginPath();
    ctx.arc(0, -13, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, Math.PI, 0);
    ctx.fillStyle = '#E8443A';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI);
    ctx.fillStyle = mixHex('#F4F1EA', palette?.waterSurface || '#5FA7A0', 0.4);
    ctx.fill();
    ctx.fillStyle = '#2B2118';
    ctx.fillRect(-6.5, -0.8, 13, 1.6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(-2.5, -3, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Helper to draw a fish wholly inside underwater stage limits (§3.15).
 */
function drawFishClampedInWater(ctx, { species, weightLb, x, y, dir, phase, bendAmp, palette, animTime, waterId, rollBright, shakeHeadDeg, aurora, alpha = 1.0, pitchRad = 0, isHero = false }) {
  const L = drawnFishLength(species, weightLb);
  const arch = archetypeById(species.archetype);
  const look = lookById(species.id);
  const aspect = look?.aspect ?? arch.aspect;
  const H = L * aspect;
  const bb = fishBoundingBox(species, L);
  const minY = (waterId === 'frostlight' ? 296 : WY + 6) - bb.top;
  const maxX = STAGE_WIDTH - 8 - bb.right;
  const minX = 8 - bb.left;
  const cx = clamp(x, minX, maxX);
  const water = waterById(waterId);
  const floorPx = depthToStageY(floorDepthAt(water, cx));
  const maxY = Math.max(minY + 4, floorPx - 4 - bb.bottom);
  const cy = clamp(y, minY, maxY);

  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  if (pitchRad !== 0) ctx.rotate(pitchRad);
  drawFish(ctx, {
    species,
    L,
    dir,
    phase,
    bendAmp,
    palette,
    animTime,
    rollBright,
    shakeHeadDeg,
    aurora,
    isHero,
  });
  ctx.restore();

  const lx = dir * (0.49 * L);
  const ly = (arch.snoutY || 0) * H;
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  return {
    x: cx,
    y: cy,
    L,
    mouthX: cx + lx * cosP - ly * sinP,
    mouthY: cy + lx * sinP + ly * cosP,
  };
}

/**
 * Creates the per-frame stage rig drawing callbacks compatible with scene-composer (§3.18).
 */
export function buildStageRigCallbacks({ view, save, palette, animTime, reduceMotion }) {
  const line = itemById(save.equipped.line);
  const floatItem = itemById(save.equipped.float);
  const lure = itemById(save.equipped.lure);
  const auroraOn = view.waterId === 'frostlight' && Boolean(save.aurora);

  function drawActiveFishAndRig(ctx) {
    const st = view.state;
    const underwaterStates = ['splashdown', 'sinking', 'waiting', 'biting', 'fighting'];
    if (!underwaterStates.includes(st)) return;

    const lineHex = line?.colorHex || '#E8E3D5';
    const baseDrawY = WY + 4;

    if (st === 'fighting' && view.fight && !view.fight.leap && view.fightFishPos) {
      const f = view.fight;
      const sp = view.fightFishPos.species;
      const fPos = view.fightFishPos;
      const surfaceX = f.ice ? f.ice.holeX : clamp(lerp(150, fPos.x, 0.35), 140, STAGE_WIDTH - 40);

      const spd = f.mood === 'run' ? 9 : f.mood === 'shake' ? 6 : 3.5;
      const shakeDeg = f.mood === 'shake' ? Math.sin(animTime * 28) * 14 : 0;
      const pitchRad = f.mood === 'roll'
        ? (fPos.facing > 0 ? -0.04 : 0.04)
        : (fPos.facing > 0 ? 0.16 : -0.18);

      // Compute final clamped center & mouth point first so line renders cleanly behind fish body when facing away
      const L = drawnFishLength(sp, f.weightLb);
      const arch = archetypeById(sp.archetype);
      const look = lookById(sp.id);
      const H = L * (look?.aspect ?? arch.aspect);
      const bb = fishBoundingBox(sp, L);
      const minY = (view.waterId === 'frostlight' ? 296 : WY + 6) - bb.top;
      const minX = 8 - bb.left;
      const maxX = STAGE_WIDTH - 8 - bb.right;
      const cx = clamp(fPos.x, minX, maxX);
      const floorPx = depthToStageY(floorDepthAt(waterById(view.waterId), cx));
      const maxY = Math.max(minY + 4, floorPx - 4 - bb.bottom);
      const cy = clamp(fPos.y, minY, maxY);
      const lx = fPos.facing * (0.49 * L);
      const ly = (arch.snoutY || 0) * H;
      const cosP = Math.cos(pitchRad);
      const sinP = Math.sin(pitchRad);
      const mouthX = cx + lx * cosP - ly * sinP;
      const mouthY = cy + lx * sinP + ly * cosP;

      const drawUnderwaterLine = () => {
        const col = tensionColor(f.T, lineHex);
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = f.T > 0.85 ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.moveTo(surfaceX, baseDrawY);
        ctx.lineTo(mouthX, mouthY);
        ctx.stroke();
        ctx.restore();
      };

      const lineBehind = fPos.facing > 0 && surfaceX < mouthX;
      if (lineBehind) drawUnderwaterLine();

      // Subtle luminous cone highlight behind hooked fish near an ice hole so it reads as the hero
      if (f.ice) {
        const coneProx = 1 - clamp(Math.abs(cx - f.ice.holeX) / 140, 0, 1);
        if (coneProx > 0.05) {
          ctx.save();
          const hg = ctx.createRadialGradient(cx, cy - H * 0.2, L * 0.08, cx, cy, L * 0.72);
          hg.addColorStop(0, rgba(auroraOn ? '#8CFFE0' : (palette?.water?.ray || '#DFF4FF'), 0.22 * coneProx));
          hg.addColorStop(1, 'rgba(220, 245, 255, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(cx, cy, L * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const drawnAt = drawFishClampedInWater(ctx, {
        species: sp,
        weightLb: f.weightLb,
        x: fPos.x,
        y: fPos.y,
        dir: fPos.facing,
        phase: animTime * spd,
        bendAmp: f.mood === 'run' ? 0.11 : 0.06,
        palette,
        animTime,
        waterId: view.waterId,
        rollBright: f.mood === 'roll',
        shakeHeadDeg: shakeDeg,
        aurora: auroraOn,
        pitchRad,
        isHero: true,
      });

      if (!lineBehind) drawUnderwaterLine();

      // Tiny brass J-hook and lure bead right at the fish mouth on top
      ctx.save();
      const hookDir = surfaceX < drawnAt.mouthX ? -1 : 1;
      ctx.strokeStyle = '#E8C56E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(drawnAt.mouthX + hookDir * 2.5, drawnAt.mouthY + 1.5, 2.5, 0, Math.PI * 1.4);
      ctx.stroke();
      if (lure?.id === 'corn') {
        ctx.fillStyle = '#F7CA44';
        ctx.strokeStyle = '#9C6D14';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(drawnAt.mouthX + hookDir * 5.5, drawnAt.mouthY - 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Stream of sparkling fight bubbles rising from fish mouth/gills
      if (f.mood === 'run' && !reduceMotion) {
        ctx.save();
        for (let b = 0; b < 6; b++) {
          const bx = drawnAt.mouthX - fPos.facing * (8 + b * 14 + ((animTime * 22) % 10));
          const by = drawnAt.mouthY - 6 - b * 9 - ((animTime * 20 + b * 6) % 14);
          const br = 1.4 + (b % 3) * 0.7;
          ctx.fillStyle = 'rgba(232, 248, 255, 0.35)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    if (st === 'splashdown' || st === 'sinking' || st === 'waiting' || st === 'biting') {
      const fx = view.floatX + (view.floatOffset?.sidePx || 0);
      const fy = WY + (view.floatOffset?.downPx || 0);
      const lx = fx + Math.sin(animTime * 1.4) * 2.5;
      const ly = clamp(view.lureY + (view.floatOffset?.downPx || 0) * 0.5, WY + 6, depthToStageY(view.floorM) - 6);

      if (line?.id === 'moonsilk' && palette?.isNight) {
        ctx.save();
        ctx.strokeStyle = 'rgba(191, 246, 255, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = rgba(lineHex, 0.65);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, Math.max(WY, fy));
      ctx.quadraticCurveTo((fx + lx) * 0.5 + 2, (fy + ly) * 0.5, lx, ly);
      ctx.stroke();
      ctx.restore();

      drawLure(ctx, lure.id, lx, ly, palette, animTime);

      // Approaching or biting fish
      if (st === 'biting' && view.bite) {
        const b = view.bite;
        const sp = speciesById(b.speciesId);
        let ax = lx;
        let ay = ly + 4;
        let alpha = 1.0;
        if (b.phase === 'approach') {
          const p = clamp(b.approachT / Math.max(0.1, b.approachDuration), 0, 1);
          ax = lerp(b.approachStartX, lx + (b.approachStartX > lx ? 22 : -22), p);
          ay = lerp(b.approachStartY, ly + 4, p);
          alpha = clamp(b.approachT / 0.4, 0.05, 1);
        } else {
          ax = lx + (b.approachStartX >= lx ? 20 : -20);
          ay = ly + 3;
        }
        const dir = b.approachStartX >= lx ? -1 : 1;
        drawFishClampedInWater(ctx, {
          species: sp,
          weightLb: b.weightLb,
          x: ax,
          y: ay,
          dir,
          phase: animTime * 4.2,
          bendAmp: 0.07,
          palette,
          animTime,
          waterId: view.waterId,
          aurora: auroraOn,
          alpha,
          isHero: true,
        });
      }
    }
  }

  function drawSurfaceRig(ctx) {
    const st = view.state;
    if (st === 'ready' || st === 'charging') {
      const ax = distanceToStageX(view.aimM);
      ctx.save();
      ctx.strokeStyle = view.perfectMarkFlash ? '#FFFFFF' : 'rgba(255, 243, 196, 0.82)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ax, WY, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 243, 196, 0.9)';
      ctx.beginPath();
      ctx.arc(ax, WY, 2.2, 0, Math.PI * 2);
      ctx.fill();

      const labelY = view.waterId === 'frostlight' ? WY - 27 : WY - 10;
      const aimText = `${view.aimM.toFixed(0)} m · ${view.depthM.toFixed(1)} m`;
      ctx.font = canvasFont('condensed', 600, 13);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (view.waterId === 'frostlight') {
        const tw = ctx.measureText(aimText).width;
        ctx.fillStyle = 'rgba(13, 18, 30, 0.62)';
        ctx.beginPath();
        ctx.roundRect(ax - tw * 0.5 - 6, labelY - 8, tw + 12, 16, 4);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 244, 220, 0.94)';
      ctx.fillText(aimText, ax, labelY);
      ctx.restore();
      return;
    }

    if (st === 'splashdown' || st === 'sinking' || st === 'waiting' || st === 'biting') {
      const fx = view.floatX + (view.floatOffset?.sidePx || 0);
      const fy = WY + (view.floatOffset?.downPx || 0);
      drawFloat(ctx, floatItem.id, fx, fy, view.floatOffset?.tiltDeg || 0, palette, view.takeMarkActive);
    }
  }

  function drawAboveLine(ctx, _pal, rodTip) {
    const st = view.state;
    const tip = rodTip || { x: 205, y: 120 };
    const lineHex = line?.colorHex || '#E8E3D5';

    if (st === 'flying') {
      ctx.save();
      ctx.strokeStyle = rgba(lineHex, 0.75);
      ctx.lineWidth = 1.25;
      const ctrl = lineCurve(tip, view.flyPoint, 14);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, view.flyPoint.x, view.flyPoint.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (['splashdown', 'sinking', 'waiting', 'biting', 'skitter'].includes(st)) {
      const end = {
        x: view.floatX + (view.floatOffset?.sidePx || 0),
        y: WY + (view.floatOffset?.downPx || 0) - 6,
      };
      ctx.save();
      ctx.strokeStyle = rgba(lineHex, 0.78);
      ctx.lineWidth = 1.25;
      const sag = st === 'biting' ? 14 : 26;
      const ctrl = lineCurve(tip, end, sag);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (st === 'fighting' && view.fight) {
      const f = view.fight;
      const fPos = view.fightFishPos;
      const surfaceTarget = f.ice
        ? { x: f.ice.holeX, y: WY }
        : f.leap
          ? { x: fPos?.x || 480, y: WY - Math.sin(clamp(f.leap.t / f.leap.duration, 0, 1) * Math.PI) * 84 }
          : { x: clamp(lerp(150, fPos?.x || 480, 0.35), 140, STAGE_WIDTH - 40), y: WY + 2 };

      const col = tensionColor(f.T, lineHex);
      const jitter = f.T > 0.85 && !reduceMotion ? Math.sin(animTime * 48) * 2.2 : 0;
      const sag = clamp((1 - f.T) * 22, 2, 24);
      const ctrl = lineCurve(tip, surfaceTarget, sag);

      ctx.save();
      if (line?.id === 'moonsilk' && palette?.isNight) {
        ctx.strokeStyle = 'rgba(191, 246, 255, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo(ctrl.x + jitter, ctrl.y + jitter, surfaceTarget.x, surfaceTarget.y);
        ctx.stroke();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = f.T > 0.85 ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(ctrl.x + jitter, ctrl.y + jitter, surfaceTarget.x, surfaceTarget.y);
      ctx.stroke();
      ctx.restore();
    } else if (st === 'landing' && view.landing?.point) {
      ctx.save();
      ctx.strokeStyle = rgba(lineHex, 0.8);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(view.landing.point.x, view.landing.point.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLeapingOrLandedFish(ctx) {
    if (view.state === 'fighting' && view.fight?.leap && view.fightFishPos) {
      const f = view.fight;
      const sp = view.fightFishPos.species;
      const u = clamp(f.leap.t / Math.max(0.05, f.leap.duration), 0, 1);
      const arcY = WY - Math.sin(u * Math.PI) * 92;
      const L = drawnFishLength(sp, f.weightLb);
      ctx.save();
      ctx.translate(view.fightFishPos.x, arcY);
      ctx.rotate(Math.cos(u * Math.PI) * -0.45);
      drawFish(ctx, { species: sp, L, dir: 1, phase: animTime * 9, bendAmp: 0.11, palette, animTime, aurora: auroraOn, isHero: true });
      ctx.restore();
      return;
    }

    if (view.state === 'landing' && view.landing?.point && view.fight && view.landing.point.y <= WY + 6) {
      const sp = speciesById(view.fight.speciesId);
      const L = Math.min(120, drawnFishLength(sp, view.fight.weightLb));
      ctx.save();
      ctx.translate(view.landing.point.x, view.landing.point.y);
      drawFish(ctx, { species: sp, L, dir: -1, phase: animTime * 8, bendAmp: 0.08, palette, animTime, aurora: auroraOn, isHero: true });
      ctx.restore();
      return;
    }

    if (view.state === 'showcase' && view.caught) {
      const sp = speciesById(view.caught.speciesId);
      const L = Math.min(view.waterId === 'frostlight' ? 110 : 84, drawnFishLength(sp, view.caught.weightLb));
      const pt = view.waterId === 'frostlight' ? { x: 248, y: 260 } : { x: 152, y: 262 };
      ctx.save();
      ctx.translate(pt.x, pt.y);
      const flap = Math.sin(animTime * 4) * 0.05;
      drawFish(ctx, {
        species: sp,
        L,
        dir: 1,
        phase: animTime * 5,
        bendAmp: 0.05 + Math.abs(flap),
        palette,
        animTime,
        withShadow: true,
        aurora: auroraOn,
        isHero: true,
      });
      ctx.restore();
    }
  }

  function drawParticlesAndMarks(ctx) {
    if (view.state === 'fighting' && view.fight && view.fightFishPos) {
      const f = view.fight;
      if (!f.ice && !f.leap) {
        const sx = clamp(lerp(150, view.fightFishPos.x, 0.35), 140, STAGE_WIDTH - 40);
        ctx.save();
        // Concentric surface ripples around line entry point
        for (let r = 0; r < 2; r++) {
          const rad = 11 + r * 9 + ((animTime * 18) % 8);
          ctx.strokeStyle = `rgba(248, 252, 255, ${(0.52 - r * 0.22).toFixed(2)})`;
          ctx.lineWidth = r === 0 ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.ellipse(sx, WY + 1, rad, rad * 0.26, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Soft white foam collar + arcing splash streaks & droplets
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.ellipse(sx, WY, 7, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!reduceMotion) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          for (let i = 0; i < 6; i++) {
            const ang = -Math.PI * 0.85 + i * 0.28;
            const dist = 7 + ((animTime * 26 + i * 4.5) % 14);
            const px = sx + Math.cos(ang) * dist;
            const py = WY + Math.sin(ang) * dist * 0.9;
            ctx.beginPath();
            ctx.moveTo(sx + Math.cos(ang) * 3, WY + Math.sin(ang) * 2);
            ctx.lineTo(px, py);
            ctx.stroke();

            ctx.fillStyle = 'rgba(248, 252, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(px + Math.cos(ang) * 3, py + Math.sin(ang) * 2.5, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    if (view.takeMarkActive && (view.state === 'biting' || view.state === 'waiting')) {
      const mx = view.floatX + (view.floatOffset?.sidePx || 0);
      const my = WY - 34;
      ctx.save();
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, 20);
      g.addColorStop(0, 'rgba(245, 197, 66, 0.55)');
      g.addColorStop(1, 'rgba(245, 197, 66, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F5C542';
      ctx.strokeStyle = '#9C7414';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = canvasFont('serif', 400, 18);
      ctx.fillStyle = '#2B2118';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', mx, my + 1);
      ctx.restore();
    }
  }

  return {
    drawActiveFishAndRig,
    drawSurfaceRig,
    drawAboveLine,
    drawLeapingOrLandedFish,
    drawParticlesAndMarks,
  };
}
