// Draws Biscuit the ginger cat on the dock or in her winter basket (§3.13).

import { mixHex, mulLight, rgba } from '../core/color-kit.js';

function outlineColor(hex) {
  return rgba(mixHex(hex, '#000000', 0.45), 0.6);
}

/**
 * Draws Biscuit sitting at stage anchor (x, y) with tail sway, blinks, ear perks, and hops.
 */
export function drawBiscuit(ctx, {
  x = 196,
  y = 268,
  palette,
  animTime = 0,
  alertTimer = 0,
  hopProgress = 0,
  winter = false,
}) {
  const cScale = 0.55 + 0.45 * (palette?.light ?? 0.8);
  const ginger = mulLight('#E89B4C', cScale);
  const tailBase = mulLight('#E08E3E', cScale);
  const cream = mulLight('#F7DDB5', cScale);
  const stripeCol = mulLight('#C9772F', cScale);
  const earInner = mulLight('#F29B8B', cScale);
  const scarfCol = mulLight('#D9544D', cScale);

  const hopY = hopProgress > 0 ? -Math.sin(Math.PI * hopProgress) * 10 : 0;
  const blink = animTime % 5.4 > 5.26;
  const earLift = alertTimer > 0 ? -2 : 0;
  const eyeScale = alertTimer > 0 ? 1.3 : 1.0;

  ctx.save();
  ctx.translate(x, y + hopY);

  // Shadow (stays grounded when hopping)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 1 - hopY, 14, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Winter woven basket at Frostlight
  if (winter) {
    ctx.fillStyle = mulLight('#B08A52', cScale);
    ctx.strokeStyle = outlineColor('#8A6A3A');
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 15, 6);
    ctx.fill();
    ctx.stroke();
  }

  // 2. Swaying tail
  ctx.save();
  ctx.translate(-10, -4);
  ctx.rotate(0.25 * Math.sin(1.6 * animTime));
  ctx.lineCap = 'round';
  ctx.strokeStyle = outlineColor(tailBase);
  ctx.lineWidth = 7.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-12, -10, -6, -24);
  ctx.stroke();

  ctx.strokeStyle = tailBase;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = cream;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-7.5, -18);
  ctx.lineTo(-6, -24);
  ctx.stroke();
  ctx.restore();

  // 3. Body & belly
  ctx.fillStyle = ginger;
  ctx.strokeStyle = outlineColor(ginger);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(-2, -12, 12, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(3, -9, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const sx of [-9, -6, -3]) {
    ctx.beginPath();
    ctx.moveTo(sx, -18);
    ctx.quadraticCurveTo(sx - 2, -13, sx + 1, -9);
    ctx.stroke();
  }

  // 4. Front legs & paws
  for (const lx of [2, 7]) {
    ctx.fillStyle = ginger;
    ctx.strokeStyle = outlineColor(ginger);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, -8, 4, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(lx + 2.5, -0.8, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winter red scarf
  if (winter) {
    ctx.fillStyle = scarfCol;
    ctx.strokeStyle = outlineColor(scarfCol);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-2, -20, 14, 5, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Head, ears, muzzle, eyes, whiskers
  ctx.fillStyle = ginger;
  ctx.strokeStyle = outlineColor(ginger);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(6, -27, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  for (const pts of [
    [[0, -33], [2.5, -42 + earLift], [7, -34]],
    [[7, -34], [12, -41 + earLift], [13, -31]],
  ]) {
    ctx.fillStyle = ginger;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earInner;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * 0.7 + pts[2][0] * 0.3, pts[0][1] * 0.8 + pts[1][1] * 0.2);
    ctx.lineTo(pts[1][0], pts[1][1] + 2.5);
    ctx.lineTo(pts[2][0] * 0.7 + pts[0][0] * 0.3, pts[2][1] * 0.8 + pts[1][1] * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  // Muzzle & nose
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(10, -24, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E0475B';
  ctx.beginPath();
  ctx.moveTo(12, -26);
  ctx.lineTo(14.5, -26);
  ctx.lineTo(13.2, -24);
  ctx.closePath();
  ctx.fill();

  // Eyes (+ night glint)
  for (const ex of [5.5, 10.5]) {
    ctx.fillStyle = '#2B2B35';
    ctx.beginPath();
    ctx.ellipse(ex, -28, 1.6 * eyeScale, blink ? 0.35 : 2.2 * eyeScale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!blink) {
      ctx.fillStyle = palette?.isNight ? rgba('#E8FF8A', 0.6) : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.4, -28.7, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Whiskers
  ctx.strokeStyle = rgba('#FFF4DC', 0.7);
  ctx.lineWidth = 1;
  for (const wy of [-26, -24, -22]) {
    ctx.beginPath();
    ctx.moveTo(12, -24);
    ctx.lineTo(20, wy);
    ctx.stroke();
  }

  ctx.restore();
}
