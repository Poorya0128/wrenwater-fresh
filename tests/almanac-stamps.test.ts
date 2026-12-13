import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES_ROSTER, speciesById } from '../game/js/data/species-roster.js';
import { recordInAlmanac, stampsFor, almanacCounts } from '../game/js/economy/almanac-progress.js';

describe('almanac-stamps (§9.1)', () => {
  it('awards FIRST, TROPHY, and HOUR once without duplicates and counts 72 total stamps', () => {
    const almanac = {};
    const carp = speciesById('copper-carp'); // best period: dusk

    const r1 = recordInAlmanac(almanac, { day: 1, weightLb: 5.0, sizeClass: 'M' }, carp, 'day');
    assert.equal(r1.isNew, true);
    assert.deepEqual(r1.newStamps, ['FIRST']);

    // Catching again at day yields no new stamps
    const r2 = recordInAlmanac(almanac, { day: 1, weightLb: 6.0, sizeClass: 'M' }, carp, 'day');
    assert.equal(r2.isNew, false);
    assert.deepEqual(r2.newStamps, []);

    // Catching trophy at dusk awards both TROPHY and HOUR once
    const r3 = recordInAlmanac(almanac, { day: 2, weightLb: 11.8, sizeClass: 'TROPHY' }, carp, 'dusk');
    assert.equal(r3.isNew, false);
    assert.deepEqual(r3.newStamps, ['TROPHY', 'HOUR']);
    assert.deepEqual(stampsFor(almanac['copper-carp']), ['FIRST', 'TROPHY', 'HOUR']);

    // Duplicate trophy + hour grants nothing
    const r4 = recordInAlmanac(almanac, { day: 3, weightLb: 11.9, sizeClass: 'TROPHY' }, carp, 'dusk');
    assert.deepEqual(r4.newStamps, []);

    const fullCounts = almanacCounts(almanac, SPECIES_ROSTER.map((s) => s.id));
    assert.equal(fullCounts.fishTotal, 24);
    assert.equal(fullCounts.stampsTotal, 72);
    assert.equal(fullCounts.fish, 1);
    assert.equal(fullCounts.stamps, 3);
  });

  it('awards TROPHY on LEGEND catches too', () => {
    const almanac = {};
    const legend = speciesById('old-gilt-jaw');
    const res = recordInAlmanac(almanac, { day: 4, weightLb: 26, sizeClass: 'LEGEND' }, legend, 'dusk');
    assert.deepEqual(res.newStamps, ['FIRST', 'TROPHY', 'HOUR']);
  });
});
