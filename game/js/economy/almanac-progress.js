// Pure Almanac entry tracking and 3-seal stamp logic (FIRST, TROPHY, HOUR) (§2.14 & §6.8).

import { bestPeriodForSpecies } from '../data/species-roster.js';

const ORDER = ['FIRST', 'TROPHY', 'HOUR'];

/**
 * Returns sorted list of earned stamps on an AlmanacEntry.
 */
export function stampsFor(entry) {
  if (!entry || !Array.isArray(entry.stamps)) return [];
  return ORDER.filter((s) => entry.stamps.includes(s));
}

/**
 * Counts discovered species and stamps across the playable species list (§6.8).
 */
export function almanacCounts(almanac, playableSpeciesIds) {
  const ids = Array.isArray(playableSpeciesIds) ? playableSpeciesIds : [];
  let fish = 0;
  let stamps = 0;
  for (const id of ids) {
    const entry = almanac?.[id];
    if (entry && entry.count > 0) {
      fish += 1;
      stamps += stampsFor(entry).length;
    }
  }
  return {
    fish,
    fishTotal: ids.length,
    stamps,
    stampsTotal: ids.length * 3,
  };
}

/**
 * Records a landed catch into save.almanac and returns { isNew, newStamps } (§2.14 & §6.8).
 */
export function recordInAlmanac(almanac, record, species, period) {
  const existing = almanac[species.id];
  const isNew = !existing || existing.count === 0;
  const entry = existing || {
    count: 0,
    bestWeightLb: 0,
    bestClass: 'S',
    stamps: [],
    firstDay: record.day,
  };

  entry.count += 1;
  if (record.weightLb > entry.bestWeightLb) {
    entry.bestWeightLb = record.weightLb;
    entry.bestClass = record.sizeClass;
  }

  const newStamps = [];
  if (!entry.stamps.includes('FIRST')) {
    entry.stamps.push('FIRST');
    newStamps.push('FIRST');
  }
  if ((record.sizeClass === 'TROPHY' || record.sizeClass === 'LEGEND') && !entry.stamps.includes('TROPHY')) {
    entry.stamps.push('TROPHY');
    newStamps.push('TROPHY');
  }
  const bestPeriod = bestPeriodForSpecies(species);
  if (period === bestPeriod && !entry.stamps.includes('HOUR')) {
    entry.stamps.push('HOUR');
    newStamps.push('HOUR');
  }

  almanac[species.id] = entry;
  return { isNew, newStamps };
}
