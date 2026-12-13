import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDayLedger, recordCatch, closeDay } from '../game/js/economy/day-ledger.js';
import { newSave, createGameState, beginDay, recordLandedCatch, endDay } from '../game/js/state/game-state.js';

describe('day-ledger and game-state lifecycle (§9.1)', () => {
  it('pays once via closeDay and matches fishSold + bonuses = dayTotal', () => {
    const save = newSave(7);
    const st = createGameState(save, { fresh: true });
    beginDay(st);
    st.save.purse = 200;
    st.save.orders = [
      { id: 'd1-o1', speciesId: 'pebble-perch', minWeightLb: 1.0, reward: 40, filledBy: null },
      { id: 'd1-o2', speciesId: 'copper-carp', minWeightLb: 9.0, reward: 390, filledBy: null },
    ];

    const rec1 = recordLandedCatch(st, {
      waterId: 'willow',
      zoneId: 'lily',
      minute: 540,
      speciesId: 'pebble-perch',
      handId: 'knock',
      weightLb: 1.2,
      clean: true,
      perfect: false,
    });
    assert.equal(rec1.prevBestLb, null);
    assert.deepEqual(rec1.newStamps, ['FIRST', 'HOUR']);
    assert.equal(rec1.isNew, true);
    assert.equal(rec1.orderId, 'd1-o1');
    // Purse does NOT change before closeDay
    assert.equal(st.save.purse, 200);

    const rec2 = recordLandedCatch(st, {
      waterId: 'willow',
      zoneId: 'lily',
      minute: 600,
      speciesId: 'pebble-perch',
      handId: 'knock',
      weightLb: 1.4,
      clean: false,
      perfect: true,
    });
    assert.equal(rec2.prevBestLb, 1.2);
    assert.equal(rec2.isNew, false);
    assert.deepEqual(rec2.newStamps, []);

    const summary = endDay(st);
    assert.equal(summary.fishSold, rec1.coin + rec2.coin);
    assert.equal(summary.newSpecies, 1);
    assert.equal(summary.newSpeciesBonus, 50);
    assert.equal(summary.orderBonus, 40);
    assert.equal(summary.bestCatchBonus, Math.round(Math.max(rec1.coin, rec2.coin) * 0.1));
    assert.equal(summary.dayTotal, summary.fishSold + 50 + 40 + summary.bestCatchBonus);
    assert.equal(summary.purseBefore, 200);
    assert.equal(summary.purseAfter, 200 + summary.dayTotal);
    assert.equal(st.save.purse, summary.purseAfter);
    assert.equal(st.save.dayClosed, true);

    // Calling closeDay / endDay a second time pays nothing more
    const again = closeDay(st.save);
    assert.equal(again.purseAfter, summary.purseAfter);
    assert.equal(st.save.purse, summary.purseAfter);
  });

  it('recordCatch appends waterId only once per visited water', () => {
    const ledger = createDayLedger(1, 120, 'willow');
    recordCatch(ledger, { id: 'c1', waterId: 'willow', coin: 10 });
    recordCatch(ledger, { id: 'c2', waterId: 'willow', coin: 12 });
    assert.deepEqual(ledger.waters, ['willow']);
    assert.equal(ledger.catches.length, 2);
  });
});
