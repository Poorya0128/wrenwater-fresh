// Draws Wren the angler in every §3.13 pose with rod-anchored hands, two-bone arms, and rim light.

import { clamp, twoBoneElbow } from '../core/math-kit.js';
import { mixHex, mulLight, rgba, shadeHex, lightenHex } from '../core/color-kit.js';

const WREN_SCALE = 1.15;

function outlineColor(hex) {
  return rgba(mixHex(hex, '#1A120D', 0.65), 0.78);
}

function clampHandToReach(shoulder, hand, maxReach = 25.5, butt) {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= maxReach) return hand;
  // Move hand along the rod toward the butt until in reach (§3.13 rule 10)
  const bx = butt.x - hand.x;
  const by = butt.y - hand.y;
  const bLen = Math.hypot(bx, by) || 1;
  const ux = bx / bLen;
  const uy = by / bLen;
  for (let step = 1; step <= Math.ceil(bLen); step++) {
    const cand = { x: hand.x + ux * step, y: hand.y + uy * step };
    if (Math.hypot(cand.x - shoulder.x, cand.y - shoulder.y) <= maxReach) {
      return cand;
    }
  }
  return {
    x: shoulder.x + (dx / dist) * maxReach,
    y: shoulder.y + (dy / dist) * maxReach,
  };
}

function drawArm(ctx, shoulder, hand, coatHex, cuffHex, handHex, outlineWidth = 1.25) {
  const elbow = twoBoneElbow(shoulder, hand, 13, 13, true);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer outline
  ctx.strokeStyle = outlineColor(coatHex);
  ctx.lineWidth = 9 + outlineWidth * 2;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();

  // Sleeve
  ctx.strokeStyle = coatHex;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();

  // Cuff near hand
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = hand.x - (dx / len) * 3;
  const cy = hand.y - (dy / len) * 3;
  ctx.strokeStyle = cuffHex;
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(hand.x - (dx / len) * 1.5, hand.y - (dy / len) * 1.5);
  ctx.stroke();

  // Hand / mitten with gentle thumb & ink rim
  ctx.fillStyle = handHex;
  ctx.strokeStyle = outlineColor(handHex);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = lightenHex(handHex, 0.14);
  ctx.beginPath();
  ctx.arc(hand.x - 1, hand.y - 1.2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
  let rodAngleDeg = -52;
  let bodyAngleDeg = 0;
  let kneeBend = 0;
  let breathScale = 1 + 0.012 * Math.sin((Math.PI * 2 * animTime) / 3.2);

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
    rodAngleDeg = lean < 0 ? -72 : lean > 0 ? -50 : -62;
    bodyAngleDeg = lean < 0 ? -7 : lean > 0 ? 5 : 0;
    kneeBend = 3;
    breathScale = 1;
  } else if (pose === 'landed') {
    rodAngleDeg = null;
    bodyAngleDeg = 0;
  } else if (pose === 'sitting') {
    rodAngleDeg = -10;
    bodyAngleDeg = 0;
  } else if (pose === 'bucket') {
    rodAngleDeg = -45;
    bodyAngleDeg = 0;
  }

  return { rodAngleDeg, bodyAngleDeg, kneeBend, breathScale, winter };
}

/**
 * Draws Wren at stage anchor (x, y) and returns rod butt/reel/tip metadata in stage coordinates.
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
  const cScale = 0.55 + 0.45 * (palette?.light ?? 0.8);
  const rimHex = palette?.rim ?? '#FFE1C2';
  const lightLeft = (palette?.celestial?.lightX ?? 480) < x;

  const resolved = resolveWrenPose({ pose, power, lean, animTime, castElapsed, winter });
  const bodyRad = (resolved.bodyAngleDeg * Math.PI) / 180;
  const rodRad = resolved.rodAngleDeg !== null ? (resolved.rodAngleDeg * Math.PI) / 180 : null;

  const coatColor = mulLight(winter ? '#D9544D' : '#F2B33D', cScale);
  const coatShade = mulLight(winter ? '#B23E38' : '#D2922A', cScale);
  const hemColor = mulLight(winter ? '#C24A44' : '#E5A22C', cScale);
  const skinColor = mulLight('#F5D0B5', cScale);
  const handColor = winter ? mulLight('#2F8F8B', cScale) : skinColor;
  const bootColor = mulLight('#3E4C6E', cScale);
  const soleColor = mulLight('#2A3450', cScale);
  const trouserColor = mulLight('#2C3550', cScale);
  const beanieColor = mulLight('#2F8F8B', cScale);
  const brimColor = mulLight('#277A77', cScale);
  const ribColor = mulLight('#1F6764', cScale);
  const pomColor = mulLight('#F6E7C8', cScale);
  const hairColor = mulLight('#6B4426', cScale);

  // Blink every ~3.8 s for 0.12 s
  const blinkCycle = animTime % 3.8;
  const blinking = blinkCycle > 3.68;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(WREN_SCALE, WREN_SCALE);

  // 1. Contact shadow
  if (pose !== 'sitting') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2 & 3. Boots and trousers (or sitting / bucket legs)
  const kb = resolved.kneeBend;
  if (pose === 'sitting') {
    ctx.fillStyle = trouserColor;
    ctx.strokeStyle = outlineColor(trouserColor);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-8, -22, 22, 11, 4);
    ctx.roundRect(8, -20, 10, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(7, 0, 14, 10, 4);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'bucket') {
    ctx.fillStyle = trouserColor;
    ctx.strokeStyle = outlineColor(trouserColor);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-6, -26, 20, 10, 4);
    ctx.roundRect(7, -26, 9, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(5, -10, 14, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = soleColor;
    ctx.fillRect(6, -3, 12, 3);
  } else {
    // Back boot & front boot with sole tread & cuffed pants hem
    ctx.fillStyle = bootColor;
    ctx.strokeStyle = outlineColor(bootColor);
    ctx.lineWidth = 1.3;
    for (const [bx, bw] of [[-13, 12], [2, 13]]) {
      ctx.beginPath();
      ctx.roundRect(bx, -14 + kb * 0.3, bw, 14 - kb * 0.3, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = soleColor;
      ctx.fillRect(bx + 0.5, -3.2, bw - 1, 3.2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(bx + 2, -13 + kb * 0.3, bw - 4, 1.3);
      ctx.fillStyle = bootColor;
    }

    // Trousers + cuffed hems
    ctx.fillStyle = trouserColor;
    ctx.strokeStyle = outlineColor(trouserColor);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-12, -32 + kb, 24, 19 - kb * 0.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lightenHex(trouserColor, 0.14);
    ctx.fillRect(-12, -15.5, 10, 3);
    ctx.fillRect(2, -15.5, 10, 3);
    ctx.strokeStyle = shadeHex(trouserColor, 0.38);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -25 + kb);
    ctx.lineTo(0, -13);
    ctx.stroke();
  }

  // Rotate upper body around feet/seat origin
  ctx.save();
  ctx.rotate(bodyRad);
  const sy = pose === 'bucket' ? -14 : pose === 'sitting' ? -10 : 0;
  ctx.translate(0, sy + kb * 0.5);

  const shoulderBack = { x: -8, y: -70 * resolved.breathScale };
  const shoulderFront = { x: 10, y: -70 * resolved.breathScale };
  const buttLocal = pose === 'sitting' ? { x: 4, y: -24 } : { x: 4, y: -44 };

  let backHand = { x: -16, y: -98 };
  let frontHand = { x: 18, y: -98 };
  let rodU = { x: Math.cos(-0.9), y: Math.sin(-0.9) };

  if (rodRad !== null) {
    rodU = { x: Math.cos(rodRad), y: Math.sin(rodRad) };
    backHand = clampHandToReach(
      shoulderBack,
      { x: buttLocal.x + 10 * rodU.x, y: buttLocal.y + 10 * rodU.y },
      25.5,
      buttLocal,
    );
    frontHand = clampHandToReach(
      shoulderFront,
      { x: buttLocal.x + 30 * rodU.x, y: buttLocal.y + 30 * rodU.y },
      25.5,
      buttLocal,
    );
  }

  // Back arm drawn BEFORE body
  drawArm(ctx, shoulderBack, backHand, coatColor, hemColor, handColor);

  // 4. Raincoat / winter parka with draped hood behind collar, gradient shading & toggles
  const topH = -74 * resolved.breathScale;
  // Folded rain hood resting behind back shoulder
  ctx.fillStyle = hemColor;
  ctx.strokeStyle = outlineColor(hemColor);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-11, topH + 3, 9, 5.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const coatGrad = ctx.createLinearGradient(0, topH, 0, -28);
  coatGrad.addColorStop(0, lightenHex(coatColor, 0.14));
  coatGrad.addColorStop(0.55, coatColor);
  coatGrad.addColorStop(1, coatShade);

  ctx.beginPath();
  ctx.moveTo(-15, topH);
  ctx.quadraticCurveTo(0, topH - 2, 15, topH);
  ctx.quadraticCurveTo(20, -52, 21, -30);
  ctx.quadraticCurveTo(0, -27, -21, -30);
  ctx.quadraticCurveTo(-20, -52, -15, topH);
  ctx.closePath();
  ctx.fillStyle = coatGrad;
  ctx.fill();

  // Coat shade away from key light + winter fur hem or rain hem band
  ctx.save();
  ctx.clip();
  ctx.fillStyle = rgba(coatShade, 0.48);
  if (lightLeft) {
    ctx.fillRect(3, topH - 4, 24, 52);
  } else {
    ctx.fillRect(-25, topH - 4, 22, 52);
  }
  ctx.fillStyle = winter ? mulLight('#F6E7C8', cScale) : hemColor;
  ctx.fillRect(-24, -34, 48, 5);
  ctx.restore();

  // Coat outline & light rim
  ctx.strokeStyle = outlineColor(coatColor);
  ctx.lineWidth = 1.35;
  ctx.stroke();

  ctx.strokeStyle = rgba(rimHex, 0.58);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (lightLeft) {
    ctx.moveTo(-15, topH);
    ctx.quadraticCurveTo(-20, -52, -21, -30);
  } else {
    ctx.moveTo(15, topH);
    ctx.quadraticCurveTo(20, -52, 21, -30);
  }
  ctx.stroke();

  // Placket crease, wooden toggles & pocket flap
  ctx.strokeStyle = rgba(coatShade, 0.75);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1, topH + 6);
  ctx.lineTo(1, -33);
  ctx.stroke();
  ctx.fillStyle = mulLight('#7A4A16', cScale);
  for (const ty of [-66, -56, -46]) {
    ctx.beginPath();
    ctx.roundRect(-2, ty, 6, 2.8, 1.2);
    ctx.fill();
  }
  ctx.strokeStyle = mulLight('#9E6B14', cScale);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(6, -50, 9, 8.5, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -48);
  ctx.lineTo(15, -48);
  ctx.stroke();

  // 5. Collar (or winter mustard scarf)
  if (winter) {
    const scarfCol = mulLight('#F2B33D', cScale);
    const tailSway = Math.sin(animTime * 2.1) * 2.5;
    ctx.fillStyle = scarfCol;
    ctx.strokeStyle = outlineColor(scarfCol);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-12, -77, 25, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -71);
    ctx.quadraticCurveTo(8 + tailSway * 0.5, -64, 7 + tailSway, -58);
    ctx.lineTo(13 + tailSway, -58);
    ctx.quadraticCurveTo(13 + tailSway * 0.5, -65, 10, -71);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = hemColor;
    ctx.beginPath();
    ctx.arc(0, topH, 11, 0, Math.PI);
    ctx.fill();
  }

  // 6. Head & face
  const headY = -88;
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = outlineColor(skinColor);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(2, headY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rim on sunward side of head
  ctx.strokeStyle = rgba(rimHex, 0.5);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(2, headY, 17.4, lightLeft ? Math.PI * 0.65 : -Math.PI * 0.35, lightLeft ? Math.PI * 1.35 : Math.PI * 0.35);
  ctx.stroke();

  // Ear, cheek, nose, detailed iris eye, brow, smile, and sculpted bangs
  ctx.fillStyle = mulLight('#EBBE9F', cScale);
  ctx.strokeStyle = outlineColor('#EBBE9F');
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(-12, -87, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = rgba('#F28B7E', 0.68);
  ctx.beginPath();
  ctx.ellipse(9.5, -83, 4.4, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = outlineColor(skinColor);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(15.6, -86, 1.8, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  if (blinking) {
    ctx.strokeStyle = '#2B2B35';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6.5, -90);
    ctx.quadraticCurveTo(9.2, -89, 11.8, -90);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.ellipse(9.2, -90, 2.8, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4E311E';
    ctx.beginPath();
    ctx.ellipse(9.5, -90, 2.1, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B1A22';
    ctx.beginPath();
    ctx.arc(9.7, -90, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(10.3, -91.2, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrow & warm smile
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const browLift = pose === 'fighting' ? -1.2 : 0;
  ctx.arc(9, -93.2 + browLift, 3.2, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  ctx.strokeStyle = mulLight('#8A4A3A', cScale);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  if (pose === 'landed') {
    ctx.arc(11.5, -82.5, 3, 0.08, Math.PI - 0.08);
  } else {
    ctx.arc(11.5, -82.2, 2.6, 0.12, Math.PI * 0.88);
  }
  ctx.stroke();

  // 7. Layered chestnut hair bangs & temple curls peeking under beanie
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outlineColor(hairColor);
  ctx.lineWidth = 0.9;
  for (const [hx, hy, hr] of [[-13, -94, 3.8], [-11, -98, 3.6], [6, -98, 3.5], [11.5, -96.5, 3.2]]) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 8. Teal beanie & pom-pom
  ctx.fillStyle = beanieColor;
  ctx.strokeStyle = outlineColor(beanieColor);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(1, -99, 19, 13, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(1, -99, 16, 10, 0, Math.PI * 1.1, Math.PI * 1.48);
  ctx.stroke();

  // Brim
  ctx.fillStyle = brimColor;
  ctx.strokeStyle = outlineColor(brimColor);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-18, -101, 38, 6, 3);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = ribColor;
  ctx.lineWidth = 1.1;
  for (const rx of [-11, -4, 3, 10, 15]) {
    ctx.beginPath();
    ctx.moveTo(rx, -100.5);
    ctx.lineTo(rx, -95.5);
    ctx.stroke();
  }

  // Pom-pom + 6 fuzz circles
  ctx.fillStyle = pomColor;
  ctx.strokeStyle = outlineColor(pomColor);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-2, -114, 6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(-2 + Math.cos(a) * 5.2, -114 + Math.sin(a) * 5.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Rod & reel drawn before front arm
  if (rodRad !== null) {
    if (typeof drawRodFn === 'function') {
      drawRodFn(ctx, { butt: buttLocal, angleRad: rodRad, u: rodU });
    } else {
      // Idle default rod silhouette before Step 1.10 attaches line-rig.js
      const tipX = buttLocal.x + 150 * rodU.x;
      const tipY = buttLocal.y + 150 * rodU.y;
      ctx.strokeStyle = mulLight('#B98B5A', cScale);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(buttLocal.x, buttLocal.y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      const reelX = buttLocal.x + 16 * rodU.x - 6 * rodU.y;
      const reelY = buttLocal.y + 16 * rodU.y + 6 * rodU.x;
      ctx.fillStyle = mulLight('#9AA3AE', cScale);
      ctx.beginPath();
      ctx.arc(reelX, reelY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10. Front arm AFTER rod
  drawArm(ctx, shoulderFront, frontHand, coatColor, hemColor, handColor);

  // Compute stage-space butt & reel anchor scaled cleanly by WREN_SCALE
  const cosB = Math.cos(bodyRad);
  const sinB = Math.sin(bodyRad);
  const ly = buttLocal.y + sy + kb * 0.5;
  const buttStage = {
    x: x + (buttLocal.x * cosB - ly * sinB) * WREN_SCALE,
    y: y + (buttLocal.x * sinB + ly * cosB) * WREN_SCALE,
  };

  ctx.restore(); // body rotation
  ctx.restore(); // origin

  return {
    buttStage,
    rodAngleDeg: resolved.rodAngleDeg,
    angleRad: rodRad !== null ? rodRad + bodyRad : null,
  };
}
