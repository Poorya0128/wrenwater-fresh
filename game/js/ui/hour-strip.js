// Renders the 4-period topbar hour strip with live clock needle and BEST BITES fish glyphs (§4.2).

import { clamp } from '../core/math-kit.js';
import { periodAt } from '../core/game-clock.js';
import { spawnOdds } from '../fishing/spawn-odds.js';

const PERIODS = [
  { id: 'dawn', label: 'DAWN', start: 300, hours: 3 },
  { id: 'day', label: 'DAY', start: 480, hours: 9 },
  { id: 'dusk', label: 'DUSK', start: 1020, hours: 3 },
  { id: 'night', label: 'NIGHT', start: 1200, hours: 6 },
];

const FISH_GLYPH = '<svg viewBox="0 0 18 10" width="14" height="8" aria-hidden="true"><path d="M1 5L5 2v6L1 5zm4 0c2-3.5 7-4 11 0-4 4-9 3.5-11 0z" fill="#F5C542"/></svg>';

function computeBestPeriodScores(oddsCtx) {
  if (!oddsCtx) return { bestIds: ['dusk'], bestLabel: 'DUSK', scores: {} };
  const scores = {};
  let maxScore = 0;
  for (const p of PERIODS) {
    const res = spawnOdds({ ...oddsCtx, period: p.id });
    const top3Sum = res.entries
      .filter((e) => !e.isLegendary)
      .slice(0, 3)
      .reduce((acc, e) => acc + e.weight, 0);
    scores[p.id] = top3Sum;
    if (top3Sum > maxScore) maxScore = top3Sum;
  }
  const threshold = Math.max(0.5, maxScore * 0.72);
  const best = PERIODS.filter((p) => scores[p.id] >= threshold).map((p) => p.id);
  const chosen = best.length ? best : [PERIODS.reduce((a, b) => (scores[b.id] > scores[a.id] ? b : a), PERIODS[0]).id];
  return {
    bestIds: chosen,
    bestLabel: chosen.map((id) => id.toUpperCase()).slice(0, 2).join(' · '),
    scores,
  };
}

/**
 * Computes normalized 0..100% position across the 21-hour day (05:00=300 to 02:00=1560).
 */
export function hourStripPct(minute) {
  const m = clamp(minute, 300, 1560);
  return ((m - 300) / (1560 - 300)) * 100;
}

/**
 * Renders the hour strip inside container el.
 */
export function renderHourStrip(containerEl, { minute, oddsCtx, bestPeriodCache }) {
  if (!containerEl) return;
  const pct = hourStripPct(minute);
  const currentPeriod = periodAt(minute);
  const cacheKey = oddsCtx
    ? `${oddsCtx.waterId}|${oddsCtx.zoneId}|${oddsCtx.depthM.toFixed(1)}|${oddsCtx.weatherId}|${oddsCtx.aurora}|${oddsCtx.lureId}`
    : 'none';

  if (!bestPeriodCache || bestPeriodCache.key !== cacheKey) {
    const computed = computeBestPeriodScores(oddsCtx);
    if (bestPeriodCache) {
      bestPeriodCache.key = cacheKey;
      bestPeriodCache.data = computed;
    }
  }
  const best = bestPeriodCache?.data || { bestIds: ['dusk'], bestLabel: 'DUSK' };

  const stripKey = `${cacheKey}|${currentPeriod}`;
  if (containerEl.__stripKey === stripKey) {
    const marker = containerEl.querySelector('.hour-marker');
    if (marker) {
      marker.style.left = `${pct.toFixed(1)}%`;
      return;
    }
  }
  containerEl.__stripKey = stripKey;

  const labelsHtml = PERIODS.map((p) => {
    const isCurrent = p.id === currentPeriod;
    const isBest = best.bestIds.includes(p.id);
    const colStyle = isCurrent ? 'color:var(--ink-text);' : isBest ? 'color:var(--gold-300);' : '';
    const pip = isBest ? ` ${FISH_GLYPH}` : '';
    return `<span style="${colStyle}">${p.label}${pip}</span>`;
  }).join('');

  containerEl.innerHTML = `
    <div class="hour-strip-labels">${labelsHtml}</div>
    <div class="hour-strip-bar">
      <div class="hs-dawn"></div>
      <div class="hs-day"></div>
      <div class="hs-dusk"></div>
      <div class="hs-night"></div>
      <div class="hour-marker" style="left:${pct.toFixed(1)}%;"></div>
    </div>
    <div class="hour-strip-foot">
      <span>BEST BITES</span>
      <span>${best.bestLabel}</span>
    </div>
  `;
}
