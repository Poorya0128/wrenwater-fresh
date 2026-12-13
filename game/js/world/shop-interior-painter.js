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

  // 1. Back wall: vertical 36px planks across 1280x800
  for (let x = 0; x < 1280; x += 36) {
    ctx.fillStyle = (x / 36) % 2 === 0 ? '#6E4A33' : '#694630';
    ctx.fillRect(x, 0, 34, 800);
    ctx.fillStyle = '#4E3424';
    ctx.fillRect(x + 34, 0, 2, 800);
  }

  // Wood knots
  ctx.fillStyle = 'rgba(78, 52, 36, 0.55)';
  for (const [kx, ky] of [[92, 280], [200, 440], [344, 120], [416, 480], [56, 410]]) {
    ctx.beginPath();
    ctx.ellipse(kx, ky, 4, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Hanging lantern from top to (250, 70)
  ctx.strokeStyle = '#3B2B1C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(250, 0);
  ctx.lineTo(250, 53);
  ctx.stroke();
  ctx.fillStyle = '#C9A04A';
  ctx.fillRect(238, 50, 24, 5);
  ctx.fillStyle = '#FFC46B';
  ctx.fillRect(241, 55, 18, 26);
  ctx.strokeStyle = '#9C7414';
  ctx.lineWidth = 2;
  ctx.strokeRect(239, 55, 22, 26);
  ctx.fillStyle = '#C9A04A';
  ctx.fillRect(237, 81, 26, 6);

  // Additive warm lantern glow + 20 floating dust motes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(250, 70, 12, 250, 70, 380);
  glow.addColorStop(0, 'rgba(255, 196, 107, 0.30)');
  glow.addColorStop(1, 'rgba(255, 196, 107, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 720, 560);
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 228, 175, 0.55)';
  for (const m of MOTES) {
    const mx = m.x + Math.sin(animTime * m.speed + m.phase) * 8;
    const my = m.y + Math.cos(animTime * m.speed * 0.7 + m.phase) * 6;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Round window at (130, 112), radius 72 showing live mini stage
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

  // Window frame & crossing muntins
  ctx.strokeStyle = '#8A5A3C';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(130, 112, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#A9744C';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(130, 112, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8A5A3C';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(58, 112);
  ctx.lineTo(202, 112);
  ctx.moveTo(130, 40);
  ctx.lineTo(130, 184);
  ctx.stroke();

  // 4. Trophy plaque (x 300-440, y 30-96)
  ctx.fillStyle = '#4E301D';
  ctx.strokeStyle = '#8A5A3C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(300, 30, 140, 66, 10);
  ctx.fill();
  ctx.stroke();

  const carp = speciesById('copper-carp');
  if (carp) {
    const { L } = fitFishInBox(carp, 116, 42, 0.1);
    ctx.save();
    ctx.translate(370, 56);
    drawFish(ctx, { species: carp, L, dir: 1, phase: 0, bendAmp: 0 });
    ctx.restore();
  }
  ctx.fillStyle = '#C9A04A';
  ctx.fillRect(320, 81, 100, 13);
  ctx.font = canvasFont('condensed', 800, 13);
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BIGGEST OF THE YEAR', 370, 88);

  // 5. Three shelves (x 300-490 on y 150, 260, 370)
  for (const sy of [150, 260, 370]) {
    ctx.fillStyle = '#8A5A3C';
    ctx.fillRect(300, sy, 190, 14);
    ctx.fillStyle = '#A9744C';
    ctx.fillRect(300, sy, 190, 2);
    // Support brackets
    ctx.fillStyle = '#5A3A24';
    ctx.fillRect(316, sy + 14, 8, 12);
    ctx.fillRect(462, sy + 14, 8, 12);
  }
  // Jars on top shelf (y 150)
  for (const [jx, col] of [[322, '#D9544D'], [352, '#FFD45A'], [382, '#7FFFD0'], [412, '#F29B8B']]) {
    ctx.fillStyle = 'rgba(220, 240, 250, 0.35)';
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(jx - 11, 118, 22, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(jx, 138, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9A04A';
    ctx.fillRect(jx - 9, 114, 18, 5);
  }
  // Middle shelf (y 260): reels & tin box
  for (const rx of [332, 374]) {
    ctx.fillStyle = '#C9A04A';
    ctx.beginPath();
    ctx.arc(rx, 244, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3A281A';
    ctx.beginPath();
    ctx.arc(rx, 244, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3F6F58';
  ctx.strokeStyle = '#254234';
  ctx.lineWidth = 1.2;
  ctx.fillRect(410, 232, 48, 28);
  ctx.strokeRect(410, 232, 48, 28);

  // Bottom shelf (y 370): jars + potted fern
  for (const [jx, col] of [[326, '#E8443A'], [362, '#F2C14E']]) {
    ctx.fillStyle = 'rgba(220, 240, 250, 0.35)';
    ctx.fillRect(jx - 10, 342, 20, 28);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(jx, 360, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#A8623E';
  ctx.beginPath();
  ctx.moveTo(418, 370);
  ctx.lineTo(412, 342);
  ctx.lineTo(448, 342);
  ctx.lineTo(442, 370);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5E8C61';
  ctx.lineWidth = 2.5;
  for (const ang of [-0.6, -0.2, 0.25, 0.65]) {
    ctx.beginPath();
    ctx.moveTo(430, 342);
    ctx.quadraticCurveTo(430 + Math.sin(ang) * 18, 316, 430 + Math.sin(ang) * 28, 326);
    ctx.stroke();
  }

  // 6. Five leaning rods on left wall (x 10-80)
  const rodCols = ['#B98B5A', '#C9965B', '#8F6A4A', '#4B5B6C', '#6F5CA8'];
  for (let i = 0; i < 5; i++) {
    const bx = 18 + i * 13;
    ctx.strokeStyle = rodCols[i];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, 558);
    ctx.lineTo(bx + 18, 210 + i * 18);
    ctx.stroke();
  }

  // 8. Ottilie behind the counter (before counter front panel)
  drawOttilie(ctx, { x: 250, y: 560, animTime, nodProgress });

  // 7. Counter (x 0-520, y 560-800)
  ctx.fillStyle = '#7B4F33';
  ctx.fillRect(0, 576, 520, 224);
  for (const rx of [16, 184, 352]) {
    ctx.fillStyle = '#6E4630';
    ctx.fillRect(rx, 588, 154, 194);
    ctx.strokeStyle = 'rgba(201, 154, 106, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, 588, 154, 194);
  }
  // Counter top board
  ctx.fillStyle = '#A9744C';
  ctx.fillRect(0, 560, 520, 16);
  ctx.fillStyle = '#C99A6A';
  ctx.fillRect(0, 560, 520, 2);

  // Brass bell + green cash tin + open book on counter top
  ctx.fillStyle = '#C9A04A';
  ctx.beginPath();
  ctx.arc(412, 558, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2E1C14';
  ctx.fillRect(400, 558, 24, 3);

  ctx.fillStyle = '#3F6F58';
  ctx.strokeStyle = '#254234';
  ctx.lineWidth = 1.4;
  ctx.fillRect(436, 534, 54, 26);
  ctx.strokeRect(436, 534, 54, 26);

  // Open ledger book on left counter
  ctx.fillStyle = '#6B3F2A';
  ctx.fillRect(28, 552, 82, 8);
  ctx.fillStyle = '#F7EBD2';
  ctx.fillRect(32, 548, 74, 6);

  // 9. Dark corners vignette
  const vig = ctx.createRadialGradient(260, 380, 260, 320, 400, 740);
  vig.addColorStop(0, rgba('#1A0F08', 0));
  vig.addColorStop(1, rgba('#1A0F08', 0.50));
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 800);

  ctx.restore();
}
