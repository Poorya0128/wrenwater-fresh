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
  for (let i = 0; i < 38; i++) {
    out.push({
      x: rng.range(95, 415),
      y: rng.range(122, 396),
      r: rng.range(6.5, 11.5),
      kind: i % 3 === 0 ? 'pine' : 'oak',
    });
  }
  return out;
})();

function drawMountainPeaks(ctx, peaks) {
  // Continuous interconnected geological alpine massif (layered back cirque, sculpted asymmetrical facets, wind-corniced snowfields, scree apron, pen-and-ink hachure)
  if (!peaks.length) return;

  // Far atmospheric secondary spurs & saddle ridges behind hero peaks
  ctx.fillStyle = 'rgba(216, 206, 188, 0.72)';
  ctx.beginPath();
  ctx.moveTo(peaks[0][0] - peaks[0][2] * 0.62, peaks[0][1] + 6);
  for (let i = 0; i < peaks.length; i++) {
    const [px, py, pw, ph] = peaks[i];
    const dir = i % 2 === 0 ? -1 : 1;
    ctx.lineTo(px + dir * pw * 0.24, py - ph * 0.72);
    ctx.lineTo(px + dir * pw * 0.04, py - ph * 0.56);
    if (i < peaks.length - 1) {
      const [nx, ny, nw, nh] = peaks[i + 1];
      ctx.lineTo((px + nx) * 0.5, Math.max(py, ny) - Math.min(ph, nh) * 0.44);
    }
  }
  const last = peaks[peaks.length - 1];
  ctx.lineTo(last[0] + last[2] * 0.62, last[1] + 6);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < peaks.length; i++) {
    const [px, py, pw, ph, lean = -0.11] = peaks[i];
    const apexX = px + pw * lean;
    const apexY = py - ph;
    const wLeft = pw * (0.56 + (i % 2) * 0.08);
    const wRight = pw * (0.54 + ((i + 1) % 2) * 0.09);

    // Multi-segmented geological ridge points (sub-shoulder, cirque notch, spur bench)
    const leftUpperX = apexX - wLeft * 0.34;
    const leftUpperY = py - ph * (0.64 + (i % 2) * 0.05);
    const leftBenchX = apexX - wLeft * 0.66;
    const leftBenchY = py - ph * (0.31 + ((i + 1) % 2) * 0.04);
    const rightNotchX = apexX + wRight * 0.28;
    const rightNotchY = py - ph * (0.69 - (i % 2) * 0.04);
    const rightSpurX = apexX + wRight * 0.62;
    const rightSpurY = py - ph * (0.37 + (i % 2) * 0.05);

    // Winding central arête spine offset asymmetrically
    const spineMidX = apexX + pw * (0.04 + lean * 0.15);
    const spineMidY = py - ph * 0.52;
    const spineLowX = px + pw * 0.08;
    const spineLowY = py - ph * 0.18;
    const ridgeToeX = px + pw * 0.11;

    // Soft scree / talus apron shadow along mountain base
    ctx.fillStyle = 'rgba(130, 118, 102, 0.17)';
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.10, py + 2, pw * 0.60, 7.5, 0.03, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit left massif face + cool recessed cirque facet
    ctx.fillStyle = '#ECE4D4';
    ctx.beginPath();
    ctx.moveTo(px - wLeft, py + 2);
    ctx.lineTo(leftBenchX, leftBenchY);
    ctx.lineTo(leftUpperX, leftUpperY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(spineMidX, spineMidY);
    ctx.lineTo(spineLowX, spineLowY);
    ctx.lineTo(ridgeToeX, py + 2);
    ctx.closePath();
    ctx.fill();

    // Subtle secondary lit shelf highlight on left ridge
    ctx.fillStyle = 'rgba(248, 241, 228, 0.55)';
    ctx.beginPath();
    ctx.moveTo(leftUpperX, leftUpperY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(spineMidX, spineMidY);
    ctx.lineTo(leftUpperX + pw * 0.10, leftUpperY + ph * 0.16);
    ctx.closePath();
    ctx.fill();

    // Shaded eastern rock face + darker eastern spur facet
    ctx.fillStyle = '#C9BEAA';
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(rightNotchX, rightNotchY);
    ctx.lineTo(rightSpurX, rightSpurY);
    ctx.lineTo(px + wRight, py + 2);
    ctx.lineTo(ridgeToeX, py + 2);
    ctx.lineTo(spineLowX, spineLowY);
    ctx.lineTo(spineMidX, spineMidY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(148, 134, 114, 0.34)';
    ctx.beginPath();
    ctx.moveTo(spineMidX, spineMidY);
    ctx.lineTo(rightSpurX, rightSpurY);
    ctx.lineTo(px + wRight, py + 2);
    ctx.lineTo(ridgeToeX, py + 2);
    ctx.lineTo(spineLowX, spineLowY);
    ctx.closePath();
    ctx.fill();

    // Wind-carved snow cornice & scree gullies along upper western slope
    ctx.fillStyle = '#FBF5E8';
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(leftUpperX - pw * 0.03, leftUpperY + ph * 0.05);
    ctx.lineTo(apexX - pw * 0.12, py - ph * 0.54);
    ctx.lineTo(apexX - pw * 0.03, py - ph * 0.62);
    ctx.lineTo(spineMidX, spineMidY + ph * 0.04);
    ctx.lineTo(apexX + pw * 0.07, py - ph * 0.68);
    ctx.lineTo(rightNotchX - pw * 0.04, rightNotchY + ph * 0.04);
    ctx.closePath();
    ctx.fill();

    // Cartographic skyline & ridge contour ink
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.76)';
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(px - wLeft, py + 1);
    ctx.lineTo(leftBenchX, leftBenchY);
    ctx.lineTo(leftUpperX, leftUpperY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(rightNotchX, rightNotchY);
    ctx.lineTo(rightSpurX, rightSpurY);
    ctx.lineTo(px + wRight, py + 1);
    ctx.stroke();

    // Winding central arête & tapered cartographic hachures along shaded slope
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.48)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(spineMidX, spineMidY);
    ctx.lineTo(spineLowX, spineLowY);
    ctx.lineTo(ridgeToeX, py);
    ctx.stroke();

    // Left spur crease + eastern scree gullies
    ctx.strokeStyle = 'rgba(107, 86, 66, 0.36)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(leftUpperX, leftUpperY);
    ctx.lineTo(leftUpperX + pw * 0.12, leftUpperY + ph * 0.22);
    for (let h = 1; h <= 7; h++) {
      const f = h / 8;
      const rx = f < 0.48 ? apexX + (spineMidX - apexX) * (f / 0.48) : spineMidX + (spineLowX - spineMidX) * ((f - 0.48) / 0.52);
      const ry = apexY + ph * f * 0.86;
      const hLen = pw * (0.14 + f * 0.24) * (h % 2 === 0 ? 0.82 : 1.05);
      ctx.moveTo(rx + 2, ry);
      ctx.lineTo(rx + hLen, ry + 7 + f * 5);
    }
    ctx.stroke();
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

  // 3. Hand-inked illustrated woodland trees, meadow contours & winding creek on left
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.20)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(155, 290);
  ctx.quadraticCurveTo(225, 265, 315, 325);
  ctx.quadraticCurveTo(360, 355, 420, 352);
  ctx.stroke();

  for (let ti = 0; ti < TREES.length; ti++) {
    const t = TREES[ti];
    // Cast shadow & tapered trunk
    ctx.fillStyle = 'rgba(107, 86, 66, 0.22)';
    ctx.beginPath();
    ctx.ellipse(t.x + 2.8, t.y + t.r * 0.88, t.r * 0.68, 2.2, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6B5642';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y + t.r * 0.28);
    ctx.lineTo(t.x + (ti % 3 - 1) * 0.7, t.y + t.r * 0.88);
    ctx.stroke();

    if (t.kind === 'pine') {
      // Tiered irregular conifer boughs (never a single geometric triangle)
      const lean = (ti % 2 === 0 ? -1 : 1) * 0.08;
      ctx.fillStyle = 'rgba(84, 110, 80, 0.74)';
      ctx.strokeStyle = 'rgba(72, 62, 48, 0.56)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(t.x + t.r * lean, t.y - t.r * 1.18);
      ctx.lineTo(t.x - t.r * 0.38, t.y - t.r * 0.44);
      ctx.lineTo(t.x - t.r * 0.20, t.y - t.r * 0.42);
      ctx.lineTo(t.x - t.r * 0.62, t.y + t.r * 0.04);
      ctx.lineTo(t.x - t.r * 0.36, t.y + t.r * 0.05);
      ctx.lineTo(t.x - t.r * 0.80, t.y + t.r * 0.52);
      ctx.lineTo(t.x + t.r * 0.76, t.y + t.r * 0.50);
      ctx.lineTo(t.x + t.r * 0.38, t.y + t.r * 0.06);
      ctx.lineTo(t.x + t.r * 0.58, t.y + t.r * 0.02);
      ctx.lineTo(t.x + t.r * 0.22, t.y - t.r * 0.44);
      ctx.lineTo(t.x + t.r * 0.40, t.y - t.r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Varied asymmetric broadleaf crown with sunlit side wash
      const ox = (ti % 3 - 1) * 0.18;
      ctx.fillStyle = 'rgba(112, 134, 92, 0.68)';
      ctx.strokeStyle = 'rgba(84, 68, 52, 0.52)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(t.x - t.r * 0.72, t.y + t.r * 0.22);
      ctx.quadraticCurveTo(t.x - t.r * 0.85, t.y - t.r * 0.28, t.x - t.r * (0.32 - ox), t.y - t.r * 0.58);
      ctx.quadraticCurveTo(t.x + t.r * ox, t.y - t.r * 0.95, t.x + t.r * (0.44 + ox), t.y - t.r * 0.54);
      ctx.quadraticCurveTo(t.x + t.r * 0.86, t.y - t.r * 0.16, t.x + t.r * 0.66, t.y + t.r * 0.28);
      ctx.quadraticCurveTo(t.x, t.y + t.r * 0.42, t.x - t.r * 0.72, t.y + t.r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(154, 174, 122, 0.42)';
      ctx.beginPath();
      ctx.arc(t.x - t.r * 0.22, t.y - t.r * 0.24, t.r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Geological alpine massif upper right (varied elevations, asymmetric arêtes)
  drawMountainPeaks(ctx, [
    [742, 214, 152, 78, -0.14],
    [876, 198, 176, 114, -0.09],
    [1018, 208, 162, 92, 0.08],
    [1146, 224, 144, 72, -0.12],
  ]);

  // Willow Dock organic cove shoreline + concentric bathymetry/ripple rings
  const traceWillowShore = (scale = 1) => {
    const s = scale;
    ctx.beginPath();
    ctx.moveTo(484 - 144 * s, 356);
    ctx.bezierCurveTo(484 - 142 * s, 356 - 58 * s, 484 - 84 * s, 356 - 78 * s, 484 - 38 * s, 356 - 62 * s);
    ctx.bezierCurveTo(484 - 6 * s, 356 - 50 * s, 484 + 18 * s, 356 - 70 * s, 484 + 62 * s, 356 - 58 * s);
    ctx.bezierCurveTo(484 + 124 * s, 356 - 42 * s, 484 + 152 * s, 356 - 12 * s, 484 + 136 * s, 356 + 24 * s);
    ctx.bezierCurveTo(484 + 122 * s, 356 + 56 * s, 484 + 64 * s, 356 + 72 * s, 484 + 14 * s, 356 + 60 * s);
    ctx.bezierCurveTo(484 - 34 * s, 356 + 48 * s, 484 - 92 * s, 356 + 64 * s, 484 - 126 * s, 356 + 34 * s);
    ctx.bezierCurveTo(484 - 144 * s, 356 + 18 * s, 484 - 146 * s, 356 + 8 * s, 484 - 144 * s, 356);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(130, 114, 88, 0.22)';
  ctx.save();
  ctx.translate(4, 5);
  traceWillowShore(1.03);
  ctx.fill();
  ctx.restore();

  const wLakeG = ctx.createRadialGradient(475, 350, 12, 484, 360, 145);
  wLakeG.addColorStop(0, '#9AD0E4');
  wLakeG.addColorStop(1, '#6FA9C2');
  ctx.fillStyle = wLakeG;
  traceWillowShore(1);
  ctx.fill();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.80)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 245, 232, 0.45)';
  ctx.lineWidth = 1;
  traceWillowShore(0.87);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(47, 111, 116, 0.20)';
  traceWillowShore(0.72);
  ctx.stroke();

  // Ripple hatching + multi-plank timber dock with pilings & shadow
  ctx.strokeStyle = 'rgba(47, 111, 116, 0.35)';
  ctx.beginPath();
  ctx.moveTo(410, 355);
  ctx.lineTo(540, 355);
  ctx.moveTo(430, 372);
  ctx.lineTo(525, 372);
  ctx.stroke();

  ctx.fillStyle = 'rgba(30, 48, 56, 0.26)';
  ctx.fillRect(351, 357, 36, 9);
  ctx.fillStyle = '#7C4B30';
  ctx.strokeStyle = '#3C2518';
  ctx.lineWidth = 1;
  ctx.fillRect(349, 353, 35, 9);
  ctx.strokeRect(349, 353, 35, 9);
  ctx.beginPath();
  for (let px = 354; px < 383; px += 5) {
    ctx.moveTo(px, 353);
    ctx.lineTo(px, 362);
  }
  ctx.stroke();
  ctx.fillStyle = '#4E301F';
  ctx.fillRect(378, 352, 3, 12);
  ctx.fillRect(363, 352, 3, 12);

  // Frostlight Shelf organic frozen lake shoreline + concentric ice rim + cracks + 3 dark holes
  ctx.save();
  if (!frostVisible) ctx.globalAlpha = 0.42;
  const traceFrostShore = (scale = 1) => {
    const s = scale;
    ctx.beginPath();
    ctx.moveTo(796 - 130 * s, 214);
    ctx.bezierCurveTo(796 - 124 * s, 214 - 46 * s, 796 - 48 * s, 214 - 58 * s, 796 + 4 * s, 214 - 44 * s);
    ctx.bezierCurveTo(796 + 48 * s, 214 - 32 * s, 796 + 86 * s, 214 - 54 * s, 796 + 118 * s, 214 - 22 * s);
    ctx.bezierCurveTo(796 + 140 * s, 214 + 2 * s, 796 + 126 * s, 214 + 44 * s, 796 + 56 * s, 214 + 48 * s);
    ctx.bezierCurveTo(796 - 6 * s, 214 + 52 * s, 796 - 46 * s, 214 + 62 * s, 796 - 98 * s, 214 + 40 * s);
    ctx.bezierCurveTo(796 - 132 * s, 214 + 26 * s, 796 - 136 * s, 214 + 12 * s, 796 - 130 * s, 214);
    ctx.closePath();
  };
  const fLakeG = ctx.createRadialGradient(786, 214, 14, 796, 218, 130);
  fLakeG.addColorStop(0, '#EAF5FC');
  fLakeG.addColorStop(1, '#C5DFEF');
  ctx.fillStyle = fLakeG;
  traceFrostShore(1);
  ctx.fill();
  ctx.strokeStyle = 'rgba(107, 86, 66, 0.80)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 1;
  traceFrostShore(0.87);
  ctx.stroke();

  // Natural frost fracture lines & three staggered irregular broken ice openings
  ctx.strokeStyle = 'rgba(107, 134, 158, 0.52)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(712, 202);
  ctx.lineTo(740, 206);
  ctx.lineTo(784, 212);
  ctx.lineTo(836, 204);
  ctx.lineTo(882, 214);
  ctx.moveTo(796, 226);
  ctx.lineTo(768, 240);
  ctx.stroke();

  const mapHoles = [
    [740, 206, [[-5, -2], [1, -3], [6, -1], [4, 2], [-2, 3], [-6, 1]]],
    [796, 226, [[-6, -1], [0, -3], [5, -2], [6, 1], [1, 3], [-4, 2]]],
    [854, 208, [[-5, -2], [2, -3], [6, 0], [4, 2], [-3, 3], [-5, 0]]],
  ];
  for (const [hx, hy, poly] of mapHoles) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 0.6, 8, 4.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E3A5F';
    ctx.beginPath();
    ctx.moveTo(hx + poly[0][0], hy + poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(hx + poly[i][0], hy + poly[i][1]);
    ctx.closePath();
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

  // Interconnected asymmetric miniature massif top right with shaded facets and snow cornices
  ctx.strokeStyle = '#6B5642';
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  for (const [px, py, ph, lean] of [[w * 0.64, h * 0.34, 17, -4], [w * 0.77, h * 0.30, 23, -2], [w * 0.89, h * 0.35, 15, 3]]) {
    const ax = px + lean;
    ctx.fillStyle = '#EAE2D1';
    ctx.beginPath();
    ctx.moveTo(px - 17, py);
    ctx.lineTo(px - 9, py - ph * 0.52);
    ctx.lineTo(ax, py - ph);
    ctx.lineTo(px + 2, py - ph * 0.46);
    ctx.lineTo(px + 3, py);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C9BEAA';
    ctx.beginPath();
    ctx.moveTo(ax, py - ph);
    ctx.lineTo(px + 9, py - ph * 0.58);
    ctx.lineTo(px + 16, py);
    ctx.lineTo(px + 3, py);
    ctx.lineTo(px + 2, py - ph * 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(px - 17, py);
    ctx.lineTo(px - 9, py - ph * 0.52);
    ctx.lineTo(ax, py - ph);
    ctx.lineTo(px + 9, py - ph * 0.58);
    ctx.lineTo(px + 16, py);
    ctx.stroke();

    ctx.fillStyle = '#FBF6EB';
    ctx.beginPath();
    ctx.moveTo(ax, py - ph);
    ctx.lineTo(ax - 7, py - ph * 0.58);
    ctx.lineTo(ax + 1, py - ph * 0.64);
    ctx.lineTo(ax + 5, py - ph * 0.68);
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
