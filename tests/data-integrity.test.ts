import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WATERS, waterById } from '../game/js/data/waters.js';
import { SPECIES_ROSTER, speciesForWater } from '../game/js/data/species-roster.js';
import { TACKLE_CATALOG, RODS, REELS, LINES, LURES, FLOATS, PASSES, STARTER_OWNED, itemById } from '../game/js/data/tackle-catalog.js';
import { BITE_HANDS, handById } from '../game/js/data/bite-hands.js';
import { UI_COLORS } from '../game/js/data/ui-colors.js';
import { SKY_KEYFRAMES, WATER_COLORS } from '../game/js/data/sky-palettes.js';
import { OTTILIE_TEXTS } from '../game/js/data/ui-text.js';
import { countContent } from '../game/js/data/content-counts.js';
import { FISH_ARCHETYPES, archetypeById } from '../game/js/fish/fish-archetypes.js';
import { FISH_LOOKS, lookById } from '../game/js/fish/fish-looks.js';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

describe('data-integrity', () => {
  it('defines 2 waters with 3 zones each and 24 unique species (12 per water)', () => {
    assert.equal(WATERS.length, 2);
    for (const w of WATERS) {
      assert.equal(w.zones.length, 3);
      assert.equal(speciesForWater(w.id).length, 12);
    }
    assert.equal(SPECIES_ROSTER.length, 24);
    const ids = new Set(SPECIES_ROSTER.map((s) => s.id));
    assert.equal(ids.size, 24);
  });

  it('validates every species zone, best lure, hand, weight, depth, and hour code', () => {
    for (const sp of SPECIES_ROSTER) {
      const water = waterById(sp.waterId);
      assert.ok(water, `unknown water ${sp.waterId}`);
      const validZoneIds = new Set(water.zones.map((z) => z.id));
      assert.ok(sp.zones.length > 0);
      for (const z of sp.zones) {
        assert.ok(validZoneIds.has(z), `${sp.id} invalid zone ${z}`);
      }
      assert.ok(sp.bestLures.length > 0);
      for (const lId of sp.bestLures) {
        const lure = itemById(lId);
        assert.ok(lure && lure.kind === 'lure', `${sp.id} invalid best lure ${lId}`);
      }
      assert.ok(handById(sp.handId), `${sp.id} invalid hand ${sp.handId}`);
      assert.ok(sp.minWeight > 0 && sp.minWeight < sp.maxWeight);
      if (sp.depth !== 'bottom') {
        assert.ok(Array.isArray(sp.depth) && sp.depth[0] >= 0 && sp.depth[1] <= 10.6 && sp.depth[0] < sp.depth[1]);
      }
      assert.match(sp.hoursCode, /^[0-3]{4}$/);
      const sumHours = sp.hours.dawn + sp.hours.day + sp.hours.dusk + sp.hours.night;
      assert.ok(sumHours > 0, `${sp.id} has no active hour`);
    }
  });

  it('guarantees no empty water: every water, zone, and period has >= 1 active species', () => {
    const periods = ['dawn', 'day', 'dusk', 'night'] as const;
    for (const water of WATERS) {
      const spList = speciesForWater(water.id);
      for (const zone of water.zones) {
        for (const period of periods) {
          const active = spList.filter((sp) => sp.zones.includes(zone.id) && sp.hours[period] > 0);
          assert.ok(active.length > 0, `Empty water: ${water.id}/${zone.id}/${period}`);
        }
      }
    }
  });

  it('validates 31 tackle items, starter prices, rod reach progression, reel drag < 1, lures, and pass', () => {
    assert.equal(TACKLE_CATALOG.length, 31);
    assert.equal(RODS.length, 5);
    assert.equal(REELS.length, 5);
    assert.equal(LINES.length, 6);
    assert.equal(LURES.length, 10);
    assert.equal(FLOATS.length, 4);
    assert.equal(PASSES.length, 1);

    const ids = new Set(TACKLE_CATALOG.map((i) => i.id));
    assert.equal(ids.size, 31);

    for (const item of TACKLE_CATALOG) {
      assert.ok(Number.isInteger(item.price) && item.price >= 0);
      assert.ok(OTTILIE_TEXTS.items[item.id], `Missing Ottilie text for ${item.id}`);
      assert.ok(OTTILIE_TEXTS.items[item.id].length <= 90, `Ottilie text too long for ${item.id}`);
    }
    for (const id of STARTER_OWNED) {
      assert.equal(itemById(id)?.price, 0);
    }

    const sortedRods = [...RODS].sort((a, b) => a.price - b.price);
    for (let i = 1; i < sortedRods.length; i++) {
      assert.ok(sortedRods[i].reachM > sortedRods[i - 1].reachM);
    }
    for (const reel of REELS) {
      assert.ok(reel.dragAt < 1.0);
    }
    for (const lure of LURES) {
      const used = SPECIES_ROSTER.some((sp) => sp.bestLures.includes(lure.id));
      assert.ok(used, `Lure ${lure.id} is not a best lure for any species`);
    }
    assert.equal(PASSES[0].unlocksWater, 'frostlight');
    assert.equal(BITE_HANDS.length, 6);
  });

  it('validates all hex colours in palettes, tackle, and UI tokens', () => {
    for (const [k, v] of Object.entries(UI_COLORS)) {
      assert.match(v, HEX_RE, `Invalid UI color ${k}: ${v}`);
    }
    for (const kf of SKY_KEYFRAMES) {
      for (const field of ['zenith', 'upper', 'horizon', 'haze', 'rim', 'core', 'glow', 'cloudLit', 'cloudShade', 'gradeTint', 'waterMix'] as const) {
        assert.match(kf[field], HEX_RE, `Invalid sky palette ${kf.key}.${field}`);
      }
    }
    for (const wc of Object.values(WATER_COLORS)) {
      for (const hex of Object.values(wc)) {
        assert.match(hex, HEX_RE);
      }
    }
    for (const rod of RODS) {
      assert.match(rod.blankHex, HEX_RE);
      assert.match(rod.wrapHex, HEX_RE);
    }
  });

  it('validates 12 archetypes, all used, and valid looks with hex colours for all 24 species', () => {
    const archKeys = Object.keys(FISH_ARCHETYPES);
    assert.equal(archKeys.length, 12);
    const usedArch = new Set(SPECIES_ROSTER.map((s) => s.archetype));
    assert.equal(usedArch.size, 12);
    for (const key of archKeys) {
      assert.ok(usedArch.has(key), `Unused archetype ${key}`);
    }
    for (const sp of SPECIES_ROSTER) {
      assert.ok(archetypeById(sp.archetype), `Missing archetype for ${sp.id}`);
      const look = lookById(sp.id);
      assert.ok(look, `Missing look for ${sp.id}`);
      for (const f of ['back', 'side', 'belly', 'fin', 'iris'] as const) {
        assert.match(look[f], HEX_RE, `Invalid look hex ${sp.id}.${f}: ${look[f]}`);
      }
    }
    assert.equal(Object.keys(FISH_LOOKS).length, 24);
  });

  it('computes accurate Phase 1 and Phase 3 content counts', () => {
    const phase1 = countContent(['willow'], TACKLE_CATALOG.filter((i) => i.kind !== 'pass').map((i) => i.id));
    assert.deepEqual(phase1, {
      waters: 1,
      zones: 3,
      hours: 4,
      weathers: 5,
      fish: 12,
      hands: 6,
      tackle: 30,
      stamps: 36,
    });
    const phase3 = countContent(['willow', 'frostlight'], TACKLE_CATALOG.map((i) => i.id));
    assert.deepEqual(phase3, {
      waters: 2,
      zones: 6,
      hours: 4,
      weathers: 6,
      fish: 24,
      hands: 6,
      tackle: 31,
      stamps: 72,
    });
  });
});
