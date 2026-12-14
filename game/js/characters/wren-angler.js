// Rebuilt storybook Wren the angler in all §3.13 poses with continuous limbs, real 3/4 face, coat folds, and rod grips.

import { clamp, twoBoneElbow } from '../core/math-kit.js';
import { mixHex, mulLight, rgba, shadeHex, lightenHex } from '../core/color-kit.js';

const WREN_SCALE = 1.18;

function ink(hex, alpha = 0.80) {
  return rgba(mixHex(hex, '#1A110C', 0.66), alpha);
}

const BACK_ARM_SEG = 14.5;
const FRONT_ARM_SEG = 13.8;
const BACK_ARM_MAX = BACK_ARM_SEG * 1.90;
const FRONT_ARM_MAX = FRONT_ARM_SEG * 1.90;
const FRONT_GRIP_U = 5.0;
const BACK_GRIP_U = 22.5;

function fitButtToReach(buttStart, rodU, shoulderBack, shoulderFront) {
  let bx = buttStart.x;
  let by = buttStart.y;
  const sMidX = (shoulderBack.x + shoulderFront.x) * 0.5;
  const sMidY = (shoulderBack.y + shoulderFront.y) * 0.5;
  for (let step = 0; step < 16; step++) {
    const fHandX = bx + FRONT_GRIP_U * rodU.x;
    const fHandY = by + FRONT_GRIP_U * rodU.y;
    const bHandX = bx + BACK_GRIP_U * rodU.x;
    const bHandY = by + BACK_GRIP_U * rodU.y;
    const df = Math.hypot(fHandX - shoulderFront.x, fHandY - shoulderFront.y);
    const db = Math.hypot(bHandX - shoulderBack.x, bHandY - shoulderBack.y);
    if (df <= FRONT_ARM_MAX && db <= BACK_ARM_MAX) break;
    const toX = sMidX - bx;
    const toY = sMidY - by;
    const len = Math.hypot(toX, toY) || 1;
    bx += (toX / len) * 1.1;
    by += (toY / len) * 1.1;
  }
  return { x: bx, y: by };
}

/**
 * Pure geometric anchor solver shared between drawWren and rig prediction.
 */
export function computeWrenRodAnchor({
  x = 120,
  y = 268,
  animTime = 0,
  pose = 'ready',
  power = 0,
  lean = 0,
  castElapsed = 0,
  winter = false,
}) {
  const resolved = resolveWrenPose({ pose, power, lean, animTime, castElapsed, winter });
  const bodyRad = (resolved.bodyAngleDeg * Math.PI) / 180;
  const rodRad = resolved.rodAngleDeg !== null ? (resolved.rodAngleDeg * Math.PI) / 180 - bodyRad : null;
  const kb = resolved.kneeBend;
  const sy = pose === 'bucket' ? 6 : pose === 'sitting' ? 4 : 0;
  const pivY = -28 + kb * 0.5 + sy;
  const torsoShiftY = sy + kb * 0.45;
  const topY = -66 * resolved.breathScale;
  const shoulderBack = { x: -5.5, y: topY + 5 };
  const shoulderFront = { x: 6.5, y: topY + 6 };

  const rodU = rodRad !== null
    ? { x: Math.cos(rodRad), y: Math.sin(rodRad) }
    : { x: Math.cos(-0.88), y: Math.sin(-0.88) };

  const pwr = pose === 'charging' ? clamp(power, 0, 1) : 0;
  let buttLocal = pose === 'sitting'
    ? { x: 4.0, y: -26.0 }
    : { x: 2.0 + pwr * 3.0, y: -42.0 - pwr * 5.5 };

  if (rodRad !== null && pose !== 'sitting') {
    buttLocal = fitButtToReach(buttLocal, rodU, shoulderBack, shoulderFront);
  }

  const backHand = rodRad !== null
    ? { x: buttLocal.x + BACK_GRIP_U * rodU.x, y: buttLocal.y + BACK_GRIP_U * rodU.y }
    : pose === 'landed'
      ? { x: -13.5, y: -79 }
      : { x: -16, y: -79 };
  const frontHand = rodRad !== null
    ? { x: buttLocal.x + FRONT_GRIP_U * rodU.x, y: buttLocal.y + FRONT_GRIP_U * rodU.y }
    : pose === 'landed'
      ? { x: 18.5, y: -78 }
      : { x: 17, y: -78 };

  const cosB = Math.cos(bodyRad);
  const sinB = Math.sin(bodyRad);
  const localToStage = (pt) => {
    const px = pt.x;
    const py = pt.y + torsoShiftY - pivY;
    const rx = px * cosB - py * sinB;
    const ry = px * sinB + py * cosB + pivY;
    return { x: x + rx * WREN_SCALE, y: y + ry * WREN_SCALE };
  };
  const stageToLocal = (pt) => {
    const rx = (pt.x - x) / WREN_SCALE;
    const ry = (pt.y - y) / WREN_SCALE - pivY;
    return {
      x: rx * cosB + ry * sinB,
      y: -rx * sinB + ry * cosB + pivY - torsoShiftY,
    };
  };

  return {
    resolved,
    bodyRad,
    rodRad,
    rodU,
    kb,
    pivY,
    torsoShiftY,
    topY,
    shoulderBack,
    shoulderFront,
    buttLocal,
    backHand,
    frontHand,
    localToStage,
    stageToLocal,
  };
}

/**
 * Draws a continuous smooth bent sleeve from shoulder -> elbow -> wrist with a turned cuff.
 */
function drawSleeveArm(ctx, shoulder, elbow, hand, coatHex, coatShade, cuffHex) {
  const out = ink(coatHex);
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const wrist = { x: hand.x - ux * 2.4, y: hand.y - uy * 2.4 };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer ink stroke
  ctx.strokeStyle = out;
  ctx.lineWidth = 8.8;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo(elbow.x, elbow.y, wrist.x, wrist.y);
  ctx.stroke();

  // Inner sleeve fill
  ctx.strokeStyle = coatHex;
  ctx.lineWidth = 6.4;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo(elbow.x, elbow.y, wrist.x, wrist.y);
  ctx.stroke();

  // Soft underside crease
  ctx.strokeStyle = rgba(coatShade, 0.45);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y + 1.4);
  ctx.quadraticCurveTo(elbow.x - 0.8, elbow.y + 1.5, wrist.x - 0.5, wrist.y + 1.2);
  ctx.stroke();

  // Turned cuff
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = cuffHex;
  ctx.strokeStyle = out;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(-2.4, -3.5, 4.2, 7.0, 1.6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawGripHand(ctx, hand, rodU, skinHex, winter, layer = 'both', isUpperGrip = false) {
  const ang = rodU ? Math.atan2(rodU.y, rodU.x) : -0.6;
  const shadeSkin = shadeHex(skinHex, 0.24);
  const litSkin = lightenHex(skinHex, 0.10);
  const handInk = ink(skinHex);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(ang);

  if (winter) {
    if (layer === 'back' || layer === 'both') {
      ctx.fillStyle = shadeSkin;
      ctx.strokeStyle = handInk;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.ellipse(-0.3, 1.0, 4.1, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (layer === 'front' || layer === 'both') {
      // Mitten body wrapping across the front of the cork handle + opposing woollen thumb
      ctx.fillStyle = skinHex;
      ctx.strokeStyle = handInk;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.roundRect(-3.6, -2.3, 7.2, 4.6, 2.1);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = litSkin;
      ctx.beginPath();
      ctx.roundRect(-2.4, -1.7, 4.8, 1.7, 0.8);
      ctx.fill();

      ctx.fillStyle = skinHex;
      ctx.beginPath();
      ctx.ellipse(1.9, -2.0, 2.0, 1.3, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (layer === 'back' || layer === 'both') {
    // Back palm cupping behind the cork barrel
    ctx.fillStyle = shadeSkin;
    ctx.strokeStyle = handInk;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(-0.2, 0.9, 3.6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (layer === 'front' || layer === 'both') {
    // 4 sculpted fingers wrapping diagonally around front face of the cork barrel
    ctx.strokeStyle = handInk;
    ctx.lineWidth = 0.9;
    const fingerOffsets = [-2.1, -0.7, 0.7, 2.1];
    for (let i = 0; i < fingerOffsets.length; i++) {
      const fx = fingerOffsets[i];
      ctx.fillStyle = i % 2 === 0 ? skinHex : litSkin;
      ctx.beginPath();
      ctx.roundRect(fx - 0.72, -2.3, 1.44, 4.1, 0.68);
      ctx.fill();
      ctx.stroke();
    }

    // Opposing thumb bracing diagonally along top-front edge of cork
    ctx.fillStyle = litSkin;
    ctx.beginPath();
    ctx.ellipse(isUpperGrip ? 1.8 : 1.9, -2.0, 2.05, 1.15, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws one continuous trouser leg curving smoothly at the knee into a sculpted rubber/winter boot.
 */
function drawLegAndBoot(ctx, hip, knee, ankle, trouserCol, bootCol, soleCol, bootTrimCol, isSitting = false) {
  const trouserOut = ink(trouserCol);
  const bx = ankle.x;
  const by = ankle.y;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Continuous trouser leg (no mid-knee capsule cut!)
  ctx.strokeStyle = trouserOut;
  ctx.lineWidth = 10.2;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.quadraticCurveTo(knee.x, knee.y, bx, by - 9);
  ctx.stroke();

  ctx.strokeStyle = trouserCol;
  ctx.lineWidth = 7.8;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.quadraticCurveTo(knee.x, knee.y, bx, by - 9);
  ctx.stroke();

  // Soft front highlight crease along shin
  ctx.strokeStyle = rgba(lightenHex(trouserCol, 0.16), 0.38);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(knee.x + 1.2, knee.y);
  ctx.lineTo(bx + 1.4, by - 10);
  ctx.stroke();

  // Boot with curved toe box, heel & lugged tread sole
  const bootY = isSitting ? by : by;
  ctx.fillStyle = bootCol;
  ctx.strokeStyle = ink(bootCol);
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(bx - 4.0, bootY - 11.2);
  ctx.lineTo(bx + 3.6, bootY - 11.2);
  ctx.lineTo(bx + 3.8, bootY - 5.2);
  ctx.quadraticCurveTo(bx + 8.8, bootY - 4.8, bx + 9.0, bootY - 1.4);
  ctx.lineTo(bx + 8.5, bootY);
  ctx.lineTo(bx - 4.5, bootY);
  ctx.lineTo(bx - 4.6, bootY - 5.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lugged sole & heel step
  ctx.fillStyle = soleCol;
  ctx.fillRect(bx - 4.6, bootY - 2.2, 4.4, 2.2);
  ctx.fillRect(bx + 0.6, bootY - 1.9, 8.2, 1.9);

  // Top cuff / sherpa trim
  ctx.fillStyle = bootTrimCol;
  ctx.strokeStyle = ink(bootTrimCol, 0.72);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(bx - 4.4, bootY - 12.6, 8.4, 2.6, 1.2);
  ctx.fill();
  ctx.stroke();

  // Glossy rain-boot highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(bx + 1.5, bootY - 9.4);
  ctx.lineTo(bx + 1.8, bootY - 5.0);
  ctx.quadraticCurveTo(bx + 5.2, bootY - 4.0, bx + 6.4, bootY - 2.8);
  ctx.stroke();

  ctx.restore();
}

function traceCoatBody(ctx, topY, hemY) {
  ctx.beginPath();
  ctx.moveTo(-10.2, topY);
  ctx.quadraticCurveTo(0, topY - 2.2, 11.2, topY + 0.8);
  ctx.bezierCurveTo(15.2, (topY + hemY) * 0.56, 16.2, hemY - 12, 17.2, hemY - 1);
  ctx.quadraticCurveTo(0, hemY + 2.8, -17.2, hemY - 1);
  ctx.bezierCurveTo(-16.2, hemY - 12, -14.8, (topY + hemY) * 0.54, -10.2, topY);
  ctx.closePath();
}

function traceHeadPath(ctx, fcY) {
  ctx.beginPath();
  ctx.moveTo(-9.2, fcY - 2.2);
  ctx.bezierCurveTo(-10.0, fcY - 13.5, 10.2, fcY - 13.5, 11.8, fcY - 2.4);
  ctx.quadraticCurveTo(13.0, fcY + 3.0, 11.0, fcY + 6.5);
  ctx.quadraticCurveTo(8.0, fcY + 11.2, 1.2, fcY + 11.0);
  ctx.quadraticCurveTo(-6.2, fcY + 10.6, -9.2, fcY - 2.2);
  ctx.closePath();
}

/**
 * Resolves Wren's body angle, rod angle, and knee bend for a given pose state.
 */
export function resolveWrenPose({
  pose = 'ready',
  power = 0,
  lean = 0,
  animTime = 0,
  castElapsed = 0,
  winter = false,
}) {
  let rodAngleDeg = -50;
  let bodyAngleDeg = 0;
  let kneeBend = 0;
  let breathScale = 1 + 0.01 * Math.sin((Math.PI * 2 * animTime) / 3.2);

  if (pose === 'charging') {
    rodAngleDeg = -52 - 63 * clamp(power, 0, 1);
    bodyAngleDeg = -6 * clamp(power, 0, 1);
    breathScale = 1;
  } else if (pose === 'cast') {
    const t = clamp(castElapsed / 0.35, 0, 1);
    rodAngleDeg = t < 0.34 ? -52 + (30 * t) / 0.34 : -22 - ((18 * (t - 0.34)) / 0.66);
    bodyAngleDeg = 4;
    breathScale = 1;
  } else if (pose === 'waiting' || pose === 'biting') {
    rodAngleDeg = -42;
  } else if (pose === 'fighting') {
    rodAngleDeg = lean < 0 ? -70 : lean > 0 ? -48 : -60;
    bodyAngleDeg = lean < 0 ? -7.5 : lean > 0 ? 5 : 0;
    kneeBend = 3;
    breathScale = 1;
  } else if (pose === 'landed') {
    rodAngleDeg = null;
    bodyAngleDeg = 0;
  } else if (pose === 'sitting') {
    rodAngleDeg = -10;
    bodyAngleDeg = 0;
  } else if (pose === 'bucket') {
    rodAngleDeg = -44;
    bodyAngleDeg = 0;
  }

  return { rodAngleDeg, bodyAngleDeg, kneeBend, breathScale, winter };
}

/**
 * Draws Wren at stage anchor (x, y) and returns rod butt/tip/angle metadata in stage coordinates.
 */
export function drawWren(ctx, {
  x = 120,
  y = 268,
  palette,
  animTime = 0,
  pose = 'ready',
  power = 0,
  lean = 0,
  castElapsed = 0,
  winter = false,
  drawRodFn = null,
}) {
  const cScale = 0.56 + 0.44 * (palette?.light ?? 0.8);
  const rimHex = palette?.rim ?? '#FFE1C2';
  const lightLeft = (palette?.celestial?.lightX ?? 480) < x;

  const anchor = computeWrenRodAnchor({ x, y, animTime, pose, power, lean, castElapsed, winter });
  const {
    resolved,
    bodyRad,
    rodRad,
    rodU,
    kb,
    pivY,
    torsoShiftY,
    topY,
    shoulderBack,
    shoulderFront,
    buttLocal,
    backHand,
    frontHand,
    localToStage,
    stageToLocal,
  } = anchor;

  const coatColor = mulLight(winter ? '#D94B43' : '#F2B33D', cScale);
  const coatLit = lightenHex(coatColor, 0.16);
  const coatShade = mulLight(winter ? '#A8332D' : '#C6821D', cScale);
  const hemColor = mulLight(winter ? '#BD3D36' : '#DE9824', cScale);
  const skinColor = mulLight('#F6CFAF', cScale);
  const skinShade = mulLight('#E0A882', cScale);
  const handColor = winter ? mulLight('#2E8D8A', cScale) : skinColor;
  const bootColor = mulLight('#3B5175', cScale);
  const soleColor = mulLight('#1E263A', cScale);
  const bootTrim = winter ? mulLight('#F6E8CA', cScale) : mulLight('#4A648F', cScale);
  const trouserColor = mulLight('#2B3956', cScale);
  const beanieColor = mulLight('#2E8D8A', cScale);
  const brimColor = mulLight('#247572', cScale);
  const ribColor = mulLight('#1A5A58', cScale);
  const pomColor = mulLight('#F7E9CA', cScale);
  const hairColor = mulLight('#6C3E22', cScale);
  const hairHi = mulLight('#945B35', cScale);

  const blinkCycle = animTime % 3.8;
  const blinking = blinkCycle > 3.68;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(WREN_SCALE, WREN_SCALE);

  // 1. Directional colored cast shadow + tight contact AO beneath boots
  if (pose !== 'sitting') {
    const shDir = lightLeft ? 1 : -1;
    const shCol = winter ? 'rgba(20, 38, 66, 0.34)' : 'rgba(22, 14, 8, 0.30)';
    ctx.fillStyle = shCol;
    ctx.beginPath();
    ctx.ellipse(shDir * 5.5, 1.2, 22, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0.6, 15, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Natural continuous legs & boots grounded firmly on dock / ice
  if (pose === 'sitting') {
    drawLegAndBoot(
      ctx,
      { x: -3, y: -22 },
      { x: 6, y: -14 },
      { x: 8, y: 7 },
      shadeHex(trouserColor, 0.14),
      shadeHex(bootColor, 0.12),
      soleColor,
      bootTrim,
      true,
    );
    drawLegAndBoot(
      ctx,
      { x: 4, y: -22 },
      { x: 11, y: -13 },
      { x: 12, y: 9 },
      trouserColor,
      bootColor,
      soleColor,
      bootTrim,
      true,
    );
  } else if (pose === 'bucket') {
    // Seated directly on the upturned ice bucket (bucket lid y ~ -19 in local 1.18x scale)
    drawLegAndBoot(
      ctx,
      { x: -1, y: -21 },
      { x: 10, y: -16 },
      { x: 10, y: 0 },
      shadeHex(trouserColor, 0.14),
      shadeHex(bootColor, 0.12),
      soleColor,
      bootTrim,
    );
    drawLegAndBoot(
      ctx,
      { x: 4, y: -21 },
      { x: 15, y: -15 },
      { x: 15, y: 0 },
      trouserColor,
      bootColor,
      soleColor,
      bootTrim,
    );
  } else {
    const stride = pose === 'fighting' ? 11.0 : 8.2;
    drawLegAndBoot(
      ctx,
      { x: -4.0, y: -28 + kb },
      { x: -7.5, y: -16 + kb * 0.5 },
      { x: -stride, y: 0 },
      shadeHex(trouserColor, 0.14),
      shadeHex(bootColor, 0.12),
      soleColor,
      bootTrim,
    );
    drawLegAndBoot(
      ctx,
      { x: 4.5, y: -28 + kb },
      { x: 8.5, y: -16 + kb * 0.5 },
      { x: stride, y: 0 },
      trouserColor,
      bootColor,
      soleColor,
      bootTrim,
    );
  }

  // Torso & head pivot cleanly around waist / seat (in bucket pose hem meets seat at y ~ -21!)
  ctx.save();
  ctx.translate(0, pivY);
  ctx.rotate(bodyRad);
  ctx.translate(0, -pivY);

  ctx.translate(0, torsoShiftY);

  const hemY = -25;
  const backElbow = twoBoneElbow(shoulderBack, backHand, BACK_ARM_SEG, BACK_ARM_SEG, true);
  const frontElbow = twoBoneElbow(shoulderFront, frontHand, FRONT_ARM_SEG, FRONT_ARM_SEG, true);

  // 3. Back arm sleeve drawn BEFORE coat torso
  drawSleeveArm(ctx, shoulderBack, backElbow, backHand, shadeHex(coatColor, 0.1), coatShade, hemColor);
  if (pose === 'landed') {
    drawGripHand(ctx, backHand, { x: 0.4, y: -0.9 }, handColor, winter, 'both', true);
  }

  // 4. Sculpted coat body, hood, back hair, folds, collar & buttons
  const coatOut = ink(coatColor);

  // Folded rain hood resting naturally behind collar
  ctx.fillStyle = hemColor;
  ctx.strokeStyle = coatOut;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-10.5, topY + 2);
  ctx.quadraticCurveTo(-17.5, topY + 7, -13.5, topY + 13);
  ctx.quadraticCurveTo(-7.5, topY + 14, -3.5, topY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flowing chestnut back hair tucked over hood edge
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = ink(hairColor);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(-8.8, topY - 4.5, 4.8, 7.0, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flared A-line coat body with volumetric cylindrical shading (no flat stripe block!)
  const coatGrad = ctx.createLinearGradient(lightLeft ? -16 : 16, topY + 6, lightLeft ? 16 : -16, hemY);
  coatGrad.addColorStop(0, coatLit);
  coatGrad.addColorStop(0.52, coatColor);
  coatGrad.addColorStop(1, coatShade);

  traceCoatBody(ctx, topY, hemY);
  ctx.fillStyle = coatGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Soft smooth cylindrical side shadow away from key light + warm lantern/window bounce
  const sideGrad = ctx.createLinearGradient(lightLeft ? 2 : -2, 0, lightLeft ? 17 : -17, 0);
  sideGrad.addColorStop(0, rgba(coatShade, 0));
  sideGrad.addColorStop(1, rgba(coatShade, 0.48));
  ctx.fillStyle = sideGrad;
  ctx.fillRect(-20, topY - 2, 40, 46);

  if (palette?.isNight || (palette?.minute >= 1020 || palette?.minute < 420)) {
    const warmBounce = ctx.createRadialGradient(-13, topY + 12, 1, -13, topY + 12, 22);
    warmBounce.addColorStop(0, 'rgba(255, 198, 102, 0.32)');
    warmBounce.addColorStop(1, 'rgba(255, 198, 102, 0)');
    ctx.fillStyle = warmBounce;
    ctx.fillRect(-20, topY - 2, 40, 46);
  }

  // Sculpted drapery folds (soft shadow trough + subtle lit ridge)
  ctx.lineCap = 'round';
  for (const [fx0, fy0, fx1, fy1] of [
    [-7, topY + 16, -11.5, hemY + 1],
    [-1.5, topY + 21, -3.5, hemY + 1],
    [8.5, topY + 16, 12.5, hemY + 1],
  ]) {
    ctx.strokeStyle = rgba(shadeHex(coatColor, 0.42), 0.48);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    ctx.quadraticCurveTo((fx0 + fx1) * 0.5, (fy0 + fy1) * 0.55, fx1, fy1);
    ctx.stroke();

    ctx.strokeStyle = rgba(coatLit, 0.36);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(fx0 + (lightLeft ? -1.1 : 1.1), fy0 + 1);
    ctx.quadraticCurveTo((fx0 + fx1) * 0.5 + (lightLeft ? -1.1 : 1.1), (fy0 + fy1) * 0.55, fx1 + (lightLeft ? -1.1 : 1.1), fy1);
    ctx.stroke();
  }
  if (winter) {
    ctx.strokeStyle = rgba(coatShade, 0.35);
    ctx.lineWidth = 1.0;
    for (const qy of [topY + 12, topY + 23, topY + 33]) {
      ctx.beginPath();
      ctx.moveTo(-18, qy);
      ctx.quadraticCurveTo(0, qy + 2, 18, qy);
      ctx.stroke();
    }
    ctx.fillStyle = mulLight('#F7E9CA', cScale);
    ctx.fillRect(-20, hemY - 4.2, 40, 6);
  } else {
    ctx.fillStyle = rgba(hemColor, 0.72);
    ctx.fillRect(-20, hemY - 3.2, 40, 5);
  }
  ctx.restore();

  // Re-trace clean outer coat contour BEFORE stroking (never stroke after clip's internal rect!)
  traceCoatBody(ctx, topY, hemY);
  ctx.strokeStyle = coatOut;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Sunward rim along coat edge
  ctx.strokeStyle = rgba(rimHex, 0.56);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  if (lightLeft) {
    ctx.moveTo(-10.2, topY);
    ctx.bezierCurveTo(-14.8, (topY + hemY) * 0.54, -16.2, hemY - 12, -17.2, hemY - 1);
  } else {
    ctx.moveTo(11.2, topY + 0.8);
    ctx.bezierCurveTo(15.2, (topY + hemY) * 0.56, 16.2, hemY - 12, 17.2, hemY - 1);
  }
  ctx.stroke();

  // Overlapping curved placket, horn buttons & hip pocket
  ctx.strokeStyle = rgba(coatShade, 0.85);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(4.2, topY + 5);
  ctx.quadraticCurveTo(5.5, (topY + hemY) * 0.52, 5.2, hemY - 2);
  ctx.stroke();

  const btnCol = mulLight('#6D4118', cScale);
  for (const by of [topY + 10, topY + 19, topY + 28]) {
    ctx.fillStyle = btnCol;
    ctx.strokeStyle = ink(btnCol, 0.85);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(2.5, by, 1.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = rgba(coatLit, 0.34);
  ctx.strokeStyle = rgba(coatShade, 0.85);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.roundRect(7.5, hemY - 18, 7.0, 6.5, 1.4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7.3, hemY - 16);
  ctx.lineTo(14.7, hemY - 16);
  ctx.stroke();

  // 5. Neck, inner knit shirt peak, collar flaps / winter scarf
  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.roundRect(-2.5, topY - 6.5, 7.0, 8.0, 2.2);
  ctx.fill();

  if (winter) {
    const scarfCol = mulLight('#F0B23A', cScale);
    const scarfShade = shadeHex(scarfCol, 0.25);
    const tailSway = Math.sin(animTime * 2.1) * 2.0;
    ctx.fillStyle = scarfCol;
    ctx.strokeStyle = ink(scarfCol);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(4, topY + 2);
    ctx.quadraticCurveTo(9 + tailSway * 0.5, topY + 10, 7 + tailSway, topY + 16.5);
    ctx.lineTo(12.2 + tailSway, topY + 16.0);
    ctx.quadraticCurveTo(12.5 + tailSway * 0.4, topY + 9, 9.2, topY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-9.2, topY - 3, 20.5, 7.2, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = rgba(scarfShade, 0.48);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5, topY + 0.6);
    ctx.quadraticCurveTo(2, topY + 2.2, 8, topY + 0.6);
    ctx.stroke();
  } else {
    ctx.fillStyle = mulLight('#F6ECD4', cScale);
    ctx.beginPath();
    ctx.moveTo(-2, topY);
    ctx.lineTo(4.0, topY + 6.5);
    ctx.lineTo(6.6, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coatLit;
    ctx.strokeStyle = coatOut;
    ctx.lineWidth = 1.0;
    for (const flap of [
      [[-8.2, topY - 1.4], [-1.5, topY + 0.8], [-3.8, topY + 5.6], [-9.8, topY + 2.8]],
      [[8.2, topY - 1.0], [3.5, topY + 0.8], [5.6, topY + 5.8], [10.2, topY + 2.3]],
    ]) {
      ctx.beginPath();
      ctx.moveTo(flap[0][0], flap[0][1]);
      ctx.lineTo(flap[1][0], flap[1][1]);
      ctx.lineTo(flap[2][0], flap[2][1]);
      ctx.lineTo(flap[3][0], flap[3][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 6. Real sculpted 3/4 head, friendly face & layered chestnut hair (re-tracing path cleanly!)
  const fcY = topY - 14.0; // ~ -80
  traceHeadPath(ctx, fcY);
  const headGrad = ctx.createRadialGradient(lightLeft ? -2 : 5, fcY - 2, 1, 1, fcY + 1, 13);
  headGrad.addColorStop(0, lightenHex(skinColor, 0.08));
  headGrad.addColorStop(0.7, skinColor);
  headGrad.addColorStop(1, skinShade);
  ctx.fillStyle = headGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Soft cheek/chin contour shadow + beanie brim cast shadow on forehead
  ctx.fillStyle = rgba(skinShade, 0.36);
  ctx.beginPath();
  ctx.ellipse(-2, fcY + 10.6, 10.5, 3.8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(skinShade, 0.30);
  ctx.beginPath();
  ctx.ellipse(0.5, fcY - 6.8, 12.5, 2.8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(rimHex, 0.44);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(2.5, fcY, 9.8, lightLeft ? Math.PI * 0.78 : -Math.PI * 0.28, lightLeft ? Math.PI * 1.28 : Math.PI * 0.24);
  ctx.stroke();
  ctx.restore();

  traceHeadPath(ctx, fcY);
  ctx.strokeStyle = ink(skinColor);
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Ear
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = ink(skinColor);
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.ellipse(-7.6, fcY + 1.6, 2.4, 3.1, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheek blush
  ctx.fillStyle = rgba('#EE7E72', 0.52);
  ctx.beginPath();
  ctx.ellipse(3.4, fcY + 3.6, 2.5, 1.55, 0, 0, Math.PI * 2);
  ctx.ellipse(10.2, fcY + 3.1, 1.45, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive 3/4 eyes (slightly softer spacing & height for friendly storybook face)
  const eyes = [
    { ex: 4.4, ey: fcY + 0.1, rx: 1.8, ry: 2.15 },
    { ex: 9.8, ey: fcY + 0.0, rx: 1.35, ry: 1.95 },
  ];
  for (const e of eyes) {
    if (blinking) {
      ctx.strokeStyle = '#2A201A';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.ex - e.rx, e.ey + 0.4);
      ctx.quadraticCurveTo(e.ex, e.ey + 1.3, e.ex + e.rx, e.ey + 0.3);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(e.ex, e.ey, e.rx, e.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#53321D';
      ctx.beginPath();
      ctx.ellipse(e.ex + 0.25, e.ey + 0.1, e.rx * 0.72, e.ry * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#19181F';
      ctx.beginPath();
      ctx.arc(e.ex + 0.3, e.ey + 0.15, e.rx * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(e.ex + 0.65, e.ey - 0.7, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(e.ex, e.ey - 0.2, e.rx * 1.05, e.ry * 0.96, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  }

  // Gentle brows
  const browTilt = pose === 'fighting' ? -0.35 : 0;
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2.5, fcY - 3.3 + browTilt);
  ctx.quadraticCurveTo(4.4, fcY - 4.3, 6.2, fcY - 3.2 - browTilt);
  ctx.moveTo(8.5, fcY - 3.3 - browTilt);
  ctx.quadraticCurveTo(9.8, fcY - 4.1, 11.1, fcY - 3.2 + browTilt);
  ctx.stroke();

  // Cute delicate 3/4 nose + cheerful smile / determined grin
  ctx.strokeStyle = ink(skinShade, 0.72);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(8.1, fcY + 0.9);
  ctx.quadraticCurveTo(9.4, fcY + 2.3, 8.0, fcY + 2.9);
  ctx.stroke();

  ctx.strokeStyle = mulLight('#8E4638', cScale);
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  if (pose === 'landed') {
    ctx.arc(7.3, fcY + 5.2, 2.7, 0.1, Math.PI - 0.12);
  } else if (pose === 'fighting') {
    ctx.arc(7.5, fcY + 5.2, 2.2, 0.18, Math.PI * 0.85);
  } else {
    ctx.arc(7.3, fcY + 5.1, 2.2, 0.12, Math.PI * 0.88);
  }
  ctx.stroke();

  // 7. Swept chestnut bangs & side-locks
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = ink(hairColor);
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(-9.5, fcY - 3.0);
  ctx.quadraticCurveTo(-4.5, fcY - 12.2, 9.2, fcY - 10.2);
  ctx.quadraticCurveTo(11.8, fcY - 7.4, 10.8, fcY - 4.6);
  ctx.quadraticCurveTo(6.8, fcY - 5.5, 4.0, fcY - 4.4);
  ctx.quadraticCurveTo(0.2, fcY - 6.4, -4.4, fcY - 3.4);
  ctx.quadraticCurveTo(-6.2, fcY + 2.4, -8.3, fcY + 5.0);
  ctx.quadraticCurveTo(-11.2, fcY + 1.0, -9.5, fcY - 3.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = rgba(hairHi, 0.60);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, fcY - 8.0);
  ctx.quadraticCurveTo(2.4, fcY - 8.3, 8.0, fcY - 6.5);
  ctx.stroke();

  // 8. Teal ribbed knit beanie & smooth fluffy cream pom-pom
  const beanieY = fcY - 8.2;
  ctx.fillStyle = beanieColor;
  ctx.strokeStyle = ink(beanieColor);
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-12.2, beanieY + 1.0);
  ctx.bezierCurveTo(-14.0, beanieY - 14.0, 10.0, beanieY - 16.0, 11.4, beanieY - 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = rgba(ribColor, 0.45);
  ctx.lineWidth = 0.95;
  for (const [sx, cx] of [[-5, -7], [0, -1], [5, 5.5]]) {
    ctx.beginPath();
    ctx.moveTo(-1.5, beanieY - 12.2);
    ctx.quadraticCurveTo(cx, beanieY - 6.2, sx, beanieY);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-1, beanieY - 3, 10.2, Math.PI * 1.15, Math.PI * 1.52);
  ctx.stroke();

  ctx.save();
  ctx.translate(-0.5, beanieY + 0.5);
  ctx.rotate(-0.08);
  ctx.fillStyle = brimColor;
  ctx.strokeStyle = ink(brimColor);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(-12.4, -2.8, 24.4, 5.4, 2.7);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = ribColor;
  ctx.lineWidth = 0.95;
  for (const rx of [-8.2, -3.8, 0.6, 5.0, 8.8]) {
    ctx.beginPath();
    ctx.moveTo(rx, -2.3);
    ctx.lineTo(rx, 2.1);
    ctx.stroke();
  }
  ctx.restore();

  // Soft cloudy wool pom-pom with lower shade
  const pomX = -2.2;
  const pomY = beanieY - 13.8;
  const pomG = ctx.createRadialGradient(pomX + (lightLeft ? -1.5 : 1.5), pomY - 1.5, 0.8, pomX, pomY, 5.2);
  pomG.addColorStop(0, lightenHex(pomColor, 0.16));
  pomG.addColorStop(0.65, pomColor);
  pomG.addColorStop(1, shadeHex(pomColor, 0.22));
  ctx.fillStyle = pomG;
  ctx.strokeStyle = ink(pomColor, 0.72);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(pomX, pomY, 5.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 9. Layered two-hand contact: palms behind cork -> rod & reel -> curled fingers & thumbs over cork
  const handPoseU = pose === 'landed' ? { x: 0.4, y: -0.9 } : rodU;
  if (rodRad !== null) {
    drawGripHand(ctx, backHand, rodU, handColor, winter, 'back', true);
  }
  drawSleeveArm(ctx, shoulderFront, frontElbow, frontHand, coatColor, coatShade, hemColor);
  drawGripHand(ctx, frontHand, handPoseU, handColor, winter, rodRad !== null ? 'back' : 'both', false);

  let tipLocal = null;
  if (rodRad !== null) {
    if (typeof drawRodFn === 'function') {
      tipLocal = drawRodFn(ctx, { butt: buttLocal, angleRad: rodRad, u: rodU, stageToLocal });
    } else {
      tipLocal = { x: buttLocal.x + 150 * rodU.x, y: buttLocal.y + 150 * rodU.y };
      ctx.strokeStyle = mulLight('#B98B5A', cScale);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(buttLocal.x, buttLocal.y);
      ctx.lineTo(tipLocal.x, tipLocal.y);
      ctx.stroke();
    }
    drawGripHand(ctx, backHand, rodU, handColor, winter, 'front', true);
    drawGripHand(ctx, frontHand, rodU, handColor, winter, 'front', false);
  }

  const buttStage = localToStage(buttLocal);
  const tipStage = tipLocal ? localToStage(tipLocal) : null;

  ctx.restore();
  ctx.restore();

  return {
    buttStage,
    tipStage,
    rodAngleDeg: resolved.rodAngleDeg,
    angleRad: rodRad !== null ? rodRad + bodyRad : null,
  };
}
