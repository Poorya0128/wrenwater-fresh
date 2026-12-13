import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/js/core/seeded-random.js';
import { speciesById } from '../game/js/data/species-roster.js';
import { rollWeight, sizeClassOf, lengthCm, catchValue } from '../game/js/fishing/catch-valuation.js';

describe('catch-valuation (§2.14 & §9.1)', () => {
  it('computes exact worked example: 6.2 lb Copper Carp = 188 coin', () => {
    const carp = speciesById('copper-carp');
    assert.equal(sizeClassOf(carp, 6.2), 'M');
    assert.equal(catchValue(carp, 6.2, { clean: false, perfect: false }), 188);
  });

  it('produces positive integer coin values, monotonic by weight, and +10%/+20% bonuses', () => {
    const pike = speciesById('reedline-pike');
    const weights = [2.1, 4.5, 8.8, 12.6, 13.8];
    let prev = 0;
    for (const w of weights) {
      const val = catchValue(pike, w, { clean: false, perfect: false });
      assert.equal(Number.isInteger(val), true);
      assert.ok(val > 0);
      assert.ok(val >= prev, `expected monotonic coin: ${w}lb=${val} < ${prev}`);
      prev = val;
    }

    const base = catchValue(pike, 8.0, { clean: false, perfect: false });
    const cleanVal = catchValue(pike, 8.0, { clean: true, perfect: false });
    const perfVal = catchValue(pike, 8.0, { clean: false, perfect: true });
    const bothVal = catchValue(pike, 8.0, { clean: true, perfect: true });
    assert.ok(Math.abs(cleanVal - Math.round(base * 1.1)) <= 1);
    assert.ok(Math.abs(perfVal - Math.round(base * 1.2)) <= 1);
    assert.ok(Math.abs(bothVal - Math.round(base * 1.32)) <= 2);
  });

  it('assigns size classes S/M/L/TROPHY and LEGEND for legendaries', () => {
    const carp = speciesById('copper-carp');
    assert.equal(sizeClassOf(carp, 2.0), 'S');
    assert.equal(sizeClassOf(carp, 6.0), 'M');
    assert.equal(sizeClassOf(carp, 9.5), 'L');
    assert.equal(sizeClassOf(carp, 11.5), 'TROPHY');

    assert.equal(sizeClassOf(speciesById('old-gilt-jaw'), 18), 'LEGEND');
    assert.equal(sizeClassOf(speciesById('aurora-lanternjaw'), 12), 'LEGEND');
  });

  it('rolls weights within species min/max and computes whole-cm lengths', () => {
    const rng = createRandom(42);
    const smelt = speciesById('ice-smelt');
    const carp = speciesById('copper-carp');
    for (let i = 0; i < 40; i++) {
      const sw = rollWeight(smelt, rng);
      assert.ok(sw >= smelt.minWeight && sw <= smelt.maxWeight);
      const cw = rollWeight(carp, rng);
      assert.ok(cw >= carp.minWeight && cw <= carp.maxWeight);
      assert.equal(Number.isInteger(lengthCm(carp, cw)), true);
    }
  });
});
