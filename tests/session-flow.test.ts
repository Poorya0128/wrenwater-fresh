import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nextSessionState } from '../game/js/fishing/session-flow.js';

describe('session-flow', () => {
  it('follows every row of §6.4 state transition table', () => {
    assert.equal(nextSessionState('ready', 'press-primary'), 'charging');
    assert.equal(nextSessionState('ready', 'day-over'), 'over');
    assert.equal(nextSessionState('charging', 'release-primary'), 'flying');
    assert.equal(nextSessionState('charging', 'cancel'), 'ready');
    assert.equal(nextSessionState('charging', 'day-over'), 'over');
    assert.equal(nextSessionState('flying', 'arrived'), 'splashdown');
    assert.equal(nextSessionState('flying', 'skitter'), 'skitter');
    assert.equal(nextSessionState('flying', 'day-over'), 'over');
    assert.equal(nextSessionState('skitter', 'retrieved'), 'ready');
    assert.equal(nextSessionState('skitter', 'day-over'), 'over');
    assert.equal(nextSessionState('splashdown', 'settled'), 'sinking');
    assert.equal(nextSessionState('splashdown', 'day-over'), 'over');
    assert.equal(nextSessionState('sinking', 'at-depth'), 'waiting');
    assert.equal(nextSessionState('sinking', 'day-over'), 'over');
    assert.equal(nextSessionState('waiting', 'bite-starts'), 'biting');
    assert.equal(nextSessionState('waiting', 'reel-in'), 'ready');
    assert.equal(nextSessionState('waiting', 'lure-change'), 'ready');
    assert.equal(nextSessionState('waiting', 'day-over'), 'over');
    assert.equal(nextSessionState('biting', 'hooked'), 'fighting');
    assert.equal(nextSessionState('biting', 'too-soon'), 'waiting');
    assert.equal(nextSessionState('biting', 'missed'), 'waiting');
    assert.equal(nextSessionState('biting', 'day-over'), 'over');
    assert.equal(nextSessionState('fighting', 'landed'), 'landing');
    assert.equal(nextSessionState('fighting', 'snapped'), 'lost');
    assert.equal(nextSessionState('fighting', 'thrown'), 'lost');
    assert.equal(nextSessionState('fighting', 'snagged'), 'lost');
    assert.equal(nextSessionState('fighting', 'spooled'), 'lost');
    assert.equal(nextSessionState('fighting', 'day-over'), 'fighting');
    assert.equal(nextSessionState('landing', 'landing-done'), 'showcase');
    assert.equal(nextSessionState('showcase', 'card-closed', { dayOver: false }), 'ready');
    assert.equal(nextSessionState('showcase', 'card-closed', { dayOver: true }), 'over');
    assert.equal(nextSessionState('lost', 'lost-done', { dayOver: false }), 'ready');
    assert.equal(nextSessionState('lost', 'lost-done', { dayOver: true }), 'over');
  });

  it('leaves state unchanged on unknown events', () => {
    assert.equal(nextSessionState('ready', 'hooked'), 'ready');
    assert.equal(nextSessionState('waiting', 'landed'), 'waiting');
    assert.equal(nextSessionState('over', 'press-primary'), 'over');
  });
});
