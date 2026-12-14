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

  // 0. Soft directional silhouette shadow cast behind Ottilie on the timber wall (lantern at (250, 70))
  ctx.fillStyle = 'rgba(20, 10, 5, 0.24)';
  ctx.beginPath();
  ctx.ellipse(8, -162 + bobY * 0.6, 68, 56, 0.04, 0, Math.PI * 2);
  ctx.ellipse(6, -54, 102, 72, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // 1. Torso & knitted sage cardigan (#6B9A6E -> #4A734E) with shoulder lantern light & ribbed knit placket
  const cardGrad = ctx.createRadialGradient(0, -135, 18, 0, -45, 130);
  cardGrad.addColorStop(0, '#78AA7B');
  cardGrad.addColorStop(0.55, '#5D8B60');
  cardGrad.addColorStop(1, '#426646');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = outline('#2B442E');
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-94, 0);
  ctx.quadraticCurveTo(-90, -108, -68, -120);
  ctx.quadraticCurveTo(0, -138, 68, -120);
  ctx.quadraticCurveTo(90, -108, 94, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft shoulder rim highlight from overhead lantern & darker side depth folds
  ctx.strokeStyle = rgba('#FFE2A8', 0.40);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-66, -118);
  ctx.quadraticCurveTo(0, -135, 66, -118);
  ctx.stroke();

  // Knitted cardigan side gussets & subtle vertical knit ribs
  ctx.fillStyle = 'rgba(42, 68, 45, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-94, 0);
  ctx.quadraticCurveTo(-90, -108, -68, -120);
  ctx.quadraticCurveTo(-56, -58, -64, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(94, 0);
  ctx.quadraticCurveTo(90, -108, 68, -120);
  ctx.quadraticCurveTo(56, -58, 64, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(34, 56, 36, 0.24)';
  ctx.lineWidth = 1.2;
  for (const kx of [-76, -64, -52, 52, 64, 76]) {
    ctx.beginPath();
    ctx.moveTo(kx * 0.9, -112);
    ctx.quadraticCurveTo(kx * 1.02, -55, kx, -2);
    ctx.stroke();
  }

  // Soft neck V-collar & cream cotton collar trim beneath fur ruff
  ctx.fillStyle = '#EFE3C8';
  ctx.strokeStyle = outline('#B6A27C');
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-26, -124);
  ctx.quadraticCurveTo(0, -102, 26, -124);
  ctx.quadraticCurveTo(0, -116, -26, -124);
  ctx.fill();
  ctx.stroke();

  // Apron shoulder straps draping cleanly over the cardigan + bib shadow
  ctx.fillStyle = '#E6D8B8';
  ctx.strokeStyle = outline('#B8A580');
  ctx.lineWidth = 1.2;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 24, -124);
    ctx.lineTo(sx * 36, -122);
    ctx.lineTo(sx * 38, -104);
    ctx.lineTo(sx * 25, -104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Apron bib (#EFE4CA -> #D4C199) with chin/shoulder shadow drape & folded hems
  const apronGrad = ctx.createLinearGradient(0, -110, 0, 0);
  apronGrad.addColorStop(0, '#F1E6CE');
  apronGrad.addColorStop(0.25, '#E7D9B9');
  apronGrad.addColorStop(1, '#D1BE96');
  ctx.fillStyle = apronGrad;
  ctx.strokeStyle = outline('#B5A17A');
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-41, -110, 82, 110, 8);
  ctx.fill();
  ctx.stroke();

  // Subtle top bib crease + apron hem stitching & natural vertical fabric folds
  ctx.fillStyle = 'rgba(72, 48, 28, 0.10)';
  ctx.beginPath();
  ctx.ellipse(0, -108, 36, 6, 0, 0, Math.PI);
  ctx.fill();

  ctx.strokeStyle = rgba('#A08B65', 0.36);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-27, -102);
  ctx.quadraticCurveTo(-29, -52, -24, -3);
  ctx.moveTo(29, -102);
  ctx.quadraticCurveTo(31, -52, 26, -3);
  ctx.moveTo(-8, -32);
  ctx.quadraticCurveTo(-6, -15, -7, -2);
  ctx.stroke();

  // Cardigan buttons along left placket edge & subtle buttonholes
  ctx.fillStyle = '#EFE3C8';
  ctx.strokeStyle = outline('#9E8A65');
  ctx.lineWidth = 1;
  for (const by of [-98, -75, -52, -29]) {
    ctx.beginPath();
    ctx.arc(-10, by, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8F7A54';
    ctx.fillRect(-11.2, by - 0.6, 2.4, 1.2);
    ctx.fillStyle = '#EFE3C8';
  }

  // Embroidered fish emblem (#C9A04A) & stitched apron pocket with lures
  ctx.strokeStyle = '#C49940';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.quadraticCurveTo(4, -90, 22, -78);
  ctx.quadraticCurveTo(4, -66, -16, -78);
  ctx.lineTo(-24, -84);
  ctx.lineTo(-24, -72);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = 'rgba(72, 48, 28, 0.22)';
  ctx.beginPath();
  ctx.roundRect(7, -40, 27, 27, 4);
  ctx.fill();
  ctx.fillStyle = '#D9C7A3';
  ctx.strokeStyle = rgba('#8E7854', 0.62);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(6, -42, 27, 27, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D9544D';
  ctx.beginPath();
  ctx.roundRect(12, -52, 5, 14, 2);
  ctx.fill();
  ctx.fillStyle = '#DCE2EC';
  ctx.beginPath();
  ctx.ellipse(22, -46, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Chest fur ruff + warm lantern highlights + chin occlusion shadow
  const ruffGrad = ctx.createLinearGradient(0, -138, 0, -110);
  ruffGrad.addColorStop(0, '#D4AF8B');
  ruffGrad.addColorStop(1, '#B38964');
  ctx.fillStyle = ruffGrad;
  ctx.beginPath();
  ctx.ellipse(0, -122, 42, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(48, 26, 14, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, -125, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head group (subtle natural breathing bob + warm greeting nod)
  ctx.save();
  ctx.translate(0, bobY);
  ctx.rotate(nodRad);

  // 4. Rounded otter ears with inner shell & warm fur rim
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#6A452C';
    ctx.strokeStyle = outline('#462B1A');
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sx * 50, -212, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4A2D1C';
    ctx.beginPath();
    ctx.arc(sx * 50, -212, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spectacle temple arms tucking cleanly behind left & right ears
  ctx.strokeStyle = '#B88F3E';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-39, -187);
  ctx.lineTo(-50, -203);
  ctx.moveTo(39, -187);
  ctx.lineTo(50, -203);
  ctx.stroke();

  // Pencil tucked behind right ear (+50)
  ctx.save();
  ctx.translate(48, -209);
  ctx.rotate(0.45);
  ctx.fillStyle = '#E0A030';
  ctx.strokeStyle = outline('#6E4912');
  ctx.lineWidth = 0.8;
  ctx.fillRect(-2.5, -18, 5, 32);
  ctx.strokeRect(-2.5, -18, 5, 32);
  ctx.fillStyle = '#F29B8B';
  ctx.fillRect(-2.5, -22, 5, 4);
  ctx.restore();

  // 3. Sculpted otter head with lit upper dome, shaded lower jaw, and fluffy cheek tufts
  const headGrad = ctx.createRadialGradient(-8, -198, 10, 0, -176, 72);
  headGrad.addColorStop(0, '#9E704D');
  headGrad.addColorStop(0.60, '#7B5337');
  headGrad.addColorStop(1, '#523420');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline('#352013');
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -178, 63, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crown lantern highlight & scalloped cheek fur tufts
  ctx.strokeStyle = 'rgba(255, 224, 165, 0.32)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, -178, 54, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  ctx.fillStyle = '#8F6444';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 36, -159, 27, 20, sx * -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm cream muzzle pad
  const muzGrad = ctx.createRadialGradient(0, -163, 4, 0, -158, 36);
  muzGrad.addColorStop(0, '#E3C3A0');
  muzGrad.addColorStop(1, '#C39770');
  ctx.fillStyle = muzGrad;
  ctx.strokeStyle = rgba('#4F3220', 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -157, 35, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wet nose leather + specular glint
  ctx.fillStyle = '#2B1A12';
  ctx.beginPath();
  ctx.moveTo(-11, -175);
  ctx.quadraticCurveTo(0, -179.5, 11, -175);
  ctx.quadraticCurveTo(8, -163, 0, -163);
  ctx.quadraticCurveTo(-8, -163, -11, -175);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 242, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-3.8, -173.2, 3.2, 1.5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Warm W-smile
  ctx.strokeStyle = '#2B1A12';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -152);
  ctx.quadraticCurveTo(-5, -147, 0, -152);
  ctx.quadraticCurveTo(5, -147, 10, -152);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = 'rgba(244, 233, 210, 0.82)';
  ctx.lineWidth = 1.4;
  for (const sx of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx * 26, -160 + i * 4);
      ctx.quadraticCurveTo(sx * 46, -160 + i * 6 + whiskerTwitch * 18, sx * 66, -158 + i * 9);
      ctx.stroke();
    }
  }

  // 5. Intentional focused gaze & crafted round brass spectacles with catch-lights
  for (const sx of [-1, 1]) {
    const ex = sx * 22;
    const ey = -186;
    // Soft brow arch above eyes
    ctx.strokeStyle = '#4B301E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex, ey - 10, 10, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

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
      // Pupils shifted subtly forward-right (+1.2, +0.4) toward the shop visitor / counter
      const gx = ex + 1.2;
      const gy = ey + 0.4;
      ctx.fillStyle = '#56341E';
      ctx.beginPath();
      ctx.arc(gx, gy, 6.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18100C';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx - 2.1, gy - 2.3, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx + 1.8, gy + 1.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optical glass lens tint, double-bevel brass spectacle frame & curved catch-light
    ctx.fillStyle = 'rgba(225, 245, 255, 0.13)';
    ctx.beginPath();
    ctx.arc(ex, ey, 17, 0, Math.PI * 2);
    ctx.fill();

    // Inner shade rim & metallic gold outer frame
    ctx.strokeStyle = '#82611C';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(ex, ey, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#D9B154';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ex, ey, 17, 0, Math.PI * 2);
    ctx.stroke();

    // Specular brass highlight & curved lens glint
    ctx.strokeStyle = 'rgba(255, 252, 232, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ex, ey, 17, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(ex, ey, 12.2, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();
  }

  // Brass bridge & subtle nose-pad wires
  ctx.strokeStyle = '#82611C';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(0, -186, 6, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#D9B154';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.restore(); // head group

  // 7. Grounded contact shadows on oak countertop + seamless knitted sleeves to resting/polishing paws
  const leftPaw = { x: -60, y: -6.5 };
  const rightPaw = { x: 60 + polishOffset, y: -6.5 };

  // Soft countertop AO + dark contact core right under paws & polishing silver spoon (counter top is y = 559 -> local y = -1)
  ctx.fillStyle = 'rgba(18, 9, 4, 0.28)';
  ctx.beginPath();
  ctx.ellipse(leftPaw.x, -0.5, 25, 6.5, 0, 0, Math.PI * 2);
  ctx.ellipse(rightPaw.x, -0.5, 26, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(14, 7, 3, 0.48)';
  ctx.beginPath();
  ctx.ellipse(leftPaw.x, -1.2, 17, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(rightPaw.x, -1.2, 18, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Seamless knitted cardigan sleeves descending cleanly from shoulders + cream ribbed cuffs meeting paws
  const drawCardiganSleeve = (shoulder, elbow, wrist, sideSign) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline('#2B442E');
    ctx.lineWidth = 23;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(elbow.x, elbow.y, wrist.x, wrist.y);
    ctx.stroke();

    ctx.strokeStyle = '#5D8B60';
    ctx.lineWidth = 19.5;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(elbow.x, elbow.y, wrist.x, wrist.y);
    ctx.stroke();

    // Seamless wool shoulder cap blending armhole cleanly into torso
    ctx.fillStyle = '#6A996D';
    ctx.beginPath();
    ctx.ellipse(shoulder.x - sideSign * 4, shoulder.y + 3, 13, 14, sideSign * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Soft shoulder & outer-sleeve lantern highlight
    ctx.strokeStyle = rgba('#FFE2A8', 0.28);
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(shoulder.x + sideSign * 4, shoulder.y - 4);
    ctx.quadraticCurveTo(elbow.x + sideSign * 5, elbow.y - 2, wrist.x + sideSign * 4, wrist.y - 3);
    ctx.stroke();

    // Ribbed cream cuff meeting paw wrist cleanly above the countertop
    const dx = wrist.x - elbow.x;
    const dy = wrist.y - elbow.y;
    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = '#EFE3C8';
    ctx.strokeStyle = outline('#9E8A65');
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-5, -10.5, 10, 21, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  drawCardiganSleeve({ x: -70, y: -106 }, { x: -85, y: -48 }, { x: leftPaw.x - 10, y: -10.5 }, -1);
  drawCardiganSleeve({ x: 70, y: -106 }, { x: 85, y: -48 }, { x: rightPaw.x + 10, y: -10.5 }, 1);

  // Left otter paw resting firmly on top of the counter
  ctx.fillStyle = '#6A452C';
  ctx.strokeStyle = outline('#462B1A');
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(leftPaw.x, leftPaw.y, 17, 9.2, 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 24, 14, 0.50)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(leftPaw.x - 5, leftPaw.y + 4);
  ctx.lineTo(leftPaw.x - 3, leftPaw.y - 1);
  ctx.moveTo(leftPaw.x + 3, leftPaw.y + 4);
  ctx.lineTo(leftPaw.x + 4, leftPaw.y - 1);
  ctx.stroke();

  // Right paw resting on polishing cloth & gleaming silver spoon lure
  ctx.save();
  ctx.translate(rightPaw.x, rightPaw.y);
  ctx.fillStyle = '#D8DEE8';
  ctx.strokeStyle = '#6E7A8A';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(-7, -2.5, 8.5, 4.2, -0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E9DCC0';
  ctx.strokeStyle = outline('#A89572');
  ctx.beginPath();
  ctx.roundRect(-5, -8.5, 15, 9.5, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6A452C';
  ctx.strokeStyle = outline('#462B1A');
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(2, 0, 17, 9.2, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
