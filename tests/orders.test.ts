import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/js/core/seeded-random.js';
import { SPECIES_ROSTER, speciesById } from '../game/js/data/species-roster.js';
import { orderTarget, orderReward, drawOrders, checkOrders } from '../game/js/economy/ottilie-orders.js';
import { newSave } from '../game/js/state/game-state.js';

describe('ottilie-orders (§2.14 & §9.1)', () => {
  it('computes exact worked examples and valid targets for every non-legendary species', () => {
    assert.equal(orderTarget(speciesById('ice-smelt')), 0.20);
    assert.equal(orderReward(speciesById('ice-smelt')), 20);

    assert.equal(orderTarget(speciesById('dusk-bream')), 2.5);
    assert.equal(orderReward(speciesById('dusk-bream')), 70);

    assert.equal(orderTarget(speciesById('reedline-pike')), 10.0);
    assert.equal(orderReward(speciesById('reedline-pike')), 470);

    for (const sp of SPECIES_ROSTER) {
      if (sp.rarity === 'legendary') continue;
      const t = orderTarget(sp);
      const r = orderReward(sp);
      assert.ok(t > sp.minWeight && t <= sp.maxWeight, `${sp.id} target ${t} out of (${sp.minWeight}, ${sp.maxWeight}]`);
      assert.ok(r >= 20, `${sp.id} reward ${r} < 20`);
    }
  });

  it('draws 2 distinct reachable species (never Sunken Hollow-only on Willow Switch 22 m)', () => {
    const save = newSave(1);
    const willowSwitchOnlyIds = new Set();
    for (let s = 1; s <= 40; s++) {
      const orders = drawOrders(save, createRandom(s), SPECIES_ROSTER);
      assert.equal(orders.length, 2);
      assert.notEqual(orders[0].speciesId, orders[1].speciesId);
      for (const o of orders) {
        willowSwitchOnlyIds.add(o.speciesId);
      }
    }
    // Whiskered Mudcat only lives in Sunken Hollow (minM 26 > reach 22)
    assert.equal(willowSwitchOnlyIds.has('whiskered-mudcat'), false);

    // With Heron Carbon (reach 35 m), Whiskered Mudcat becomes eligible
    save.equipped.rod = 'heron-carbon';
    const heronIds = new Set();
    for (let s = 1; s <= 80; s++) {
      for (const o of drawOrders(save, createRandom(s), SPECIES_ROSTER)) {
        heronIds.add(o.speciesId);
      }
    }
    assert.equal(heronIds.has('whiskered-mudcat'), true);
  });

  it('fills a matching order only once', () => {
    const orders = [
      { id: 'd1-o1', speciesId: 'dusk-bream', minWeightLb: 2.5, reward: 70, filledBy: null },
    ];
    assert.equal(checkOrders(orders, { id: 'c1', speciesId: 'dusk-bream', weightLb: 2.4 }), null);
    assert.equal(checkOrders(orders, { id: 'c2', speciesId: 'dusk-bream', weightLb: 2.5 }), 'd1-o1');
    assert.equal(checkOrders(orders, { id: 'c3', speciesId: 'dusk-bream', weightLb: 3.1 }), null);
  });
});
