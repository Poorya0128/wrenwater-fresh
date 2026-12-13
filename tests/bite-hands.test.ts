import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/js/core/seeded-random.js';
import { buildHandTimeline, floatOffsetAt, takeWindow } from '../game/js/fishing/float-reader.js';
import { startBite, stepBite } from '../game/js/fishing/bite-director.js';
import { judgeStrike } from '../game/js/fishing/strike-judge.js';
import { BITE_HANDS } from '../game/js/data/bite-hands.js';
import { SPECIES_ROSTER } from '../game/js/data/species-roster.js';
import { FLOATS, REELS } from '../game/js/data/tackle-catalog.js';
import { WEATHER_KINDS } from '../game/js/data/weather-kinds.js';

describe('bite-hands and strike-judge', () => {
  it('every hand has exactly one take, knock/sink/rattle have prior events, snatch has none', () => {
    const rng = createRandom(42);
    for (const h of BITE_HANDS) {
      const tl = buildHandTimeline(h.id, rng, 1.0);
      const takes = tl.filter((e) => e.isTake);
      assert.equal(takes.length, 1, `${h.id} must have 1 take`);
      const pre = tl.filter((e) => !e.isTake);
      if (h.id === 'snatch') assert.equal(pre.length, 0);
      if (h.id === 'knock' || h.id === 'sink' || h.id === 'rattle') assert.ok(pre.length >= 1);
      const off = floatOffsetAt(tl, takes[0].start + 0.02);
      assert.ok(Number.isFinite(off.downPx) && Number.isFinite(off.sidePx));
    }
  });

  it('keeps final take windows in [0.25, 1.8] s across all species, floats, reels, and weathers', () => {
    for (const sp of SPECIES_ROSTER) {
      for (const fl of FLOATS) {
        for (const rl of REELS) {
          for (const w of WEATHER_KINDS) {
            const win = takeWindow(sp, sp.handId, fl, rl, w.id);
            assert.ok(win >= 0.25 && win <= 1.8, `${sp.id}/${fl.id}/${rl.id}/${w.id} -> ${win}`);
          }
        }
      }
    }
  });

  it('judges too-soon after a tap, clean 0.1s after take, and missed after window', () => {
    const rng = createRandom(7);
    const tl = buildHandTimeline('knock', rng, 1.0);
    const bite = startBite('pebble-perch', true, 1.0, 'knock', tl, 0.5, { skipApproach: true });

    // Advance just past first tap end (0.25s + 0.1s)
    stepBite(bite, 0.35);
    assert.equal(judgeStrike(bite).result, 'too-soon');

    // Reset and advance 0.1s into take
    const bite2 = startBite('pebble-perch', true, 1.0, 'knock', tl, 0.5, { skipApproach: true });
    stepBite(bite2, bite2.takeStart + 0.1);
    const clean = judgeStrike(bite2);
    assert.equal(clean.result, 'clean');
    assert.ok(Math.abs(clean.reaction! - 0.1) < 1e-6);

    // Advance past windowEnd -> missed
    const bite3 = startBite('pebble-perch', true, 1.0, 'knock', tl, 0.5, { skipApproach: true });
    const evs = stepBite(bite3, bite3.windowEnd + 0.05);
    assert.ok(evs.includes('window-closed'));
    assert.equal(bite3.result, 'missed');
  });
});
