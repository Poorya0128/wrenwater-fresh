// Daily Ottilie orders generation, reachability filter, target weight, and reward maths (§2.14).

import { clamp } from '../core/math-kit.js';
import { playableWaters, waterById } from '../data/waters.js';
import { itemById } from '../data/tackle-catalog.js';

const RARITY_MULT = {
  common: 1.0,
  uncommon: 1.2,
  rare: 1.6,
  legendary: 2.0,
};

function roundDownStep(val, step) {
  const n = Math.floor(val / step + 1e-9);
  return Number((n * step).toFixed(2));
}

/**
 * Computes exact order target weight in lb (§2.14).
 */
export function orderTarget(species) {
  const min = species.minWeight;
  const max = species.maxWeight;
  const step = max < 1 ? 0.05 : max < 3 ? 0.1 : 0.5;
  const raw = min + 0.70 * (max - min);
  let t = roundDownStep(raw, step);
  const lo = min + 0.5 * (max - min);
  const hi = max - 0.1 * (max - min);
  t = clamp(t, lo, hi);
  t = roundDownStep(t, step);
  if (t <= min) {
    t = Number((roundDownStep(min + step * 1.01, step)).toFixed(2));
  }
  return Math.min(t, max);
}

/**
 * Computes exact order reward in coin using 2.5x median M-class pricing (§2.14).
 */
export function orderReward(species) {
  const rMult = RARITY_MULT[species.rarity] ?? 1.0;
  const raw = 2.5 * species.median * species.coinPerLb * 1.15 * rMult;
  return Math.max(20, Math.round(raw / 10) * 10);
}

/**
 * Returns true if the species has at least one reachable zone or hole with the rod (§2.14).
 */
export function isSpeciesReachableByRod(species, rodItem) {
  const water = waterById(species.waterId);
  if (!water || !rodItem) return false;
  const reach = rodItem.reachM;
  if (water.holes && water.holes.length > 0) {
    return water.holes.some((h) => h.distM <= reach && species.zones.includes(h.zoneId));
  }
  return species.zones.some((zId) => {
    const z = water.zones.find((zone) => zone.id === zId);
    return z && z.startM <= reach;
  });
}

/**
 * Draws two daily orders from reachable, unlocked, playable non-legendary species (§2.14).
 */
export function drawOrders(save, random, playableSpecies) {
  const rod = itemById(save.equipped?.rod);
  const playableIds = new Set(playableWaters().map((w) => w.id));
  const unlocked = new Set(save.unlockedWaters || ['willow']);

  const pool = (playableSpecies || []).filter((sp) => {
    if (sp.rarity === 'legendary') return false;
    if (!playableIds.has(sp.waterId)) return false;
    if (!unlocked.has(sp.waterId)) return false;
    return isSpeciesReachableByRod(sp, rod);
  });

  if (pool.length === 0) return [];
  const chosen = [];
  const remaining = [...pool];
  while (chosen.length < 2 && remaining.length > 0) {
    const idx = random.int(0, remaining.length - 1);
    chosen.push(remaining.splice(idx, 1)[0]);
  }

  return chosen.map((sp, i) => ({
    id: `d${save.day || 1}-o${i + 1}`,
    speciesId: sp.id,
    minWeightLb: orderTarget(sp),
    reward: orderReward(sp),
    filledBy: null,
  }));
}

/**
 * Marks the first open matching order filled by record and returns its orderId or null (§6.8).
 */
export function checkOrders(orders, record) {
  if (!Array.isArray(orders) || !record) return null;
  for (const ord of orders) {
    if (!ord.filledBy && ord.speciesId === record.speciesId && record.weightLb >= ord.minWeightLb) {
      ord.filledBy = record.id;
      return ord.id;
    }
  }
  return null;
}
