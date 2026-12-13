// Pure spawn weight, legendary cap, largest-remainder share rounding, and best-period odds (§2.13).

import { speciesForWater } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';

const RARITY_BASE = {
  common: 10,
  uncommon: 4,
  rare: 1.2,
  legendary: 0.35,
};

const HOUR_WEIGHTS = [0, 0.5, 1.0, 1.8];

/**
 * Computes spawn weights, per-roll chances, shares among fish, and quiet probability (§2.13).
 */
export function spawnOdds(oddsState) {
  const {
    waterId,
    zoneId,
    depthM,
    floorM,
    period,
    weatherId,
    aurora = false,
    lureId,
    lineId,
    legendBitten = [],
  } = oddsState;

  const lure = itemById(lureId);
  const line = itemById(lineId);
  const speciesList = speciesForWater(waterId);
  const legendAlreadyBitten = Array.isArray(legendBitten) && legendBitten.includes(waterId);

  const rawEntries = [];
  let nonLegendSum = 0;

  for (const sp of speciesList) {
    const rarityBase = RARITY_BASE[sp.rarity] ?? 1;
    const zoneMatch = sp.zones.includes(zoneId) ? 1 : 0;

    let depthMatch = 0;
    if (zoneMatch > 0) {
      let dMin;
      let dMax;
      if (sp.depth === 'bottom') {
        dMin = Math.max(0, floorM - 0.6);
        dMax = floorM;
      } else {
        dMin = sp.depth[0];
        dMax = sp.depth[1];
      }
      if (depthM >= dMin && depthM <= dMax) {
        depthMatch = 1;
      } else {
        const gap = depthM < dMin ? dMin - depthM : depthM - dMax;
        depthMatch = Math.exp(-(gap * gap) / 1.5);
      }
    }

    const hourScore = sp.hours[period] ?? 0;
    const hourWeight = HOUR_WEIGHTS[hourScore] ?? 0;

    const likesWeather = sp.weather.includes(weatherId);
    const weatherMult = likesWeather ? 1.6 : weatherId === 'storm' ? 0.7 : 1.0;

    let lureMatch = 0.25;
    if (sp.bestLures.includes(lureId)) {
      lureMatch = 3.0;
    } else if (lure && Array.isArray(lure.alsoTakes) && lure.alsoTakes.includes(sp.archetype)) {
      lureMatch = 1.0;
    }
    if (lure && lure.nightBonus > 1 && period === 'night') {
      lureMatch *= lure.nightBonus;
    }

    const waryFactor = sp.wary ? (line?.stealth ?? 0.8) : 1.0;

    let special = 1.0;
    if (sp.rarity === 'legendary') {
      if (legendAlreadyBitten) {
        special = 0;
      } else if (!likesWeather) {
        special *= 0.1;
      }
    }
    if (sp.auroraOnly) {
      special *= aurora ? 3.0 : 0;
    } else if (sp.auroraBonus > 1 && aurora) {
      special *= sp.auroraBonus;
    }

    const weight =
      rarityBase *
      zoneMatch *
      depthMatch *
      hourWeight *
      weatherMult *
      lureMatch *
      waryFactor *
      special;

    const isLegendary = sp.rarity === 'legendary';
    if (!isLegendary) {
      nonLegendSum += weight;
    }
    rawEntries.push({ speciesId: sp.id, weight, isLegendary });
  }

  // Legendary cap: min(w, 0.04 * N) so a legendary never exceeds ~4% and never bites alone
  let total = 0;
  for (const e of rawEntries) {
    if (e.isLegendary) {
      e.weight = Math.min(e.weight, 0.04 * nonLegendSum);
    }
    total += e.weight;
  }

  rawEntries.sort((a, b) => b.weight - a.weight);

  const quiet = total <= 0 ? 1 : 12 / (total + 12);
  const entries = rawEntries.map((e) => ({
    speciesId: e.speciesId,
    weight: e.weight,
    isLegendary: e.isLegendary,
    chance: total <= 0 ? 0 : e.weight / (total + 12),
    share: total <= 0 ? 0 : e.weight / total,
  }));

  const legendStirs = entries.some((e) => e.isLegendary && e.weight > 0);

  return { entries, total, quiet, legendStirs };
}

/**
 * Rounds all positive-weight shares to whole percents via largest remainder (summing to 100),
 * then returns the top n non-legendary species (§2.13).
 */
export function topOdds(oddsResult, n = 4) {
  if (!oddsResult || oddsResult.total <= 0) return [];
  const positive = oddsResult.entries.filter((e) => e.weight > 0);
  if (positive.length === 0) return [];

  const rows = positive.map((e) => {
    const exact = e.share * 100;
    const floored = Math.floor(exact);
    return {
      speciesId: e.speciesId,
      isLegendary: e.isLegendary,
      weight: e.weight,
      pct: floored,
      rem: exact - floored,
    };
  });

  let missing = 100 - rows.reduce((s, r) => s + r.pct, 0);
  const byRem = [...rows].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < byRem.length && missing > 0; i++) {
    byRem[i].pct += 1;
    missing -= 1;
  }

  return rows
    .filter((r) => !r.isLegendary)
    .slice(0, n)
    .map(({ speciesId, pct, weight }) => ({ speciesId, pct, weight }));
}

/**
 * Returns the period ("dawn", "day", "dusk", "night") with the highest top-3 weight sum (§4.2).
 */
export function bestPeriodFor(oddsState) {
  const periods = ['dawn', 'day', 'dusk', 'night'];
  let best = 'dawn';
  let bestScore = -1;
  for (const period of periods) {
    const res = spawnOdds({ ...oddsState, period });
    const top3Sum = res.entries
      .filter((e) => !e.isLegendary)
      .slice(0, 3)
      .reduce((acc, e) => acc + e.weight, 0);
    if (top3Sum > bestScore) {
      bestScore = top3Sum;
      best = period;
    }
  }
  return best;
}
