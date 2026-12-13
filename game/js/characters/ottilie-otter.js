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

  // 1. Torso & cardigan (#5E8C61, side shade #4C7550)
  ctx.fillStyle = '#5E8C61';
  ctx.strokeStyle = outline('#4C7550');
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-95, 0);
  ctx.quadraticCurveTo(-92, -108, -70, -120);
  ctx.quadraticCurveTo(0, -138, 70, -120);
  ctx.quadraticCurveTo(92, -108, 95, 0);
  ctx.closePath();
  ctx.fill();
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

  // Apron bib (#E9DCC0)
  ctx.fillStyle = '#E9DCC0';
  ctx.strokeStyle = outline('#C9B996');
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-40, -110, 80, 110, 8);
  ctx.fill();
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

  // Embroidered fish outline (#C9A04A) & pocket with two lures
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
  ctx.fillStyle = '#D9C8A6';
  ctx.beginPath();
  ctx.roundRect(6, -42, 26, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#D9544D';
  ctx.beginPath();
  ctx.roundRect(12, -52, 5, 14, 2);
  ctx.fill();
  ctx.fillStyle = '#D8DEE8';
  ctx.beginPath();
  ctx.ellipse(22, -46, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Chest fur
  ctx.fillStyle = '#C9A27E';
  ctx.beginPath();
  ctx.ellipse(0, -122, 40, 18, 0, 0, Math.PI * 2);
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

  // 3. Head
  ctx.fillStyle = '#7A5236';
  ctx.strokeStyle = outline('#4F3220');
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -178, 62, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheeks
  ctx.fillStyle = '#8A6040';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 34, -160, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muzzle
  ctx.fillStyle = '#C9A27E';
  ctx.beginPath();
  ctx.ellipse(0, -158, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();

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
      ctx.fillStyle = '#1A120D';
      ctx.beginPath();
      ctx.arc(ex, ey, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 2.2, ey - 2.2, 2.5, 0, Math.PI * 2);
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

  // 7. Paws on counter (left resting, right polishing a silver spoon lure)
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
