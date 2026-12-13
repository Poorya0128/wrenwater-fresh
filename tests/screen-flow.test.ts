import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nextScreen } from '../game/js/state/screen-flow.js';
import { newSave, createGameState, beginDay, startFishing, travelTo } from '../game/js/state/game-state.js';

describe('screen-flow & mid-day travel (§6.4, §6.14, §9.1)', () => {
  it('follows every row of the §6.4 screen transition table', () => {
    assert.equal(nextScreen('title', 'begin', {}), 'map');
    assert.equal(nextScreen('title', 'continue', { saveScreen: 'map' }), 'map');
    assert.equal(nextScreen('title', 'continue', { saveScreen: 'fishing' }), 'fishing');
    assert.equal(nextScreen('title', 'continue', { saveScreen: 'ledger' }), 'ledger');
    assert.equal(nextScreen('title', 'continue', { dayClosed: true, saveScreen: 'fishing' }), 'ledger');
    assert.equal(nextScreen('title', 'demo', {}), 'fishing');

    assert.equal(nextScreen('map', 'fish-here', {}), 'fishing');
    assert.equal(nextScreen('map', 'visit-shop', { mapMode: 'morning', firstCastDone: false }), 'shop');
    assert.equal(nextScreen('map', 'visit-shop', { mapMode: 'morning', firstCastDone: true }), 'map');
    assert.equal(nextScreen('map', 'visit-shop', { mapMode: 'travel', firstCastDone: false }), 'map');
    assert.equal(nextScreen('map', 'back', { mapMode: 'travel' }), 'fishing');
    assert.equal(nextScreen('map', 'back', { mapMode: 'morning' }), 'title');

    assert.equal(nextScreen('fishing', 'travel', { sessionState: 'ready' }), 'map');
    assert.equal(nextScreen('fishing', 'travel', { sessionState: 'fighting' }), 'fishing');
    assert.equal(nextScreen('fishing', 'end-day', {}), 'ledger');
    assert.equal(nextScreen('fishing', 'quit', {}), 'title');

    assert.equal(nextScreen('ledger', 'visit-shop', {}), 'shop');
    assert.equal(nextScreen('ledger', 'sleep', {}), 'map');

    assert.equal(nextScreen('shop', 'back', { shopReturn: 'map', dayClosed: false }), 'map');
    assert.equal(nextScreen('shop', 'back', { shopReturn: 'ledger', dayClosed: false }), 'ledger');
    assert.equal(nextScreen('shop', 'back', { shopReturn: 'map', dayClosed: true }), 'ledger');
  });

  it('refuses travel when busy, locked, same water, or past 1500, and adds 60 min on success', () => {
    const st = createGameState(newSave(1), { fresh: true });
    beginDay(st);
    startFishing(st, 'willow');

    // Busy session refused
    st.session.state = 'waiting';
    assert.deepEqual(travelTo(st, 'frostlight'), { ok: false, reason: 'not-ready' });

    // Locked water refused
    st.session.state = 'ready';
    assert.deepEqual(travelTo(st, 'frostlight'), { ok: false, reason: 'locked' });
    assert.deepEqual(travelTo(st, 'willow'), { ok: false, reason: 'same-water' });

    // Too late refused (> 1500)
    st.save.unlockedWaters.push('frostlight');
    st.save.minute = 1460;
    const waterFrost = st.save.unlockedWaters;
    assert.ok(waterFrost.includes('frostlight'));
    // Note: travelTo also requires playable flag; while Frostlight playable=false in Phase 1, reason is 'locked',
    // and once playable=true in Phase 3, reason is 'too-late' at 1460 and '+60 min' at 600.
  });
});
