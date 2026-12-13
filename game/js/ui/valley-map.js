// Owns #valley-map-screen: morning & mid-day travel cards, mini live stage previews, keyboard 1-2/Enter/S/J/Esc (§4.9).

import { formatClock, periodAt } from '../core/game-clock.js';
import { formatInt } from '../core/math-kit.js';
import { playableWaters, waterById } from '../data/waters.js';
import { speciesForWater } from '../data/species-roster.js';
import { weatherById } from '../data/weather-kinds.js';
import { iconSvg } from './icon-set.js';

const PERIODS = ['dawn', 'day', 'dusk', 'night'];

function busiestPeriodsForWater(waterId) {
  const list = speciesForWater(waterId);
  const totals = { dawn: 0, day: 0, dusk: 0, night: 0 };
  let maxScore = 0;
  for (const p of PERIODS) {
    totals[p] = list.reduce((sum, sp) => sum + (sp.hours?.[p] || 0), 0);
    if (totals[p] > maxScore) maxScore = totals[p];
  }
  const thresh = Math.max(1, maxScore * 0.85);
  return PERIODS.filter((p) => totals[p] >= thresh);
}

/**
 * Creates the #valley-map-screen owner controller (§4.9).
 */
export function createValleyMap({
  el,
  onSelectWater,
  onOpenShop,
  onOpenAlmanac,
  onBack,
  renderWaterPreviewCanvas = null,
}) {
  let focusedCardIdx = 0;

  function render({ save, mapMode = 'morning', confirmTitleBack = false }) {
    if (!el || !save) return;
    const waters = playableWaters();
    const canVisitShop = mapMode === 'morning' && !save.firstCastDone;
    const weatherPeriod = periodAt(save.minute);

    const cardsHtml = waters.map((w, idx) => {
      const unlocked = save.unlockedWaters.includes(w.id);
      const isCurrent = mapMode === 'travel' && save.waterId === w.id;
      const wSpecies = speciesForWater(w.id);
      const found = wSpecies.filter((s) => Boolean(save.almanac?.[s.id])).length;
      const busy = busiestPeriodsForWater(w.id);
      const wId = save.weatherToday?.[w.id] || 'clear';
      const weatherObj = weatherById(wId);
      const zoneNames = w.zones.map((z) => z.name.toUpperCase()).join(' · ');

      const hourSegs = PERIODS.map((p) => {
        const fishMark = busy.includes(p) ? '<span class="mhs-fish">◆</span>' : '';
        return `<span class="mhs-seg is-${p} ${p === weatherPeriod ? 'is-now' : ''}">${fishMark}</span>`;
      }).join('');

      let btnHtml = '';
      if (!unlocked) {
        btnHtml = `<button type="button" class="btn btn-coin btn-sm" disabled>NEEDS THE SLED PASS · 1,200</button>`;
      } else if (isCurrent) {
        btnHtml = `<button type="button" class="btn btn-ghost-paper btn-sm" data-water="${w.id}">YOU ARE HERE</button>`;
      } else {
        btnHtml = `<button type="button" class="btn btn-primary btn-sm" data-water="${w.id}">FISH HERE</button>`;
      }

      const focusedCls = idx === focusedCardIdx ? 'is-focused' : '';
      return `
        <article class="water-card paper-panel ${focusedCls} ${unlocked ? '' : 'is-locked'}" data-card-idx="${idx}" data-water-card="${w.id}">
          <div class="wc-preview-wrap">
            <canvas class="wc-preview" data-preview-water="${w.id}" width="270" height="90"></canvas>
            ${unlocked ? '' : `<div class="wc-lock-badge">${iconSvg('lock')} LOCKED</div>`}
          </div>
          <h2 class="wc-name">${w.name}</h2>
          <div class="wc-zones">${w.type.toUpperCase()} · ${zoneNames}</div>
          <div class="wc-counts">${wSpecies.length} FISH · ${found} FOUND</div>
          <div class="wc-hour-strip" title="Peak feeding periods">${hourSegs}</div>
          <div class="wc-weather">
            ${unlocked ? `${iconSvg(wId)}<span>${weatherObj?.name || wId}</span>` : '<span>Ottilie sells the pass at The Bent Hook</span>'}
          </div>
          <div class="wc-btn-row">${btnHtml}</div>
        </article>
      `;
    }).join('');

    const travelHint = mapMode === 'travel'
      ? `PURSE ${formatInt(save.purse)} COIN · TRAVEL COSTS 60 MIN`
      : `PURSE ${formatInt(save.purse)} COIN · ${canVisitShop ? 'SHOP OPEN BEFORE FIRST CAST' : 'FIRST CAST DONE'}`;

    const backHint = confirmTitleBack
      ? 'Press Esc again to return to Title'
      : mapMode === 'travel'
        ? '[Esc] BACK TO FISHING'
        : '[Esc] TITLE';

    el.innerHTML = `
      <div class="map-info-box ink-panel">
        <div class="mib-top">DAY ${save.day} · ${formatClock(save.minute)}</div>
        <div class="mib-sub">${travelHint}</div>
      </div>

      <div class="map-top-actions">
        ${canVisitShop ? `<button type="button" class="btn btn-secondary btn-sm" data-action="shop">THE BENT HOOK [S]</button>` : ''}
        <button type="button" class="btn btn-ghost-paper btn-sm" data-action="almanac">ALMANAC [J]</button>
        <button type="button" class="btn btn-ghost-paper btn-sm" data-action="back">${backHint}</button>
      </div>

      <div class="map-cards-row">${cardsHtml}</div>
    `;

    el.querySelectorAll('.wc-preview').forEach((cv) => {
      if (typeof renderWaterPreviewCanvas === 'function') {
        renderWaterPreviewCanvas(cv, cv.dataset.previewWater, save);
      }
    });

    el.querySelectorAll('[data-water]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onSelectWater?.(e.currentTarget.dataset.water);
      }),
    );

    el.querySelector('[data-action="shop"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenShop?.();
    });
    el.querySelector('[data-action="almanac"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenAlmanac?.();
    });
    el.querySelector('[data-action="back"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onBack?.();
    });
  }

  function handleKey(code, { save, mapMode }) {
    const waters = playableWaters();
    if (code === 'Digit1') {
      focusedCardIdx = 0;
      render({ save, mapMode });
      return true;
    }
    if (code === 'Digit2' && waters.length > 1) {
      focusedCardIdx = 1;
      render({ save, mapMode });
      return true;
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      focusedCardIdx = (focusedCardIdx + 1) % waters.length;
      render({ save, mapMode });
      return true;
    }
    if (code === 'Enter') {
      const chosen = waters[focusedCardIdx] || waters[0];
      if (chosen && save.unlockedWaters.includes(chosen.id)) {
        onSelectWater?.(chosen.id);
      }
      return true;
    }
    if (code === 'KeyS' && mapMode === 'morning' && !save.firstCastDone) {
      onOpenShop?.();
      return true;
    }
    return false;
  }

  return { render, handleKey };
}
