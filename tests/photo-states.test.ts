import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { waterById } from '../game/js/data/waters.js';
import { speciesForWater } from '../game/js/data/species-roster.js';
import { periodAt } from '../game/js/core/game-clock.js';
import { fightReadout } from '../game/js/fishing/fight-model.js';
import { spawnOdds, topOdds } from '../game/js/fishing/spawn-odds.js';
import { almanacCounts } from '../game/js/economy/almanac-progress.js';
import { newSave, createGameState } from '../game/js/state/game-state.js';
import { buildPhotoState } from '../game/js/photo/photo-states.js';
import { stagePhotoScene } from '../game/js/photo/scene-director.js';

describe('photo-states (§8.1 & §9.1)', () => {
  it('builds and stages Scene 1 (cover) with exact §8.1 values', () => {
    const ps = buildPhotoState('cover');
    const state = createGameState(newSave(1), { fresh: true });
    stagePhotoScene(state, ps);

    assert.equal(state.save.weatherToday.willow, 'breezy');
    assert.equal(state.save.purse, 883);
    const rd = fightReadout(state.session.fight);
    assert.equal(state.session.fight.T, 0.74);
    assert.equal(state.session.fight.S, 0.58);
    assert.equal(rd.mood, 'run');
    assert.equal(rd.distanceM, 23.5);
    assert.equal(rd.leanGood, true);
    assert.equal(rd.leanCutPct, 32);
    assert.equal(rd.perfectAlive, true);

    assert.equal(state.save.ledger.catches.length, 5);
    const todaySum = state.save.ledger.catches.reduce((s, c) => s + c.coin, 0);
    assert.equal(todaySum, 268);

    const alm = almanacCounts(state.save.almanac, speciesForWater('willow').map((s) => s.id));
    assert.equal(alm.fish, 6);
    assert.equal(alm.stamps, 8);
    const filledOrders = state.save.orders.filter((o) => o.filledBy);
    assert.equal(filledOrders.length, 1);
    assert.equal(filledOrders[0].reward, 70);
  });

  it('builds and stages Scene 2 (ledger) with exact §8.1 day settlement and stamps', () => {
    const ps = buildPhotoState('ledger');
    const state = createGameState(newSave(1), { fresh: true });
    stagePhotoScene(state, ps);

    const l = state.save.ledger;
    assert.equal(state.save.weatherToday.willow, 'breezy');
    assert.equal(l.casts, 34);
    assert.equal(l.catches.length, 8);
    assert.equal(l.snaps, 1);

    const hands = new Set(l.catches.map((c) => c.handId));
    assert.equal(hands.size, 6);
    const periods = { dawn: 0, day: 0, dusk: 0, night: 0 };
    for (const c of l.catches) periods[periodAt(c.minute)]++;
    assert.deepEqual(periods, { dawn: 2, day: 2, dusk: 2, night: 2 });

    assert.equal(state.save.dayClosed, true);
    assert.equal(l.summary.fishSold, 661);
    assert.equal(l.summary.newSpeciesBonus + l.summary.orderBonus + l.summary.bestCatchBonus, 145);
    assert.equal(l.summary.dayTotal, 806);
    assert.equal(state.save.purse, 1689);
    assert.equal(state.save.forecast.willow, 'drizzle');
    assert.equal(state.save.forecast.frostlight, 'snow');

    const earnedToday = l.catches.reduce((s, c) => s + (c.newStamps?.length || 0), 0);
    assert.equal(earnedToday, 5);
    const alm = almanacCounts(state.save.almanac, speciesForWater('willow').map((s) => s.id));
    assert.equal(alm.fish, 7);
    assert.equal(alm.stamps, 11);
  });

  it('builds and stages Scene 3 (shop) on Day 4 at 06:10 drizzle with 1,689 coin', () => {
    const ps = buildPhotoState('shop');
    const state = createGameState(newSave(1), { fresh: true });
    stagePhotoScene(state, ps);

    assert.equal(state.screen, 'shop');
    assert.equal(state.save.day, 4);
    assert.equal(state.save.minute, 370);
    assert.equal(state.save.weatherToday.willow, 'drizzle');
    assert.equal(state.save.purse, 1689);
    assert.equal(state.save.owned.length, 11);
    assert.ok(state.save.purse >= 1450);
    assert.equal(state.save.orders.length, 2);
    assert.equal(state.save.orders[0].speciesId, 'copper-carp');
    assert.equal(state.save.orders[0].minWeightLb, 9.0);
    assert.equal(state.save.orders[1].speciesId, 'reedline-pike');
    assert.equal(state.save.orders[1].minWeightLb, 10.0);
  });

  it('builds and stages Scene 4 (frostlight night variant in Phase 1, or full Frostlight in Phase 3)', () => {
    const ps = buildPhotoState('frostlight');
    const state = createGameState(newSave(1), { fresh: true });
    stagePhotoScene(state, ps);

    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    if (!frostPlayable) {
      assert.equal(state.screen, 'fishing');
      assert.equal(state.save.waterId, 'willow');
      assert.equal(state.save.minute, 1380);
      assert.equal(state.save.ledger.catches.length, 6);
    } else {
      assert.equal(state.save.waterId, 'frostlight');
      assert.equal(state.save.weatherToday.frostlight, 'snow');
      assert.equal(state.save.aurora, true);
      assert.equal(state.save.purse, 2340);
      assert.equal(state.save.ledger.catches.length, 6);
      const sum = state.save.ledger.catches.reduce((s, c) => s + c.coin, 0);
      assert.equal(sum, 2969);
      assert.ok(state.save.legendBitten.includes('frostlight'));

      const allIds = [...speciesForWater('willow'), ...speciesForWater('frostlight')].map((s) => s.id);
      const alm = almanacCounts(state.save.almanac, allIds);
      assert.equal(alm.fish, 16);
      assert.equal(alm.stamps, 29);

      const odds = spawnOdds({
        waterId: 'frostlight',
        zoneId: 'deep',
        depthM: 8.5,
        floorM: 10.2,
        period: 'night',
        weatherId: 'snow',
        aurora: true,
        lureId: 'glow',
        lineId: 'greenbraid',
        legendBitten: state.save.legendBitten,
      });
      const top = topOdds(odds, 4);
      assert.equal(top[0].pct, 92);
      assert.equal(Math.round(odds.quiet * 100), 42);
    }
  });
});
