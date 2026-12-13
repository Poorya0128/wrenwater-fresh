// Paints The Bent Hook interior scene on the 1280x800 canvas with Ottilie behind the counter (§3.17).

import { canvasFont } from '../core/font-loader.js';
import { createRandom } from '../core/seeded-random.js';
import { rgba } from '../core/color-kit.js';
import { speciesById } from '../data/species-roster.js';
import { drawFish, fitFishInBox } from '../fish/fish-painter.js';
import { drawOttilie } from '../characters/ottilie-otter.js';

const MOTES = (() => {
  const rng = createRandom(317);
  const out = [];
  for (let i = 0; i < 20; i++) {
    out.push({
      x: rng.range(80, 440),
      y: rng.range(70, 320),
      r: rng.range(1.2, 2.5),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 0.9),
    });
  }
  return out;
})();

/**
 * Paints the shop interior background, round live window, shelves, Ottilie, counter, and vignette (§3.17).
 */
export function renderShopInterior(ctx, { save, animTime = 12, nodProgress = 0, renderMiniStage = null }) {
  ctx.save();

  // 1. Warm tongue-and-groove vertical wood plank wall with subtle grain & dado molding
  for (let x = 0; x < 1280; x += 36) {
    const idx = Math.floor(x / 36);
    const baseHex = idx % 3 === 0 ? '#714B33' : idx % 3 === 1 ? '#6A462F' : '#65422B';
    const pg = ctx.createLinearGradient(x, 0, x + 34, 0);
    pg.addColorStop(0, '#7D543A');
    pg.addColorStop(0.5, baseHex);
    pg.addColorStop(1, '#583926');
    ctx.fillStyle = pg;
    ctx.fillRect(x, 0, 34, 800);
    ctx.fillStyle = '#3F271A';
    ctx.fillRect(x + 34, 0, 2, 800);

    // Subtle vertical timber grain lines per plank
    ctx.strokeStyle = 'rgba(54, 34, 21, 0.25)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 11 + (idx % 4) * 3, 20);
    ctx.lineTo(x + 10 + (idx % 4) * 3, 560);
    ctx.moveTo(x + 24 - (idx % 3) * 2, 40);
    ctx.lineTo(x + 25 - (idx % 3) * 2, 560);
    ctx.stroke();
  }

  // Horizontal wooden dado molding rail & top timber ceiling header beam
  ctx.fillStyle = '#533522';
  ctx.fillRect(0, 416, 540, 12);
  ctx.fillStyle = '#8F5E3F';
  ctx.fillRect(0, 415, 540, 3);
  ctx.fillStyle = '#382215';
  ctx.fillRect(0, 428, 540, 4);

  ctx.fillStyle = '#4A2F1E';
  ctx.fillRect(0, 0, 1280, 16);
  ctx.fillStyle = '#311D12';
  ctx.fillRect(0, 16, 1280, 4);

  // Wood knots
  ctx.fillStyle = 'rgba(64, 41, 27, 0.58)';
  for (const [kx, ky] of [[92, 280], [200, 445], [344, 120], [416, 480], [56, 410], [276, 330]]) {
    ctx.beginPath();
    ctx.ellipse(kx, ky, 4, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Hanging wrought chain & glowing brass cage oil lantern at (250, 70)
  ctx.strokeStyle = '#2B1E14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(250, 16);
  ctx.lineTo(250, 46);
  ctx.stroke();

  // Warm ambient golden lantern light wash (subtle amber flicker)
  const flicker = 0.96 + 0.04 * Math.sin(animTime * 4.5);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(250, 72, 10, 250, 95, 390);
  glow.addColorStop(0, rgba('#FFD584', 0.34 * flicker));
  glow.addColorStop(0.35, rgba('#FFAE48', 0.16 * flicker));
  glow.addColorStop(1, 'rgba(255, 196, 107, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 680, 560);
  ctx.restore();

  // Lantern brass ring, flared chimney hood, glowing amber globe, cage ribs & reservoir bowl
  ctx.strokeStyle = '#C9A04A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(250, 46, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#B88D38';
  ctx.beginPath();
  ctx.moveTo(234, 54);
  ctx.lineTo(244, 47);
  ctx.lineTo(256, 47);
  ctx.lineTo(266, 54);
  ctx.closePath();
  ctx.fill();

  const lg = ctx.createRadialGradient(250, 68, 2, 250, 68, 16);
  lg.addColorStop(0, '#FFFDF0');
  lg.addColorStop(0.45, '#FFC860');
  lg.addColorStop(1, '#D67C22');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.roundRect(240, 54, 20, 26, 4);
  ctx.fill();

  ctx.fillStyle = '#FFFCE6';
  ctx.beginPath();
  ctx.ellipse(250, 68, 3.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8F6A20';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(239, 54, 22, 26);
  ctx.beginPath();
  ctx.moveTo(245, 54);
  ctx.lineTo(245, 80);
  ctx.moveTo(255, 54);
  ctx.lineTo(255, 80);
  ctx.stroke();

  ctx.fillStyle = '#C9A04A';
  ctx.beginPath();
  ctx.roundRect(237, 80, 26, 7, 2);
  ctx.fill();

  // Floating sunlit dust motes
  ctx.fillStyle = 'rgba(255, 228, 175, 0.52)';
  ctx.beginPath();
  for (const m of MOTES) {
    const mx = m.x + Math.sin(animTime * m.speed + m.phase) * 8;
    const my = m.y + Math.cos(animTime * m.speed * 0.7 + m.phase) * 6;
    ctx.moveTo(mx + m.r, my);
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
  }
  ctx.fill();

  // 3. Recessed round window at (130, 112), radius 72 showing live mini stage
  ctx.fillStyle = 'rgba(22, 12, 6, 0.48)';
  ctx.beginPath();
  ctx.arc(133, 115, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(130, 112, 72, 0, Math.PI * 2);
  ctx.clip();
  if (typeof renderMiniStage === 'function') {
    const miniCanvas = renderMiniStage();
    if (miniCanvas) {
      ctx.drawImage(miniCanvas, 130 - 120, 112 - 85, 240, 170);
    }
  } else {
    const wg = ctx.createLinearGradient(0, 40, 0, 184);
    wg.addColorStop(0, '#4E7AA8');
    wg.addColorStop(1, '#26465B');
    ctx.fillStyle = wg;
    ctx.fillRect(58, 40, 144, 144);
  }
  ctx.restore();

  // Window frame, brass latch, inner highlight bevel & crossing muntins
  ctx.strokeStyle = '#7A4E32';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(130, 112, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#B27C52';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(130, 112, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#4B2E1C';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(130, 112, 67, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8A5A3C';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(58, 112);
  ctx.lineTo(202, 112);
  ctx.moveTo(130, 40);
  ctx.lineTo(130, 184);
  ctx.stroke();
  ctx.fillStyle = '#C9A04A';
  ctx.fillRect(126, 178, 8, 5);

  // 4. Ornate carved trophy plaque (x 296-444, y 28-98)
  ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
  ctx.beginPath();
  ctx.roundRect(298, 31, 146, 68, 11);
  ctx.fill();

  const plaqueG = ctx.createLinearGradient(296, 28, 444, 96);
  plaqueG.addColorStop(0, '#593722');
  plaqueG.addColorStop(1, '#3D2416');
  ctx.fillStyle = plaqueG;
  ctx.strokeStyle = '#A6724D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(296, 28, 148, 68, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 176, 98, 0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(302, 33, 136, 58, 7);
  ctx.stroke();

  const carp = speciesById('copper-carp');
  if (carp) {
    const { L } = fitFishInBox(carp, 118, 42, 0.1);
    ctx.save();
    ctx.translate(370, 56);
    drawFish(ctx, { species: carp, L, dir: 1, phase: 0, bendAmp: 0 });
    ctx.restore();
  }
  ctx.fillStyle = '#C9A04A';
  ctx.strokeStyle = '#7E5E1C';
  ctx.lineWidth = 1;
  ctx.fillRect(318, 80, 104, 14);
  ctx.strokeRect(318, 80, 104, 14);
  ctx.font = canvasFont('condensed', 800, 13);
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BIGGEST OF THE YEAR', 370, 87.5);

  // 5. Three deep timber shelves (x 296-496 on y 150, 260, 370) with wall shadows & richer goods
  for (const sy of [150, 260, 370]) {
    ctx.fillStyle = 'rgba(22, 12, 6, 0.36)';
    ctx.fillRect(298, sy + 12, 198, 12);
    ctx.fillStyle = '#8A5A3C';
    ctx.fillRect(296, sy, 200, 14);
    ctx.fillStyle = '#B88254';
    ctx.fillRect(296, sy, 200, 2.5);
    ctx.fillStyle = '#533522';
    ctx.fillRect(312, sy + 14, 9, 14);
    ctx.fillRect(468, sy + 14, 9, 14);
  }
  // Corked apothecary bait jars with parchment labels on top shelf (y 150)
  for (const [jx, col] of [[322, '#D9544D'], [354, '#FFD45A'], [386, '#6CE8B8'], [418, '#F29B8B'], [450, '#78B6EB']]) {
    ctx.fillStyle = 'rgba(220, 240, 250, 0.34)';
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(jx - 11, 118, 22, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(jx, 137, 5.2, 0, Math.PI * 2);
    ctx.fill();
    // Cream jar label + cork stopper
    ctx.fillStyle = '#F2E5C6';
    ctx.fillRect(jx - 8, 124, 16, 7);
    ctx.fillStyle = '#6B5642';
    ctx.fillRect(jx - 5, 127, 10, 1.5);
    ctx.fillStyle = '#BA8B4E';
    ctx.fillRect(jx - 7, 113, 14, 6);
  }
  // Middle shelf (y 260): spoked brass reels & clasp tackle box
  for (const rx of [328, 372]) {
    ctx.fillStyle = '#C9A04A';
    ctx.strokeStyle = '#7C5D1B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(rx, 244, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3A281A';
    ctx.beginPath();
    ctx.arc(rx, 244, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7C5D1B';
    ctx.beginPath();
    ctx.moveTo(rx - 10, 244);
    ctx.lineTo(rx + 10, 244);
    ctx.moveTo(rx, 234);
    ctx.lineTo(rx, 254);
    ctx.stroke();
    ctx.fillStyle = '#6B4226';
    ctx.beginPath();
    ctx.arc(rx + 13, 244, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3F6F58';
  ctx.strokeStyle = '#254234';
  ctx.lineWidth = 1.4;
  ctx.fillRect(408, 230, 56, 30);
  ctx.strokeRect(408, 230, 56, 30);
  ctx.fillStyle = '#53896E';
  ctx.fillRect(408, 230, 56, 6);
  ctx.fillStyle = '#D6AE52';
  ctx.fillRect(426, 234, 6, 6);
  ctx.fillRect(442, 234, 6, 6);
  ctx.fillStyle = '#F2E5C6';
  ctx.fillRect(418, 243, 24, 8);

  // Bottom shelf (y 370): labeled jars, wooden lure box & lush terracotta potted fern
  for (const [jx, col] of [[322, '#E8443A'], [354, '#F2C14E'], [384, '#6CA9E8']]) {
    ctx.fillStyle = 'rgba(220, 240, 250, 0.36)';
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(jx - 10, 342, 20, 28, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(jx, 359, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BA8B4E';
    ctx.fillRect(jx - 6, 338, 12, 4.5);
  }
  ctx.fillStyle = '#A8623E';
  ctx.strokeStyle = '#6E3B21';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(422, 370);
  ctx.lineTo(415, 342);
  ctx.lineTo(453, 342);
  ctx.lineTo(446, 370);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#C2744C';
  ctx.fillRect(413, 338, 42, 6);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const [ang, col] of [[-0.65, '#4A7A4E'], [-0.3, '#639864'], [0, '#72AD6E'], [0.32, '#5E8C61'], [0.68, '#4A7A4E']]) {
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(434, 338);
    ctx.quadraticCurveTo(434 + Math.sin(ang) * 18, 312, 434 + Math.sin(ang) * 31, 324);
    ctx.stroke();
  }

  // 6. Left wall timber peg rod rack + 5 leaning cork-handle rods (x 10-86)
  ctx.fillStyle = '#4A2F1E';
  ctx.fillRect(6, 294, 72, 8);
  ctx.fillRect(6, 444, 62, 8);
  const rackRods = [
    { blank: '#9F6D3E', grip: '#87633E', wrap: '#5B643A', reel: '#8B949E' },
    { blank: '#D4B458', grip: '#D9B57A', wrap: '#7D3220', reel: '#C9A04A' },
    { blank: '#8A4528', grip: '#C99C6A', wrap: '#E0B24C', reel: '#525E6B' },
    { blank: '#27303D', grip: '#262C36', wrap: '#1BB5AC', reel: '#C9D3E0' },
    { blank: '#333880', grip: '#DFC592', wrap: '#F2CC6B', reel: '#E0E8F5' },
  ];
  for (let i = 0; i < rackRods.length; i++) {
    const r = rackRods[i];
    const bx = 18 + i * 13;
    const tx = bx + 18;
    const ty = 205 + i * 18;
    ctx.strokeStyle = r.blank;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, 558);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    // Handle & locking reel seat
    ctx.strokeStyle = r.grip;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(bx + 0.6, 548);
    ctx.lineTo(bx + 3.2, 502);
    ctx.stroke();
    ctx.fillStyle = '#D6AE52';
    ctx.fillRect(bx + 1.5, 496, 5.2, 7);
    // Tiny mounted reel & guide wrap ticks
    ctx.fillStyle = r.reel;
    ctx.beginPath();
    ctx.arc(bx + 6.5, 499, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = r.wrap;
    ctx.lineWidth = 2.0;
    for (const f of [0.32, 0.56, 0.78]) {
      const gx = bx + (tx - bx) * f;
      const gy = 558 + (ty - 558) * f;
      ctx.beginPath();
      ctx.moveTo(gx - 2, gy);
      ctx.lineTo(gx + 3, gy - 1);
      ctx.stroke();
    }
  }

  // 8. Ottilie behind the counter (before counter front panel)
  drawOttilie(ctx, { x: 250, y: 560, animTime, nodProgress });

  // 7. Rich oak countertop & raised cabinet paneling (x 0-520, y 560-800)
  ctx.fillStyle = '#734930';
  ctx.fillRect(0, 576, 520, 224);
  for (const rx of [16, 184, 352]) {
    ctx.fillStyle = '#633D28';
    ctx.fillRect(rx, 588, 154, 194);
    ctx.strokeStyle = 'rgba(218, 170, 118, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(rx, 588, 154, 194);
    ctx.strokeStyle = 'rgba(38, 20, 10, 0.48)';
    ctx.strokeRect(rx + 6, 594, 142, 182);
  }
  const topG = ctx.createLinearGradient(0, 559, 0, 577);
  topG.addColorStop(0, '#C5905F');
  topG.addColorStop(0.5, '#A9744C');
  topG.addColorStop(1, '#7D4E30');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 559, 520, 18);
  ctx.fillStyle = '#DEB07E';
  ctx.fillRect(0, 559, 520, 2);

  // Brass service bell + green cash tin + detailed open counter book
  ctx.fillStyle = '#C9A04A';
  ctx.strokeStyle = '#7D5E18';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(412, 557, 11, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5DF96';
  ctx.beginPath();
  ctx.arc(412, 545, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2E1C14';
  ctx.fillRect(400, 557, 24, 3);

  ctx.fillStyle = '#3F6F58';
  ctx.strokeStyle = '#254234';
  ctx.lineWidth = 1.4;
  ctx.fillRect(436, 533, 56, 26);
  ctx.strokeRect(436, 533, 56, 26);
  ctx.fillStyle = '#D8B358';
  ctx.fillRect(461, 542, 6, 6);

  // Open ledger book on left counter
  ctx.fillStyle = '#5E3522';
  ctx.fillRect(26, 551, 86, 8);
  ctx.fillStyle = '#F7EBD2';
  ctx.fillRect(30, 547, 78, 6);
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(69, 547);
  ctx.lineTo(69, 553);
  ctx.stroke();

  // 9. Dark corners vignette
  const vig = ctx.createRadialGradient(260, 380, 260, 320, 400, 740);
  vig.addColorStop(0, rgba('#1A0F08', 0));
  vig.addColorStop(1, rgba('#1A0F08', 0.48));
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 800);

  ctx.restore();
}
