import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../game/js/state/game-state.js';
import { canBuy, buyItem, equipItem, ownsItem } from '../game/js/economy/tackle-locker.js';

describe('tackle-locker (§6.8 & §9.1)', () => {
  it('buys affordable items, deducts purse, owns and equips them', () => {
    const save = newSave(1);
    save.purse = 100;
    assert.deepEqual(canBuy(save, 'bread'), { ok: true, reason: null });
    assert.deepEqual(buyItem(save, 'bread'), { ok: true, reason: null });
    assert.equal(save.purse, 60);
    assert.equal(ownsItem(save, 'bread'), true);
    assert.equal(save.equipped.lure, 'bread');
  });

  it('refuses purchase when purse is too low ("coin") or already owned ("owned")', () => {
    const save = newSave(1);
    save.purse = 20;
    assert.deepEqual(buyItem(save, 'bread'), { ok: false, reason: 'coin' });
    assert.equal(save.purse, 20);
    assert.equal(ownsItem(save, 'bread'), false);

    save.purse = 200;
    assert.deepEqual(buyItem(save, 'willow-switch'), { ok: false, reason: 'owned' });
    assert.equal(save.purse, 200);
  });

  it('unlocks Frostlight Shelf when buying frostlight-sled pass and refuses unowned equips', () => {
    const save = newSave(1);
    assert.deepEqual(equipItem(save, 'reedcane'), { ok: false, reason: 'not-owned' });
    assert.equal(save.equipped.rod, 'willow-switch');

    save.purse = 1200;
    assert.deepEqual(buyItem(save, 'frostlight-sled'), { ok: true, reason: null });
    assert.equal(save.purse, 0);
    assert.equal(save.unlockedWaters.includes('frostlight'), true);
  });
});
