// Owns #bottom-bar: state hints, interactive loadout chips, and live content strip (§4.5).

import { playableWaters } from '../data/waters.js';
import { TACKLE_CATALOG, itemById } from '../data/tackle-catalog.js';
import { countContent } from '../data/content-counts.js';
import { iconSvg } from './icon-set.js';

function shortTackleName(item) {
  const parts = item.name.toUpperCase().split(/\s+/);
  if (item.id === 'willow-switch') return 'SWITCH';
  if (item.id === 'tin-clicker') return 'CLICKER';
  if (item.id === 'brass-purr') return 'PURR';
  if (item.id === 'clear-mono') return 'MONO';
  if (item.id === 'garden-worm' || item.id === 'worm') return 'WORM';
  if (item.id === 'sweetcorn-dough' || item.id === 'corn') return 'CORN';
  if (item.id === 'bread') return 'BREAD';
  if (item.id === 'glow') return 'GLOW JIG';
  if (item.id === 'gold') return 'GOLD';
  return parts[0].length >= 4 ? parts[0] : item.name.toUpperCase();
}

function buildHintsHtml(state, showHints) {
  if (!showHints) return '';
  if (state === 'fighting') {
    return `
      <span class="hint-item"><span class="keycap">${iconSvg('mouseLeft')} / SPACE</span><span>REEL</span></span>
      <span class="hint-item"><span class="keycap">A D</span><span>LEAN</span></span>
      <span class="hint-item"><span>KEEP THE NEEDLE GREEN</span></span>
    `;
  }
  if (state === 'waiting' || state === 'biting') {
    return `
      <span class="hint-item"><span class="keycap">${iconSvg('mouseLeft')} / SPACE</span><span>STRIKE ON TAKE</span></span>
      <span class="hint-item"><span class="keycap">R</span><span>REEL IN</span></span>
    `;
  }
  if (state === 'showcase') {
    return `
      <span class="hint-item"><span class="keycap">ANY KEY</span><span>CONTINUE</span></span>
      <span class="hint-item"><span class="keycap">J</span><span>ALMANAC</span></span>
      <span class="hint-item"><span class="keycap">M</span><span>TRAVEL</span></span>
      <span class="hint-item"><span class="keycap">E</span><span>END DAY</span></span>
    `;
  }
  return `
    <span class="hint-item"><span class="keycap">${iconSvg('mouseLeft')} / SPACE</span><span>CAST</span></span>
    <span class="hint-item"><span class="keycap">A D</span><span>AIM</span></span>
    <span class="hint-item"><span class="keycap">T</span><span>HOUR</span></span>
    <span class="hint-item"><span class="keycap">J</span><span>ALMANAC</span></span>
    <span class="hint-item"><span class="keycap">E</span><span>END DAY</span></span>
  `;
}

/**
 * Formats the truthful bottom-bar content strip using countContent() (§4.5).
 */
export function buildContentStripHtml() {
  const playableIds = playableWaters().map((w) => w.id);
  const hasFrost = playableIds.includes('frostlight');
  const shopIds = TACKLE_CATALOG.filter((i) => i.kind !== 'pass' || hasFrost).map((i) => i.id);
  const c = countContent(playableIds, shopIds);
  const waterWord = c.waters === 1 ? 'WATER' : 'WATERS';
  return `
    <span class="strip-num">${c.waters}</span> ${waterWord} ·
    <span class="strip-num">${c.zones}</span> ZONES ·
    <span class="strip-num">${c.hours}</span> HOURS ·
    <span class="strip-num">${c.weathers}</span> WEATHERS ·
    <span class="strip-num">${c.fish}</span> FISH ·
    <span class="strip-num">${c.hands}</span> BITE HANDS ·
    <span class="strip-num">${c.tackle}</span> TACKLE ·
    <span class="strip-num">${c.stamps}</span> ALMANAC STAMPS
  `;
}

/**
 * Creates and owns #bottom-bar DOM updates and chip interactions.
 */
export function createBottomBar({ hintsEl, chipsEl, stripEl, onStepLure, onStepDepth }) {
  let lastKey = '';
  if (stripEl) {
    stripEl.innerHTML = buildContentStripHtml();
  }

  function render({ save, view }) {
    if (!save || !view) return;
    const rod = itemById(save.equipped.rod);
    const reel = itemById(save.equipped.reel);
    const line = itemById(save.equipped.line);
    const lure = itemById(save.equipped.lure);
    const floatItem = itemById(save.equipped.float);
    const canAdjust = view.state === 'ready' || view.state === 'waiting';
    const showHints = save.settings?.controlHints !== false;

    const key = [
      view.state,
      showHints,
      rod.id,
      reel.id,
      line.id,
      lure.id,
      floatItem.id,
      view.depthM.toFixed(1),
      canAdjust,
    ].join('|');

    if (key === lastKey) return;
    lastKey = key;

    if (hintsEl) {
      hintsEl.innerHTML = buildHintsHtml(view.state, showHints);
    }

    if (chipsEl) {
      const disAttr = canAdjust ? '' : 'disabled title="Adjust when ready or waiting"';
      const dragPct = Math.round((reel.dragAt || 0.94) * 100);
      chipsEl.innerHTML = `
        <div class="loadout-chip"><span class="chip-slot">ROD</span><span>${shortTackleName(rod)} ·</span><span class="chip-val">${rod.reachM} m</span></div>
        <div class="loadout-chip"><span class="chip-slot">REEL</span><span>${shortTackleName(reel)} ·</span><span class="chip-val">${dragPct}%</span></div>
        <div class="loadout-chip"><span class="chip-slot">LINE</span><span>${shortTackleName(line)} ·</span><span class="chip-val">${line.strengthLb} lb</span></div>
        <div class="loadout-chip">
          <button type="button" class="chip-step-btn" data-step="lure-prev" ${disAttr} aria-label="Previous lure">◀</button>
          <span class="chip-val">${shortTackleName(lure)}</span>
          <button type="button" class="chip-step-btn" data-step="lure-next" ${disAttr} aria-label="Next lure">▶</button>
          <span class="chip-slot">[Q]</span>
        </div>
        <div class="loadout-chip">
          <span class="chip-slot">DEPTH</span><span class="chip-val">${view.depthM.toFixed(1)} m</span>
          <button type="button" class="chip-step-btn" data-step="depth-up" ${disAttr} aria-label="Shallower">▲</button>
          <button type="button" class="chip-step-btn" data-step="depth-down" ${disAttr} aria-label="Deeper">▼</button>
        </div>
        <div class="loadout-chip"><span class="chip-slot">FLOAT</span><span>${shortTackleName(floatItem)}</span></div>
      `;

      chipsEl.querySelector('[data-step="lure-prev"]')?.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onStepLure?.(-1);
      });
      chipsEl.querySelector('[data-step="lure-next"]')?.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onStepLure?.(1);
      });
      chipsEl.querySelector('[data-step="depth-up"]')?.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onStepDepth?.(-0.5);
      });
      chipsEl.querySelector('[data-step="depth-down"]')?.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onStepDepth?.(0.5);
      });
    }
  }

  return { render };
}
