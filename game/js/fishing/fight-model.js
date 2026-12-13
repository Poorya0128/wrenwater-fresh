// Pure 1/60 s fish fight simulation, mood state machine, drag, snags, leaps, and ice fights (§2.11).

import { clamp } from '../core/math-kit.js';

const MOOD_WEIGHTS = [
  { minS: 0.6, weights: { run: 45, shake: 30, roll: 0, rest: 25 } },
  { minS: 0.3, weights: { run: 30, shake: 30, roll: 20, rest: 20 } },
  { minS: -1, weights: { run: 10, shake: 15, roll: 75, rest: 0 } },
];

function chooseNextMood(fight, random) {
  const tier = MOOD_WEIGHTS.find((t) => fight.S > t.minS) || MOOD_WEIGHTS[2];
  const entries = [
    { mood: 'run', w: tier.weights.run * (fight.runChance / 0.35) },
    { mood: 'shake', w: tier.weights.shake },
    { mood: 'roll', w: tier.weights.roll },
    { mood: 'rest', w: tier.weights.rest },
  ];
  const picked = random.weighted(entries, (e) => e.w);
  return picked ? picked.mood : 'rest';
}

function moodDuration(mood, random) {
  if (mood === 'run') return random.range(1.2, 2.4);
  if (mood === 'shake') return random.range(0.8, 1.6);
  if (mood === 'roll') return random.range(1.5, 3.0);
  return random.range(0.8, 1.5);
}

function enterRun(fight, dir, duration, random) {
  fight.mood = 'run';
  fight.runDir = dir;
  fight.moodLeft = duration;
  fight.tell = null;
  fight.bolting = false;
  if (fight.speciesLeaps && !fight.ice && random && random.next() < 0.25) {
    fight.leap = { t: 0, duration: 0.8, bowed: false };
  }
}

/**
 * Creates a Fight state from species, weight, equipped tackle, start distance, and clean/ice flags.
 */
export function createFight(spec) {
  const {
    species,
    weightLb,
    rod,
    reel,
    line,
    startDistanceM = 15,
    clean = false,
    ice = null,
    known = false,
    coldFactor = 1.0,
    weatherRunMult = 1.0,
    random = null,
  } = spec;

  const startDistance = ice ? (ice.hookDepth + 6) : Math.max(2, startDistanceM);
  const load = 0.7 * Math.pow(Math.max(0.05, weightLb) / species.median, 0.8) * (species.lineClass / line.strengthLb);

  return {
    speciesId: species.id,
    known,
    weightLb,
    load,
    lineLb: line.strengthLb,
    speed: reel.speed,
    smooth: reel.smooth,
    dragAt: reel.dragAt,
    slip: reel.slip,
    leanPower: rod.leanPower,
    staminaSec: species.stamina,
    runChance: species.runChance,
    runSpeed: species.runSpeed * coldFactor * weatherRunMult,
    leaps: Boolean(species.leaps),
    speciesLeaps: Boolean(species.leaps),
    S: clean ? 0.9 : 1.0,
    T: 0.45,
    mood: 'run',
    moodLeft: random ? random.range(1.0, 1.6) : 1.3,
    runDir: 1,
    tell: null,
    distance: startDistance,
    startDistance,
    overload: 0,
    slack: 0,
    snag: 0,
    leap: null,
    grace: 0.5,
    worstOverload: 0,
    worstSlack: 0,
    elapsed: 0,
    bolting: false,
    lastLean: 0,
    outcome: null,
    ice: ice ? { holeX: ice.holeX, lateral: 0, hookDepth: ice.hookDepth } : null,
    frozen: false,
  };
}

/**
 * Advances the fight by dt seconds given { reeling, lean } and returns the updated fight.
 */
export function stepFight(fight, input, dt, random) {
  if (!fight || fight.frozen || fight.outcome) return fight;

  const reeling = Boolean(input?.reeling);
  const lean = input?.lean || 0;
  fight.lastLean = lean;
  fight.elapsed += dt;
  fight.grace = Math.max(0, fight.grace - dt);

  // Telegraph & mood progression
  if (fight.tell) {
    fight.tell.left -= dt;
    if (fight.tell.left <= 0) {
      const dir = fight.tell.dir;
      enterRun(fight, dir, moodDuration('run', random), random);
    }
  } else {
    fight.moodLeft -= dt;
    if (fight.moodLeft <= 0) {
      const next = chooseNextMood(fight, random);
      if (next === 'run') {
        const dir = random.next() < 0.7 ? 1 : -1;
        fight.tell = { dir, left: 0.45 };
        // Keep a non-run mood active during the 0.45 s telegraph
        if (fight.mood === 'run') {
          fight.mood = 'rest';
        }
        fight.bolting = false;
      } else {
        fight.mood = next;
        fight.moodLeft = moodDuration(next, random);
        fight.bolting = false;
      }
    }
  }

  // Leap update
  if (fight.leap) {
    fight.leap.t += dt;
    if (lean === 1 && !fight.leap.bowed) {
      fight.leap.bowed = true;
      fight.S = Math.max(0, fight.S - 0.05);
    }
    if (fight.leap.t >= fight.leap.duration) {
      fight.leap = null;
    }
  }

  // Pull factor m
  let m = 0.5;
  if (fight.mood === 'run') m = 1.0;
  else if (fight.mood === 'shake') m = 0.85 + 0.3 * Math.sin(2 * Math.PI * 6 * fight.elapsed);
  else if (fight.mood === 'roll') m = 0.35;

  let base = fight.load * m;

  if (fight.mood === 'run') {
    if (lean === -fight.runDir) {
      base *= 1 - 0.3 * fight.leanPower;
    } else if (lean === fight.runDir) {
      base *= 1.15;
    }
  }

  // Snag accumulation / recovery
  if (fight.mood === 'run' && fight.runDir === -1 && lean !== 1) {
    base += 0.2;
    fight.snag += dt;
  } else {
    const clearRate = lean === 1 ? 2 : 1;
    fight.snag = Math.max(0, fight.snag - clearRate * dt);
  }

  const reelTerm = reeling ? (0.22 + 0.3 * fight.load) * fight.smooth : 0;
  let target = fight.leap ? 0.12 + 0.5 * reelTerm : base + reelTerm;

  // Reel drag slip before overload
  if (!fight.leap && target > fight.dragAt) {
    const excess = target - fight.dragAt;
    fight.distance += excess * 6 * dt;
    target = fight.dragAt + excess * fight.slip;
  }

  fight.T += (target - fight.T) * Math.min(1, 6 * dt);

  // Overload & slack
  if (fight.T > 1.0 && !fight.leap) {
    if (fight.grace <= 0) {
      fight.overload += dt;
      if (fight.overload > fight.worstOverload) fight.worstOverload = fight.overload;
    }
  } else {
    fight.overload = Math.max(0, fight.overload - 0.5 * dt);
  }

  if (fight.T < 0.1) {
    if (fight.grace <= 0) {
      const slackRate = fight.leap ? (lean === 1 ? 0 : 2) : 1;
      fight.slack += slackRate * dt;
      if (fight.slack > fight.worstSlack) fight.worstSlack = fight.slack;
    }
  } else {
    fight.slack = Math.max(0, fight.slack - dt);
  }

  // Stamina drain / recovery
  if (fight.T >= 0.3 && fight.T <= 0.95) {
    const correctLean = fight.mood === 'run' && lean === -fight.runDir;
    const drain =
      (dt / fight.staminaSec) *
      (reeling ? 0.9 : 0.55) *
      (fight.mood === 'roll' ? 1.6 : 1.0) *
      (correctLean ? 1.8 : 1.0);
    fight.S = clamp(fight.S - drain, 0, 1);
  } else if (fight.T < 0.2) {
    fight.S = clamp(fight.S + (dt / fight.staminaSec) * 0.3, 0, 1);
  }

  // Distance & Frostlight under-ice lateral movement
  if (fight.mood === 'run' && fight.runDir === 1) {
    const correctLean = lean === -1;
    fight.distance += fight.runSpeed * (correctLean ? 0.5 : 1.0) * (reeling ? 0.7 : 1.0) * dt;
  } else if (fight.mood !== 'run') {
    if (reeling) {
      fight.distance -= fight.speed * (1 - 0.5 * Math.min(fight.load, 1)) * (fight.mood === 'roll' ? 1.3 : 1.0) * dt;
    } else {
      fight.distance += 0.2 * fight.load * dt;
    }
  }
  fight.distance = Math.max(0.5, fight.distance);

  if (fight.ice) {
    if (fight.mood === 'run') {
      fight.ice.lateral = clamp(fight.ice.lateral + fight.runDir * fight.runSpeed * 0.5 * dt, -6, 6);
    } else {
      const step = 0.5 * dt;
      if (Math.abs(fight.ice.lateral) <= step) fight.ice.lateral = 0;
      else fight.ice.lateral -= Math.sign(fight.ice.lateral) * step;
    }
  }

  // Outcome & dock/hole bolt check
  const spoolLimit = fight.dragAt <= 0.94 ? 90 : 70;
  if (fight.overload >= 0.6) {
    fight.outcome = 'snapped';
  } else if (fight.slack >= 1.6) {
    fight.outcome = 'thrown';
  } else if (fight.snag >= 1.5) {
    fight.outcome = 'snagged';
  } else if (fight.distance <= 1.5) {
    if (fight.S <= 0.35) {
      fight.outcome = 'landed';
    } else {
      // Fish sees dock/hole and bolts
      fight.mood = 'run';
      fight.runDir = 1;
      fight.moodLeft = 1.5;
      fight.tell = null;
      fight.bolting = true;
    }
  } else if (fight.distance >= spoolLimit) {
    fight.outcome = 'spooled';
  }

  return fight;
}

/**
 * Returns display-ready FightReadout fields for the journal (§4.4 & §6.7).
 */
export function fightReadout(fight, currentLean = fight?.lastLean ?? 0) {
  const tensionPct = Math.min(120, Math.round(fight.T * 100));
  const staminaPct = Math.round(fight.S * 100);
  const snagPct = Math.min(100, Math.round((fight.snag / 1.5) * 100));
  const pullLb = Number((fight.T * fight.lineLb).toFixed(1));
  const distanceM = Number(fight.distance.toFixed(1));
  const activeRunDir = fight.mood === 'run' ? fight.runDir : (fight.tell ? fight.tell.dir : 0);
  const leanGood = activeRunDir !== 0 && currentLean === -activeRunDir;

  return {
    tensionPct,
    staminaPct,
    snagPct,
    pullLb,
    distanceM,
    mood: fight.mood,
    runDir: fight.runDir,
    tellDir: fight.tell ? fight.tell.dir : null,
    overloadOn: fight.overload > 0,
    slackWarn: fight.slack > 0.8,
    leaping: Boolean(fight.leap),
    bolting: fight.bolting,
    leanGood,
    perfectAlive: fight.worstOverload <= 0.2 && fight.worstSlack <= 0.8,
    leanCutPct: Math.round(0.3 * fight.leanPower * 100),
    dragPct: Math.round(fight.dragAt * 100),
  };
}

export function fightOutcome(fight) {
  return fight?.outcome || null;
}

/**
 * Official helper for photo scenes and tests to stage exact fight values (§6.8).
 */
export function stageFight(fight, overrides = {}) {
  for (const key of ['T', 'S', 'distance', 'mood', 'runDir', 'tell', 'frozen', 'overload', 'slack', 'snag', 'worstOverload', 'worstSlack', 'bolting', 'lastLean']) {
    if (overrides[key] !== undefined) {
      fight[key] = overrides[key];
    }
  }
  return fight;
}
