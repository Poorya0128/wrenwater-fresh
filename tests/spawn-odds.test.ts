import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/js/core/seeded-random.js';
import { spawnOdds, topOdds, bestPeriodFor } from '../game/js/fishing/spawn-odds.js';
import { nextBiteDelay } from '../game/js/fishing/bite-director.js';
import { WATERS } from '../game/js/data/waters.js';
import { SPECIES_ROSTER } from '../game/js/data/species-roster.js';
import { LURES } from '../game/js/data/tackle-catalog.js';

describe('spawn-odds', () => {
  it('matches §2.13 worked example shares (63%, 25%, 6%, 2%) and quiet chance (12%)', () => {
    const res = spawnOdds({
      waterId: 'willow',
      zoneId: 'reeds',
      floorM: 4.2,
      depthM: 3.5,
      period: 'dusk',
      weatherId: 'clear',
      aurora: false,
      lureId: 'corn',
      lineId: 'clear-mono',
    });

    const sumChances = res.entries.reduce((s, e) => s + e.chance, 0) + res.quiet;
    assert.ok(Math.abs(sumChances - 1) < 1e-9);
    assert.ok(Math.abs(res.quiet * 100 - 12) <= 1);

    const top = topOdds(res, 4);
    assert.equal(top.length, 4);
    assert.equal(top[0].speciesId, 'dusk-bream');
    assert.equal(top[1].speciesId, 'copper-carp');
    assert.equal(top[2].speciesId, 'moss-tench');
    assert.equal(top[3].speciesId, 'reedline-pike');
    assert.ok(Math.abs(top[0].pct - 63) <= 1);
    assert.ok(Math.abs(top[1].pct - 25) <= 1);
    assert.ok(Math.abs(top[2].pct - 6) <= 1);
    assert.ok(Math.abs(top[3].pct - 2) <= 1);
  });

  it('handles empty zone (A = 0) with quiet = 1, zero NaN, and null nextBiteDelay', () => {
    const res = spawnOdds({
      waterId: 'willow',
      zoneId: 'nonexistent',
      floorM: 3,
      depthM: 1.5,
      period: 'day',
      weatherId: 'clear',
      aurora: false,
      lureId: 'worm',
      lineId: 'cotton',
    });
    assert.equal(res.total, 0);
    assert.equal(res.quiet, 1);
    assert.equal(res.legendStirs, false);
    assert.equal(nextBiteDelay(res, createRandom(1)), null);
    assert.deepEqual(topOdds(res, 4), []);
  });

  it('gives every non-legendary species >= 5% share in its best combo and respects hours, aurora, wary', () => {
    const periods = ['dawn', 'day', 'dusk', 'night'];
    for (const sp of SPECIES_ROSTER) {
      if (sp.rarity === 'legendary') continue;
      let bestShare = 0;
      for (const z of sp.zones) {
        for (const p of periods) {
          if (sp.hours[p] === 0) continue;
          const depthM = sp.depth === 'bottom' ? 5.0 : (sp.depth[0] + sp.depth[1]) * 0.5;
          const floorM = sp.depth === 'bottom' ? 5.2 : depthM + 1.0;
          const weatherId = sp.weather[0] || (sp.waterId === 'frostlight' ? 'snow' : 'clear');
          const res = spawnOdds({
            waterId: sp.waterId,
            zoneId: z,
            floorM,
            depthM,
            period: p,
            weatherId,
            aurora: sp.auroraOnly || sp.auroraBonus > 1,
            lureId: sp.bestLures[0],
            lineId: 'fluoro-ghost',
          });
          const entry = res.entries.find((e) => e.speciesId === sp.id);
          if (entry && entry.share > bestShare) bestShare = entry.share;
        }
      }
      assert.ok(bestShare >= 0.05, `${sp.id} max share was ${(bestShare * 100).toFixed(1)}%`);
    }

    // Hour score 0 never appears
    const duskBreamDay = spawnOdds({
      waterId: 'willow',
      zoneId: 'reeds',
      floorM: 4,
      depthM: 3,
      period: 'day',
      weatherId: 'clear',
      aurora: false,
      lureId: 'corn',
      lineId: 'cotton',
    });
    assert.equal(duskBreamDay.entries.find((e) => e.speciesId === 'dusk-bream')?.weight, 0);

    // Aurora-only species are 0 without aurora
    const noAur = spawnOdds({
      waterId: 'frostlight',
      zoneId: 'shelf',
      floorM: 2.8,
      depthM: 1.5,
      period: 'night',
      weatherId: 'snow',
      aurora: false,
      lureId: 'glow',
      lineId: 'clear-mono',
    });
    assert.equal(noAur.entries.find((e) => e.speciesId === 'starlit-grayling')?.weight, 0);

    // Wary species (Ghost Koi) bites less on Cotton than Fluoro Ghost
    const koiCotton = spawnOdds({
      waterId: 'willow',
      zoneId: 'lily',
      floorM: 2,
      depthM: 1,
      period: 'dawn',
      weatherId: 'clear',
      aurora: false,
      lureId: 'gold',
      lineId: 'cotton',
    }).entries.find((e) => e.speciesId === 'ghost-koi')!.weight;
    const koiFluoro = spawnOdds({
      waterId: 'willow',
      zoneId: 'lily',
      floorM: 2,
      depthM: 1,
      period: 'dawn',
      weatherId: 'clear',
      aurora: false,
      lureId: 'gold',
      lineId: 'fluoro-ghost',
    }).entries.find((e) => e.speciesId === 'ghost-koi')!.weight;
    assert.ok(koiCotton < koiFluoro);
  });

  it('enforces all legendary cap, test case, legendBitten, and topOdds exclusion rules', () => {
    // §2.13 Legendary test case: Old Gilt-Jaw
    const giltCase = spawnOdds({
      waterId: 'willow',
      zoneId: 'hollow',
      floorM: 8.9,
      depthM: 8.0,
      period: 'dusk',
      weatherId: 'drizzle',
      aurora: false,
      lureId: 'gold',
      lineId: 'clear-mono',
    });
    const gilt = giltCase.entries.find((e) => e.speciesId === 'old-gilt-jaw')!;
    assert.ok(gilt.chance >= 0.022 && gilt.chance <= 0.026, `Old Gilt-Jaw chance was ${gilt.chance}`);
    assert.equal(giltCase.legendStirs, true);
    assert.equal(topOdds(giltCase, 10).some((e) => e.speciesId === 'old-gilt-jaw'), false);

    // Frostlight legendary reaches >= 1.5% in best combo
    const lanternCase = spawnOdds({
      waterId: 'frostlight',
      zoneId: 'deep',
      floorM: 10.2,
      depthM: 9.0,
      period: 'night',
      weatherId: 'snow',
      aurora: true,
      lureId: 'glow',
      lineId: 'greenbraid',
    });
    const lantern = lanternCase.entries.find((e) => e.speciesId === 'aurora-lanternjaw')!;
    assert.ok(lantern.chance >= 0.015, `Aurora Lanternjaw chance was ${lantern.chance}`);
    assert.ok(lantern.share <= 0.04 + 1e-9);

    // legendBitten zeroes legendary weight and clears legendStirs
    const bitten = spawnOdds({
      waterId: 'willow',
      zoneId: 'hollow',
      floorM: 8.9,
      depthM: 8.0,
      period: 'dusk',
      weatherId: 'drizzle',
      aurora: false,
      lureId: 'gold',
      lineId: 'clear-mono',
      legendBitten: ['willow'],
    });
    assert.equal(bitten.entries.find((e) => e.speciesId === 'old-gilt-jaw')!.weight, 0);
    assert.equal(bitten.legendStirs, false);

    // Across combinations, no legendary ever exceeds 4% share among fish
    for (const w of WATERS) {
      for (const z of w.zones) {
        for (const p of ['dawn', 'day', 'dusk', 'night']) {
          for (const lure of LURES) {
            const r = spawnOdds({
              waterId: w.id,
              zoneId: z.id,
              floorM: 9,
              depthM: 8,
              period: p,
              weatherId: w.id === 'frostlight' ? 'snow' : 'drizzle',
              aurora: true,
              lureId: lure.id,
              lineId: 'fluoro-ghost',
            });
            for (const e of r.entries) {
              if (e.isLegendary) assert.ok(e.share <= 0.04 + 1e-9);
            }
          }
        }
      }
    }

    assert.ok(['dawn', 'day', 'dusk', 'night'].includes(bestPeriodFor({
      waterId: 'willow',
      zoneId: 'reeds',
      floorM: 4.2,
      depthM: 3.5,
      weatherId: 'clear',
      aurora: false,
      lureId: 'corn',
      lineId: 'clear-mono',
    })));
  });
});
