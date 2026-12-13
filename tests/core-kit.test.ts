import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom, hashSeed } from '../game/js/core/seeded-random.js';
import { periodAt, formatClock, nextPeriodStart, advanceClock } from '../game/js/core/game-clock.js';
import { twoBoneElbow, catmullRomToBezier, quadPoint } from '../game/js/core/math-kit.js';
import { mixHex, mulLight, rgba } from '../game/js/core/color-kit.js';
import { createEventBus } from '../game/js/core/event-bus.js';

describe('seeded-random', () => {
  it('repeats exact sequences for the same seed and resumes via getState/setState', () => {
    const a = createRandom(123456);
    const b = createRandom(123456);
    const c = createRandom(654321);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    const seqC = Array.from({ length: 10 }, () => c.next());
    assert.deepEqual(seqA, seqB);
    assert.notDeepEqual(seqA, seqC);

    const savedState = a.getState();
    const expectedTail = Array.from({ length: 5 }, () => a.next());
    a.setState(savedState);
    const replayedTail = Array.from({ length: 5 }, () => a.next());
    assert.deepEqual(replayedTail, expectedTail);
  });

  it('keeps int in inclusive bounds and weighted within 3% over 10,000 draws', () => {
    const rng = createRandom(hashSeed('test', 'weights'));
    for (let i = 0; i < 500; i++) {
      const v = rng.int(3, 7);
      assert.ok(v >= 3 && v <= 7 && Number.isInteger(v));
    }

    const items = [
      { id: 'a', w: 1 },
      { id: 'b', w: 3 },
      { id: 'c', w: 6 },
    ];
    const counts = { a: 0, b: 0, c: 0 };
    const total = 10000;
    for (let i = 0; i < total; i++) {
      const picked = rng.weighted(items, (x) => x.w)!;
      counts[picked.id as keyof typeof counts]++;
    }
    assert.ok(Math.abs(counts.a / total - 0.1) < 0.03);
    assert.ok(Math.abs(counts.b / total - 0.3) < 0.03);
    assert.ok(Math.abs(counts.c / total - 0.6) < 0.03);
  });
});

describe('game-clock', () => {
  it('resolves periods and formats clock strings accurately', () => {
    assert.equal(periodAt(300), 'dawn'); // 05:00
    assert.equal(periodAt(480), 'day'); // 08:00
    assert.equal(periodAt(1020), 'dusk'); // 17:00
    assert.equal(periodAt(1200), 'night'); // 20:00
    assert.equal(periodAt(1559), 'night'); // 01:59

    assert.equal(formatClock(1120), '18:40');
    assert.equal(formatClock(1500), '01:00');
    assert.equal(formatClock(1560), '02:00');

    assert.equal(nextPeriodStart(360), 480);
    assert.equal(nextPeriodStart(600), 1020);
    assert.equal(nextPeriodStart(1100), 1200);
    assert.equal(nextPeriodStart(1300), null);
    assert.equal(advanceClock(1558, 5, 1), 1560);
  });
});

describe('math-kit and color-kit', () => {
  it('twoBoneElbow preserves both bone lengths exactly', () => {
    const s = { x: -8, y: -70 };
    const h = { x: 10, y: -56 };
    const e = twoBoneElbow(s, h, 13, 13, true);
    const len1 = Math.hypot(e.x - s.x, e.y - s.y);
    const len2 = Math.hypot(h.x - e.x, h.y - e.y);
    assert.ok(Math.abs(len1 - 13) < 1e-6);
    assert.ok(Math.abs(len2 - 13) < 1e-6);
    assert.ok(e.y >= (s.y + h.y) / 2);
  });

  it('catmullRomToBezier, quadPoint, color-kit and event-bus work cleanly', () => {
    const segs = catmullRomToBezier([{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 0 }]);
    assert.equal(segs.length, 2);
    const mid = quadPoint({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }, 0.5);
    assert.deepEqual(mid, { x: 10, y: 5 });

    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
    assert.equal(mulLight('#804020', 0.5), '#402010');
    assert.equal(rgba('#121A2A', 0.5), 'rgba(18, 26, 42, 0.5)');

    const bus = createEventBus();
    let seen = 0;
    bus.on('ping', () => { throw new Error('boom'); });
    bus.on('ping', (v) => { seen = v; });
    bus.emit('ping', 42);
    assert.equal(seen, 42);
  });
});
