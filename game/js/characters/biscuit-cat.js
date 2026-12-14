// Draws Biscuit the ginger tabby cat matching Wren's storybook proportion, fur markings, and expression (§3.13).

import { mixHex, mulLight, rgba, lightenHex, shadeHex } from '../core/color-kit.js';

const BISCUIT_SCALE = 1.15;

function ink(hex, alpha = 0.82) {
  return rgba(mixHex(hex, '#1A110C', 0.68), alpha);
}

/**
 * Draws Biscuit sitting at stage anchor (x, y) with sculpted haunch, tabby stripes, amber eyes, whiskers, and tail sway.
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
  const cScale = 0.56 + 0.44 * (palette?.light ?? 0.8);
  const rimHex = palette?.rim ?? '#FFE1C2';
  const lightLeft = (palette?.celestial?.lightX ?? 480) < x;
  const shDir = lightLeft ? 1 : -1;
  const ginger = mulLight('#E89643', cScale);
  const gingerLit = lightenHex(ginger, 0.16);
  const gingerShade = shadeHex(ginger, 0.24);
  const cream = mulLight('#FAECD0', cScale);
  const stripeCol = mulLight('#AE581B', cScale);
  const earInner = mulLight('#F49D8D', cScale);
  const scarfCol = mulLight('#D94B43', cScale);
  const out = ink(ginger);

  const hopY = hopProgress > 0 ? -Math.sin(Math.PI * hopProgress) * 10 : 0;
  const blink = animTime % 5.4 > 5.26;
  const earLift = alertTimer > 0 ? -2.2 : 0;
  const eyeScale = alertTimer > 0 ? 1.22 : 1.0;

  ctx.save();
  ctx.translate(x, y + hopY);
  ctx.scale(BISCUIT_SCALE, BISCUIT_SCALE);

  // 1. Directional cast shadow + tight contact AO
  ctx.fillStyle = winter ? 'rgba(20, 38, 66, 0.30)' : 'rgba(24, 14, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(shDir * 4.2, 1.1 - hopY, 17, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 8, 6, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 0.6 - hopY, 12.5, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional Frostlight woven wicker basket
  if (winter) {
    const basket = mulLight('#B28B50', cScale);
    ctx.fillStyle = basket;
    ctx.strokeStyle = ink('#5B4320');
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-19, -14, 38, 15, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = rgba(mulLight('#75572F', cScale), 0.72);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let bx = -13; bx <= 13; bx += 6.5) {
      ctx.moveTo(bx, -13);
      ctx.lineTo(bx, 0);
    }
    ctx.moveTo(-18, -7);
    ctx.lineTo(18, -7);
    ctx.stroke();
  }

  // 2. Swaying ringed tabby tail with cream tip
  ctx.save();
  ctx.translate(-9, -4);
  ctx.rotate(0.24 * Math.sin(1.6 * animTime));
  ctx.lineCap = 'round';
  ctx.strokeStyle = out;
  ctx.lineWidth = 7.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-14, -9, -7, -23);
  ctx.stroke();

  ctx.strokeStyle = ginger;
  ctx.lineWidth = 4.9;
  ctx.stroke();

  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 1.9;
  for (const [x0, y0, x1, y1] of [[-4.5, -5.5, -8.5, -7.5], [-8.2, -11, -10.8, -13.2], [-8.8, -16.8, -6.2, -19]]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.strokeStyle = cream;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-7.8, -18.5);
  ctx.lineTo(-7, -23);
  ctx.stroke();
  ctx.restore();

  // 3. Sculpted seated feline torso & folded haunch curve
  const bodyGrad = ctx.createLinearGradient(-10, -25, 11, 0);
  bodyGrad.addColorStop(0, gingerLit);
  bodyGrad.addColorStop(0.6, ginger);
  bodyGrad.addColorStop(1, gingerShade);

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = out;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-11.5, -2);
  ctx.bezierCurveTo(-15.0, -10, -11.5, -22.5, -1.5, -23.5);
  ctx.bezierCurveTo(6.5, -24.0, 10.5, -17.5, 10.5, -9.5);
  ctx.quadraticCurveTo(10.8, -1, 5.5, 0);
  ctx.lineTo(-8.5, 0);
  ctx.quadraticCurveTo(-11.5, 0, -11.5, -2);
  ctx.closePath();
  ctx.fill();

  // Back/haunch tiger stripes, soft cream chest ruff & chin ambient occlusion
  ctx.save();
  ctx.clip();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(5.8, -12, 6.2, 8.8, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Soft chin shadow cast onto upper chest ruff
  ctx.fillStyle = rgba(gingerShade, 0.36);
  ctx.beginPath();
  ctx.ellipse(5.4, -20.5, 6.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  for (const [sx, sy, ex, ey] of [[-11, -17, -6, -13], [-12.5, -12, -6.5, -8.5], [-10, -7, -4.5, -4.5]]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) * 0.5 - 1, (sy + ey) * 0.5, ex, ey);
    ctx.stroke();
  }
  ctx.restore();
  ctx.stroke();

  // Curved folded haunch crease & sunlit back rim
  ctx.strokeStyle = rgba(stripeCol, 0.55);
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(-5.2, -7.2, 6.5, -Math.PI * 0.65, Math.PI * 0.12);
  ctx.stroke();

  ctx.strokeStyle = rgba(rimHex, 0.42);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, -22);
  ctx.quadraticCurveTo(10, -17, 10.2, -10);
  ctx.stroke();

  // 4. Neat seated front legs & delicate cream paws with tiny toe ticks
  for (const [lx, w] of [[0.5, 4.2], [5.8, 4.1]]) {
    ctx.fillStyle = ginger;
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(lx, -10.5, w, 10.5, 2.1);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(lx + w * 0.56, -1.0, 2.9, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = ink(ginger, 0.55);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(lx + w * 0.6, -1.6);
    ctx.lineTo(lx + w * 0.65, -0.2);
    ctx.stroke();
  }

  // Winter red scarf with knot end
  if (winter) {
    ctx.fillStyle = scarfCol;
    ctx.strokeStyle = ink(scarfCol);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(-2.5, -21, 14, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(7, -17.5, 4.2, 7.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Volumetric shaded head with feline ears blended cleanly into the skull contour
  const catHeadG = ctx.createRadialGradient(lightLeft ? 1 : 9, -31, 2, 5, -27, 13);
  catHeadG.addColorStop(0, gingerLit);
  catHeadG.addColorStop(0.68, ginger);
  catHeadG.addColorStop(1, gingerShade);
  ctx.fillStyle = catHeadG;
  ctx.strokeStyle = out;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-3.5, -29);
  ctx.lineTo(-1.8, -32.5);
  ctx.lineTo(1.2, -42.2 + earLift);
  ctx.lineTo(5.6, -34.2);
  ctx.lineTo(7.4, -34.2);
  ctx.lineTo(11.6, -41.2 + earLift);
  ctx.lineTo(13.2, -31.2);
  ctx.quadraticCurveTo(14.6, -27.2, 13.2, -22.5);
  ctx.quadraticCurveTo(9.2, -18.8, 3.2, -19.2);
  ctx.quadraticCurveTo(-2.5, -20.0, -4.4, -24.2);
  ctx.quadraticCurveTo(-3.2, -25.8, -3.5, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner peach ear triangles
  for (const pts of [
    [[-0.8, -32.8], [1.3, -40.0 + earLift], [4.6, -33.6]],
    [[7.4, -33.6], [11.3, -39.2 + earLift], [12.3, -31.6]],
  ]) {
    ctx.fillStyle = earInner;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
  }

  // Forehead tabby M stripes & cheek stripes
  ctx.strokeStyle = stripeCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(3.8, -34.2);
  ctx.lineTo(4.6, -31.4);
  ctx.moveTo(6.2, -34.6);
  ctx.lineTo(6.5, -31.2);
  ctx.moveTo(8.6, -34.0);
  ctx.lineTo(8.2, -31.3);
  ctx.moveTo(-1.2, -26.5);
  ctx.lineTo(1.6, -25.8);
  ctx.moveTo(-1.8, -24.4);
  ctx.lineTo(1.2, -24.1);
  ctx.stroke();

  // Soft cream muzzle + pink nose + curved cat smile
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(9.8, -23.6, 4.4, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E0475B';
  ctx.beginPath();
  ctx.moveTo(9.4, -25.4);
  ctx.lineTo(12.2, -25.4);
  ctx.lineTo(10.8, -23.6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#6A3820';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.arc(9.4, -22.8, 1.3, 0, Math.PI * 0.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12.0, -22.8, 1.3, 0.08 * Math.PI, Math.PI);
  ctx.stroke();

  // Expressive amber iris eyes (+ night glint)
  for (const [ex, ew] of [[5.2, 1.75], [10.6, 1.55]]) {
    if (blink) {
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(ex - ew, -27.8);
      ctx.lineTo(ex + ew, -27.8);
      ctx.stroke();
    } else {
      ctx.fillStyle = mulLight('#E8A63C', cScale);
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(ex, -27.8, ew * eyeScale, 2.2 * eyeScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1D1820';
      ctx.beginPath();
      ctx.ellipse(ex + 0.15, -27.8, ew * 0.46 * eyeScale, 1.7 * eyeScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette?.isNight ? rgba('#E8FF8A', 0.75) : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.35, -28.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Delicate whiskers on both cheeks
  ctx.strokeStyle = rgba('#FFF6E3', 0.62);
  ctx.lineWidth = 0.75;
  for (const [wx0, wy0, wx1, wy1] of [
    [11.4, -24.2, 18.0, -25.4],
    [11.6, -23.4, 18.5, -23.5],
    [11.2, -22.6, 17.6, -21.7],
    [5.8, -23.8, -0.4, -25.0],
    [5.6, -23.0, -0.6, -23.1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(wx0, wy0);
    ctx.lineTo(wx1, wy1);
    ctx.stroke();
  }

  ctx.restore();
}
