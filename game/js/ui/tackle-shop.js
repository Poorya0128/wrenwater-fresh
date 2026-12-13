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
    ctx.strokeStyle = item.colorHex || '#B98B5A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, H - 10);
    ctx.quadraticCurveTo(W * 0.5, H * 0.35, W - 20, 10);
    ctx.stroke();
    ctx.strokeStyle = item.wrapHex || '#2B2118';
    ctx.lineWidth = 2;
    for (const f of [0.28, 0.52, 0.74]) {
      const rx = 22 + (W - 42) * f;
      const ry = H - 10 - (H - 22) * f;
      ctx.beginPath();
      ctx.moveTo(rx - 2, ry - 4);
      ctx.lineTo(rx + 2, ry + 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#D4B185';
    ctx.beginPath();
    ctx.roundRect(14, H - 16, 26, 7, 3);
    ctx.fill();
  } else if (item.kind === 'reel') {
    ctx.fillStyle = item.colorHex || '#9AA3AE';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FBF5E8';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9C7414';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H * 0.5);
    ctx.lineTo(W * 0.5 + 22, H * 0.5 - 10);
    ctx.stroke();
  } else if (item.kind === 'line') {
    ctx.fillStyle = '#6B5642';
    ctx.fillRect(W * 0.5 - 24, 9, 48, 6);
    ctx.fillRect(W * 0.5 - 24, H - 15, 48, 6);
    ctx.fillStyle = item.colorHex || '#E8E3D5';
    ctx.fillRect(W * 0.5 - 18, 15, 36, H - 30);
    ctx.strokeStyle = 'rgba(43,33,24,0.35)';
    for (let y = 18; y < H - 16; y += 4) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 18, y);
      ctx.lineTo(W * 0.5 + 18, y);
      ctx.stroke();
    }
  } else if (item.kind === 'lure') {
    ctx.strokeStyle = 'rgba(95, 167, 160, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, H * 0.45);
    ctx.lineTo(W - 20, H * 0.45);
    ctx.stroke();
    ctx.fillStyle = item.id === 'glow' ? '#7FFFD0' : item.id === 'corn' || item.id === 'gold' ? '#FFD45A' : item.id === 'spoon' ? '#D8DEE8' : item.id === 'plug' ? '#4FA3D9' : '#D9544D';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.55, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (item.kind === 'float') {
    ctx.strokeStyle = 'rgba(95, 167, 160, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, H * 0.6);
    ctx.lineTo(W - 20, H * 0.6);
    ctx.stroke();
    ctx.fillStyle = item.id === 'feather' ? '#F2C14E' : item.id === 'slider' ? '#FF6A3D' : item.id === 'lantern' ? '#FFD38A' : '#E8443A';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#E9D9B8';
    ctx.strokeStyle = '#6B5642';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(W * 0.5 - 48, 8, 96, H - 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = canvasFont('condensed', 800, 13);
    ctx.fillStyle = '#2B2118';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SLED PASS', W * 0.5, H * 0.5);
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
