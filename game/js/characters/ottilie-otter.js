// Draws Ottilie Brambleby the otter behind The Bent Hook counter (§3.13).

import { mixHex, rgba } from '../core/color-kit.js';

function outline(hex) {
  return rgba(mixHex(hex, '#000000', 0.5), 0.65);
}

/**
 * Draws Ottilie at counter anchor (x = 250, y = 560) with blinking, polishing motion, and purchase nod.
 */
export function drawOttilie(ctx, { x = 250, y = 560, animTime = 0, nodProgress = 0 } = {}) {
  const nodRad = nodProgress > 0 ? Math.sin(Math.PI * nodProgress) * ((6 * Math.PI) / 180) : 0;
  const bobY = Math.sin(animTime * 1.4) * 1.5;
  const blink = animTime % 4.6 > 4.46;
  const polishOffset = Math.sin((animTime * Math.PI * 2) / 1.2) * 4;
  const whiskerTwitch = Math.sin(animTime * 2.1) * 0.04;

  ctx.save();
  ctx.translate(x, y);

  // 1. Torso & knitted sage cardigan (#68976B -> #4C7550)
  const cardGrad = ctx.createLinearGradient(0, -138, 0, 0);
  cardGrad.addColorStop(0, '#6B9A6E');
  cardGrad.addColorStop(1, '#4C7550');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = outline('#324E35');
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-95, 0);
  ctx.quadraticCurveTo(-92, -108, -70, -120);
  ctx.quadraticCurveTo(0, -138, 70, -120);
  ctx.quadraticCurveTo(92, -108, 95, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cardigan knit ribbing lines & soft shoulder rim light from overhead lantern
  ctx.strokeStyle = rgba('#FFE2A8', 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-68, -119);
  ctx.quadraticCurveTo(0, -136, 68, -119);
  ctx.stroke();

  // Cardigan side shading
  ctx.fillStyle = '#4C7550';
  ctx.beginPath();
  ctx.moveTo(-95, 0);
  ctx.quadraticCurveTo(-92, -108, -70, -120);
  ctx.quadraticCurveTo(-60, -60, -68, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(95, 0);
  ctx.quadraticCurveTo(92, -108, 70, -120);
  ctx.quadraticCurveTo(60, -60, 68, 0);
  ctx.closePath();
  ctx.fill();

  // Apron bib (#E9DCC0) with chin/shoulder shadow drape & subtle fabric folds
  const apronGrad = ctx.createLinearGradient(0, -110, 0, 0);
  apronGrad.addColorStop(0, '#EFE4CA');
  apronGrad.addColorStop(0.25, '#E9DCC0');
  apronGrad.addColorStop(1, '#D6C49E');
  ctx.fillStyle = apronGrad;
  ctx.strokeStyle = outline('#C9B996');
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-40, -110, 80, 110, 8);
  ctx.fill();
  ctx.stroke();

  // Subtle fabric drape fold & pocket shadow
  ctx.strokeStyle = rgba('#A89572', 0.34);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-26, -100);
  ctx.quadraticCurveTo(-28, -50, -24, -4);
  ctx.moveTo(28, -100);
  ctx.quadraticCurveTo(30, -50, 26, -4);
  ctx.stroke();

  // Cardigan buttons at x -8 (y -100, -76, -52, -28)
  ctx.fillStyle = '#E9DCC0';
  ctx.strokeStyle = outline('#A89572');
  ctx.lineWidth = 1;
  for (const by of [-100, -76, -52, -28]) {
    ctx.beginPath();
    ctx.arc(-8, by, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Embroidered fish outline (#C9A04A) & pocket with shadow + two lures
  ctx.strokeStyle = '#C9A04A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.quadraticCurveTo(4, -90, 22, -78);
  ctx.quadraticCurveTo(4, -66, -16, -78);
  ctx.lineTo(-24, -84);
  ctx.lineTo(-24, -72);
  ctx.closePath();
  ctx.stroke();

  // Apron pocket & two small lures sticking out
  ctx.fillStyle = 'rgba(72, 48, 28, 0.20)';
  ctx.beginPath();
  ctx.roundRect(7, -40, 26, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#D9C8A6';
  ctx.strokeStyle = rgba('#9B8662', 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(6, -42, 26, 26, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D9544D';
  ctx.beginPath();
  ctx.roundRect(12, -52, 5, 14, 2);
  ctx.fill();
  ctx.fillStyle = '#D8DEE8';
  ctx.beginPath();
  ctx.ellipse(22, -46, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Chest fur + soft chin shadow cast downward from overhead lantern
  ctx.fillStyle = '#C9A27E';
  ctx.beginPath();
  ctx.ellipse(0, -122, 40, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(58, 34, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -124, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head group (bob + nod)
  ctx.save();
  ctx.translate(0, bobY);
  ctx.rotate(nodRad);

  // 4. Ears
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#6A452C';
    ctx.strokeStyle = outline('#4F3220');
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sx * 50, -214, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4F3220';
    ctx.beginPath();
    ctx.arc(sx * 50, -214, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Pencil behind right ear (viewer's right, +50)
  ctx.save();
  ctx.translate(48, -210);
  ctx.rotate(0.45);
  ctx.fillStyle = '#E0A030';
  ctx.fillRect(-3, -18, 5, 32);
  ctx.fillStyle = '#F29B8B';
  ctx.fillRect(-3, -22, 5, 4);
  ctx.restore();

  // 3. Head with warm chestnut fur gradient, golden temple halo & fluffy cheek tufts
  const headGrad = ctx.createRadialGradient(-10, -196, 8, 0, -178, 70);
  headGrad.addColorStop(0, '#966846');
  headGrad.addColorStop(0.65, '#7A5236');
  headGrad.addColorStop(1, '#583823');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline('#3B2416');
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -178, 63, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cheek fur tufts
  ctx.fillStyle = '#8F6444';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 36, -159, 27, 20, sx * -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm cream muzzle with subtle whisker dimples
  const muzGrad = ctx.createRadialGradient(0, -162, 4, 0, -158, 36);
  muzGrad.addColorStop(0, '#DFBE9B');
  muzGrad.addColorStop(1, '#C59A74');
  ctx.fillStyle = muzGrad;
  ctx.strokeStyle = rgba('#4F3220', 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -157, 35, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Nose + highlight
  ctx.fillStyle = '#2E1C14';
  ctx.beginPath();
  ctx.moveTo(-11, -175);
  ctx.quadraticCurveTo(0, -179, 11, -175);
  ctx.quadraticCurveTo(8, -163, 0, -163);
  ctx.quadraticCurveTo(-8, -163, -11, -175);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-4, -173, 3, 1.5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // W-mouth
  ctx.strokeStyle = '#2E1C14';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -152);
  ctx.quadraticCurveTo(-5, -147, 0, -152);
  ctx.quadraticCurveTo(5, -147, 10, -152);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = 'rgba(244, 233, 210, 0.80)';
  ctx.lineWidth = 1.4;
  for (const sx of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx * 26, -160 + i * 4);
      ctx.quadraticCurveTo(sx * 46, -160 + i * 6 + whiskerTwitch * 18, sx * 66, -158 + i * 9);
      ctx.stroke();
    }
  }

  // 5. Eyes & Brass Spectacles
  for (const sx of [-1, 1]) {
    const ex = sx * 22;
    const ey = -186;
    if (blink) {
      ctx.strokeStyle = '#1A120D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey);
      ctx.lineTo(ex + 6, ey);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(ex, ey, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4B2E1B';
      ctx.beginPath();
      ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18100C';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 2.3, ey - 2.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glasses ring & glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.beginPath();
    ctx.arc(ex, ey, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C8A04A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, ey, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 11, ey - 8);
    ctx.lineTo(ex - 4, ey - 14);
    ctx.stroke();
  }
  // Glasses bridge
  ctx.strokeStyle = '#C8A04A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -186, 6, Math.PI, 0);
  ctx.stroke();

  ctx.restore(); // head group

  // 7. Paws on counter with grounded contact shadows (left resting, right polishing a silver spoon lure)
  ctx.fillStyle = 'rgba(26, 14, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-60, 2, 20, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(62 + polishOffset, 2, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6A452C';
  ctx.strokeStyle = outline('#4F3220');
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-60, -4, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Polishing silver spoon under right paw
  ctx.save();
  ctx.translate(60 + polishOffset, -4);
  ctx.fillStyle = '#D8DEE8';
  ctx.beginPath();
  ctx.ellipse(-6, -4, 8, 4.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E9DCC0';
  ctx.beginPath();
  ctx.roundRect(-4, -9, 14, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#6A452C';
  ctx.beginPath();
  ctx.ellipse(2, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
