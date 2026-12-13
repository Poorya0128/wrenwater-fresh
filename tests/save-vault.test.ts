import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, serializeSave, defaultSettings, defaultStats } from '../game/js/core/save-vault.js';

const KNOWN = {
  waters: ['willow', 'frostlight'],
  tackle: ['willow-switch', 'tin-clicker', 'cotton', 'worm', 'cork'],
  species: ['pebble-perch', 'copper-carp'],
};

function makeValidSave() {
  return {
    version: 1,
    seed: 987654321,
    day: 2,
    screen: 'fishing',
    waterId: 'willow',
    minute: 600,
    rngState: 424242,
    castCount: 3,
    firstCastDone: true,
    purse: 120,
    owned: ['willow-switch', 'tin-clicker', 'cotton', 'worm', 'cork'],
    equipped: {
      rod: 'willow-switch',
      reel: 'tin-clicker',
      line: 'cotton',
      lure: 'worm',
      float: 'cork',
    },
    unlockedWaters: ['willow'],
    weatherToday: { willow: 'clear', frostlight: 'snow' },
    forecast: { willow: 'breezy', frostlight: 'clear' },
    legendBitten: [],
    windSide: 1,
    aurora: false,
    orders: [],
    ledger: { day: 2, startPurse: 120, waters: ['willow'], catches: [], casts: 3, snaps: 0, thrown: 0, snags: 0, spools: 0, summary: null },
    dayClosed: false,
    almanac: { 'pebble-perch': { count: 1, bestWeightLb: 0.9, bestClass: 'M', stamps: ['FIRST'], firstDay: 1 } },
    settings: defaultSettings(),
    stats: defaultStats(),
  };
}

describe('save-vault', () => {
  it('rejects broken JSON, empty strings, wrong versions, unknown ids, and missing required fields', () => {
    assert.equal(parseSave('', KNOWN).ok, false);
    assert.equal(parseSave('{not-json', KNOWN).ok, false);

    const badVer = makeValidSave();
    badVer.version = 2;
    assert.equal(parseSave(serializeSave(badVer), KNOWN).ok, false);

    const missingField = makeValidSave() as Record<string, unknown>;
    delete missingField.purse;
    assert.equal(parseSave(JSON.stringify(missingField), KNOWN).ok, false);

    const badId = makeValidSave();
    badId.waterId = 'nonexistent';
    assert.equal(parseSave(serializeSave(badId), KNOWN).ok, false);
  });

  it('fills missing optional fields with defaults and round-trips without altering seed', () => {
    const partial = makeValidSave() as Record<string, unknown>;
    delete partial.settings;
    delete partial.stats;
    delete partial.forecast;
    delete partial.legendBitten;

    const parsed = parseSave(JSON.stringify(partial), KNOWN);
    assert.equal(parsed.ok, true);
    assert.ok(parsed.save);
    assert.equal(parsed.save.seed, 987654321);
    assert.equal(parsed.save.settings.master, 80);
    assert.equal(parsed.save.stats.days, 0);
    assert.deepEqual(parsed.save.legendBitten, []);
    assert.deepEqual(parsed.save.forecast, parsed.save.weatherToday);

    const roundTrip = parseSave(serializeSave(parsed.save), KNOWN);
    assert.equal(roundTrip.ok, true);
    assert.deepEqual(roundTrip.save, parsed.save);
  });
});
