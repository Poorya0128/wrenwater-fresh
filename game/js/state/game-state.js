// Top-level runtime GameState, exact day lifecycle, saves, and photo setters (§6.7, §6.8, §6.15).

import { createRandom, hashSeed } from '../core/seeded-random.js';
import { clamp } from '../core/math-kit.js';
import { periodAt as getClockPeriod } from '../core/game-clock.js';
import { defaultSettings, defaultStats, writeSave } from '../core/save-vault.js';
import { WATERS, playableWaters, waterById } from '../data/waters.js';
import { SPECIES_ROSTER, speciesById } from '../data/species-roster.js';
import { TACKLE_CATALOG, STARTER_OWNED, STARTER_EQUIPPED } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { catchValue, sizeClassOf, lengthCm } from '../fishing/catch-valuation.js';
import { createFishingSession, refreshSessionOdds, applySessionEvent } from '../fishing/fishing-session.js';
import { createDayLedger, recordCatch, closeDay } from '../economy/day-ledger.js';
import { recordInAlmanac } from '../economy/almanac-progress.js';
import { drawOrders, checkOrders } from '../economy/ottilie-orders.js';
import { nextScreen } from './screen-flow.js';

function pickWeatherForDaySeed(daySeed, waterId) {
  const water = waterById(waterId) || waterById('willow');
  const rng = createRandom(hashSeed(daySeed, water.id, 'weather'));
  const weathers = (water.weathers || ['clear']).map((id) => weatherById(id)).filter(Boolean);
  const picked = rng.weighted(weathers, (w) => w.weight || 1);
  return picked ? picked.id : 'clear';
}

function rollWeatherMap(seed, day) {
  const dSeed = hashSeed(seed, day);
  const map = {};
  for (const w of WATERS) {
    map[w.id] = pickWeatherForDaySeed(dSeed, w.id);
  }
  return map;
}

/**
 * Returns validation id lists needed by save-vault.js (§6.8).
 */
export function knownIds() {
  return {
    waters: WATERS.map((w) => w.id),
    tackle: TACKLE_CATALOG.map((t) => t.id),
    species: SPECIES_ROSTER.map((s) => s.id),
  };
}

/**
 * Builds a clean Day 1 Save before beginDay runs (§6.8).
 */
export function newSave(seed = 1) {
  const s = (Number(seed) >>> 0) || 1;
  return {
    version: 1,
    seed: s,
    day: 1,
    screen: 'map',
    waterId: 'willow',
    minute: 300,
    rngState: 1,
    castCount: 0,
    firstCastDone: false,
    purse: 120,
    owned: [...STARTER_OWNED],
    equipped: { ...STARTER_EQUIPPED },
    unlockedWaters: ['willow'],
    weatherToday: rollWeatherMap(s, 1),
    forecast: rollWeatherMap(s, 2),
    legendBitten: [],
    windSide: 1,
    aurora: false,
    orders: [],
    ledger: createDayLedger(1, 120, 'willow'),
    dayClosed: false,
    almanac: {},
    settings: defaultSettings(),
    stats: defaultStats(),
  };
}

/**
 * Wraps a Save into a runtime GameState object (§6.7 & §6.8).
 */
export function createGameState(save, flags = {}) {
  const s = save || newSave(1);
  const live = createRandom(s.rngState || 1);
  live.setState(s.rngState || 1);
  return {
    save: s,
    screen: flags.initialScreen || 'title',
    mapMode: 'morning',
    shopReturn: s.dayClosed ? 'ledger' : 'map',
    overlay: null,
    overlayReturn: null,
    session: null,
    flags: {
      photo: flags.photo || null,
      demo: Boolean(flags.demo),
      fresh: Boolean(flags.fresh),
      debug: Boolean(flags.debug),
      timescale: Number(flags.timescale || 1),
    },
    clockRunning: false,
    animTime: 0,
    palette: null,
    live,
    saveFailedOnce: false,
    lastAutosaveSec: 0,
  };
}

/**
 * Writes the save via writeSave unless photo, demo, or fresh flag is set (§6.15).
 */
export function persist(state) {
  if (!state || !state.save) return { ok: true, skipped: true };
  if (state.live) {
    state.save.rngState = state.live.getState();
  }
  const f = state.flags || {};
  if (f.photo || f.demo || f.fresh) {
    return { ok: true, skipped: true };
  }
  return writeSave(state.save);
}

/**
 * Initializes a brand-new Day 1 save and runs beginDay (§6.15).
 */
export function beginNewGame(state, seed) {
  state.save = newSave(seed);
  return beginDay(state);
}

/**
 * Executes exact 8-step morning setup (§6.15).
 */
export function beginDay(state) {
  const s = state.save;
  const daySeed = hashSeed(s.seed, s.day);

  if (s.day <= 1) {
    s.weatherToday = rollWeatherMap(s.seed, 1);
  } else {
    s.weatherToday = { ...(s.forecast || rollWeatherMap(s.seed, s.day)) };
  }
  s.forecast = rollWeatherMap(s.seed, s.day + 1);

  const windRng = createRandom(hashSeed(daySeed, 'wind'));
  s.windSide = windRng.next() < 0.5 ? -1 : 1;

  const frostW = s.weatherToday.frostlight;
  if (frostW === 'clear' || frostW === 'snow') {
    const aurRng = createRandom(hashSeed(daySeed, 'aurora'));
    s.aurora = aurRng.next() < 0.7;
  } else {
    s.aurora = false;
  }

  const playableIds = new Set(playableWaters().map((w) => w.id));
  const playableSpecies = SPECIES_ROSTER.filter((sp) => playableIds.has(sp.waterId));
  s.orders = drawOrders(s, createRandom(hashSeed(daySeed, 'orders')), playableSpecies);

  s.ledger = createDayLedger(s.day, s.purse, s.waterId || 'willow');
  s.dayClosed = false;
  s.castCount = 0;
  s.firstCastDone = false;
  s.legendBitten = [];
  s.minute = 300;

  state.live = createRandom(hashSeed(daySeed, 'live'));
  s.rngState = state.live.getState();

  s.screen = 'map';
  state.screen = 'map';
  state.mapMode = 'morning';
  state.session = null;
  state.clockRunning = false;
  persist(state);
  return state;
}

/**
 * Enters fishing at waterId and initializes FishingSession (§6.8).
 */
export function startFishing(state, waterId) {
  const s = state.save;
  const wId = waterId || s.waterId || 'willow';
  s.waterId = wId;
  s.screen = 'fishing';
  if (!s.ledger.waters.includes(wId)) {
    s.ledger.waters.push(wId);
  }
  state.screen = 'fishing';
  state.clockRunning = true;
  state.session = createFishingSession(wId, s, state.live);
  persist(state);
  return state.session;
}

/**
 * Mid-day travel from fishing ready -> unlocked playable water (+60 min) (§6.14 & §6.8).
 */
export function travelTo(state, waterId) {
  const s = state.save;
  if (state.screen === 'fishing' && state.session && state.session.state !== 'ready') {
    return { ok: false, reason: 'not-ready' };
  }
  if (waterId === s.waterId) {
    return { ok: false, reason: 'same-water' };
  }
  const w = waterById(waterId);
  if (!w || !w.playable || !s.unlockedWaters.includes(waterId)) {
    return { ok: false, reason: 'locked' };
  }
  if (s.minute + 60 > 1500) {
    return { ok: false, reason: 'too-late' };
  }
  s.minute += 60;
  s.waterId = waterId;
  if (!s.ledger.waters.includes(waterId)) {
    s.ledger.waters.push(waterId);
  }
  s.screen = 'fishing';
  state.screen = 'fishing';
  state.mapMode = 'morning';
  state.session = createFishingSession(waterId, s, state.live);
  state.clockRunning = true;
  persist(state);
  return { ok: true, reason: null, minutes: 60 };
}

/**
 * Records a released cast (§6.15).
 */
export function recordCast(state) {
  const s = state.save;
  s.castCount += 1;
  s.firstCastDone = true;
  s.ledger.casts += 1;
  s.stats.casts += 1;
  s.minute = Math.min(1560, s.minute + 4);
  if (state.session) refreshSessionOdds(state.session, s);
  return s.castCount;
}

/**
 * Turns a LandedFish event into CatchRecord and updates almanac, orders, ledger, stats (§6.15 exact order).
 */
export function recordLandedCatch(state, landedFish) {
  const s = state.save;
  const sp = speciesById(landedFish.speciesId);
  const weightLb = landedFish.weightLb;
  const sizeClass = sizeClassOf(sp, weightLb);
  const len = lengthCm(sp, weightLb);
  const coin = catchValue(sp, weightLb, {
    clean: Boolean(landedFish.clean),
    perfect: Boolean(landedFish.perfect),
  });
  const prevEntry = s.almanac[sp.id];
  const prevBestLb = prevEntry ? prevEntry.bestWeightLb : null;
  const n = (s.ledger.catches?.length || 0) + 1;

  const record = {
    id: `d${s.day}-c${n}`,
    day: s.day,
    minute: landedFish.minute ?? s.minute,
    waterId: landedFish.waterId || s.waterId,
    zoneId: landedFish.zoneId || 'lily',
    speciesId: sp.id,
    handId: landedFish.handId || sp.handId,
    weightLb,
    sizeClass,
    lengthCm: len,
    coin,
    clean: Boolean(landedFish.clean),
    perfect: Boolean(landedFish.perfect),
    isNew: !prevEntry,
    orderId: null,
    newStamps: [],
    prevBestLb,
  };

  const period = getClockPeriod(record.minute);
  const almanacRes = recordInAlmanac(s.almanac, record, sp, period);
  record.isNew = almanacRes.isNew;
  record.newStamps = almanacRes.newStamps;
  if (sp.rarity === 'legendary' && !s.legendBitten.includes(record.waterId)) {
    s.legendBitten.push(record.waterId);
  }

  record.orderId = checkOrders(s.orders, record);
  recordCatch(s.ledger, record);

  s.stats.catches += 1;
  if (record.clean) s.stats.cleanHooks += 1;
  if (record.perfect) s.stats.perfectFights += 1;
  if (sp.rarity === 'legendary') s.stats.legendaries += 1;
  if (!s.stats.biggest || record.weightLb > s.stats.biggest.weightLb) {
    s.stats.biggest = { ...record };
  }

  if (state.session) {
    state.session.caught = record;
    refreshSessionOdds(state.session, s);
  }
  persist(state);
  return record;
}

/**
 * Records a lost fight outcome (snapped, thrown, snagged, spooled) (§6.15).
 */
export function recordLostFish(state, outcome) {
  const s = state.save;
  if (outcome === 'snapped') {
    s.ledger.snaps += 1;
    s.stats.snaps += 1;
  } else if (outcome === 'thrown') {
    s.ledger.thrown += 1;
    s.stats.thrown += 1;
  } else if (outcome === 'snagged') {
    s.ledger.snags += 1;
    s.stats.snags += 1;
  } else if (outcome === 'spooled') {
    s.ledger.spools += 1;
    s.stats.spools += 1;
  }
  persist(state);
}

/**
 * Handles player request to end the day (accepted only in ready/waiting) (§6.15).
 */
export function requestEndDay(state) {
  if (!state.session) return { ok: true, reason: null };
  const st = state.session.state;
  if (st !== 'ready' && st !== 'waiting') {
    return { ok: false, reason: 'busy' };
  }
  applySessionEvent(state.session, 'day-over');
  return { ok: true, reason: null };
}

/**
 * Settles the day once via closeDay, sets ledger screen, and persists (§6.15).
 */
export function endDay(state) {
  const s = state.save;
  const wasClosed = Boolean(s.dayClosed);
  const summary = closeDay(s);
  if (!wasClosed && summary) {
    s.stats.days += 1;
    s.stats.coinEarned += summary.dayTotal;
  }
  s.screen = 'ledger';
  state.screen = 'ledger';
  state.shopReturn = 'ledger';
  state.clockRunning = false;
  persist(state);
  return summary;
}

/**
 * Sleeps to the next morning (day + 1, then beginDay) (§6.15).
 */
export function sleepToNextDay(state) {
  state.save.day += 1;
  return beginDay(state);
}

// Official setters for photo scenes and tests (§6.8)
export function setClock(state, minute) {
  state.save.minute = clamp(Math.round(minute), 300, 1560);
  if (state.session) refreshSessionOdds(state.session, state.save);
}

export function setWeather(state, waterId, weatherId, windSide) {
  state.save.weatherToday[waterId] = weatherId;
  if (windSide === -1 || windSide === 1) {
    state.save.windSide = windSide;
  }
  if (state.session) refreshSessionOdds(state.session, state.save);
}

export function setForecast(state, waterId, weatherId) {
  state.save.forecast[waterId] = weatherId;
}

export function setAurora(state, on) {
  state.save.aurora = Boolean(on);
  if (state.session) refreshSessionOdds(state.session, state.save);
}

export function setOrders(state, orders) {
  state.save.orders = Array.isArray(orders) ? orders : [];
}
