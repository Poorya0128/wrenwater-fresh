// Draws rod, line, float, all 10 lures, active fish, aim ring, landing fish, and take mark (§3.14–§3.15).

import { clamp, lerp } from '../core/math-kit.js';
import { mixHex, mulLight, rgba } from '../core/color-kit.js';
import { canvasFont } from '../core/font-loader.js';
import { WY, STAGE_WIDTH, floorDepthAt, depthToStageY, distanceToStageX, waterById } from '../data/waters.js';
import { itemById } from '../data/tackle-catalog.js';
import { speciesById } from '../data/species-roster.js';
import { lineCurve, tensionColor } from '../fishing/line-rig.js';
import { archetypeById } from '../fish/fish-archetypes.js';
import { lookById } from '../fish/fish-looks.js';
import { drawnFishLength, fishBoundingBox, drawFish } from '../fish/fish-painter.js';
import { computeWrenRodAnchor } from '../characters/wren-angler.js';

const FOREGRIP_END_U = 27;
const BLANK_LEN = 123;

function solveBlankCurve(butt, u, tension = 0, stageToLocal = null, pullPointStage = null) {
  const foreEnd = { x: butt.x + u.x * FOREGRIP_END_U, y: butt.y + u.y * FOREGRIP_END_U };
  const p0 = { x: foreEnd.x + u.x * BLANK_LEN, y: foreEnd.y + u.y * BLANK_LEN };
  let tip = p0;
  let control = { x: foreEnd.x + u.x * (BLANK_LEN * 0.48), y: foreEnd.y + u.y * (BLANK_LEN * 0.48) };

  const activeT = clamp(tension, 0, 1.25);
  const localPull = pullPointStage
    ? (typeof stageToLocal === 'function'
      ? stageToLocal(pullPointStage)
      : { x: butt.x + (pullPointStage.x - 120), y: butt.y + (pullPointStage.y - 260) })
    : null;

  if ((activeT > 0.01 || localPull) && (activeT > 0.01 || pullPointStage)) {
    const bendPx = activeT > 0.01 ? 7 + activeT * 32 : 2.0;
    let vx = 0;
    let vy = 1;
    if (localPull) {
      const pdx = localPull.x - p0.x;
      const pdy = localPull.y - p0.y;
      const pLen = Math.hypot(pdx, pdy);
      if (pLen > 1e-4) {
        vx = pdx / pLen;
        vy = pdy / pLen;
      }
    }
    const p1x = p0.x + bendPx * vx;
    const p1y = p0.y + bendPx * vy;
    const chord = BLANK_LEN * (1 - 0.14 * clamp(activeT, 0, 1));
    const dx = p1x - foreEnd.x;
    const dy = p1y - foreEnd.y;
    const dLen = Math.hypot(dx, dy) || 1;
    tip = {
      x: foreEnd.x + (dx / dLen) * chord,
      y: foreEnd.y + (dy / dLen) * chord,
    };
    const ctrlDist = chord * (0.48 - 0.06 * clamp(activeT, 0, 1));
    control = {
      x: foreEnd.x + u.x * ctrlDist,
      y: foreEnd.y + u.y * ctrlDist,
    };
  }

  const ptAt = (t) => {
    const m = 1 - t;
    return {
      x: m * m * foreEnd.x + 2 * m * t * control.x + t * t * tip.x,
      y: m * m * foreEnd.y + 2 * m * t * control.y + t * t * tip.y,
    };
  };
  const tanAt = (t) => {
    const m = 1 - t;
    const dx = 2 * m * (control.x - foreEnd.x) + 2 * t * (tip.x - control.x);
    const dy = 2 * m * (control.y - foreEnd.y) + 2 * t * (tip.y - control.y);
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  };
  const tipTan = tanAt(1);
  const tipRing = {
    x: tip.x + tipTan.x * 1.4 - tipTan.y * 0.7,
    y: tip.y + tipTan.y * 1.4 + tipTan.x * 0.7,
  };
  return { foreEnd, control, tip, tipRing, ptAt, tanAt };
}

/**
 * Draws the custom bent rod attached to Wren's hands inside drawWren's transformed space.
 */
export function makeRodDrawer(rodItem, reelItem, palette, tension = 0, pullPointStage = null, lineItem = null) {
  const cScale = 0.52 + 0.48 * (palette?.light ?? 0.8);
  const blankCol = mulLight(rodItem?.blankHex || '#B98B5A', cScale);
  const wrapCol = mulLight(rodItem?.wrapHex || '#6B4426', cScale);
  const reelCol = mulLight(reelItem?.colorHex || '#B4BAC4', cScale);
  const lineCol = tensionColor(clamp(tension, 0, 1), lineItem?.colorHex || '#E8E3D5');
  const isBamboo = rodItem?.id === 'reedcane';
  const isCarbon = rodItem?.id === 'heron-carbon' || rodItem?.id === 'starlit-spey';
  const isStarlit = rodItem?.id === 'starlit-spey';
  const handleCol = mulLight(isCarbon ? '#2E3440' : '#D4B185', cScale);
  const foregripCol = mulLight(isStarlit ? '#D8BA7C' : isCarbon ? '#1FA6A6' : '#C89E6E', cScale);
  const seatMetal = mulLight(isStarlit ? '#E6C978' : isCarbon ? '#8FA2B4' : '#C9A04A', cScale);

  return function drawRodInLocal(ctx, { butt, u, stageToLocal = null }) {
    const blank = solveBlankCurve(butt, u, tension, stageToLocal, pullPointStage);
    const { ptAt, tanAt } = blank;
    const reelNormX = -u.y;
    const reelNormY = u.x;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Dark outline & tapered multi-segment rod blank starting rigidly at foregrip ferrule
    const segs = 7;
    const outlineCol = rgba(mixHex(blankCol, '#0D0805', 0.65), 0.78);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const p0 = ptAt(t0);
      const p1 = ptAt(t1);
      const w = lerp(3.0, 1.0, t0);
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = w + 1.4;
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
      const w = lerp(2.8, 0.95, t0);
      ctx.strokeStyle = blankCol;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Glossy top highlight along blank
      ctx.strokeStyle = rgba(mixHex(blankCol, '#FFFFFF', 0.45), 0.42);
      ctx.lineWidth = Math.max(0.55, w * 0.28);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 0.55);
      ctx.lineTo(p1.x, p1.y - 0.45);
      ctx.stroke();
    }

    // 2. Guide wraps + metal O-rings strictly on reel side of the flexing blank
    const guideTs = [0.16, 0.34, 0.52, 0.69, 0.85, 1.0];
    const guideRings = [];
    for (let gi = 0; gi < guideTs.length; gi++) {
      const t = guideTs[gi];
      const gp = ptAt(t);
      const gt = tanAt(t);
      let nx = -gt.y;
      let ny = gt.x;
      if (nx * reelNormX + ny * reelNormY < 0) {
        nx = -nx;
        ny = -ny;
      }
      const isTip = gi === guideTs.length - 1;
      const stand = isTip ? 0.7 : lerp(4.0, 1.8, t);
      const ringR = isTip ? 1.15 : lerp(1.9, 1.15, t);

      ctx.strokeStyle = wrapCol;
      ctx.lineWidth = lerp(3.4, 1.6, t);
      ctx.beginPath();
      ctx.moveTo(gp.x - gt.x * 1.4, gp.y - gt.y * 1.4);
      ctx.lineTo(gp.x + gt.x * 1.4, gp.y + gt.y * 1.4);
      ctx.stroke();

      if (isBamboo && !isTip) {
        ctx.strokeStyle = rgba('#3A2410', 0.65);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(gp.x - nx * 1.7, gp.y - ny * 1.7);
        ctx.lineTo(gp.x + nx * 1.7, gp.y + ny * 1.7);
        ctx.stroke();
      }

      const rx = isTip ? blank.tipRing.x : gp.x + nx * stand;
      const ry = isTip ? blank.tipRing.y : gp.y + ny * stand;
      guideRings.push({ x: rx, y: ry });

      ctx.strokeStyle = seatMetal;
      ctx.lineWidth = 0.95;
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

    // 3. Contoured rigid rear handle, metallic reel seat, and foregrip
    const buttBack = { x: butt.x - u.x * 10, y: butt.y - u.y * 10 };
    const gripEnd = { x: butt.x + u.x * 8, y: butt.y + u.y * 8 };
    const seatEnd = { x: butt.x + u.x * 18, y: butt.y + u.y * 18 };
    const foreEnd = blank.foreEnd;

    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(buttBack.x, buttBack.y);
    ctx.lineTo(gripEnd.x, gripEnd.y);
    ctx.stroke();
    ctx.strokeStyle = handleCol;
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Subtle cork grain seams on rear grip
    ctx.strokeStyle = rgba('#4D3219', 0.28);
    ctx.lineWidth = 0.8;
    for (const gu of [-4, 1, 5]) {
      const gx = butt.x + u.x * gu;
      const gy = butt.y + u.y * gu;
      ctx.beginPath();
      ctx.moveTo(gx - reelNormX * 1.8, gy - reelNormY * 1.8);
      ctx.lineTo(gx + reelNormX * 1.8, gy + reelNormY * 1.8);
      ctx.stroke();
    }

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
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(seatEnd.x, seatEnd.y);
    ctx.lineTo(foreEnd.x, foreEnd.y);
    ctx.stroke();

    // 4. Detailed spinning/centrepin reel clamped beneath the reel seat
    const seatMidX = (gripEnd.x + seatEnd.x) * 0.5;
    const seatMidY = (gripEnd.y + seatEnd.y) * 0.5;
    const rcx = seatMidX + reelNormX * 7.2;
    const rcy = seatMidY + reelNormY * 7.2;

    // Reel foot stem
    ctx.strokeStyle = seatMetal;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(seatMidX, seatMidY);
    ctx.lineTo(rcx, rcy);
    ctx.stroke();

    // Outer spool drum + wound line + inner arbor + crank arm
    ctx.fillStyle = reelCol;
    ctx.strokeStyle = rgba(mixHex(reelCol, '#0D0906', 0.62), 0.85);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = rgba('#F4F0E0', 0.55);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 3.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = seatMetal;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Crank arm & knob
    ctx.strokeStyle = mulLight('#4A3628', cScale);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(rcx + 4.8, rcy + 2.8);
    ctx.stroke();
    ctx.fillStyle = mulLight('#2B1D14', cScale);
    ctx.beginPath();
    ctx.arc(rcx + 5.2, rcy + 3.0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 5. Continuous visible fishing line threaded from reel spool through every guide ring to the tip-top ring
    const spoolExitX = rcx + u.x * 3.8 - reelNormX * 2.2;
    const spoolExitY = rcy + u.y * 3.8 - reelNormY * 2.2;
    const guideLineCol = palette?.isNight ? mixHex(lineCol, '#F2FAFF', 0.42) : lineCol;
    ctx.strokeStyle = rgba(guideLineCol, 0.94);
    ctx.lineWidth = tension > 0.85 ? 1.45 : 1.15;
    ctx.beginPath();
    ctx.moveTo(spoolExitX, spoolExitY);
    for (const gr of guideRings) {
      ctx.lineTo(gr.x, gr.y);
    }
    ctx.stroke();

    ctx.restore();
    return blank.tipRing;
  };
}

/**
 * Computes exact stage-space rod tip matching makeRodDrawer & drawWren geometry.
 */
export function computeStageRodTip({ wrenResult, view, animTime = 0, pose = null, power = 0, lean = 0, castElapsed = 0 }) {
  if (wrenResult?.tipStage) return wrenResult.tipStage;
  const isWinter = view?.waterId === 'frostlight';
  const resolvedPose = pose || (view?.state === 'flying' ? 'cast' : ['lost', 'over', 'splashdown', 'sinking', 'skitter', 'showcase'].includes(view?.state) ? 'waiting' : (view?.state || 'ready'));
  const anchor = computeWrenRodAnchor({
    x: isWinter ? 150 : 120,
    y: isWinter ? 266 : 268,
    animTime,
    pose: isWinter ? 'bucket' : resolvedPose,
    power: view?.power ?? power,
    lean: view?.photoLean ?? lean,
    castElapsed,
    winter: isWinter,
  });
  const T = view?.fight?.T || 0;
  let pull = null;
  if (view?.fightFishPos && view.state === 'fighting') {
    pull = { x: view.fightFishPos.x, y: view.fightFishPos.y };
  } else if (view?.state === 'landing' && view.landing?.point) {
    pull = view.landing.point;
  } else if (['splashdown', 'sinking', 'waiting', 'biting'].includes(view?.state)) {
    pull = { x: view.floatX + (view.floatOffset?.sidePx || 0), y: WY + (view.floatOffset?.downPx || 0) };
  }
  const blank = solveBlankCurve(anchor.buttLocal, anchor.rodU, T, anchor.stageToLocal, pull);
  return anchor.localToStage(blank.tipRing);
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
export function buildStageRigCallbacks({
  view,
  save,
  palette,
  animTime,
  reduceMotion,
  pose = null,
  lean = 0,
  power = 0,
  castElapsed = 0,
}) {
  const line = itemById(save.equipped.line);
  const floatItem = itemById(save.equipped.float);
  const lure = itemById(save.equipped.lure);
  const auroraOn = view.waterId === 'frostlight' && Boolean(save.aurora);

  function getFrostShowcaseGeom(sp, weightLb) {
    const L = Math.min(92, drawnFishLength(sp, weightLb));
    const arch = archetypeById(sp.archetype);
    const look = lookById(sp.id);
    const H = L * (look?.aspect ?? arch.aspect);
    const iceSurfaceY = 262;
    const pt = { x: 226, y: iceSurfaceY - H * 0.44 };
    const mouthX = pt.x + 0.46 * L;
    const mouthY = pt.y + (arch.snoutY || 0) * H + 1.5;
    return { L, H, iceSurfaceY, pt, mouthX, mouthY };
  }

  function strokeRigLine(ctx, tracePath, col, width, { alpha = 1, underwater = false } = {}) {
    if (view.waterId !== 'frostlight') {
      ctx.strokeStyle = alpha < 1 ? rgba(col, alpha) : col;
      ctx.lineWidth = width;
      ctx.beginPath();
      tracePath(ctx);
      ctx.stroke();
      return;
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = palette?.isNight
      ? `rgba(4, 12, 24, ${underwater ? 0.62 : 0.68})`
      : `rgba(12, 26, 46, ${underwater ? 0.58 : 0.64})`;
    ctx.lineWidth = width + 1.5;
    ctx.beginPath();
    tracePath(ctx);
    ctx.stroke();

    const liftAmt = palette?.isNight ? (underwater ? 0.56 : 0.52) : (underwater ? 0.28 : 0.18);
    const coreCol = mixHex(col, '#F2FAFF', liftAmt);
    ctx.strokeStyle = rgba(coreCol, Math.min(1, alpha));
    ctx.lineWidth = Math.max(1.4, width);
    ctx.beginPath();
    tracePath(ctx);
    ctx.stroke();
  }

  let cachedPredictedTip = null;
  const getPredictedTip = () => {
    if (!cachedPredictedTip) {
      cachedPredictedTip = computeStageRodTip({
        wrenResult: null,
        view,
        animTime,
        pose,
        lean,
        power,
        castElapsed,
      });
    }
    return cachedPredictedTip;
  };

  function getFightRigMetrics(rodTip) {
    if (view.state !== 'fighting' || !view.fight || !view.fightFishPos) return null;
    const f = view.fight;
    const fPos = view.fightFishPos;
    const sp = fPos.species;
    const tip = rodTip || getPredictedTip();

    const pitchRad = f.mood === 'roll'
      ? (fPos.facing > 0 ? -0.04 : 0.04)
      : (fPos.facing > 0 ? 0.16 : -0.18);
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

    let entry;
    let holeExit = null;
    if (f.ice) {
      entry = { x: f.ice.holeX, y: 275 };
      holeExit = { x: f.ice.holeX, y: 311 };
    } else if (f.leap) {
      const arcY = WY - Math.sin(clamp(f.leap.t / Math.max(0.05, f.leap.duration), 0, 1) * Math.PI) * 84;
      entry = { x: cx, y: arcY };
    } else {
      const denom = mouthY - tip.y;
      const straightX = denom > 4
        ? tip.x + (mouthX - tip.x) * ((WY - tip.y) / denom)
        : lerp(tip.x, mouthX, 0.5);
      const droopX = clamp(lerp(tip.x, mouthX, 0.70), tip.x + 30, STAGE_WIDTH - 24);
      const tautness = clamp(f.T / 0.42, 0, 1);
      const entryX = clamp(lerp(droopX, straightX, tautness), Math.max(142, tip.x + 20), STAGE_WIDTH - 20);
      entry = { x: entryX, y: WY };
    }

    return {
      f,
      fPos,
      sp,
      L,
      H,
      cx,
      cy,
      floorPx,
      pitchRad,
      mouthX,
      mouthY,
      entry,
      holeExit,
      surfaceX: entry.x,
    };
  }

  function drawActiveFishAndRig(ctx) {
    const st = view.state;
    const underwaterStates = ['splashdown', 'sinking', 'waiting', 'biting', 'fighting'];
    if (!underwaterStates.includes(st)) return;

    const lineHex = line?.colorHex || '#E8E3D5';

    if (st === 'fighting' && view.fight && !view.fight.leap && view.fightFishPos) {
      const m = getFightRigMetrics(getPredictedTip());
      const { f, fPos, sp, L, H, cx, cy, floorPx, pitchRad, mouthX, mouthY, entry, holeExit, surfaceX } = m;
      const spd = f.mood === 'run' ? 9 : f.mood === 'shake' ? 6 : 3.5;
      const shakeDeg = f.mood === 'shake' ? Math.sin(animTime * 28) * 14 : 0;
      const underStart = holeExit || entry;
      const away = (fPos.facing > 0 && underStart.x < mouthX - 6) || (fPos.facing < 0 && underStart.x > mouthX + 6);

      const drawUnderwaterLine = () => {
        const col = tensionColor(f.T, lineHex);
        const w = f.T > 0.85 ? 2.1 : 1.5;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        strokeRigLine(
          ctx,
          (c) => {
            if (holeExit) {
              c.moveTo(holeExit.x, 304);
              c.lineTo(holeExit.x, holeExit.y);
            } else {
              c.moveTo(entry.x, entry.y);
            }
            if (away) {
              // Route smoothly behind middle torso and emerge visibly beneath lower jaw to lip corner
              const ctrlX = cx - fPos.facing * (L * 0.08);
              const ctrlY = Math.min(floorPx - 5, cy + H * 0.68);
              c.quadraticCurveTo(ctrlX, ctrlY, mouthX + fPos.facing * 1.2, mouthY + 2.2);
            } else if (f.T < 0.35) {
              const slackSag = (1 - f.T / 0.35) * 11;
              c.quadraticCurveTo(
                lerp(underStart.x, mouthX, 0.5),
                lerp(underStart.y, mouthY, 0.5) + slackSag,
                mouthX,
                mouthY,
              );
            } else {
              c.lineTo(mouthX, mouthY);
            }
          },
          col,
          w,
          { alpha: view.waterId === 'frostlight' ? 0.95 : 1, underwater: true },
        );
        ctx.restore();
      };

      const lineBehind = away;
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

      // Brass J-hook, eyelet & visible leader loop right at the lip corner (never buried inside opaque head)
      ctx.save();
      const lipX = drawnAt.mouthX + fPos.facing * 0.8;
      const lipY = drawnAt.mouthY + 1.8;
      if (away) {
        const leaderCol = tensionColor(f.T, lineHex);
        const leaderW = f.T > 0.85 ? 2.0 : 1.45;
        ctx.lineCap = 'round';
        strokeRigLine(
          ctx,
          (c) => {
            c.moveTo(lipX - fPos.facing * 4.5, lipY + 4.8);
            c.quadraticCurveTo(lipX + fPos.facing * 1.2, lipY + 2.8, lipX, lipY);
          },
          leaderCol,
          leaderW,
          { alpha: view.waterId === 'frostlight' ? 0.95 : 1, underwater: true },
        );
      }
      const hookDir = away ? fPos.facing : (surfaceX < lipX ? -1 : 1);
      ctx.strokeStyle = '#E8C56E';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(lipX + hookDir * 2.0, lipY + 0.6, 2.5, 0, Math.PI * 1.45);
      ctx.stroke();
      if (lure?.id === 'corn') {
        ctx.fillStyle = '#F7CA44';
        ctx.strokeStyle = '#9C6D14';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(lipX + hookDir * 4.8, lipY - 2.0, 2.5, 0, Math.PI * 2);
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
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(fx, Math.max(WY, fy));
          c.quadraticCurveTo((fx + lx) * 0.5 + 2, (fy + ly) * 0.5, lx, ly);
        },
        lineHex,
        view.waterId === 'frostlight' ? 1.4 : 1.1,
        { alpha: view.waterId === 'frostlight' ? 0.90 : 0.65, underwater: true },
      );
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
      const ctrl = lineCurve(tip, view.flyPoint, 14);
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(tip.x, tip.y);
          c.quadraticCurveTo(ctrl.x, ctrl.y, view.flyPoint.x, view.flyPoint.y);
        },
        lineHex,
        view.waterId === 'frostlight' ? 1.45 : 1.25,
        { alpha: view.waterId === 'frostlight' ? 0.94 : 0.75 },
      );
      ctx.restore();
      return;
    }

    if (['splashdown', 'sinking', 'waiting', 'biting', 'skitter'].includes(st)) {
      const end = {
        x: view.floatX + (view.floatOffset?.sidePx || 0),
        y: WY + (view.floatOffset?.downPx || 0) - 6,
      };
      ctx.save();
      const sag = st === 'biting' ? 14 : 26;
      const ctrl = lineCurve(tip, end, sag);
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(tip.x, tip.y);
          c.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
        },
        lineHex,
        view.waterId === 'frostlight' ? 1.45 : 1.25,
        { alpha: view.waterId === 'frostlight' ? 0.96 : 0.78 },
      );
      if (view.waterId === 'frostlight' && st !== 'skitter') {
        strokeRigLine(
          ctx,
          (c) => {
            c.moveTo(end.x, end.y);
            c.lineTo(end.x, WY);
            c.lineTo(end.x, 311);
          },
          lineHex,
          1.4,
          { alpha: 0.90, underwater: true },
        );
      }
      ctx.restore();
      return;
    }

    if (st === 'fighting' && view.fight) {
      const m = getFightRigMetrics(tip);
      const f = view.fight;
      const surfaceTarget = m ? m.entry : (f.ice ? { x: f.ice.holeX, y: WY + 1 } : { x: 480, y: WY });

      const col = tensionColor(f.T, lineHex);
      const jitter = f.T > 0.85 && !reduceMotion ? Math.sin(animTime * 48) * 2.0 : 0;
      // Straight taut air line at high tension (>= 0.42); smooth catenary sag only when slack
      const sag = clamp((1 - f.T / 0.55) * 18, 0.2, 22);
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
      ctx.lineCap = 'round';
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(tip.x, tip.y);
          if (sag < 0.8 && Math.abs(jitter) < 0.05) {
            c.lineTo(surfaceTarget.x, surfaceTarget.y);
          } else {
            c.quadraticCurveTo(ctrl.x + jitter, ctrl.y + jitter, surfaceTarget.x, surfaceTarget.y);
          }
        },
        col,
        f.T > 0.85 ? 2.15 : 1.55,
        { alpha: view.waterId === 'frostlight' ? 0.98 : 1 },
      );

      // At Frostlight, continue line cleanly down the open water channel inside the ice hole so frostIce never gaps it
      if (f.ice && m?.holeExit) {
        ctx.strokeStyle = 'rgba(225, 244, 255, 0.55)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(surfaceTarget.x, surfaceTarget.y, 4.5, 1.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        strokeRigLine(
          ctx,
          (c) => {
            c.moveTo(surfaceTarget.x, surfaceTarget.y);
            c.lineTo(m.holeExit.x, m.holeExit.y);
          },
          col,
          f.T > 0.85 ? 2.0 : 1.45,
          { alpha: view.waterId === 'frostlight' ? 0.92 : 0.78, underwater: true },
        );
      }
      ctx.restore();
    } else if (st === 'landing' && view.landing?.point) {
      ctx.save();
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(tip.x, tip.y);
          c.lineTo(view.landing.point.x, view.landing.point.y);
        },
        lineHex,
        view.waterId === 'frostlight' ? 1.45 : 1.4,
        { alpha: view.waterId === 'frostlight' ? 0.95 : 0.8 },
      );
      ctx.restore();
    } else if (st === 'showcase' && view.caught && view.waterId === 'frostlight') {
      const sp = speciesById(view.caught.speciesId);
      const g = getFrostShowcaseGeom(sp, view.caught.weightLb);
      const ctrl = { x: Math.max(tip.x, g.mouthX) + 22, y: lerp(tip.y, g.mouthY, 0.56) };
      ctx.save();
      strokeRigLine(
        ctx,
        (c) => {
          c.moveTo(tip.x, tip.y);
          c.quadraticCurveTo(ctrl.x, ctrl.y, g.mouthX, g.mouthY);
        },
        lineHex,
        1.45,
        { alpha: 0.96 },
      );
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
      const isFrost = view.waterId === 'frostlight';
      const L = Math.min(isFrost ? 92 : 84, drawnFishLength(sp, view.caught.weightLb));
      const flap = Math.sin(animTime * 4) * 0.05;

      if (isFrost) {
        const g = getFrostShowcaseGeom(sp, view.caught.weightLb);
        const { iceSurfaceY, pt, mouthX, mouthY } = g;

        ctx.save();
        // Grounded two-layer contact shadow directly under the belly on the flat top ice surface
        ctx.fillStyle = palette?.isNight ? 'rgba(6, 16, 34, 0.44)' : 'rgba(22, 40, 66, 0.30)';
        ctx.beginPath();
        ctx.ellipse(pt.x + L * 0.05, iceSurfaceY + 1, L * 0.44, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette?.isNight ? 'rgba(3, 8, 18, 0.62)' : 'rgba(10, 22, 38, 0.42)';
        ctx.beginPath();
        ctx.ellipse(pt.x + L * 0.04, iceSurfaceY + 0.5, L * 0.34, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(pt.x, pt.y);
        drawFish(ctx, {
          species: sp,
          L,
          dir: 1,
          phase: animTime * 5,
          bendAmp: 0.03 + Math.abs(flap) * 0.5,
          palette,
          animTime,
          withShadow: false,
          aurora: auroraOn,
          isHero: true,
        });
        ctx.restore();

        // Tiny gleaming brass J-hook seated at the lip corner where the line meets the landed fish
        ctx.strokeStyle = '#E8C56E';
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(mouthX + 1.8, mouthY + 0.5, 2.3, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.restore();
      } else {
        const pt = { x: 152, y: 262 };
        ctx.save();
        ctx.translate(pt.x, pt.y);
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
  }

  function drawParticlesAndMarks(ctx) {
    if (view.state === 'fighting' && view.fight && view.fightFishPos) {
      const f = view.fight;
      if (!f.ice && !f.leap) {
        const m = getFightRigMetrics(getPredictedTip());
        const sx = m ? m.entry.x : clamp(lerp(150, view.fightFishPos.x, 0.35), 140, STAGE_WIDTH - 40);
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
