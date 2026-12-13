// Weight rolling, size class, display length, and coin valuation (§2.14 & §9.1).

import { clamp } from '../core/math-kit.js';

const ARCHETYPE_K = {
  perch: 26,
  percoid: 30,
  disc: 22,
  carp: 30,
  minnow: 24,
  pike: 34,
  catfish: 34,
  eel: 36,
  salmonid: 30,
  grayling: 30,
  sculpin: 22,
  angler: 26,
};

const SIZE_MULT = {
  S: 1.0,
  M: 1.15,
  L: 1.35,
  TROPHY: 1.8,
  LEGEND: 1.6,
};

const RARITY_MULT = {
  common: 1.0,
  uncommon: 1.2,
  rare: 1.6,
  legendary: 2.0,
};

/**
 * Rolls a seeded catch weight in lb using f = r^1.7 (§2.14).
 */
export function rollWeight(species, random) {
  const r = random.next();
  const f = Math.pow(r, 1.7);
  const raw = species.minWeight + f * (species.maxWeight - species.minWeight);
  if (raw < 1) {
    return Math.round(raw * 100) / 100;
  }
  return Math.round(raw * 10) / 10;
}

/**
 * Classifies a fish weight as LEGEND, S, M, L, or TROPHY (§2.14).
 */
export function sizeClassOf(species, lb) {
  if (species.rarity === 'legendary') {
    return 'LEGEND';
  }
  const span = Math.max(0.0001, species.maxWeight - species.minWeight);
  const f = clamp((lb - species.minWeight) / span, 0, 1);
  if (f < 0.35) return 'S';
  if (f < 0.70) return 'M';
  if (f < 0.92) return 'L';
  return 'TROPHY';
}

/**
 * Computes display length in whole cm using archetype factor k (§2.14).
 */
export function lengthCm(species, lb) {
  const k = ARCHETYPE_K[species.archetype] ?? 28;
  return Math.round(k * Math.cbrt(Math.max(0.01, lb)));
}

/**
 * Computes rounded integer coin value including size, rarity, clean, and perfect multipliers (§2.14).
 */
export function catchValue(species, lb, bonuses = {}) {
  const sizeClass = sizeClassOf(species, lb);
  const sizeMult = SIZE_MULT[sizeClass] ?? 1.0;
  const rarityMult = RARITY_MULT[species.rarity] ?? 1.0;
  let bonusMult = 1.0;
  if (bonuses?.clean) bonusMult *= 1.1;
  if (bonuses?.perfect) bonusMult *= 1.2;
  const value = Math.round(lb * species.coinPerLb * sizeMult * rarityMult * bonusMult);
  return Math.max(1, value);
}
