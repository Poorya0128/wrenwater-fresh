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
function drawFishJar(ctx, { x, bottomY, w, h, waterCol, fish }) {
  const topY = bottomY - h;
  const bodyTop = topY + 7;
  const bodyH = h - 7;
  const waterTop = bodyTop + bodyH * 0.22;

  ctx.save();
  // 1. Contact shadow on shelf plank
  ctx.fillStyle = 'rgba(18, 9, 4, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x, bottomY + 0.5, w * 0.52, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Cork stopper & glass neck rim
  ctx.fillStyle = '#BA894C';
  ctx.strokeStyle = '#5E3D1C';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.26, topY + 4);
  ctx.lineTo(x - w * 0.22, topY - 1);
  ctx.lineTo(x + w * 0.22, topY - 1);
  ctx.lineTo(x + w * 0.26, topY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(218, 240, 252, 0.42)';
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.34, topY + 3.5, w * 0.68, 4.0, 2);
  ctx.fill();
  ctx.stroke();

  // 3. Glass bottle silhouette & interior clip
  const traceJar = () => {
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, bodyTop, w, bodyH, 5.5);
  };
  traceJar();
  ctx.fillStyle = 'rgba(205, 232, 245, 0.24)';
  ctx.fill();

  ctx.save();
  ctx.clip();

  // 4. Water fill & curved glistening water meniscus
  const wg = ctx.createLinearGradient(0, waterTop, 0, bottomY);
  wg.addColorStop(0, rgba(waterCol, 0.42));
  wg.addColorStop(1, rgba(waterCol, 0.68));
  ctx.fillStyle = wg;
  ctx.fillRect(x - w * 0.5, waterTop, w, bottomY - waterTop);

  ctx.fillStyle = 'rgba(235, 250, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, waterTop, w * 0.48, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny pebble & waterweed sprig at bottom of jar
  ctx.fillStyle = 'rgba(42, 62, 54, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.22, bottomY - 2, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 168, 98, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.25, bottomY - 2);
  ctx.quadraticCurveTo(x - w * 0.30, bottomY - 9, x - w * 0.16, bottomY - 14);
  ctx.stroke();

  // 5. Colourful specimen fish inside the jar
  ctx.save();
  const cy = waterTop + (bottomY - waterTop) * 0.54;
  ctx.translate(x + (fish.dir > 0 ? -0.8 : 0.8), cy);
  ctx.scale(fish.dir, 1);
  ctx.rotate(-0.14);

  const fl = w * 0.34;
  const fh = h * 0.135;

  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-fl * 0.72, 0);
  ctx.lineTo(-fl * 1.24, -fh * 1.05);
  ctx.lineTo(-fl * 1.02, 0);
  ctx.lineTo(-fl * 1.24, fh * 1.05);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-fl * 0.22, -fh * 0.82);
  ctx.quadraticCurveTo(0, -fh * 1.65, fl * 0.28, -fh * 0.78);
  ctx.closePath();
  ctx.fill();

  const fg = ctx.createLinearGradient(0, -fh, 0, fh);
  fg.addColorStop(0, fish.back);
  fg.addColorStop(0.55, fish.side);
  fg.addColorStop(1, fish.belly);
  ctx.fillStyle = fg;
  ctx.strokeStyle = 'rgba(26, 17, 12, 0.65)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 0, fl, fh, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (fish.mark === 'bars') {
    ctx.strokeStyle = fish.accent;
    ctx.lineWidth = 1.4;
    for (const bx of [-fl * 0.42, -fl * 0.08, fl * 0.24]) {
      ctx.beginPath();
      ctx.moveTo(bx, -fh * 0.7);
      ctx.lineTo(bx - 0.8, fh * 0.5);
      ctx.stroke();
    }
  } else if (fish.mark === 'patches') {
    ctx.fillStyle = fish.accent;
    ctx.beginPath();
    ctx.arc(-fl * 0.22, -fh * 0.2, 2.3, 0, Math.PI * 2);
    ctx.arc(fl * 0.3, -fh * 0.12, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (fish.mark === 'stripe') {
    ctx.strokeStyle = fish.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-fl * 0.72, 0);
    ctx.lineTo(fl * 0.55, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = fish.accent;
    for (const [sx, sy] of [[-fl * 0.35, -fh * 0.25], [0, -fh * 0.3], [fl * 0.25, 0.2]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = rgba(fish.fin, 0.88);
  ctx.beginPath();
  ctx.ellipse(fl * 0.14, fh * 0.42, fl * 0.24, fh * 0.36, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#191820';
  ctx.beginPath();
  ctx.arc(fl * 0.62, -fh * 0.16, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(fl * 0.65, -fh * 0.25, 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(240, 252, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(x + fish.dir * 5, cy - 8, 1.2, 0, Math.PI * 2);
  ctx.arc(x + fish.dir * 3, cy - 12.5, 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(218, 244, 255, 0.36)';
  ctx.fillRect(x - w * 0.5, bottomY - 3.5, w, 3.5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.64)';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, bodyTop + 5);
  ctx.lineTo(x - w * 0.34, bottomY - 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, bodyTop + 7);
  ctx.lineTo(x + w * 0.35, bottomY - 7);
  ctx.stroke();

  ctx.restore();

  traceJar();
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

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

  // 2. Hanging wrought chain links, ceiling rosette plate & glowing brass cage oil lantern at (250, 70)
  ctx.fillStyle = '#382519';
  ctx.beginPath();
  ctx.roundRect(238, 13, 24, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#C9A04A';
  for (const sx of [242, 258]) {
    ctx.beginPath();
    ctx.arc(sx, 15.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2B1E14';
  ctx.lineWidth = 2.0;
  for (let cy = 20; cy <= 40; cy += 6) {
    ctx.beginPath();
    ctx.ellipse(250, cy, 2.3, 3.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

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

  // Window frame, sill recess shadow, brass latch, curved glass highlight & crossing muntins
  ctx.strokeStyle = 'rgba(24, 14, 7, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(130, 112, 69, Math.PI * 0.95, Math.PI * 1.95);
  ctx.stroke();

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
  // Soft glass reflection streak
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.20)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(130, 112, 54, Math.PI * 1.15, Math.PI * 1.42);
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
  // Corner brass mounting rivets
  ctx.fillStyle = '#D9B154';
  for (const [rx, ry] of [[304, 35], [436, 35], [304, 90], [436, 90]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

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

  // 5. Three deep timber shelves (x 296-496 on y 150, 260, 370) with directional cast wall shadows & corbels
  for (const sy of [150, 260, 370]) {
    const shG = ctx.createLinearGradient(0, sy + 12, 0, sy + 32);
    shG.addColorStop(0, 'rgba(18, 9, 4, 0.48)');
    shG.addColorStop(1, 'rgba(18, 9, 4, 0)');
    ctx.fillStyle = shG;
    ctx.fillRect(298, sy + 12, 200, 20);
    ctx.fillStyle = '#8A5A3C';
    ctx.fillRect(296, sy, 200, 14);
    ctx.fillStyle = '#C48D5E';
    ctx.fillRect(296, sy, 200, 2.5);
    // Chamfered wooden support corbels with wall contact AO shadow
    for (const cx of [312, 468]) {
      ctx.fillStyle = 'rgba(16, 8, 3, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cx + 3, sy + 14);
      ctx.lineTo(cx + 12, sy + 14);
      ctx.lineTo(cx + 3, sy + 32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#533522';
      ctx.beginPath();
      ctx.moveTo(cx, sy + 14);
      ctx.lineTo(cx + 10, sy + 14);
      ctx.lineTo(cx + 10, sy + 20);
      ctx.quadraticCurveTo(cx + 4, sy + 24, cx, sy + 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(204, 152, 102, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  // Top shelf (y 150): 5 corked apothecary glass specimen jars holding colourful fish
  const topJars = [
    {
      x: 316, waterCol: '#5FC6D8',
      fish: { dir: 1, back: '#FAF8F2', side: '#FFFDF8', belly: '#F4EFE4', fin: '#FF7036', accent: '#FF5622', mark: 'patches' },
    },
    {
      x: 352, waterCol: '#6CD2C4',
      fish: { dir: -1, back: '#247E78', side: '#56D4BD', belly: '#FF9832', fin: '#FF6D30', accent: '#FFE066', mark: 'spots' },
    },
    {
      x: 388, waterCol: '#7AC0DC',
      fish: { dir: 1, back: '#4B782E', side: '#F2C646', belly: '#FAF0C4', fin: '#F05E28', accent: '#283214', mark: 'bars' },
    },
    {
      x: 424, waterCol: '#6BA2E0',
      fish: { dir: -1, back: '#283C7A', side: '#7A8CE2', belly: '#ECEFFA', fin: '#B874FF', accent: '#7FFFD0', mark: 'spots' },
    },
    {
      x: 460, waterCol: '#78CCE0',
      fish: { dir: 1, back: '#3C6C8C', side: '#ECF2F6', belly: '#FFFFFF', fin: '#EB3832', accent: '#F2D66E', mark: 'stripe' },
    },
  ];
  for (const j of topJars) {
    drawFishJar(ctx, { x: j.x, bottomY: 150, w: 28, h: 40, waterCol: j.waterCol, fish: j.fish });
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

  // Bottom shelf (y 370): 3 glass specimen jars with colourful fish & lush terracotta potted fern
  const bottomJars = [
    {
      x: 320, waterCol: '#6AD6CE',
      fish: { dir: 1, back: '#244A64', side: '#6E98B0', belly: '#FF6B32', fin: '#F24834', accent: '#FFE6D4', mark: 'spots' },
    },
    {
      x: 356, waterCol: '#74CEE6',
      fish: { dir: -1, back: '#266038', side: '#94BA44', belly: '#EFE082', fin: '#427A40', accent: '#1D381E', mark: 'bars' },
    },
    {
      x: 392, waterCol: '#69B8E8',
      fish: { dir: 1, back: '#4A8BB5', side: '#C2ECFF', belly: '#F4FAFF', fin: '#7CF2FF', accent: '#36C8F0', mark: 'stripe' },
    },
  ];
  for (const j of bottomJars) {
    drawFishJar(ctx, { x: j.x, bottomY: 370, w: 26, h: 36, waterCol: j.waterCol, fish: j.fish });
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

  // 6. Physically mounted left wall rod rack (chamfered timber cleats, cast wall shadows, brass screw plates, notches & rod wall shadows)
  for (const [ry, rw] of [[292, 74], [442, 66]]) {
    // Wall shadow beneath cleat
    ctx.fillStyle = 'rgba(18, 9, 4, 0.45)';
    ctx.beginPath();
    ctx.roundRect(6, ry + 5, rw + 3, 12, 3);
    ctx.fill();

    // Chamfered walnut cleat bar
    const cg = ctx.createLinearGradient(0, ry, 0, ry + 11);
    cg.addColorStop(0, '#7A4E33');
    cg.addColorStop(0.6, '#563623');
    cg.addColorStop(1, '#3A2316');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#2A170D';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(5, ry, rw, 11, 2.5);
    ctx.fill();
    ctx.stroke();

    // Top bevel edge highlight
    ctx.fillStyle = 'rgba(218, 174, 122, 0.42)';
    ctx.fillRect(7, ry + 1, rw - 4, 1.5);

    // Brass L-bracket end mounts + screw heads anchored into planks
    for (const bx of [8, rw - 4]) {
      ctx.fillStyle = '#B88E3C';
      ctx.fillRect(bx, ry - 3, 5, 16);
      ctx.fillStyle = '#2B1A10';
      ctx.beginPath();
      ctx.arc(bx + 2.5, ry - 0.5, 1.1, 0, Math.PI * 2);
      ctx.arc(bx + 2.5, ry + 11, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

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

    // Soft cast shadow behind rod resting against wall
    ctx.strokeStyle = 'rgba(18, 9, 4, 0.34)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 3.5, 558);
    ctx.lineTo(tx + 3.5, ty + 2);
    ctx.stroke();

    ctx.strokeStyle = r.blank;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(bx, 558);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Cork grip & locking reel seat
    ctx.strokeStyle = r.grip;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(bx + 0.6, 548);
    ctx.lineTo(bx + 3.2, 502);
    ctx.stroke();
    ctx.fillStyle = '#D6AE52';
    ctx.fillRect(bx + 1.5, 496, 5.2, 7);

    // Mounted reel & guide wrap ticks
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

    // Front brass retaining U-cradle clasp wrapping over each rod at the cleats
    for (const [cy, frac] of [[297, (558 - 297) / (558 - ty)], [447, (558 - 447) / (558 - ty)]]) {
      const rx = bx + (tx - bx) * frac;
      ctx.fillStyle = '#2A180D';
      ctx.fillRect(rx - 3.5, cy - 4, 7, 2);
      ctx.strokeStyle = '#C9A04A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rx, cy, 3.2, 0, Math.PI);
      ctx.stroke();
    }
  }

  // 6b. Physically mounted wall hooks holding gravity-hung gear (clear of speech bubble y=196..306 and Ottilie)
  const drawWallHook = (hx, hy) => {
    // Wall shadow beneath mounting plate & hook
    ctx.fillStyle = 'rgba(18, 9, 4, 0.45)';
    ctx.beginPath();
    ctx.roundRect(hx - 4, hy - 8, 12, 22, 3);
    ctx.fill();
    // Forged iron/brass mounting backplate + twin brass screws
    ctx.fillStyle = '#3B281E';
    ctx.strokeStyle = '#1E110B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(hx - 6, hy - 10, 12, 21, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D6AE52';
    ctx.beginPath();
    ctx.arc(hx, hy - 6.5, 1.3, 0, Math.PI * 2);
    ctx.arc(hx, hy + 7.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    // Curved hook shank projecting forward
    ctx.strokeStyle = '#B88E3C';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 1);
    ctx.quadraticCurveTo(hx + 4, hy + 8, hx + 1, hy + 11);
    ctx.quadraticCurveTo(hx - 3, hy + 11, hx - 2.5, hy + 7);
    ctx.stroke();
  };

  // Hook 1 (x=104, y=332): wooden landing net hung by lanyard loop
  drawWallHook(104, 332);
  ctx.strokeStyle = 'rgba(18, 9, 4, 0.36)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(106, 342);
  ctx.lineTo(108, 420);
  ctx.ellipse(108, 444, 18, 26, 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#D9C298';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(104, 341);
  ctx.lineTo(104, 368);
  ctx.stroke();
  ctx.strokeStyle = '#73482C';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(104, 368);
  ctx.lineTo(105, 420);
  ctx.stroke();
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(105, 444, 18, 25, 0.06, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 206, 178, 0.45)';
  ctx.lineWidth = 0.85;
  for (let nx = -10; nx <= 10; nx += 5) {
    ctx.beginPath();
    ctx.moveTo(105 + nx, 423);
    ctx.lineTo(105 + nx * 0.7, 467);
    ctx.stroke();
  }

  // Hook 2 (x=140, y=346): coiled monofilament line hank & hanging shiny spoon lure
  drawWallHook(140, 346);
  ctx.strokeStyle = 'rgba(18, 9, 4, 0.32)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(142, 376, 12, 20, 0.06, 0, Math.PI * 2);
  ctx.stroke();
  for (const [rx, ry, lw] of [[140, 374, 1.8], [139, 375, 1.2], [141, 376, 1.0]]) {
    ctx.strokeStyle = '#E8DFC5';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 11, 19, 0.04, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hook 3 (x=378, y=422 centered cleanly on horizontal wooden dado rail): hanging brass spoon & leather strap
  drawWallHook(378, 422);
  ctx.strokeStyle = 'rgba(18, 9, 4, 0.34)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(380, 433);
  ctx.lineTo(381, 472);
  ctx.stroke();
  ctx.strokeStyle = '#73482C';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(378, 432);
  ctx.lineTo(378, 460);
  ctx.stroke();
  ctx.fillStyle = '#D9B154';
  ctx.strokeStyle = '#6E4F16';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(378, 472, 7, 13, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 250, 224, 0.65)';
  ctx.beginPath();
  ctx.ellipse(376, 468, 2, 5, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // 8. Ottilie behind the counter (before counter front panel)
  drawOttilie(ctx, { x: 250, y: 560, animTime, nodProgress });

  // 7. Rich oak countertop, deep overhang shadow & raised cabinet paneling (x 0-520, y 560-800)
  ctx.fillStyle = '#734930';
  ctx.fillRect(0, 576, 520, 224);
  const underCounterSh = ctx.createLinearGradient(0, 576, 0, 598);
  underCounterSh.addColorStop(0, 'rgba(20, 10, 4, 0.62)');
  underCounterSh.addColorStop(1, 'rgba(20, 10, 4, 0)');
  ctx.fillStyle = underCounterSh;
  ctx.fillRect(0, 576, 520, 22);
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
  // Warm overhead lantern specular reflection pool along countertop
  const counterSheen = ctx.createRadialGradient(250, 563, 12, 250, 563, 180);
  counterSheen.addColorStop(0, 'rgba(255, 226, 160, 0.36)');
  counterSheen.addColorStop(1, 'rgba(255, 226, 160, 0)');
  ctx.fillStyle = counterSheen;
  ctx.fillRect(40, 559, 420, 10);
  ctx.fillStyle = '#DEB07E';
  ctx.fillRect(0, 559, 520, 2);

  // Contact shadows + brass service bell + green cash tin + detailed open counter book
  ctx.fillStyle = 'rgba(24, 12, 6, 0.36)';
  ctx.beginPath();
  ctx.ellipse(412, 560, 14, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(464, 560, 31, 3.0, 0, 0, Math.PI * 2);
  ctx.ellipse(69, 559.5, 45, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#C9A04A';
  ctx.strokeStyle = '#7D5E18';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(412, 557, 11, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFF5D0';
  ctx.beginPath();
  ctx.arc(409, 551, 2.0, 0, Math.PI * 2);
  ctx.fill();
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
