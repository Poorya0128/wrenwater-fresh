// Owns #tackle-shop-screen: Ottilie's bubble, counter notices, 6 category tabs, cards, Rig Check, comparisons (§4.10).

import { clamp, formatInt } from '../core/math-kit.js';
import { canvasFont } from '../core/font-loader.js';
import { periodAt } from '../core/game-clock.js';
import { waterById, playableWaters, floorDepthAt, distanceToStageX } from '../data/waters.js';
import { speciesById, speciesForWater } from '../data/species-roster.js';
import { TACKLE_CATALOG, itemById, itemsByKind } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { OTTILIE_TEXTS } from '../data/ui-text.js';
import { ownsItem, canBuy } from '../economy/tackle-locker.js';
import { renderMiniValleyMap } from '../world/valley-map-painter.js';
import { iconSvg } from './icon-set.js';

const BASE_TABS = [
  { kind: 'rod', label: 'RODS', chipLabel: 'ROD' },
  { kind: 'reel', label: 'REELS', chipLabel: 'REEL' },
  { kind: 'line', label: 'LINES', chipLabel: 'LINE' },
  { kind: 'lure', label: 'LURES', chipLabel: 'LURE' },
  { kind: 'float', label: 'FLOATS', chipLabel: 'FLOAT' },
];
const PASS_TAB = { kind: 'pass', label: 'PASS', chipLabel: 'PASS' };

function statRowsFor(item) {
  if (item.kind === 'rod') {
    return [
      { label: 'REACH', pct: (item.reachM / 41) * 100, val: `${item.reachM} m` },
      { label: 'AIM', pct: (item.markWidth / 0.26) * 100, val: item.markWidth.toFixed(2) },
    ];
  }
  if (item.kind === 'reel') {
    return [
      { label: 'SPEED', pct: (item.speed / 2.6) * 100, val: `${item.speed.toFixed(1)} m/s` },
      { label: 'DRAG', pct: item.dragAt * 100, val: `${Math.round(item.dragAt * 100)}%` },
    ];
  }
  if (item.kind === 'line') {
    return [
      { label: 'STRENGTH', pct: (item.strengthLb / 35) * 100, val: `${item.strengthLb} lb` },
      { label: 'STEALTH', pct: item.stealth * 100, val: `${Math.round(item.stealth * 100)}%` },
    ];
  }
  if (item.kind === 'lure') {
    return [
      { label: 'DEPTH', pct: (item.defaultDepthM / 9) * 100, val: `${item.defaultDepthM.toFixed(1)} m` },
      { label: 'SINK', pct: clamp(((item.sinkSpeed || 0.2) / 1.4) * 100, 12, 100), val: item.surfaceOnly ? 'SURFACE' : `${item.sinkSpeed} m/s` },
    ];
  }
  if (item.kind === 'float') {
    return [
      { label: 'BITES', pct: (item.amplitude / 1.8) * 100, val: `${item.amplitude.toFixed(1)}×` },
      { label: 'WINDOW', pct: Math.max(12, ((item.windowBonus + 0.04) / 0.20) * 100), val: `+${item.windowBonus.toFixed(2)} s` },
    ];
  }
  return [
    { label: 'WATER', pct: 100, val: 'FROSTLIGHT' },
    { label: 'HOLES', pct: 100, val: '3 HOLES' },
  ];
}

function drawItemArtCanvas(canvas, item) {
  if (!canvas || !item) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  if (item.kind === 'rod') {
    const rodProfiles = {
      'willow-switch': {
        blank: '#9F6D3E', blankHi: '#C8925A', wrap: '#5B643A', trim: '#D4C29A',
        grip: '#87633E', seat: '#5C442E', reel: '#8B949E', spool: '#DDE3EA',
        archY: -7, nodes: false, rustic: true, starlit: false, evaSplit: false, twoHand: false,
      },
      'reedcane': {
        blank: '#D4B458', blankHi: '#F0DA8A', wrap: '#7D3220', trim: '#C99F42',
        grip: '#D9B57A', seat: '#C69D42', reel: '#C9A04A', spool: '#EFE0B2',
        archY: -5, nodes: true, rustic: false, starlit: false, evaSplit: false, twoHand: false,
      },
      'ashwood': {
        blank: '#8A4528', blankHi: '#CF7E48', wrap: '#382218', trim: '#E0B24C',
        grip: '#C99C6A', seat: '#3D2618', reel: '#525E6B', spool: '#D4A84E',
        archY: -4, nodes: false, rustic: false, starlit: false, evaSplit: true, twoHand: false,
      },
      'heron-carbon': {
        blank: '#27303D', blankHi: '#627B9B', wrap: '#1BB5AC', trim: '#DCE6F0',
        grip: '#262C36', seat: '#188E88', reel: '#C9D3E0', spool: '#1FA6A6',
        archY: -3.5, nodes: false, rustic: false, starlit: false, evaSplit: true, twoHand: false,
      },
      'starlit-spey': {
        blank: '#333880', blankHi: '#6C7EE0', wrap: '#DCE8FF', trim: '#F2CC6B',
        grip: '#DFC592', seat: '#C9A652', reel: '#E0E8F5', spool: '#F2CC6B',
        archY: -4.5, nodes: false, rustic: false, starlit: true, evaSplit: false, twoHand: true,
      },
    };
    const p = rodProfiles[item.id] || {
      blank: item.blankHex || '#B98B5A', blankHi: '#DFC08E', wrap: item.wrapHex || '#6B4426', trim: '#D6B87A',
      grip: '#D4B185', seat: '#9C7414', reel: '#9AA3AE', spool: '#E8EDF2',
      archY: -4, nodes: false, rustic: false, starlit: false, evaSplit: false, twoHand: false,
    };

    const p0 = { x: 10, y: H - 10 };
    const p2 = { x: W - 12, y: 10 };
    const pc = { x: W * 0.52, y: (p0.y + p2.y) * 0.5 + p.archY };
    const qPt = (t) => {
      const m = 1 - t;
      return {
        x: m * m * p0.x + 2 * m * t * pc.x + t * t * p2.x,
        y: m * m * p0.y + 2 * m * t * pc.y + t * t * p2.y,
      };
    };
    const qTan = (t) => {
      const m = 1 - t;
      const dx = 2 * m * (pc.x - p0.x) + 2 * t * (p2.x - pc.x);
      const dy = 2 * m * (pc.y - p0.y) + 2 * t * (p2.y - pc.y);
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft drop shadow beneath rod
    ctx.strokeStyle = 'rgba(43, 33, 24, 0.14)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y + 3);
    ctx.quadraticCurveTo(pc.x, pc.y + 3, p2.x, p2.y + 3);
    ctx.stroke();

    // Tapered rod blank (6 segments from thick butt to slender tip)
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const a = qPt(t0);
      const b = qPt(t1);
      const w = 4.6 - t0 * 3.1;
      ctx.strokeStyle = 'rgba(26, 17, 12, 0.72)';
      ctx.lineWidth = w + 1.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = p.blank;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = p.blankHi;
      ctx.lineWidth = Math.max(0.7, w * 0.34);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - 0.8);
      ctx.lineTo(b.x, b.y - 0.7);
      ctx.stroke();
    }

    // Handle styles (rustic hemp, classic cigar cork, split grip, two-handed spey)
    const drawGripSpan = (tA, tB, w, col) => {
      const a = qPt(tA);
      const b = qPt(tB);
      ctx.strokeStyle = '#2B1D14';
      ctx.lineWidth = w + 1.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    };

    if (p.evaSplit) {
      drawGripSpan(0.0, 0.08, 6.2, p.grip);
      drawGripSpan(0.14, 0.24, 6.0, p.grip);
    } else if (p.twoHand) {
      drawGripSpan(0.0, 0.16, 6.4, p.grip);
      drawGripSpan(0.21, 0.30, 5.8, p.grip);
    } else {
      drawGripSpan(0.02, 0.22, 6.2, p.grip);
    }

    if (p.rustic) {
      // Twine cross-hatch & small bark nubs
      ctx.strokeStyle = '#4A3622';
      ctx.lineWidth = 1.0;
      for (const ft of [0.05, 0.10, 0.15, 0.38, 0.64]) {
        const pt = qPt(ft);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ft < 0.2 ? 3.0 : 2.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Reel seat & metallic butt cap
    drawGripSpan(0.14, 0.20, 6.0, p.seat);
    const buttCap = qPt(0);
    ctx.fillStyle = p.trim;
    ctx.strokeStyle = '#2B1D14';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(buttCap.x, buttCap.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mounted reel beneath seat (distinct spool, wound line, foot & crank handle)
    const seatMid = qPt(0.165);
    const seatTan = qTan(0.165);
    const rPos = { x: seatMid.x - seatTan.y * 8.5, y: seatMid.y + seatTan.x * 8.5 };
    ctx.strokeStyle = p.seat;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(seatMid.x, seatMid.y);
    ctx.lineTo(rPos.x, rPos.y);
    ctx.stroke();

    ctx.fillStyle = p.reel;
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(rPos.x, rPos.y, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.spool;
    ctx.beginPath();
    ctx.arc(rPos.x, rPos.y, 3.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rPos.x, rPos.y);
    ctx.lineTo(rPos.x + 6.5, rPos.y + 2.5);
    ctx.stroke();
    ctx.fillStyle = '#2B2118';
    ctx.beginPath();
    ctx.arc(rPos.x + 7, rPos.y + 2.6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Ferrule rings, silk wraps, bamboo nodes & 6 graduated guides + tip-top
    const guideTs = [0.30, 0.44, 0.58, 0.72, 0.85, 1.0];
    for (let gi = 0; gi < guideTs.length; gi++) {
      const t = guideTs[gi];
      const gp = qPt(t);
      const gt = qTan(t);
      const nx = gt.y;
      const ny = -gt.x;

      // Wrap band + trim accent
      ctx.strokeStyle = p.wrap;
      ctx.lineWidth = 5.4 - t * 2.6;
      ctx.beginPath();
      ctx.moveTo(gp.x - gt.x * 2.4, gp.y - gt.y * 2.4);
      ctx.lineTo(gp.x + gt.x * 2.4, gp.y + gt.y * 2.4);
      ctx.stroke();

      if (p.nodes && gi < guideTs.length - 1) {
        const np = qPt(t - 0.06);
        const nt = qTan(t - 0.06);
        ctx.strokeStyle = '#4A2B12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(np.x + nt.y * 2.6, np.y - nt.x * 2.6);
        ctx.lineTo(np.x - nt.y * 2.6, np.y + nt.x * 2.6);
        ctx.stroke();
      }

      // Guide leg & metallic ring pointing downward beneath blank
      const stand = 5.5 - t * 2.6;
      const rx = gp.x - nx * stand;
      const ry = gp.y - ny * stand;
      ctx.strokeStyle = '#4A4E58';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gp.x - gt.x * 1.6, gp.y - gt.y * 1.6);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5 - t * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Starlit Spey signature sparkle right at the tip-top
    if (p.starlit) {
      ctx.strokeStyle = '#FFF9E2';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p2.x - 4.5, p2.y);
      ctx.lineTo(p2.x + 4.5, p2.y);
      ctx.moveTo(p2.x, p2.y - 4.5);
      ctx.lineTo(p2.x, p2.y + 4.5);
      ctx.stroke();
    }
    ctx.restore();
  } else if (item.kind === 'reel') {
    const cx = W * 0.5;
    const cy = H * 0.54;
    const col = item.colorHex || '#9AA3AE';
    // Mounted reel foot stem & brass seat clamp
    ctx.fillStyle = '#B88E3C';
    ctx.strokeStyle = '#3B281A';
    ctx.lineWidth = 1.1;
    ctx.fillRect(cx - 14, 4, 28, 4.5);
    ctx.strokeRect(cx - 14, 4, 28, 4.5);
    ctx.fillRect(cx - 3, 8, 6, 8);

    // Spool housing gradient + chamfered metal rim + wound line core + spokes + crank arm
    const rg = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 17);
    rg.addColorStop(0, '#F5F7FA');
    rg.addColorStop(0.55, col);
    rg.addColorStop(1, '#3D444E');
    ctx.fillStyle = rg;
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#F2EAD4';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#3B2C20';
    ctx.lineWidth = 1.2;
    for (const a of [0.3, 1.35, 2.4]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
      ctx.lineTo(cx - Math.cos(a) * 10, cy - Math.sin(a) * 10);
      ctx.stroke();
    }

    ctx.fillStyle = '#D9B154';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swept crank arm + turned walnut handle knob
    ctx.strokeStyle = '#C9A04A';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 21, cy - 8);
    ctx.stroke();
    ctx.fillStyle = '#5E3822';
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx + 19, cy - 13, 8, 9, 3);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'line') {
    const cx = W * 0.5;
    // Left/right turned wood/composite spool flanges + core line wraps + loose leader
    const lf = item.colorHex || '#E8E3D5';
    ctx.fillStyle = 'rgba(43, 33, 24, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, H - 5, 34, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wound line drum with cylindrical highlights
    const lg = ctx.createLinearGradient(0, 11, 0, H - 11);
    lg.addColorStop(0, '#FFFDF7');
    lg.addColorStop(0.5, lf);
    lg.addColorStop(1, '#8C8474');
    ctx.fillStyle = lg;
    ctx.strokeStyle = '#3A2C1E';
    ctx.lineWidth = 1.3;
    ctx.fillRect(cx - 22, 11, 44, H - 22);
    ctx.strokeRect(cx - 22, 11, 44, H - 22);

    ctx.strokeStyle = 'rgba(43, 33, 24, 0.25)';
    ctx.lineWidth = 1;
    for (let x = cx - 18; x <= cx + 18; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, 11);
      ctx.lineTo(x, H - 11);
      ctx.stroke();
    }

    // Turned wooden end-caps with bevel rims
    for (const fx of [cx - 29, cx + 22]) {
      const fg = ctx.createLinearGradient(0, 7, 0, H - 7);
      fg.addColorStop(0, '#9E6E44');
      fg.addColorStop(0.5, '#734B2D');
      fg.addColorStop(1, '#4C2E1B');
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#2B1B10';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(fx, 7, 7, H - 14, 2.5);
      ctx.fill();
      ctx.stroke();
    }
    // Loose braided leader tail
    ctx.strokeStyle = lf;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 22, 16);
    ctx.quadraticCurveTo(cx + 42, 12, cx + 52, 26);
    ctx.stroke();
  } else if (item.kind === 'lure') {
    const cx = W * 0.5;
    const cy = H * 0.52;
    // Soft underwater shimmer backdrop line
    ctx.strokeStyle = 'rgba(95, 167, 160, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(22, cy - 1);
    ctx.lineTo(cx - 18, cy - 1);
    ctx.stroke();

    // Brass eyelet & treble hook
    ctx.strokeStyle = '#D9B154';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx - 16, cy, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#3B424C';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + 17, cy + 2, 5, -0.4, Math.PI * 1.15);
    ctx.stroke();

    const col = item.id === 'glow' ? '#7FFFD0' : item.id === 'corn' || item.id === 'gold' ? '#FFD45A' : item.id === 'spoon' ? '#D8DEE8' : item.id === 'plug' ? '#4FA3D9' : item.id === 'cricket' ? '#4E3B2C' : item.id === 'bread' ? '#F4E4BC' : '#D96459';
    const lg = ctx.createLinearGradient(0, cy - 9, 0, cy + 9);
    lg.addColorStop(0, '#FFFDF5');
    lg.addColorStop(0.4, col);
    lg.addColorStop(1, '#3B281E');
    ctx.fillStyle = lg;
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15, 7.5, item.id === 'worm' ? -0.15 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye / rib / shine accent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx - 3, cy - 3, 6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18100C';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 1.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'float') {
    const cx = W * 0.5;
    const cy = H * 0.5;
    // Waterline ripple band
    ctx.strokeStyle = 'rgba(95, 167, 160, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(22, cy + 3);
    ctx.lineTo(W - 22, cy + 3);
    ctx.stroke();

    // Crafted slim quill/balsa stem + painted top crown + brass swivel bottom eye
    const capCol = item.id === 'feather' ? '#F2C14E' : item.id === 'slider' ? '#FF6A3D' : item.id === 'lantern' ? '#FFD38A' : '#E8443A';
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15);
    ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    ctx.fillStyle = '#F7EEDB';
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 7.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 7.5, 6, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.60)';
    ctx.beginPath();
    ctx.ellipse(cx - 2.5, cy - 4.5, 1.8, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stamped parchment & wax-seal Sled Pass ticket
    const px = W * 0.5 - 52;
    ctx.fillStyle = 'rgba(43, 33, 24, 0.16)';
    ctx.beginPath();
    ctx.roundRect(px + 2, 9, 104, H - 14, 6);
    ctx.fill();

    const pg = ctx.createLinearGradient(px, 6, px, H - 6);
    pg.addColorStop(0, '#FDF7E6');
    pg.addColorStop(1, '#E6D4AD');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#7A5E3B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(px, 6, 104, H - 14, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(176, 134, 58, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px + 4, 10, 96, H - 22, 4);
    ctx.stroke();

    // Wax crimson seal on right
    ctx.fillStyle = '#B83932';
    ctx.strokeStyle = '#701E19';
    ctx.beginPath();
    ctx.arc(px + 86, H * 0.5 - 1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = canvasFont('condensed', 800, 13);
    ctx.fillStyle = '#2B2118';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SLED PASS', W * 0.5 - 8, H * 0.5 - 1);
  }
}

function drawRodsCompareCanvas(canvas, { equippedRod, selectedRod, previewWaterId }) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const water = waterById(previewWaterId) || waterById('willow');
  const maxM = 43;
  const dockW = 48;
  const xForM = (m) => dockW + (m / maxM) * (W - dockW - 14);
  const surfY = 18;
  const depthScale = 4.6;

  // Sky strip
  ctx.fillStyle = 'rgba(233, 217, 184, 0.35)';
  ctx.fillRect(0, 0, W, surfY);

  // Zones tinted
  const zTints = ['rgba(95,167,160,0.22)', 'rgba(62,120,168,0.28)', 'rgba(19,57,68,0.34)'];
  water.zones.forEach((z, idx) => {
    const x1 = idx === 0 ? dockW : xForM(z.startM);
    const x2 = idx === 2 ? W : xForM(Math.max(z.endM, z.startM + 10));
    ctx.fillStyle = zTints[idx] || zTints[0];
    ctx.fillRect(x1, surfY, x2 - x1, H - surfY);
    ctx.font = canvasFont('condensed', 800, 13);
    ctx.fillStyle = '#2B2118';
    ctx.textAlign = 'center';
    ctx.fillText(z.short.toUpperCase(), (x1 + x2) * 0.5, surfY + 14);
  });

  // Floor profile
  ctx.fillStyle = 'rgba(75, 94, 62, 0.55)';
  ctx.beginPath();
  ctx.moveTo(dockW, H);
  for (let m = 0; m <= maxM; m += 2) {
    const stX = distanceToStageX(m);
    const fl = floorDepthAt(water, stX);
    ctx.lineTo(xForM(m), Math.min(H, surfY + fl * depthScale));
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Dock / Ice left edge
  ctx.fillStyle = water.id === 'frostlight' ? '#DCEEFA' : '#6B3F2A';
  ctx.fillRect(0, 8, dockW, surfY + 8);

  // Five rod dotted arcs
  for (const r of itemsByKind('rod')) {
    const isSel = r.id === selectedRod?.id;
    const isEq = r.id === equippedRod?.id;
    const tx = xForM(r.reachM);
    ctx.save();
    ctx.strokeStyle = isSel ? '#F2732E' : isEq ? '#137A72' : 'rgba(107, 86, 66, 0.35)';
    ctx.lineWidth = isSel ? 2.4 : isEq ? 2 : 1.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(dockW - 4, surfY - 4);
    ctx.quadraticCurveTo((dockW + tx) * 0.5, 2, tx, surfY);
    ctx.stroke();
    ctx.setLineDash([]);
    if (isSel) {
      ctx.strokeStyle = '#FFF3C4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tx, surfY, 8, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Creates the #tackle-shop-screen owner controller (§4.10).
 */
export function createTackleShop({ el, onBuyItem, onEquipItem, onBack }) {
  let activeTab = 'rod';
  let selectedId = 'willow-switch';
  let previewWaterId = 'willow';
  let ottilieSpeech = OTTILIE_TEXTS.tabs.rod;
  let nudgeTimer = 0;

  function ensureValidSelection(save) {
    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    if (activeTab === 'pass' && !frostPlayable) activeTab = 'rod';
    const items = itemsByKind(activeTab);
    if (!items.some((i) => i.id === selectedId)) {
      const equippedId = save.equipped?.[activeTab];
      selectedId = items.some((i) => i.id === equippedId) ? equippedId : items[0]?.id;
    }
  }

  function renderComparisonBox(save, selectedItem) {
    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    const kind = activeTab;
    const eqItem = itemById(save.equipped?.[kind]);
    let deltaHtml = '';
    if (selectedItem && eqItem && selectedItem.id !== eqItem.id && kind !== 'pass') {
      const afterBuy = save.purse - (ownsItem(save, selectedItem.id) ? 0 : selectedItem.price);
      if (kind === 'rod') {
        const dReach = selectedItem.reachM - eqItem.reachM;
        const dLean = Math.round((selectedItem.leanPower - eqItem.leanPower) * 100);
        const reachStr = dReach >= 0 ? `+${dReach} m` : `${dReach} m`;
        const leanStr = dLean >= 0 ? `+${dLean}%` : `${dLean}%`;
        deltaHtml = `<span class="sc-delta is-teal">${reachStr} REACH · ${leanStr} LEAN</span> <span class="sc-after">AFTER BUY: ${formatInt(Math.max(0, afterBuy))}</span>`;
      } else if (kind === 'line') {
        const dLb = selectedItem.strengthLb - eqItem.strengthLb;
        deltaHtml = `<span class="sc-delta is-teal">${dLb >= 0 ? '+' : ''}${dLb} lb STRENGTH</span> <span class="sc-after">AFTER BUY: ${formatInt(Math.max(0, afterBuy))}</span>`;
      } else if (kind === 'reel') {
        const dSpd = (selectedItem.speed - eqItem.speed).toFixed(1);
        deltaHtml = `<span class="sc-delta is-teal">${Number(dSpd) >= 0 ? '+' : ''}${dSpd} m/s SPEED</span> <span class="sc-after">AFTER BUY: ${formatInt(Math.max(0, afterBuy))}</span>`;
      }
    }

    if (kind === 'rod') {
      const water = waterById(previewWaterId) || waterById('willow');
      const eqMark = eqItem?.markWidth?.toFixed(2) || '0.12';
      const selMark = selectedItem?.markWidth?.toFixed(2) || '0.12';
      const reachZone = [...water.zones].reverse().find((z) => z.startM <= (selectedItem?.reachM || 22)) || water.zones[0];
      const sp = speciesForWater(water.id).find((s) => s.zones.includes(reachZone.id)) || speciesForWater(water.id)[0];
      const sentence = `${(selectedItem?.name || '').toUpperCase()} reaches ${reachZone.name}, where ${sp?.name || 'fish'} feeds.`;

      return `
        <div class="sc-head">
          <div class="sc-title">Reach: ${water.name}</div>
          <div class="sc-deltas">${deltaHtml}</div>
          ${frostPlayable ? `
            <div class="sc-water-toggle">
              <button type="button" data-pw="willow" class="${previewWaterId === 'willow' ? 'is-active' : ''}">WILLOW</button>
              <button type="button" data-pw="frostlight" class="${previewWaterId === 'frostlight' ? 'is-active' : ''}">FROSTLIGHT</button>
            </div>
          ` : ''}
        </div>
        <div class="sc-rod-strip">
          <span>CAST POWER BAR · GOLD MARK ${eqMark} → ${selMark}</span>
          <div class="sc-mini-bar"><span class="sc-mini-mark" style="width:${Math.round((selectedItem?.markWidth || 0.12) * 100)}%;"></span></div>
        </div>
        <canvas id="shop-compare-canvas" width="700" height="74"></canvas>
        <div class="sc-sentence">${sentence}</div>
      `;
    }

    if (kind === 'line') {
      const benchmarks = [
        { name: 'Pebble Perch (1 lb)', id: 'pebble-perch', w: 1.0 },
        { name: 'Dusk Bream (3 lb)', id: 'dusk-bream', w: 3.0 },
        { name: 'Copper Carp (6.2 lb)', id: 'copper-carp', w: 6.2 },
        { name: 'Reedline Pike (11 lb)', id: 'reedline-pike', w: 11 },
        { name: 'Old Gilt-Jaw (26 lb)', id: 'old-gilt-jaw', w: 26 },
      ];
      const lineLb = selectedItem?.strengthLb || 3;
      const rows = benchmarks.map((b) => {
        const sp = speciesById(b.id);
        const load = 0.7 * Math.pow(b.w / sp.median, 0.8) * (sp.lineClass / lineLb);
        const ok = load < 0.85;
        return `<span class="sc-hold-chip ${ok ? 'is-ok' : 'is-no'}">${ok ? '✓' : '✗'} ${b.name}</span>`;
      }).join('');
      return `
        <div class="sc-head"><div class="sc-title">What holds what (${selectedItem?.name || ''})</div><div class="sc-deltas">${deltaHtml}</div></div>
        <div class="sc-hold-grid">${rows}</div>
        <div class="sc-sentence">Line with load under 85% avoids overload spikes during sudden runs.</div>
      `;
    }

    if (kind === 'reel') {
      const bars = itemsByKind('reel').map((r) => {
        const selCls = r.id === selectedItem?.id ? 'is-sel' : '';
        return `
          <div class="sc-reel-row ${selCls}">
            <span class="sc-reel-name">${r.shortName}</span>
            <span class="sc-reel-track"><span class="sc-reel-fill" style="width:${Math.round(r.dragAt * 100)}%;"></span></span>
            <span class="sc-reel-pct">${Math.round(r.dragAt * 100)}% drag · slip ${Math.round(r.slip * 100)}%</span>
          </div>
        `;
      }).join('');
      return `
        <div class="sc-head"><div class="sc-title">When the drag slips</div><div class="sc-deltas">${deltaHtml}</div></div>
        <div class="sc-reel-list">${bars}</div>
      `;
    }

    if (kind === 'lure') {
      const bestFor = speciesForWater(save.waterId || 'willow')
        .concat(frostPlayable ? speciesForWater('frostlight') : [])
        .filter((s) => s.bestLures.includes(selectedItem?.id));
      const chips = bestFor.length
        ? bestFor.map((s) => `<span class="sc-hold-chip is-ok">${s.name} · ${s.depth[0]}–${s.depth[1]} m</span>`).join('')
        : '<span class="sc-sentence">General bait across most zones.</span>';
      return `
        <div class="sc-head"><div class="sc-title">Who bites ${selectedItem?.name || ''}</div><div class="sc-deltas">${deltaHtml}</div></div>
        <div class="sc-hold-grid">${chips}</div>
      `;
    }

    if (kind === 'float') {
      const list = itemsByKind('float').map((f) =>
        `<span class="sc-hold-chip ${f.id === selectedItem?.id ? 'is-ok' : ''}">${f.shortName}: ${f.amplitude}× bite · +${f.windowBonus} s</span>`,
      ).join('');
      return `
        <div class="sc-head"><div class="sc-title">How a tap looks</div><div class="sc-deltas">${deltaHtml}</div></div>
        <div class="sc-hold-grid">${list}</div>
        <div class="sc-sentence">Taller bite amplitude makes early knocks & dips easier to spot.</div>
      `;
    }

    return `
      <div class="sc-head"><div class="sc-title">Frostlight Shelf Expedition Pass</div></div>
      <div class="sc-sentence">Unlocks travel to Frostlight Shelf: 3 ice holes (10.5 m, 22 m, 34 m), 12 winter fish, and aurora nights.</div>
    `;
  }

  function renderRigCheckPanel(save, selectedItem) {
    const water = waterById(save.waterId) || waterById('willow');
    const targetRod = selectedItem?.kind === 'rod' ? selectedItem : itemById(save.equipped.rod);
    const reachZone = [...water.zones].reverse().find((z) => z.startM <= targetRod.reachM) || water.zones[0];
    const eqReel = itemById(save.equipped.reel);
    const eqLine = itemById(save.equipped.line);
    const eqLure = itemById(save.equipped.lure);
    const eqFloat = itemById(save.equipped.float);

    const heaviestClass = speciesForWater(water.id)
      .filter((s) => s.zones.includes(reachZone.id))
      .reduce((m, s) => Math.max(m, s.lineClass || 3), 3);
    const lineOk = eqLine.strengthLb >= heaviestClass * 0.85;
    const lureMatches = speciesForWater(water.id).some(
      (s) => s.zones.includes(reachZone.id) && s.bestLures.includes(eqLure.id),
    );
    const nextReel = itemsByKind('reel').find((r) => r.price > eqReel.price);

    return `
      <div class="shop-rig-check" aria-label="Rig check">
        <div class="rc-title">RIG CHECK · ${reachZone.name.toUpperCase()}</div>
        <button type="button" class="rc-row" data-jump-tab="reel">
          <span>REEL · ${eqReel.shortName} (${Math.round(eqReel.dragAt * 100)}%)${nextReel ? ` · next: ${nextReel.shortName}` : ''} →</span>
        </button>
        <button type="button" class="rc-row ${lineOk ? 'is-ok' : 'is-warn'}" data-jump-tab="line">
          <span>LINE · ${eqLine.strengthLb} lb · ${lineOk ? '✓ Holds zone' : `⚠ ${reachZone.short} needs ${heaviestClass} lb`} →</span>
        </button>
        <button type="button" class="rc-row ${lureMatches ? 'is-ok' : ''}" data-jump-tab="lure">
          <span>LURE · ${eqLure.shortName} · ${lureMatches ? '✓ Matches zone' : 'try zone bait'} →</span>
        </button>
        <button type="button" class="rc-row is-ok" data-jump-tab="float">
          <span>FLOAT · ${eqFloat.shortName} ${eqFloat.amplitude}× · ✓ +${eqFloat.windowBonus.toFixed(2)} s →</span>
        </button>
      </div>
    `;
  }

  function render({ save }) {
    if (!el || !save) return;
    ensureValidSelection(save);

    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    const frostUnlocked = save.unlockedWaters.includes('frostlight');
    const tabs = frostPlayable ? [...BASE_TABS, PASS_TAB] : BASE_TABS;
    const totalCount = frostPlayable ? 31 : 30;
    const ownedShopCount = TACKLE_CATALOG.filter(
      (i) => (i.kind !== 'pass' || frostPlayable) && ownsItem(save, i.id),
    ).length;

    const selectedItem = itemById(selectedId);
    const eqRod = itemById(save.equipped.rod);
    const eqReel = itemById(save.equipped.reel);
    const eqLine = itemById(save.equipped.line);
    const eqLure = itemById(save.equipped.lure);
    const eqFloat = itemById(save.equipped.float);

    // Orders notice on counter front
    const ordersHtml = (save.orders || []).map((o) => {
      const sp = speciesById(o.speciesId);
      const filled = Boolean(o.filledBy);
      return `
        <div class="son-row">
          <span>${filled ? '✓' : '○'} ${sp?.name || o.speciesId} ≥ ${o.minWeightLb} lb</span>
          <span class="son-pay">${formatInt(o.reward)}</span>
        </div>
      `;
    }).join('');

    // Forecast / Mini Map notice
    let forecastNoticeHtml = '';
    if (frostPlayable && !frostUnlocked) {
      const canPass = save.purse >= 1200;
      const label = canPass ? 'SLED PASS · 1,200 COIN →' : `NEED ${formatInt(1200 - save.purse)} MORE`;
      forecastNoticeHtml = `
        <button type="button" class="shop-forecast-notice paper-panel is-pass-flyer" data-jump-tab="pass">
          <canvas id="shop-mini-map-canvas" width="198" height="102"></canvas>
          <div class="sfn-banner">${label}</div>
        </button>
      `;
    } else {
      const wTom = save.forecast?.willow || 'clear';
      const fTom = save.forecast?.frostlight || 'snow';
      forecastNoticeHtml = `
        <div class="shop-forecast-notice paper-panel">
          <div class="son-title">VALLEY FORECAST</div>
          <div class="sfn-row">${iconSvg(wTom)}<span>Willow: ${weatherById(wTom)?.name || wTom}</span></div>
          ${frostPlayable ? `<div class="sfn-row">${iconSvg(fTom)}<span>Frostlight: ${weatherById(fTom)?.name || fTom}</span></div>` : '<div class="sfn-sub">Tomorrow at Willow Dock</div>'}
          <div class="sfn-foot">Day ${save.day + 1} outlook</div>
        </div>
      `;
    }

    // Tabs HTML
    const tabsHtml = tabs.map((t) => {
      const kindItems = itemsByKind(t.kind);
      const ownedK = kindItems.filter((i) => ownsItem(save, i.id)).length;
      const isAct = activeTab === t.kind;
      return `<button type="button" class="tab-pill ${isAct ? 'is-active' : ''}" data-tab="${t.kind}">${t.label} <span class="tab-cnt">${ownedK}/${kindItems.length}</span></button>`;
    }).join('');

    // Grid items
    const tabItems = itemsByKind(activeTab);
    const cardsHtml = tabItems.map((item) => {
      const owned = ownsItem(save, item.id);
      const equipped = save.equipped?.[item.kind] === item.id;
      const isSelected = selectedId === item.id;
      const buyCheck = canBuy(save, item.id);
      const stats = statRowsFor(item);

      let btnHtml = '';
      if (equipped) {
        btnHtml = `<span class="badge-equipped">${iconSvg('check')} EQUIPPED</span>`;
      } else if (owned) {
        btnHtml = `<button type="button" class="btn btn-secondary btn-sm" data-equip="${item.id}">EQUIP</button>`;
      } else if (buyCheck.ok) {
        btnHtml = `<button type="button" class="btn btn-coin btn-sm" data-buy="${item.id}">${iconSvg('coin')} BUY · ${formatInt(item.price)}</button>`;
      } else {
        const diff = Math.max(1, item.price - save.purse);
        btnHtml = `<button type="button" class="btn btn-coin btn-sm" data-buy-refused="${item.id}" aria-disabled="true">NEED ${formatInt(diff)} MORE</button>`;
      }

      const cls = ['item-card', isSelected ? 'is-selected' : '', equipped ? 'is-equipped' : '', owned ? 'is-owned' : '']
        .filter(Boolean)
        .join(' ');
      return `
        <div class="${cls}" data-select-item="${item.id}" tabindex="0">
          <canvas class="item-art-canvas" data-art-id="${item.id}" width="212" height="44"></canvas>
          <div class="ic-name">${item.name}</div>
          <div class="ic-note">${item.note || ''}</div>
          <div class="ic-stats">
            ${stats.map((st) => `
              <div class="ic-stat-row">
                <span class="ic-stat-lbl">${st.label}</span>
                <span class="ic-stat-track"><span class="ic-stat-fill" style="width:${clamp(st.pct, 6, 100).toFixed(0)}%;"></span></span>
                <span class="ic-stat-val">${st.val}</span>
              </div>
            `).join('')}
          </div>
          <div class="ic-actions">${btnHtml}</div>
        </div>
      `;
    }).join('');

    const showRigCheck = activeTab === 'rod' || activeTab === 'reel' || activeTab === 'float';
    const rigCheckHtml = showRigCheck ? renderRigCheckPanel(save, selectedItem) : '';

    // 5 Bottom Rig Chips
    const rigChipsHtml = [
      { kind: 'rod', title: `ROD · ${eqRod.shortName}`, sub: `${eqRod.reachM} m · ${eqRod.markWidth} aim` },
      { kind: 'reel', title: `REEL · ${eqReel.shortName}`, sub: `${eqReel.speed} m/s · ${Math.round(eqReel.dragAt * 100)}%` },
      { kind: 'line', title: `LINE · ${eqLine.shortName}`, sub: `${eqLine.strengthLb} lb · ${Math.round(eqLine.stealth * 100)}%` },
      { kind: 'lure', title: `LURE · ${eqLure.shortName}`, sub: `${eqLure.defaultDepthM} m · ${eqLure.sinkSpeed} m/s` },
      { kind: 'float', title: `FLOAT · ${eqFloat.shortName}`, sub: `${eqFloat.amplitude}× · +${eqFloat.windowBonus} s` },
    ].map((c) => `
      <button type="button" class="shop-rig-chip ${activeTab === c.kind ? 'is-active' : ''}" data-tab="${c.kind}">
        <span class="src-t">${c.title}</span>
        <span class="src-s">${c.sub}</span>
      </button>
    `).join('');

    const shakeStyle = nudgeTimer > 0 && !save.settings?.reduceMotion ? 'transform: translateX(4px);' : '';

    el.innerHTML = `
      <div class="shop-speech-bubble paper-panel">
        <div class="ssb-text">“${ottilieSpeech}”</div>
        <div class="ssb-tail"></div>
      </div>

      <div class="shop-orders-notice paper-panel">
        <div class="son-title">OTTILIE'S ORDERS</div>
        ${ordersHtml}
        <div class="son-foot">Day ${save.day} · Paid at day's end</div>
      </div>

      ${forecastNoticeHtml}

      <section class="shop-main-panel paper-panel" style="${shakeStyle}">
        <div class="shop-header">
          <div>
            <h1 class="shop-title">The Bent Hook</h1>
            <div class="shop-sub">TACKLE & BAIT · OTTILIE BRAMBLEBY, PROPRIETOR</div>
          </div>
          <div class="shop-purse-box">
            <div class="spb-top">${iconSvg('coin')}<span class="spb-num">${formatInt(save.purse)}</span><span class="spb-unit">COIN</span></div>
            <div class="spb-owned">${ownedShopCount}/${totalCount} OWNED</div>
          </div>
        </div>

        <div class="shop-tabs">${tabsHtml}</div>

        <div class="shop-item-grid">${cardsHtml}${rigCheckHtml}</div>

        <div class="shop-compare-box">${renderComparisonBox(save, selectedItem)}</div>

        <div class="shop-bottom-row">
          <button type="button" class="btn btn-ghost-paper shop-back-btn" data-action="back">BACK [Esc]</button>
          <div class="shop-rig-chips">${rigChipsHtml}</div>
        </div>
      </section>
    `;

    // Paint card canvases & mini canvases
    el.querySelectorAll('.item-art-canvas').forEach((cv) => {
      const it = itemById(cv.dataset.artId);
      drawItemArtCanvas(cv, it);
    });
    const rodCanvas = el.querySelector('#shop-compare-canvas');
    if (rodCanvas) {
      drawRodsCompareCanvas(rodCanvas, { equippedRod: eqRod, selectedRod: selectedItem, previewWaterId });
    }
    const miniMapCanvas = el.querySelector('#shop-mini-map-canvas');
    if (miniMapCanvas) {
      renderMiniValleyMap(miniMapCanvas.getContext('2d'), miniMapCanvas.width, miniMapCanvas.height);
    }

    // Event bindings
    el.querySelectorAll('[data-tab]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        activeTab = e.currentTarget.dataset.tab;
        const p = periodAt(save.minute);
        ottilieSpeech = OTTILIE_TEXTS.tabs[activeTab] || OTTILIE_TEXTS.greetings[p] || '';
        ensureValidSelection(save);
        render({ save });
      }),
    );

    el.querySelectorAll('[data-jump-tab]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        activeTab = e.currentTarget.dataset.jumpTab;
        ottilieSpeech = OTTILIE_TEXTS.tabs[activeTab] || '';
        ensureValidSelection(save);
        render({ save });
      }),
    );

    el.querySelectorAll('[data-select-item]').forEach((card) =>
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        selectedId = card.dataset.selectItem;
        ottilieSpeech = OTTILIE_TEXTS.items[selectedId] || OTTILIE_TEXTS.tabs[activeTab] || '';
        render({ save });
      }),
    );

    el.querySelectorAll('[data-buy]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        const itemId = e.currentTarget.dataset.buy;
        selectedId = itemId;
        const ok = onBuyItem?.(itemId);
        if (ok) {
          ottilieSpeech = OTTILIE_TEXTS.purchase;
        }
        render({ save });
      }),
    );

    el.querySelectorAll('[data-buy-refused]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        selectedId = e.currentTarget.dataset.buyRefused;
        ottilieSpeech = OTTILIE_TEXTS.cannotAfford;
        nudgeTimer = 0.25;
        render({ save });
      }),
    );

    el.querySelectorAll('[data-equip]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        const itemId = e.currentTarget.dataset.equip;
        selectedId = itemId;
        onEquipItem?.(itemId);
        ottilieSpeech = OTTILIE_TEXTS.items[itemId] || '';
        render({ save });
      }),
    );

    el.querySelectorAll('[data-pw]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        previewWaterId = e.currentTarget.dataset.pw;
        render({ save });
      }),
    );

    el.querySelector('[data-action="back"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onBack?.();
    });
  }

  function handleKey(code, save) {
    if (!save) return false;
    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    const tabs = frostPlayable ? [...BASE_TABS, PASS_TAB] : BASE_TABS;
    if (code?.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < tabs.length) {
        activeTab = tabs[idx].kind;
        ottilieSpeech = OTTILIE_TEXTS.tabs[activeTab] || '';
        ensureValidSelection(save);
        render({ save });
        return true;
      }
    }
    const items = itemsByKind(activeTab);
    if (code === 'ArrowRight' || code === 'ArrowDown') {
      const i = items.findIndex((x) => x.id === selectedId);
      selectedId = items[(i + 1) % items.length]?.id || selectedId;
      ottilieSpeech = OTTILIE_TEXTS.items[selectedId] || '';
      render({ save });
      return true;
    }
    if (code === 'ArrowLeft' || code === 'ArrowUp') {
      const i = items.findIndex((x) => x.id === selectedId);
      selectedId = items[(i - 1 + items.length) % items.length]?.id || selectedId;
      ottilieSpeech = OTTILIE_TEXTS.items[selectedId] || '';
      render({ save });
      return true;
    }
    if (code === 'Enter') {
      if (ownsItem(save, selectedId)) {
        onEquipItem?.(selectedId);
        ottilieSpeech = OTTILIE_TEXTS.items[selectedId] || '';
      } else {
        const res = canBuy(save, selectedId);
        if (res.ok) {
          onBuyItem?.(selectedId);
          ottilieSpeech = OTTILIE_TEXTS.purchase;
        } else {
          ottilieSpeech = OTTILIE_TEXTS.cannotAfford;
        }
      }
      render({ save });
      return true;
    }
    return false;
  }

  function update(dt) {
    if (nudgeTimer > 0) nudgeTimer = Math.max(0, nudgeTimer - dt);
  }

  function resetSpeech(save) {
    const p = periodAt(save?.minute ?? 360);
    ottilieSpeech = OTTILIE_TEXTS.greetings[p] || OTTILIE_TEXTS.tabs.rod;
    activeTab = 'rod';
    selectedId = save?.equipped?.rod || 'willow-switch';
  }

  function setSelection(tab, itemId) {
    if (tab) activeTab = tab;
    if (itemId) selectedId = itemId;
    if (itemId && OTTILIE_TEXTS.items[itemId]) {
      ottilieSpeech = OTTILIE_TEXTS.items[itemId];
    } else if (tab && OTTILIE_TEXTS.tabs[tab]) {
      ottilieSpeech = OTTILIE_TEXTS.tabs[tab];
    }
  }

  return { render, handleKey, update, resetSpeech, setSelection };
}
