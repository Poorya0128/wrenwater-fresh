// Draws Biscuit the ginger cat on the dock or in her winter basket (§3.13).

import { mixHex, mulLight, rgba, lightenHex } from '../core/color-kit.js';

const BISCUIT_SCALE = 1.18;

function outlineColor(hex) {
  return rgba(mixHex(hex, '#1A120D', 0.65), 0.78);
}

/**
 * Draws Biscuit sitting at stage anchor (x, y) with tabby stripes, amber iris eyes, whiskers, tail sway, and winter scarf.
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
  const gingerLit = lightenHex(ginger, 0.14);
  const tailBase = mulLight('#DE8B3A', cScale);
  const cream = mulLight('#F7E2BC', cScale);
  const stripeCol = mulLight('#B86421', cScale);
  const earInner = mulLight('#F29B8B', cScale);
  const scarfCol = mulLight('#D9544D', cScale);

  const hopY = hopProgress > 0 ? -Math.sin(Math.PI * hopProgress) * 10 : 0;
  const blink = animTime % 5.4 > 5.26;
  const earLift = alertTimer > 0 ? -2 : 0;
  const eyeScale = alertTimer > 0 ? 1.25 : 1.0;

  ctx.save();
  ctx.translate(x, y + hopY);
  ctx.scale(BISCUIT_SCALE, BISCUIT_SCALE);

  // Shadow (stays grounded when hopping)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 1 - hopY, 15, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Winter woven wicker basket at Frostlight
  if (winter) {
    ctx.fillStyle = mulLight('#B08A52', cScale);
    ctx.strokeStyle = outlineColor('#6D5229');
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(-19, -15, 38, 16, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = rgba(mulLight('#7A5B32', cScale), 0.7);
    ctx.lineWidth = 1;
    for (let bx = -13; bx <= 13; bx += 6.5) {
      ctx.beginPath();
      ctx.moveTo(bx, -14);
      ctx.lineTo(bx, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(18, -8);
    ctx.stroke();
  }

  // 2. Swaying ringed tabby tail
  ctx.save();
  ctx.translate(-10, -4);
  ctx.rotate(0.25 * Math.sin(1.6 * animTime));
  ctx.lineCap = 'round';
  ctx.strokeStyle = outlineColor(tailBase);
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-13, -10, -6, -24);
  ctx.stroke();

  ctx.strokeStyle = tailBase;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Tail rings
  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 2;
  for (const [tx0, ty0, tx1, ty1] of [[-5, -6, -8, -8], [-8, -12, -10, -14], [-8, -18, -6, -20]]) {
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(tx1, ty1);
    ctx.stroke();
  }

  ctx.strokeStyle = cream;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-7.5, -19);
  ctx.lineTo(-6, -24);
  ctx.stroke();
  ctx.restore();

  // 3. Body & tufted cream chest ruff
  const bodyGrad = ctx.createLinearGradient(-10, -24, 10, 0);
  bodyGrad.addColorStop(0, gingerLit);
  bodyGrad.addColorStop(1, ginger);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outlineColor(ginger);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(-2, -12, 12.5, 12.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(3.5, -9, 6.4, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  for (const sx of [-9.5, -6, -2.5]) {
    ctx.beginPath();
    ctx.moveTo(sx, -19);
    ctx.quadraticCurveTo(sx - 2, -13, sx + 1, -8);
    ctx.stroke();
  }

  // 4. Front legs & paws
  for (const lx of [1.5, 7]) {
    ctx.fillStyle = ginger;
    ctx.strokeStyle = outlineColor(ginger);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(lx, -8, 4.4, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(lx + 2.6, -0.8, 2.8, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winter red scarf with knot end
  if (winter) {
    ctx.fillStyle = scarfCol;
    ctx.strokeStyle = outlineColor(scarfCol);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-3, -20.5, 15, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(7, -17, 4.5, 8, 2);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Head with cheek tufts, ears, forehead tabby M, muzzle, amber iris eyes, whiskers
  ctx.fillStyle = gingerLit;
  ctx.strokeStyle = outlineColor(ginger);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(6, -27, 9.6, 8.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Forehead tabby M stripes
  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(4, -34.5);
  ctx.lineTo(5, -31.5);
  ctx.moveTo(6.5, -35);
  ctx.lineTo(6.8, -31.5);
  ctx.moveTo(9, -34.2);
  ctx.lineTo(8.5, -31.5);
  ctx.stroke();

  // Ears
  for (const pts of [
    [[0, -33], [2.5, -42.5 + earLift], [7, -34]],
    [[7, -34], [12.5, -41.5 + earLift], [13.5, -31]],
  ]) {
    ctx.fillStyle = ginger;
    ctx.strokeStyle = outlineColor(ginger);
    ctx.lineWidth = 1.2;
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
    ctx.lineTo(pts[1][0], pts[1][1] + 2.6);
    ctx.lineTo(pts[2][0] * 0.7 + pts[0][0] * 0.3, pts[2][1] * 0.8 + pts[1][1] * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  // Muzzle, cute pink nose & cat smile
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(10, -24, 4.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E0475B';
  ctx.beginPath();
  ctx.moveTo(11.8, -25.8);
  ctx.lineTo(14.6, -25.8);
  ctx.lineTo(13.2, -23.8);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#6A3820';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(11.2, -23, 1.4, 0, Math.PI * 0.9);
  ctx.stroke();

  // Expressive amber iris eyes (+ night glint)
  for (const ex of [5.5, 10.6]) {
    if (blink) {
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ex - 1.5, -28);
      ctx.lineTo(ex + 1.5, -28);
      ctx.stroke();
    } else {
      ctx.fillStyle = mulLight('#E8A63C', cScale);
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(ex, -28, 1.8 * eyeScale, 2.3 * eyeScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1D1820';
      ctx.beginPath();
      ctx.ellipse(ex + 0.1, -28, 0.85 * eyeScale, 1.8 * eyeScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette?.isNight ? rgba('#E8FF8A', 0.7) : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.5, -28.9, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Whiskers
  ctx.strokeStyle = rgba('#FFF6E3', 0.78);
  ctx.lineWidth = 1;
  for (const wy of [-26, -24, -22]) {
    ctx.beginPath();
    ctx.moveTo(12, -24);
    ctx.lineTo(20.5, wy);
    ctx.stroke();
  }

  ctx.restore();
}
