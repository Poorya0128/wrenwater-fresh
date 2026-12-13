// Owns #top-bar DOM updates and map/almanac/menu click bindings (§4.2).

import { formatClock, periodAt } from '../core/game-clock.js';
import { formatInt } from '../core/math-kit.js';
import { waterById, playableWaters, floorDepthAt, distanceToStageX } from '../data/waters.js';
import { speciesForWater } from '../data/species-roster.js';
import { weatherById } from '../data/weather-kinds.js';
import { almanacCounts } from '../economy/almanac-progress.js';
import { iconSvg } from './icon-set.js';
import { renderHourStrip } from './hour-strip.js';

const PERIOD_COLORS = {
  dawn: 'var(--dawn-400)',
  day: 'var(--sky-300)',
  dusk: 'var(--dusk-400)',
  night: 'var(--night-400)',
};

function weatherEffectText(weatherId, windSide) {
  if (weatherId === 'breezy') {
    const arrow = windSide < 0 ? '←' : '→';
    return `drift 1 m ${arrow}`;
  }
  if (weatherId === 'drizzle') return 'soft ripples · ×1.1';
  if (weatherId === 'fog') return 'take +0.08 s';
  if (weatherId === 'storm') return 'drift 2.5 m · −0.10 s';
  if (weatherId === 'snow') return 'fish run × 0.85';
  return 'calm · no drift';
}

const PLAYABLE_WATERS = playableWaters();
const PLAYABLE_SPECIES_IDS = PLAYABLE_WATERS.flatMap((w) => speciesForWater(w.id).map((s) => s.id));

/**
 * Creates and binds the #top-bar owner controller.
 */
export function createTopBar({ el, onOpenAlmanac, onOpenMap, onOpenMenu }) {
  const bestPeriodCache = { key: '', data: null };
  let lastRenderKey = '';

  function render({ save, view, canTravel }) {
    if (!el || !save) return;
    const water = waterById(save.waterId) || waterById('willow');
    const zone = view?.zone || water.zones[0];
    const floorM = view?.floorM ?? floorDepthAt(water, distanceToStageX(zone.startM));
    const period = periodAt(save.minute);
    const clockText = formatClock(save.minute);
    const weatherId = save.weatherToday?.[water.id] || 'clear';
    const weather = weatherById(weatherId);
    const auroraActive = water.id === 'frostlight' && Boolean(save.aurora);

    const baseKey = [
      water.id,
      zone.id,
      floorM.toFixed(1),
      save.day,
      period,
      weatherId,
      save.windSide,
      auroraActive,
      save.purse,
      Object.keys(save.almanac || {}).length,
      save.unlockedWaters.length,
      canTravel,
      save.equipped.lure,
      view?.depthM?.toFixed(1),
    ].join('|');
    const minKey = `${baseKey}|${Math.floor(save.minute)}`;
    if (minKey === lastRenderKey) return;
    const onlyClockChanged = lastRenderKey && lastRenderKey.startsWith(`${baseKey}|`);
    lastRenderKey = minKey;

    if (onlyClockChanged) {
      const clockNode = el.querySelector('.topbar-day .topbar-line2');
      if (clockNode) clockNode.textContent = `${period.toUpperCase()} · ${clockText}`;
      const hourSlot = el.querySelector('#topbar-hours-slot');
      if (hourSlot) {
        renderHourStrip(hourSlot, {
          minute: save.minute,
          oddsCtx: {
            waterId: water.id,
            zoneId: zone.id,
            depthM: view?.depthM ?? 1.5,
            floorM,
            weatherId,
            aurora: auroraActive,
            lureId: save.equipped.lure,
            lineId: save.equipped.line,
            legendBitten: save.legendBitten || [],
          },
          bestPeriodCache,
        });
      }
      return;
    }

    const counts = almanacCounts(save.almanac, PLAYABLE_SPECIES_IDS);
    const unlockedCount = save.unlockedWaters.filter((id) => PLAYABLE_WATERS.some((w) => w.id === id)).length;
    const travelTitle = canTravel ? 'Valley Map / Travel (M)' : 'Finish this fish to travel (M)';

    const auroraBadge = auroraActive ? '<span class="aurora-pill">AURORA</span>' : '';
    const pCol = PERIOD_COLORS[period] || 'var(--ink-text)';

    el.innerHTML = `
      <div class="topbar-box topbar-wordmark"><div class="wordmark-mini">WRENWATER</div></div>
      <div class="topbar-div"></div>
      <div class="topbar-box topbar-water">
        <div class="topbar-line1">${water.name.toUpperCase()}</div>
        <div class="topbar-line2">${zone.name.toUpperCase()} · ${floorM.toFixed(1)} m DEEP</div>
      </div>
      <div class="topbar-div"></div>
      <div class="topbar-box topbar-day">
        <div class="topbar-big">DAY ${save.day}</div>
        <div class="topbar-line2" style="color:${pCol};">${period.toUpperCase()} · ${clockText}</div>
      </div>
      <div class="topbar-div"></div>
      <div class="topbar-box topbar-hours" id="topbar-hours-slot"></div>
      <div class="topbar-div"></div>
      <div class="topbar-box topbar-weather">
        <span class="topbar-icon">${iconSvg(weatherId)}</span>
        <div class="topbar-col">
          <div class="topbar-line1">${weather.name.toUpperCase()}${auroraBadge}</div>
          <div class="topbar-line2">${weatherEffectText(weatherId, save.windSide)}</div>
        </div>
      </div>
      <div class="topbar-div"></div>
      <div class="topbar-box topbar-purse">
        <span class="topbar-icon">${iconSvg('coin')}</span>
        <div class="topbar-col">
          <div class="topbar-big" style="color:var(--gold-400);">${formatInt(save.purse)}</div>
          <div class="topbar-line2">COIN</div>
        </div>
      </div>
      <div class="topbar-div"></div>
      <button type="button" class="topbar-box topbar-almanac" data-action="almanac" aria-label="Open almanac (J)">
        <span class="topbar-icon">${iconSvg('book')}</span>
        <div class="topbar-col">
          <div class="topbar-line1">${counts.fish}/${counts.fishTotal} FISH</div>
          <div class="topbar-line2" style="color:var(--gold-400);">${counts.stamps}/${counts.stampsTotal} STAMPS</div>
        </div>
      </button>
      <div class="topbar-div"></div>
      <button type="button" class="topbar-map-btn" data-action="map" ${canTravel ? '' : 'disabled'} title="${travelTitle}" aria-label="${travelTitle}">
        ${iconSvg('compass')}<span>${unlockedCount}/${PLAYABLE_WATERS.length}</span><span class="map-key-tag">M</span>
      </button>
      <button type="button" class="icon-btn" data-action="menu" aria-label="Pause menu (Esc)" title="Menu (Esc)">${iconSvg('menu')}</button>
    `;

    const hourSlot = el.querySelector('#topbar-hours-slot');
    renderHourStrip(hourSlot, {
      minute: save.minute,
      oddsCtx: {
        waterId: water.id,
        zoneId: zone.id,
        depthM: view?.depthM ?? 1.5,
        floorM,
        weatherId,
        aurora: auroraActive,
        lureId: save.equipped.lure,
        lineId: save.equipped.line,
        legendBitten: save.legendBitten || [],
      },
      bestPeriodCache,
    });

    el.querySelector('[data-action="almanac"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenAlmanac?.();
    });
    el.querySelector('[data-action="map"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (canTravel) onOpenMap?.();
    });
    el.querySelector('[data-action="menu"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenMenu?.();
    });
  }

  return { render };
}
