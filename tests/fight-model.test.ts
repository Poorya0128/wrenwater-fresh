import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/js/core/seeded-random.js';
import { createFight, stepFight, fightReadout, fightOutcome, stageFight } from '../game/js/fishing/fight-model.js';
import { speciesById } from '../game/js/data/species-roster.js';
import { itemById } from '../game/js/data/tackle-catalog.js';

function skilledInput(fight) {
  const rd = fightReadout(fight);
  let lean = 0;
  if (rd.leaping) lean = 1;
  else if (rd.tellDir !== null) lean = -rd.tellDir;
  else if (rd.mood === 'run') lean = -rd.runDir;

  const reeling =
    rd.mood !== 'run' &&
    fight.T < 0.78 &&
    !(rd.mood === 'shake' && fight.T > 0.6);

  return { reeling, lean };
}

function runSim(speciesId, weightLb, rodId, reelId, lineId, startDist, policy, seed, opts: { maxSec?: number; ice?: { holeX: number; hookDepth: number } | null; coldFactor?: number } = {}) {
  const rng = createRandom(seed);
  const fight = createFight({
    species: speciesById(speciesId),
    weightLb,
    rod: itemById(rodId),
    reel: itemById(reelId),
    line: itemById(lineId),
    startDistanceM: startDist,
    ice: opts.ice || null,
    coldFactor: opts.coldFactor ?? 1.0,
    random: rng,
  });
  const maxSteps = Math.round((opts.maxSec ?? 120) * 60);
  for (let i = 0; i < maxSteps; i++) {
    const input = policy === 'skilled'
      ? skilledInput(fight)
      : policy === 'masher'
        ? { reeling: true, lean: 0 }
        : { reeling: false, lean: 0 };
    stepFight(fight, input, 1 / 60, rng);
    if (fight.outcome) break;
  }
  return fight;
}

describe('fight-model balance (§9.2)', () => {
  it('Pebble Perch 1.0 lb on starter gear: skilled lands within 25s in >= 9/10', () => {
    let wins = 0;
    for (let s = 1; s <= 10; s++) {
      const f = runSim('pebble-perch', 1.0, 'willow-switch', 'tin-clicker', 'cotton', 15, 'skilled', s, { maxSec: 25 });
      if (f.outcome === 'landed') wins++;
    }
    assert.ok(wins >= 9, `perch skilled wins: ${wins}/10`);
  });

  it('Copper Carp 6.2 lb on Reedcane/Purr/Mono: skilled lands >= 8/10 within 60s, masher fails >= 7/10', () => {
    let skilledWins = 0;
    let masherFails = 0;
    for (let s = 1; s <= 10; s++) {
      const sk = runSim('copper-carp', 6.2, 'reedcane', 'brass-purr', 'clear-mono', 22, 'skilled', s, { maxSec: 60 });
      if (sk.outcome === 'landed') skilledWins++;
      const ma = runSim('copper-carp', 6.2, 'reedcane', 'brass-purr', 'clear-mono', 22, 'masher', s, { maxSec: 60 });
      if (ma.outcome && ma.outcome !== 'landed') masherFails++;
    }
    assert.ok(skilledWins >= 8, `carp skilled wins: ${skilledWins}/10`);
    assert.ok(masherFails >= 7, `carp masher fails: ${masherFails}/10`);
  });

  it('Copper Carp 6.2 lb on starter cotton: skilled lands <= 5/10', () => {
    let wins = 0;
    for (let s = 1; s <= 10; s++) {
      const f = runSim('copper-carp', 6.2, 'willow-switch', 'tin-clicker', 'cotton', 20, 'skilled', s, { maxSec: 90 });
      if (f.outcome === 'landed') wins++;
    }
    assert.ok(wins <= 5, `carp on cotton wins: ${wins}/10`);
  });

  it('Old Gilt-Jaw 26 lb: starter gear never lands; Heron/Hush/Greenbraid lands >= 6/10 within 120s', () => {
    for (let s = 1; s <= 10; s++) {
      const bad = runSim('old-gilt-jaw', 26, 'willow-switch', 'tin-clicker', 'cotton', 30, 'skilled', s, { maxSec: 120 });
      assert.notEqual(bad.outcome, 'landed');
    }
    let goodWins = 0;
    for (let s = 1; s <= 10; s++) {
      const good = runSim('old-gilt-jaw', 26, 'heron-carbon', 'silver-hush', 'greenbraid', 30, 'skilled', s, { maxSec: 120 });
      if (good.outcome === 'landed') goodWins++;
    }
    assert.ok(goodWins >= 6, `Gilt-Jaw skilled wins: ${goodWins}/10`);
  });

  it('Ice fights: Midnight Muskie >= 5/10 within 150s, Aurora Lanternjaw >= 7/10 within 90s', () => {
    let muskieWins = 0;
    for (let s = 1; s <= 10; s++) {
      const f = runSim('midnight-muskie', 30, 'heron-carbon', 'stillwater', 'iron-braid', 12, 'skilled', s, {
        maxSec: 150,
        ice: { holeX: 800, hookDepth: 6 },
        coldFactor: 0.8,
      });
      if (f.outcome === 'landed') muskieWins++;
    }
    assert.ok(muskieWins >= 5, `Muskie wins: ${muskieWins}/10`);

    let lanternWins = 0;
    for (let s = 1; s <= 10; s++) {
      const f = runSim('aurora-lanternjaw', 14, 'heron-carbon', 'silver-hush', 'greenbraid', 15, 'skilled', s, {
        maxSec: 90,
        ice: { holeX: 800, hookDepth: 9 },
        coldFactor: 0.8,
      });
      if (f.outcome === 'landed') lanternWins++;
    }
    assert.ok(lanternWins >= 7, `Lanternjaw wins: ${lanternWins}/10`);
  });

  it('idle never lands within 120s and leaning right drains more stamina than leaning wrong', () => {
    const idlePerch = runSim('pebble-perch', 1.0, 'willow-switch', 'tin-clicker', 'cotton', 15, 'idle', 1, { maxSec: 120 });
    assert.notEqual(idlePerch.outcome, 'landed');

    let leanBetter = 0;
    for (let s = 1; s <= 10; s++) {
      const right = runSim('copper-carp', 6.2, 'reedcane', 'brass-purr', 'clear-mono', 22, 'skilled', s, { maxSec: 15 });
      const wrongRng = createRandom(s);
      const wrong = createFight({
        species: speciesById('copper-carp'),
        weightLb: 6.2,
        rod: itemById('reedcane'),
        reel: itemById('brass-purr'),
        line: itemById('clear-mono'),
        startDistanceM: 22,
        random: wrongRng,
      });
      for (let i = 0; i < 15 * 60; i++) {
        const inp = skilledInput(wrong);
        inp.lean = -inp.lean;
        stepFight(wrong, inp, 1 / 60, wrongRng);
        if (wrong.outcome) break;
      }
      if (right.S < wrong.S) leanBetter++;
    }
    assert.ok(leanBetter >= 8, `leanBetter: ${leanBetter}/10`);
  });

  it('enforces bolt at full strength, Tin Clicker drag before overload, leaps, and determinism', () => {
    // Full strength bolt
    const rng = createRandom(1);
    const f = createFight({
      species: speciesById('copper-carp'),
      weightLb: 6.2,
      rod: itemById('reedcane'),
      reel: itemById('brass-purr'),
      line: itemById('clear-mono'),
      startDistanceM: 22,
      random: rng,
    });
    stageFight(f, { distance: 1.4, S: 0.9, mood: 'rest', moodLeft: 1.0 });
    stepFight(f, { reeling: false, lean: 0 }, 1 / 60, rng);
    assert.equal(f.outcome, null);
    assert.equal(f.bolting, true);
    assert.equal(f.mood, 'run');

    // Tin Clicker drags first before overload
    const fDrag = createFight({
      species: speciesById('old-gilt-jaw'),
      weightLb: 26,
      rod: itemById('willow-switch'),
      reel: itemById('tin-clicker'),
      line: itemById('cotton'),
      startDistanceM: 20,
      random: createRandom(2),
    });
    fDrag.grace = 0;
    const distBefore = fDrag.distance;
    stepFight(fDrag, { reeling: true, lean: 0 }, 1 / 60, createRandom(2));
    assert.ok(fDrag.distance > distBefore);
    assert.equal(fDrag.overload, 0);

    // Leaps on Reedline Pike; never on Carp; no overload during leap
    let pikeLeapt = false;
    for (let s = 1; s <= 25; s++) {
      const r = createRandom(s);
      const pike = createFight({
        species: speciesById('reedline-pike'),
        weightLb: 8,
        rod: itemById('reedcane'),
        reel: itemById('brass-purr'),
        line: itemById('clear-mono'),
        startDistanceM: 20,
        random: r,
      });
      for (let i = 0; i < 60 * 25; i++) {
        stepFight(pike, skilledInput(pike), 1 / 60, r);
        if (pike.leap) {
          pikeLeapt = true;
          const ovBefore = pike.overload;
          pike.T = 1.1;
          stepFight(pike, { reeling: true, lean: 1 }, 1 / 60, r);
          assert.ok(pike.overload <= ovBefore);
          break;
        }
        if (pike.outcome) break;
      }
      if (pikeLeapt) break;
    }
    assert.equal(pikeLeapt, true);

    const carpNoLeap = createFight({
      species: speciesById('copper-carp'),
      weightLb: 6.2,
      rod: itemById('reedcane'),
      reel: itemById('brass-purr'),
      line: itemById('clear-mono'),
      startDistanceM: 20,
      random: createRandom(3),
    });
    assert.equal(carpNoLeap.leaps, false);

    // Determinism
    const a = runSim('copper-carp', 6.2, 'reedcane', 'brass-purr', 'clear-mono', 22, 'skilled', 99);
    const b = runSim('copper-carp', 6.2, 'reedcane', 'brass-purr', 'clear-mono', 22, 'skilled', 99);
    assert.equal(fightOutcome(a), fightOutcome(b));
    assert.equal(a.elapsed, b.elapsed);
  });
});
