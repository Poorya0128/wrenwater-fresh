// Owns #almanac-overlay: two-page book, water tabs, 12-species grid, details & stamps (§4.12).

import { playableWaters, waterById } from '../data/waters.js';
import { speciesById, speciesForWater } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { handById } from '../data/bite-hands.js';
import { almanacCounts } from '../economy/almanac-progress.js';
import { getFishPortraitUrl } from '../fish/fish-portraits.js';

function formatBest(w) {
  return w < 1 ? `${w.toFixed(2)} lb` : `${w.toFixed(1)} lb`;
}

/**
 * Creates the #almanac-overlay controller (§4.12).
 */
export function createAlmanacBook({ el, onClose }) {
  let activeWaterId = 'willow';
  let selectedSpeciesId = 'pebble-perch';

  function render({ save }) {
    if (!el || !save) return;
    const waters = playableWaters();
    if (!waters.some((w) => w.id === activeWaterId)) {
      activeWaterId = waters[0]?.id || 'willow';
    }
    const waterSpecies = speciesForWater(activeWaterId);
    if (!waterSpecies.some((s) => s.id === selectedSpeciesId)) {
      selectedSpeciesId = waterSpecies[0]?.id;
    }

    const tabsHtml = waters.map((w) => {
      const list = speciesForWater(w.id);
      const found = list.filter((s) => Boolean(save.almanac?.[s.id])).length;
      return `
        <button type="button" class="alm-water-tab ${w.id === activeWaterId ? 'is-active' : ''}" data-alm-water="${w.id}">
          ${w.name.toUpperCase()} ${found}/${list.length}
        </button>
      `;
    }).join('');

    const cardsHtml = waterSpecies.map((sp) => {
      const entry = save.almanac?.[sp.id];
      const known = Boolean(entry && entry.count > 0);
      const portUrl = getFishPortraitUrl(sp.id, 124, 48, { unknown: !known });
      const stamps = entry?.stamps || [];
      const seals = ['FIRST', 'TROPHY', 'HOUR'].map(
        (st) => `<span class="alm-mini-seal ${stamps.includes(st) ? 'is-on' : ''}">${st[0]}</span>`,
      ).join('');
      return `
        <button type="button" class="alm-card ${sp.id === selectedSpeciesId ? 'is-selected' : ''}" data-alm-sp="${sp.id}">
          <img src="${portUrl}" width="124" height="48" alt="${known ? sp.name : 'Unknown fish'}">
          <div class="alm-card-name">${known ? sp.name : '???'}</div>
          <div class="alm-card-seals">${seals}</div>
        </button>
      `;
    }).join('');

    const sp = speciesById(selectedSpeciesId) || waterSpecies[0];
    const entry = save.almanac?.[sp.id];
    const known = Boolean(entry && entry.count > 0);
    const water = waterById(sp.waterId);
    const zoneNames = sp.zones
      .map((zId) => water?.zones?.find((z) => z.id === zId)?.name || zId)
      .join(', ');
    const hand = handById(sp.handId);
    const bigPortUrl = getFishPortraitUrl(sp.id, 280, 112, { unknown: !known });

    const hoursHtml = ['dawn', 'day', 'dusk', 'night'].map((p) => {
      const score = sp.hours?.[p] || 0;
      return `<span class="alm-hr-pill">${p.toUpperCase()} ${'●'.repeat(score)}${'○'.repeat(3 - score)}</span>`;
    }).join('');

    const baitsText = known
      ? sp.bestLures.map((id) => itemById(id)?.name || id).join(', ')
      : 'Catch one to learn favourite baits';
    const weatherText = sp.weather.length
      ? sp.weather.map((id) => weatherById(id)?.name || id).join(', ')
      : 'Any weather';
    const recordText = known
      ? `best ${formatBest(entry.bestWeightLb)} · caught ${entry.count}`
      : 'Not yet caught';

    const stampsBig = ['FIRST', 'TROPHY', 'HOUR'].map((st) => {
      const has = (entry?.stamps || []).includes(st);
      return `<div class="alm-big-seal ${has ? 'is-earned' : ''}"><span>${has ? '✓' : '○'}</span><span>${st}</span></div>`;
    }).join('');

    const playableSpeciesIds = waters.flatMap((w) => speciesForWater(w.id).map((s) => s.id));
    const totals = almanacCounts(save.almanac, playableSpeciesIds);

    el.innerHTML = `
      <div class="alm-shell">
        <div class="alm-tabs-row">${tabsHtml}</div>
        <div class="book-spread paper-panel alm-book">
          <div class="book-gutter"></div>
          <section class="alm-left">
            <div class="alm-grid">${cardsHtml}</div>
            <div class="alm-footer-bar">
              <span>${totals.fish}/${totals.fishTotal} FISH · ${totals.stamps}/${totals.stampsTotal} STAMPS</span>
              <button type="button" class="btn btn-ghost-paper btn-sm" data-action="close">CLOSE [J / Esc]</button>
            </div>
          </section>
          <section class="alm-right">
            <div class="alm-hero-box">
              <img src="${bigPortUrl}" width="280" height="112" alt="${known ? sp.name : 'Unknown fish'}">
            </div>
            <h2 class="alm-sp-name">${known ? sp.name : 'Unknown Species'}</h2>
            <div class="alm-sp-sub">${(water?.name || '').toUpperCase()} · ${zoneNames.toUpperCase()} · ${sp.depth[0]}–${sp.depth[1]} m</div>
            <div class="alm-facts">
              <div class="alm-fact-row"><span class="af-k">BEST HOURS</span><span class="af-v">${hoursHtml}</span></div>
              <div class="alm-fact-row"><span class="af-k">LIKES</span><span class="af-v">${weatherText}</span></div>
              <div class="alm-fact-row"><span class="af-k">BAITS</span><span class="af-v">${baitsText}</span></div>
              <div class="alm-fact-row"><span class="af-k">BITE HAND</span><span class="af-v">${hand?.name || sp.handId} (${hand?.description || ''})</span></div>
              <div class="alm-fact-row"><span class="af-k">RECORD</span><span class="af-v">${recordText}</span></div>
            </div>
            <div class="alm-stamps-row">${stampsBig}</div>
            <div class="alm-note">${known ? sp.note : 'Catch this fish once to record its entry in the Almanac.'}</div>
          </section>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-alm-water]').forEach((b) =>
      b.addEventListener('click', (e) => {
        activeWaterId = e.currentTarget.dataset.almWater;
        render({ save });
      }),
    );
    el.querySelectorAll('[data-alm-sp]').forEach((b) =>
      b.addEventListener('click', (e) => {
        selectedSpeciesId = e.currentTarget.dataset.almSp;
        render({ save });
      }),
    );
    el.querySelector('[data-action="close"]')?.addEventListener('click', () => onClose?.());
  }

  function handleKey(code, save) {
    const waters = playableWaters();
    if (code === 'Digit1') {
      activeWaterId = waters[0]?.id || 'willow';
      render({ save });
      return true;
    }
    if (code === 'Digit2' && waters[1]) {
      activeWaterId = waters[1].id;
      render({ save });
      return true;
    }
    const list = speciesForWater(activeWaterId);
    const idx = Math.max(0, list.findIndex((s) => s.id === selectedSpeciesId));
    if (code === 'ArrowRight') {
      selectedSpeciesId = list[(idx + 1) % list.length].id;
      render({ save });
      return true;
    }
    if (code === 'ArrowLeft') {
      selectedSpeciesId = list[(idx - 1 + list.length) % list.length].id;
      render({ save });
      return true;
    }
    if (code === 'ArrowDown') {
      selectedSpeciesId = list[(idx + 3) % list.length].id;
      render({ save });
      return true;
    }
    if (code === 'ArrowUp') {
      selectedSpeciesId = list[(idx - 3 + list.length) % list.length].id;
      render({ save });
      return true;
    }
    return false;
  }

  return { render, handleKey };
}
