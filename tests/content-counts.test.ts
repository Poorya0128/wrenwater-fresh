import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { playableWaters } from '../game/js/data/waters.js';
import { countContent, currentContentCounts } from '../game/js/data/content-counts.js';

describe('content-counts (§4.5 & §9.3)', () => {
  it('matches live playable waters (Phase 1 exact counts, and full Phase 3 counts)', () => {
    const c = currentContentCounts();
    const frostPlayable = playableWaters().some((w) => w.id === 'frostlight');
    if (frostPlayable) {
      assert.deepEqual(c, { waters: 2, zones: 6, hours: 4, weathers: 6, fish: 24, hands: 6, tackle: 31, stamps: 72 });
    } else {
      assert.deepEqual(c, { waters: 1, zones: 3, hours: 4, weathers: 5, fish: 12, hands: 6, tackle: 30, stamps: 36 });
    }

    // Explicitly verify full Phase 3 calculation via countContent()
    const full = countContent(['willow', 'frostlight'], null);
    assert.equal(full.waters, 2);
    assert.equal(full.zones, 6);
    assert.equal(full.hours, 4);
    assert.equal(full.weathers, 6);
    assert.equal(full.fish, 24);
    assert.equal(full.hands, 6);
    assert.equal(full.stamps, 72);
  });
});
