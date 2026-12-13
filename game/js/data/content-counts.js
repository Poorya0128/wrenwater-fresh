// Computes true playable content counts for the bottom strip (§4.5).

import { WATERS } from './waters.js';
import { SPECIES_ROSTER } from './species-roster.js';
import { TACKLE_CATALOG } from './tackle-catalog.js';
import { BITE_HANDS } from './bite-hands.js';

/**
 * Counts reachable content across the specified playable waters and offered tackle ids.
 */
export function countContent(playableWaterIds, shopItemIds) {
  const waterSet = new Set(playableWaterIds);
  const waters = WATERS.filter((w) => waterSet.has(w.id));
  const zones = waters.reduce((sum, w) => sum + w.zones.length, 0);

  const weatherSet = new Set();
  for (const w of waters) {
    for (const [weatherId, weight] of Object.entries(w.climates)) {
      if (weight > 0) weatherSet.add(weatherId);
    }
  }

  const fish = SPECIES_ROSTER.filter((s) => waterSet.has(s.waterId)).length;
  const stamps = fish * 3;
  const tackle = Array.isArray(shopItemIds)
    ? shopItemIds.length
    : TACKLE_CATALOG.filter((item) => item.kind !== 'pass' || waterSet.has(item.unlocksWater)).length;

  return {
    waters: waters.length,
    zones,
    hours: 4,
    weathers: weatherSet.size,
    fish,
    hands: BITE_HANDS.length,
    tackle,
    stamps,
  };
}

/**
 * Returns live counts for currently playable waters in waters.js.
 */
export function currentContentCounts() {
  const playableIds = WATERS.filter((w) => w.playable).map((w) => w.id);
  const waterSet = new Set(playableIds);
  const offeredIds = TACKLE_CATALOG
    .filter((item) => item.kind !== 'pass' || waterSet.has(item.unlocksWater))
    .map((item) => item.id);
  return countContent(playableIds, offeredIds);
}
