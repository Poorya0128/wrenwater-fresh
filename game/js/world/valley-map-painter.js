// Paints the parchment Valley Map ("THE TWO WATERS") on 1280x800 and miniature scale (§3.17 & §4.9).

import { canvasFont } from '../core/font-loader.js';
import { createRandom } from '../core/seeded-random.js';
import { waterById } from '../data/waters.js';

const STAINS = [
  [210, 140, 120],
  [980, 110, 150],
  [640, 320, 180],
  [1040, 410, 130],
  [330, 440, 110],
];

const TREES = (() => {
  const rng = createRandom(409);
  const out = [];
  for (let i = 0; i < 42; i++) {
    out.push({
      x: rng.range(110, 430),
      y: rng.range(120, 410),
      r: rng.range(6, 11),
    });
  }
  return out;
})();

function drawMountainPeaks(ctx, peaks) {
  for (const [px, py, pw, ph] of peaks) {
    ctx.fillStyle = 'rgba(220, 212, 198, 0.55)';
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.70)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px - pw * 0.5, py);
    ctx.lineTo(px, py - ph);
    ctx.lineTo(px + pw * 0.5, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hatching on right shaded slope
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.40)';
    ctx.lineWidth = 1;
    for (let h = 1; h <= 4; h++) {
      const f = h / 5;
      ctx.beginPath();
      ctx.moveTo(px + f * 6, py - ph * (1 - f));
      ctx.lineTo(px + pw * 0.42 * f, py - ph * (1 - f) + 10);
      ctx.stroke();
    }

    // Paper-100 snow cap
    ctx.fillStyle = '#FBF5E8';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - pw * 0.16, py - ph * 0.68);
    ctx.lineTo(px, py - ph * 0.74);
    ctx.lineTo(px + pw * 0.16, py - ph * 0.68);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCompassRose(ctx, cx, cy, radius = 26) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? radius : radius * 0.65;
    ctx.fillStyle = i % 2 === 0 ? '#6B5642' : 'rgba(107, 86, 66, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.18) * (len * 0.28), Math.sin(a - 0.18) * (len * 0.28));
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.18) * (len * 0.28), Math.sin(a + 0.18) * (len * 0.28));
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = canvasFont('condensed', 800, 14);
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('N', 0, -radius - 4);
  ctx.restore();
}

function drawPin(ctx, x, y, locked = false) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.arc(x + 1, y + 3, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = locked ? '#6B5642' : '#E0475B';
  ctx.strokeStyle = '#FBF5E8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the full 1280x800 Valley Map background canvas (§3.17).
 */
export function renderValleyMap(ctx, { unlockedWaters = ['willow'], frostyPlayable = false, mapMode = 'morning' } = {}) {
  const frostVisible = Boolean(frostyPlayable ?? waterById('frostlight')?.playable);
  const frostUnlocked = unlockedWaters.includes('frostlight');

  ctx.save();
  // 1. Parchment base + radial gradient + stains
  const bg = ctx.createRadialGradient(640, 320, 80, 640, 380, 780);
  bg.addColorStop(0, '#F6ECD4');
  bg.addColorStop(1, '#E2CFA6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);

  for (const [sx, sy, sr] of STAINS) {
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, sr);
    sg.addColorStop(0, 'rgba(217, 195, 154, 0.28)');
    sg.addColorStop(1, 'rgba(217, 195, 154, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Printed double border inset 24 px
  ctx.strokeStyle = '#6B5642';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 1232, 752);
  ctx.lineWidth = 0.75;
  ctx.strokeRect(30, 30, 1220, 740);

  // Corner quarter-circle ornaments
  for (const [cx, cy, sAng] of [
    [24, 24, 0],
    [1256, 24, Math.PI * 0.5],
    [1256, 776, Math.PI],
    [24, 776, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, sAng, sAng + Math.PI * 0.5);
    ctx.stroke();
  }

  // 2. Title cartouche (x 440-840, y 34-96)
  ctx.fillStyle = '#E9D9B8';
  ctx.strokeStyle = '#6B5642';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(440, 34, 400, 62, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = canvasFont('serif', 400, 32);
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE TWO WATERS', 640, 56);

  ctx.font = canvasFont('serif', 400, 15, true);
  ctx.fillStyle = '#6B5642';
  ctx.fillText(mapMode === 'travel' ? 'travel between unlocked waters · 60 min' : 'a map of the valley', 640, 82);

  // 3. Woods & meadows on left
  for (const t of TREES) {
    ctx.fillStyle = 'rgba(126, 143, 106, 0.55)';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Snowy mountains upper right (x 650-1220, y 100-230)
  drawMountainPeaks(ctx, [
    [760, 210, 140, 92],
    [880, 195, 160, 108],
    [1010, 210, 150, 98],
    [1130, 224, 130, 82],
  ]);

  // Willow Dock lake blob around (484, 360), 280 x 120
  ctx.fillStyle = '#8FC3D9';
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(484, 360, 140, 58, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ripple hatching + tiny dock
  ctx.strokeStyle = 'rgba(47, 111, 116, 0.35)';
  ctx.beginPath();
  ctx.moveTo(410, 355);
  ctx.lineTo(540, 355);
  ctx.moveTo(430, 372);
  ctx.lineTo(525, 372);
  ctx.stroke();
  ctx.fillStyle = '#6B3F2A';
  ctx.fillRect(355, 354, 32, 8);

  // Frostlight Shelf frozen lake around (796, 210), 260 x 100 (or ghostly unbuilt hint if not playable yet)
  ctx.save();
  if (!frostVisible) ctx.globalAlpha = 0.42;
  ctx.fillStyle = '#DCEEFA';
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(796, 218, 128, 48, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Crack lines & three dark ice holes
  ctx.strokeStyle = 'rgba(107, 134, 158, 0.55)';
  ctx.beginPath();
  ctx.moveTo(720, 206);
  ctx.lineTo(790, 224);
  ctx.lineTo(860, 212);
  ctx.stroke();
  ctx.fillStyle = '#1E3A5F';
  for (const [hx, hy] of [[752, 224], [798, 218], [848, 224]]) {
    ctx.beginPath();
    ctx.ellipse(hx, hy, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Dotted sled trail between Willow and Frostlight
  ctx.save();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(484, 360);
  ctx.quadraticCurveTo(640, 290, 796, 218);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Leader lines down to cards (card centres x=495 when 1 water, or x=339 and x=651+145=796 when 2)
  ctx.save();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  if (frostVisible) {
    ctx.moveTo(484, 360);
    ctx.lineTo(484, 500);
    ctx.moveTo(796, 218);
    ctx.lineTo(796, 500);
  } else {
    ctx.moveTo(484, 360);
    ctx.lineTo(640, 500);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Pins
  drawPin(ctx, 484, 360, false);
  if (frostVisible) {
    drawPin(ctx, 796, 218, !frostUnlocked);
  }

  // Compass rose at (130, 420)
  drawCompassRose(ctx, 130, 420, 26);

  ctx.restore();
}

/**
 * Draws a compact hand-drawn parchment Valley Map thumbnail for the shop counter Sled Pass notice (§4.10).
 */
export function renderMiniValleyMap(ctx, w, h) {
  ctx.save();
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#FBF3DF');
  bg.addColorStop(1, '#E6D4AC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#6B5642';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.lineWidth = 0.6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Woodland tree ink stipples on bottom-left corner
  ctx.fillStyle = 'rgba(126, 143, 106, 0.55)';
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.45)';
  ctx.lineWidth = 0.8;
  for (const [tx, ty] of [[18, h * 0.42], [28, h * 0.48], [16, h * 0.56], [48, h * 0.38]]) {
    ctx.beginPath();
    ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Mountains top right with snow caps
  ctx.strokeStyle = '#6B5642';
  ctx.lineWidth = 1;
  for (const [px, py, ph] of [[w * 0.65, h * 0.34, 18], [w * 0.78, h * 0.30, 22], [w * 0.89, h * 0.35, 16]]) {
    ctx.fillStyle = '#D0D9E3';
    ctx.beginPath();
    ctx.moveTo(px - 14, py);
    ctx.lineTo(px, py - ph);
    ctx.lineTo(px + 14, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBF6EB';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - 5, py - ph * 0.65);
    ctx.lineTo(px + 5, py - ph * 0.65);
    ctx.closePath();
    ctx.fill();
  }

  // Willow & Frostlight mini blobs
  ctx.fillStyle = '#8FC3D9';
  ctx.beginPath();
  ctx.ellipse(w * 0.28, h * 0.68, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#DCEEFA';
  ctx.beginPath();
  ctx.ellipse(w * 0.74, h * 0.42, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dotted 60 MIN trail
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.68);
  ctx.lineTo(w * 0.74, h * 0.42);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = canvasFont('condensed', 800, 13);
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'center';
  ctx.fillText('60 MIN', w * 0.51, h * 0.66);

  // Red pin on Willow & dark lock circle on Frostlight
  ctx.fillStyle = '#E0475B';
  ctx.beginPath();
  ctx.arc(w * 0.28, h * 0.68, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2B2118';
  ctx.beginPath();
  ctx.arc(w * 0.74, h * 0.42, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
