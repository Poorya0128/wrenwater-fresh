// Pure save parsing/serialization and non-throwing localStorage wrapper (§2.17 & §6.7).

export const SAVE_STORAGE_KEY = 'wrenwater.save.v1';
export const BROKEN_SAVE_KEY = 'wrenwater.save.broken';

const VALID_SCREENS = new Set(['map', 'fishing', 'ledger', 'shop']);
const VALID_LEARNER_MODES = new Set(['auto', 'always', 'never']);

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Returns default player settings, honoring prefers-reduced-motion when available.
 */
export function defaultSettings() {
  let reduceMotion = false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduceMotion = false;
    }
  }
  return {
    master: 80,
    music: 50,
    effects: 80,
    ambience: 60,
    learnerMarks: 'auto',
    mouseLean: true,
    screenShake: true,
    reduceMotion,
    controlHints: true,
  };
}

/**
 * Returns default lifetime statistics object.
 */
export function defaultStats() {
  return {
    days: 0,
    casts: 0,
    catches: 0,
    snaps: 0,
    thrown: 0,
    snags: 0,
    spools: 0,
    cleanHooks: 0,
    perfectFights: 0,
    coinEarned: 0,
    legendaries: 0,
    biggest: null,
  };
}

/**
 * Serializes a save object to JSON.
 */
export function serializeSave(save) {
  return JSON.stringify(save);
}

/**
 * Parses and validates a save JSON string against known id lists without importing game data.
 */
export function parseSave(text, known) {
  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, save: null, reason: 'empty' };
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, save: null, reason: 'parse-error' };
  }
  if (!isPlainObject(raw)) {
    return { ok: false, save: null, reason: 'not-object' };
  }
  if (raw.version !== 1) {
    return { ok: false, save: null, reason: 'version' };
  }

  const waterSet = new Set(known?.waters || []);
  const tackleSet = new Set(known?.tackle || []);
  const speciesSet = new Set(known?.species || []);

  if (!Number.isInteger(raw.seed) || raw.seed < 0 || raw.seed > 4294967295) {
    return { ok: false, save: null, reason: 'seed' };
  }
  if (!Number.isInteger(raw.day) || raw.day < 1) {
    return { ok: false, save: null, reason: 'day' };
  }
  if (!VALID_SCREENS.has(raw.screen)) {
    return { ok: false, save: null, reason: 'screen' };
  }
  if (typeof raw.waterId !== 'string' || !waterSet.has(raw.waterId)) {
    return { ok: false, save: null, reason: 'waterId' };
  }
  if (typeof raw.minute !== 'number' || !Number.isFinite(raw.minute) || raw.minute < 300 || raw.minute > 1560) {
    return { ok: false, save: null, reason: 'minute' };
  }
  if (!Number.isInteger(raw.rngState)) {
    return { ok: false, save: null, reason: 'rngState' };
  }
  if (!Number.isInteger(raw.castCount) || raw.castCount < 0) {
    return { ok: false, save: null, reason: 'castCount' };
  }
  if (typeof raw.firstCastDone !== 'boolean') {
    return { ok: false, save: null, reason: 'firstCastDone' };
  }
  if (!Number.isInteger(raw.purse) || raw.purse < 0) {
    return { ok: false, save: null, reason: 'purse' };
  }
  if (!Array.isArray(raw.owned) || raw.owned.some((id) => typeof id !== 'string' || !tackleSet.has(id))) {
    return { ok: false, save: null, reason: 'owned' };
  }
  if (!isPlainObject(raw.equipped)) {
    return { ok: false, save: null, reason: 'equipped' };
  }
  for (const slot of ['rod', 'reel', 'line', 'lure', 'float']) {
    if (typeof raw.equipped[slot] !== 'string' || !tackleSet.has(raw.equipped[slot])) {
      return { ok: false, save: null, reason: `equipped.${slot}` };
    }
  }
  if (!Array.isArray(raw.unlockedWaters) || raw.unlockedWaters.some((id) => typeof id !== 'string' || !waterSet.has(id))) {
    return { ok: false, save: null, reason: 'unlockedWaters' };
  }
  if (!isPlainObject(raw.weatherToday)) {
    return { ok: false, save: null, reason: 'weatherToday' };
  }
  if (raw.windSide !== -1 && raw.windSide !== 1) {
    return { ok: false, save: null, reason: 'windSide' };
  }
  if (typeof raw.aurora !== 'boolean') {
    return { ok: false, save: null, reason: 'aurora' };
  }
  if (!Array.isArray(raw.orders)) {
    return { ok: false, save: null, reason: 'orders' };
  }
  if (!isPlainObject(raw.ledger) || !Array.isArray(raw.ledger.catches)) {
    return { ok: false, save: null, reason: 'ledger' };
  }
  if (typeof raw.dayClosed !== 'boolean') {
    return { ok: false, save: null, reason: 'dayClosed' };
  }
  if (!isPlainObject(raw.almanac)) {
    return { ok: false, save: null, reason: 'almanac' };
  }
  for (const spId of Object.keys(raw.almanac)) {
    if (!speciesSet.has(spId)) {
      return { ok: false, save: null, reason: `almanac.${spId}` };
    }
  }

  // Optional fields filled with defaults when missing (§2.17)
  const settings = { ...defaultSettings(), ...(isPlainObject(raw.settings) ? raw.settings : {}) };
  if (!VALID_LEARNER_MODES.has(settings.learnerMarks)) {
    settings.learnerMarks = 'auto';
  }
  const stats = { ...defaultStats(), ...(isPlainObject(raw.stats) ? raw.stats : {}) };
  const forecast = isPlainObject(raw.forecast) ? { ...raw.forecast } : { ...raw.weatherToday };
  const legendBitten = Array.isArray(raw.legendBitten)
    ? raw.legendBitten.filter((id) => typeof id === 'string' && waterSet.has(id))
    : [];

  return {
    ok: true,
    reason: null,
    save: {
      ...raw,
      settings,
      stats,
      forecast,
      legendBitten,
    },
  };
}

/**
 * Loads and validates the stored save from localStorage.
 */
export function loadSave(known) {
  if (typeof localStorage === 'undefined') {
    return { ok: false, save: null, reason: 'none' };
  }
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw === null) return { ok: false, save: null, reason: 'none' };
    return parseSave(raw, known);
  } catch {
    return { ok: false, save: null, reason: 'storage-error' };
  }
}

/**
 * Writes the save JSON to localStorage without ever throwing.
 */
export function writeSave(save) {
  if (typeof localStorage === 'undefined') {
    return { ok: false, reason: 'unavailable' };
  }
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(save));
    return { ok: true, reason: null };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'write-error' };
  }
}

/**
 * Preserves corrupt save text under wrenwater.save.broken for inspection.
 */
export function keepBrokenSave(text) {
  if (typeof localStorage === 'undefined' || typeof text !== 'string') return;
  try {
    localStorage.setItem(BROKEN_SAVE_KEY, text);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Clears the stored save from localStorage.
 */
export function resetSave() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
