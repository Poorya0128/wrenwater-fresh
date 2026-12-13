// Applies pure PhotoState via official GameState/Session setters and sets photoReady (§8.1).

import { createRandom } from '../core/seeded-random.js';
import { speciesById } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';
import { distanceToStageX } from '../data/waters.js';
import { createFight, stageFight } from '../fishing/fight-model.js';
import { refreshSessionOdds } from '../fishing/fishing-session.js';
import {
  startFishing,
  recordCast,
  recordLandedCatch,
  recordLostFish,
  endDay,
  sleepToNextDay,
  setClock,
  setWeather,
  setForecast,
  setAurora,
  setOrders,
} from '../state/game-state.js';

/**
 * Extracts ?photo=<name> from a URL query string (§6.8).
 */
export function readPhotoRequest(url) {
  try {
    const search = url.includes('?') ? url.slice(url.indexOf('?')) : url;
    const params = new URLSearchParams(search);
    return params.get('photo') || null;
  } catch {
    return null;
  }
}

/**
 * Stages a PhotoState onto GameState strictly through official setters and freezes at 12.0 s (§8.1).
 */
export function stagePhotoScene(state, photoState, hooks = {}) {
  if (!state || !photoState) return state;

  state.save = photoState.save;
  state.flags.photo = photoState.name;
  state.flags.fresh = true;
  state.screen = photoState.screen;
  state.clockRunning = false;

  setWeather(state, photoState.waterId, photoState.weatherId, photoState.windSide);
  setAurora(state, photoState.aurora);
  setClock(state, photoState.minute);

  if (photoState.castsToRecord) {
    for (let i = 0; i < photoState.castsToRecord; i++) {
      recordCast(state);
    }
    setClock(state, photoState.minute);
  }

  let lastRecord = null;
  for (const c of photoState.catches || []) {
    lastRecord = recordLandedCatch(state, c);
  }

  for (const lost of photoState.lostOutcomes || []) {
    recordLostFish(state, lost);
  }

  if (photoState.forecasts) {
    for (const [wId, weatherId] of Object.entries(photoState.forecasts)) {
      setForecast(state, wId, weatherId);
    }
  }

  if (photoState.closeDayAtEnd) {
    endDay(state);
  }

  if (photoState.sleepAfterClose) {
    sleepToNextDay(state);
    if (photoState.forecasts) {
      for (const [wId, weatherId] of Object.entries(photoState.forecasts)) {
        setWeather(state, wId, weatherId);
      }
    }
    if (photoState.shopMinute) setClock(state, photoState.shopMinute);
    if (photoState.shopOrders) setOrders(state, photoState.shopOrders);
    state.screen = 'shop';
    state.shopReturn = 'map';
  }

  if (photoState.screen === 'fishing') {
    startFishing(state, photoState.waterId);
    setClock(state, photoState.minute);
    const sess = state.session;
    const sc = photoState.session || {};
    sess.aimM = sc.aimM ?? 22;
    sess.landingM = sc.landingM ?? sess.aimM;
    sess.floatX = distanceToStageX(sess.landingM);
    sess.depthM = sc.depthM ?? 3.5;
    sess.trace = sc.trace || [];
    sess.traceWindow = sc.traceWindow || null;
    refreshSessionOdds(sess, state.save);

    if (sc.state === 'fighting' && sc.fightSpec) {
      const sp = speciesById(sc.fightSpec.speciesId);
      const rod = itemById(state.save.equipped.rod);
      const reel = itemById(state.save.equipped.reel);
      const line = itemById(state.save.equipped.line);
      const f = createFight({
        species: sp,
        weightLb: sc.fightSpec.weightLb,
        rod,
        reel,
        line,
        startDistanceM: sc.fightSpec.startDistanceM,
        clean: Boolean(sc.fightSpec.clean),
        known: Boolean(state.save.almanac?.[sp.id]),
        random: createRandom(12),
      });
      stageFight(f, sc.fightOverrides || {});
      sess.fight = f;
      sess.state = 'fighting';
      sess.photoLean = sc.leanOverride ?? 0;
    } else if (sc.state === 'showcase') {
      sess.caught = lastRecord;
      sess.state = 'showcase';
      sess.showcasePoint = photoState.waterId === 'frostlight' ? { x: 215, y: 262 } : { x: 170, y: 256 };
    }
  }

  // Run 180 ambient steps of 1/60s, then freeze at 12.0s without grain (§8.1)
  if (typeof hooks.stepAmbient === 'function') {
    for (let i = 0; i < 180; i++) {
      hooks.stepAmbient(1 / 60);
    }
  }
  state.animTime = photoState.animTime ?? 12.0;

  if (typeof hooks.renderFrame === 'function') {
    hooks.renderFrame({ grain: false, hideHeadline: Boolean(photoState.hideHeadline) });
  }

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.photoReady = 'yes';
  }
  return state;
}
