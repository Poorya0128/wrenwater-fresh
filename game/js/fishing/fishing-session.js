// Pure fishing session state controller: casting, biting, fighting, landing, and showcase (§6.4–§6.10).

import { clamp, lerp } from '../core/math-kit.js';
import { createRandom, hashSeed } from '../core/seeded-random.js';
import { periodAt } from '../core/game-clock.js';
import {
  WY,
  STAGE_WIDTH,
  waterById,
  distanceToStageX,
  stageXToDistance,
  floorDepthAt,
  zoneAt,
  depthToStageY,
} from '../data/waters.js';
import { speciesById, bestPeriodForSpecies } from '../data/species-roster.js';
import { itemById, itemsByKind } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { powerAt, resolveCast, castFlightPoint } from './cast-controller.js';
import { clampDepthStop, defaultDepthFor } from './depth-rig.js';
import { spawnOdds, topOdds } from './spawn-odds.js';
import { buildHandTimeline, floatOffsetAt, takeWindow, pushTraceSample } from './float-reader.js';
import { nextBiteDelay, chooseBiter, startBite, stepBite } from './bite-director.js';
import { judgeStrike } from './strike-judge.js';
import { createFight, stepFight, fightReadout, fightOutcome } from './fight-model.js';
import { rollWeight } from './catch-valuation.js';
import { startLanding, stepLanding } from './landing-sequence.js';
import { nextSessionState } from './session-flow.js';

const CHARGE_PERIOD_S = 1.2;
const FLYING_DURATION_S = 0.65;
const SKITTER_DURATION_S = 1.2;
const SPLASHDOWN_DURATION_S = 0.25;
const LOST_DURATION_S = 1.0;
const SHOWCASE_AUTO_CLOSE_S = 3.5;
const QUIET_HINT_S = 25.0;

function windDriftFor(save, waterId) {
  const weatherId = save.weatherToday?.[waterId] || 'clear';
  const windM = weatherById(weatherId)?.windM || 0;
  return windM * (save.windSide || 1);
}

function defaultAimFor(water, rod) {
  const ideal = water.id === 'frostlight' && water.holes?.[1]
    ? water.holes[1].distM
    : Math.min(rod.reachM - 2, 18);
  return clamp(ideal, 7, rod.reachM);
}

function buildOddsFor(waterId, aimM, depthM, save) {
  const water = waterById(waterId);
  const floatX = distanceToStageX(aimM);
  const zone = zoneAt(water, floatX) || water.zones[0];
  const floorM = floorDepthAt(water, floatX);
  const period = periodAt(save.minute);
  const weatherId = save.weatherToday?.[waterId] || 'clear';
  return {
    water,
    floatX,
    zone,
    floorM,
    period,
    weatherId,
    odds: spawnOdds({
      waterId,
      zoneId: zone.id,
      depthM,
      floorM,
      period,
      weatherId,
      aurora: waterId === 'frostlight' && Boolean(save.aurora),
      lureId: save.equipped.lure,
      lineId: save.equipped.line,
      legendBitten: save.legendBitten || [],
    }),
  };
}

function learnerMarksApply(speciesId, save) {
  const mode = save.settings?.learnerMarks || 'auto';
  if (mode === 'always') return true;
  if (mode === 'never') return false;
  return !save.almanac?.[speciesId];
}

function currentFightAdvice(readout, waterId) {
  if (readout.overloadOn) return 'EASE OFF!';
  if (readout.slackWarn) return 'KEEP IT TIGHT!';
  if (readout.leaping) return 'LEAN FORWARD — BOW TO THE LEAP';
  if (readout.tellDir === 1 || (readout.mood === 'run' && readout.runDir === 1)) {
    return 'LEAN ← AGAINST THE RUN · STOP REELING';
  }
  if (readout.tellDir === -1 || (readout.mood === 'run' && readout.runDir === -1)) {
    const hazard = waterId === 'frostlight' ? 'ICE EDGE' : 'REEDS';
    return `LEAN → · STEER IT OUT OF THE ${hazard}`;
  }
  if (readout.mood === 'shake') return 'EASE OFF ON THE SHAKES';
  if (readout.mood === 'roll') return 'REEL HARD — IT\'S TIRED';
  return 'REEL STEADILY';
}

function fightFishPosition(session, fight, species) {
  const hookY = Math.min(WY + session.depthM * 34, depthToStageY(floorDepthAt(waterById(session.waterId), session.floatX)) - 12);
  let x;
  let y;
  if (fight.ice) {
    x = fight.ice.holeX + 20 * fight.ice.lateral;
    y = WY + 30 + (fight.ice.hookDepth * 34 - 30) * Math.min(1, fight.distance / Math.max(1, fight.startDistance));
    y = clamp(y, 310, 634);
  } else {
    x = 120 + 20 * fight.distance;
    if (fight.mood === 'run' && fight.runDir === -1) {
      x -= Math.min(40, fight.snag * 28);
    }
    if (fight.mood === 'roll') {
      y = WY + 26;
    } else {
      y = WY + 30 + (hookY - WY - 30) * Math.min(1, fight.distance / Math.max(1, fight.startDistance));
      if (fight.mood === 'run') y += 12;
    }
    x = clamp(x, 46, STAGE_WIDTH - 46);
    y = clamp(y, WY + 22, 632);
  }
  const facing = fight.mood === 'run' ? (fight.runDir > 0 ? 1 : -1) : -1;
  return { x, y, facing, species };
}

/**
 * Creates a FishingSession for the specified water (§6.7).
 */
export function createFishingSession(waterId, save, live) {
  const water = waterById(waterId) || waterById('willow');
  const rod = itemById(save.equipped.rod);
  const lure = itemById(save.equipped.lure);
  const aimM = defaultAimFor(water, rod);
  const aimX = distanceToStageX(aimM);
  const floorM = floorDepthAt(water, aimX);
  const depthM = defaultDepthFor(lure, floorM);
  const info = buildOddsFor(water.id, aimM, depthM, save);

  return {
    waterId: water.id,
    state: 'ready',
    aimM,
    power: 0,
    chargeTime: 0,
    perfectCast: false,
    landingM: aimM,
    floatX: aimX,
    holeX: null,
    depthM,
    lureY: WY + depthM * 34,
    flyT: 0,
    flyFrom: { x: 150, y: 175 },
    flyTo: { x: aimX, y: WY },
    flyPoint: { x: 150, y: 175 },
    skitterLeft: 0,
    splashLeft: 0,
    waitLeft: null,
    quietTime: 0,
    quietTipShown: false,
    quietTip: '',
    bite: null,
    fight: null,
    landing: null,
    lost: null,
    trace: [],
    traceWindow: null,
    caught: null,
    landedPending: null,
    showcaseTimeLeft: 0,
    showcasePoint: null,
    castRandom: live || createRandom(hashSeed(save.seed, save.day, 'cast', save.castCount || 0)),
    tooShallow: false,
    dayOver: false,
    reelArmed: false,
    lastStrainWarn: false,
    lastOverloadWarn: false,
    lastSlackWarn: false,
    lastSnagWarn: false,
    lastMoodKey: null,
    lastLeaping: false,
    takeMarkTimer: 0,
    perfectMarkFlash: 0,
    oddsInfo: info,
    topOddsList: topOdds(info.odds, 4),
    elapsed: 0,
  };
}

/**
 * Recomputes live odds when aim, lure, clock, or weather changes.
 */
export function refreshSessionOdds(session, save) {
  const targetM = session.state === 'waiting' || session.state === 'biting' ? session.landingM : session.aimM;
  const info = buildOddsFor(session.waterId, targetM, session.depthM, save);
  session.oddsInfo = info;
  session.topOddsList = topOdds(info.odds, 4);
  const lure = itemById(save.equipped.lure);
  const clamped = clampDepthStop(session.depthM, lure, info.floorM);
  session.depthM = clamped.depthM;
  session.tooShallow = clamped.tooShallow;
}

/**
 * Transitions the session on external signal (card closed, day-over, lure change) cleanly via nextSessionState.
 */
export function applySessionEvent(session, eventName, eventsOut = []) {
  const prev = session.state;
  const next = nextSessionState(session.state, eventName, { dayOver: session.dayOver });
  if (eventName === 'day-over') {
    session.dayOver = true;
  }
  if (next === prev && eventName !== 'day-over') return false;

  session.state = next;
  if (next === 'ready') {
    session.bite = null;
    session.fight = null;
    session.landing = null;
    session.lost = null;
    session.power = 0;
    session.chargeTime = 0;
    session.waitLeft = null;
    session.quietTime = 0;
    session.quietTipShown = false;
    session.caught = null;
    session.showcasePoint = null;
  } else if (next === 'over') {
    session.bite = null;
    session.fight = null;
    session.landing = null;
  }
  return next !== prev;
}

/**
 * Cycles equipped lure during ready or waiting and returns an event array if changed (§6.13).
 */
export function stepEquippedLure(session, save, dir) {
  if (session.state !== 'ready' && session.state !== 'waiting') return [];
  const ownedLures = itemsByKind('lure').filter((l) => save.owned.includes(l.id));
  if (ownedLures.length <= 1) return [];
  const idx = Math.max(0, ownedLures.findIndex((l) => l.id === save.equipped.lure));
  const nextLure = ownedLures[(idx + dir + ownedLures.length) % ownedLures.length];
  save.equipped.lure = nextLure.id;

  const events = [];
  if (session.state === 'waiting') {
    applySessionEvent(session, 'lure-change', events);
    events.push({ type: 'lure:reelled', data: { lureId: nextLure.id, minutesAdded: 2 } });
  } else {
    events.push({ type: 'lure:changed', data: { lureId: nextLure.id } });
  }
  refreshSessionOdds(session, save);
  return events;
}

/**
 * Advances the fishing session by dt seconds given InputFrame and world ({ save, live, palette }).
 */
export function stepFishingSession(session, inputFrame, dt, world) {
  const save = world.save;
  const live = world.live;
  const events = [];
  session.elapsed += dt;
  if (session.takeMarkTimer > 0) session.takeMarkTimer = Math.max(0, session.takeMarkTimer - dt);
  if (session.perfectMarkFlash > 0) session.perfectMarkFlash = Math.max(0, session.perfectMarkFlash - dt);

  const water = waterById(session.waterId);
  const rod = itemById(save.equipped.rod);
  const reel = itemById(save.equipped.reel);
  const line = itemById(save.equipped.line);
  const lure = itemById(save.equipped.lure);
  const floatItem = itemById(save.equipped.float);

  const pressed = inputFrame?.pressed || new Set();
  const released = inputFrame?.released || new Set();
  const held = inputFrame?.held || new Set();

  // Handle lure cycling & depth adjustments in ready/waiting/flying/sinking
  if (session.state === 'ready' || session.state === 'waiting') {
    if (pressed.has('lureNext')) events.push(...stepEquippedLure(session, save, 1));
    else if (pressed.has('lurePrev')) events.push(...stepEquippedLure(session, save, -1));
  }

  if (['ready', 'waiting', 'flying', 'splashdown', 'skitter', 'sinking'].includes(session.state)) {
    let depthDelta = 0;
    if (pressed.has('depthUp')) depthDelta -= 0.5;
    if (pressed.has('depthDown')) depthDelta += 0.5;
    if (depthDelta !== 0) {
      const targetM = session.state === 'ready' ? session.aimM : session.landingM;
      const floorM = floorDepthAt(water, distanceToStageX(targetM));
      const next = clampDepthStop(session.depthM + depthDelta, lure, floorM);
      session.depthM = next.depthM;
      session.tooShallow = next.tooShallow;
      refreshSessionOdds(session, save);
    }
  }

  // Aim adjustment in ready and charging
  if (session.state === 'ready' || session.state === 'charging') {
    let aimChanged = false;
    if (pressed.has('aimLeft')) {
      session.aimM = clamp(session.aimM - 1, 7, rod.reachM);
      aimChanged = true;
    } else if (pressed.has('aimRight')) {
      session.aimM = clamp(session.aimM + 1, 7, rod.reachM);
      aimChanged = true;
    } else if (
      session.state === 'ready' &&
      inputFrame?.pointer?.inStage &&
      inputFrame.pointer.y >= WY + 64 - 20 &&
      inputFrame.pointer.y <= 728 &&
      pressed.has('primary') &&
      inputFrame.pointer.x > 190
    ) {
      session.aimM = clamp(Math.round(stageXToDistance(inputFrame.pointer.x) * 2) / 2, 7, rod.reachM);
      aimChanged = true;
    }
    if (aimChanged) {
      refreshSessionOdds(session, save);
    }
  }

  // State machine
  if (session.state === 'ready') {
    if (pressed.has('primary')) {
      session.chargeTime = 0;
      session.power = 0;
      applySessionEvent(session, 'press-primary', events);
    }
  } else if (session.state === 'charging') {
    if (pressed.has('back') || pressed.has('pause')) {
      applySessionEvent(session, 'cancel', events);
    } else if (released.has('primary') || !held.has('primary')) {
      const castSeed = hashSeed(save.seed, save.day, 'cast', save.castCount || 0);
      session.castRandom = createRandom(castSeed);
      const windDriftM = windDriftFor(save, session.waterId);
      const resolved = resolveCast({
        aimM: session.aimM,
        power: session.power,
        reachM: rod.reachM,
        markWidth: rod.markWidth,
        windDriftM,
        water,
      });
      session.perfectCast = resolved.perfect;
      if (resolved.perfect) session.perfectMarkFlash = 0.15;
      session.landingM = resolved.landingM;
      session.floatX = distanceToStageX(resolved.landingM);
      session.holeX = resolved.holeX;
      const floorM = floorDepthAt(water, session.floatX);
      const clamped = clampDepthStop(session.depthM, lure, floorM);
      session.depthM = clamped.depthM;
      session.tooShallow = clamped.tooShallow;
      session.flyT = 0;
      session.flyFrom = { x: 148, y: 174 };
      session.flyTo = { x: session.floatX, y: WY };
      session.flyPoint = { ...session.flyFrom };
      session.skitterPending = resolved.skitter;
      session.trace = [];
      session.traceWindow = null;
      session.bite = null;
      applySessionEvent(session, 'release-primary', events);
      events.push({
        type: 'cast:released',
        data: { power: session.power, perfect: resolved.perfect, landingM: resolved.landingM },
      });
      if (resolved.perfect) {
        events.push({ type: 'toast', data: { text: 'Perfect cast', kind: 'good' } });
      }
      refreshSessionOdds(session, save);
    } else {
      session.chargeTime += dt;
      session.power = powerAt(session.chargeTime, CHARGE_PERIOD_S);
    }
  } else if (session.state === 'flying') {
    session.flyT += dt;
    const t01 = clamp(session.flyT / FLYING_DURATION_S, 0, 1);
    session.flyPoint = castFlightPoint(session.flyFrom, session.flyTo, 66, t01);
    if (t01 >= 1) {
      if (session.skitterPending) {
        session.skitterLeft = SKITTER_DURATION_S;
        applySessionEvent(session, 'skitter', events);
        events.push({ type: 'cast:landed', data: { x: session.floatX, skitter: true } });
        events.push({ type: 'toast', data: { text: 'Skittered on the ice', kind: 'warn' } });
      } else {
        session.splashLeft = SPLASHDOWN_DURATION_S;
        session.lureY = WY + 6;
        applySessionEvent(session, 'arrived', events);
        events.push({ type: 'cast:landed', data: { x: session.floatX, skitter: false } });
      }
    }
  } else if (session.state === 'skitter') {
    session.skitterLeft -= dt;
    if (session.skitterLeft <= 0) {
      applySessionEvent(session, 'retrieved', events);
      if (session.dayOver) applySessionEvent(session, 'day-over', events);
    }
  } else if (session.state === 'splashdown') {
    session.splashLeft -= dt;
    if (session.splashLeft <= 0) {
      applySessionEvent(session, 'settled', events);
      if (session.dayOver) applySessionEvent(session, 'day-over', events);
    }
  } else if (session.state === 'sinking') {
    const targetY = WY + session.depthM * 34;
    const ratePx = (lure.sinkSpeed ?? 0.4) * 34;
    session.lureY = Math.min(targetY, session.lureY + ratePx * dt);
    if (session.lureY >= targetY - 0.5) {
      session.lureY = targetY;
      refreshSessionOdds(session, save);
      session.waitLeft = nextBiteDelay(session.oddsInfo.odds, live);
      session.quietTime = 0;
      session.quietTipShown = false;
      applySessionEvent(session, 'at-depth', events);
      if (session.dayOver) applySessionEvent(session, 'day-over', events);
    }
  } else if (session.state === 'waiting') {
    if (pressed.has('reelIn')) {
      applySessionEvent(session, 'reel-in', events);
    } else if (pressed.has('primary')) {
      // Twitch when no fish is biting
      pushTraceSample(session.trace, session.elapsed, 6, 'twitch');
      events.push({ type: 'bite:event', data: { kind: 'twitch' } });
    } else {
      session.quietTime += dt;
      if (session.waitLeft !== null) {
        session.waitLeft -= dt;
        if (session.waitLeft <= 0) {
          refreshSessionOdds(session, save);
          const spId = chooseBiter(session.oddsInfo.odds, live);
          if (!spId) {
            session.waitLeft = nextBiteDelay(session.oddsInfo.odds, live);
          } else {
            const sp = speciesById(spId);
            if (sp.rarity === 'legendary' && !save.legendBitten.includes(session.waterId)) {
              save.legendBitten.push(session.waterId);
              refreshSessionOdds(session, save);
            }
            const weightLb = rollWeight(sp, session.castRandom);
            const known = Boolean(save.almanac?.[spId]);
            const weatherId = save.weatherToday?.[session.waterId] || 'clear';
            const amp = floatItem.amplitude || 1.0;
            const tl = buildHandTimeline(sp.handId, session.castRandom, amp);
            const win = takeWindow(sp, sp.handId, floatItem, reel, weatherId);
            const side = session.castRandom.next() < 0.5 ? -1 : 1;
            const startX = clamp(session.floatX + side * session.castRandom.range(140, 210), 28, STAGE_WIDTH - 28);
            session.bite = startBite(spId, known, weightLb, sp.handId, tl, win, {
              approachDuration: session.castRandom.range(1.5, 2.4),
              approachStartX: startX,
              approachStartY: session.lureY,
            });
            applySessionEvent(session, 'bite-starts', events);
          }
        }
      }
      if (session.quietTime >= QUIET_HINT_S && !session.quietTipShown) {
        session.quietTipShown = true;
        const firstEntry = session.topOddsList[0];
        if (firstEntry) {
          const sp = speciesById(firstEntry.speciesId);
          session.quietTip = `Try ${sp.depth[0]}-${sp.depth[1]} m during ${bestPeriodForSpecies(sp)} for ${sp.name}.`;
        } else {
          session.quietTip = 'Nothing bites at this zone, depth, or bait right now.';
        }
      }
    }
  } else if (session.state === 'biting') {
    const bite = session.bite;
    if (pressed.has('primary')) {
      const judged = judgeStrike(bite);
      if (judged.result === 'clean' || judged.result === 'hooked') {
        const clean = judged.result === 'clean';
        bite.result = judged.result;
        bite.reaction = judged.reaction;
        session.traceWindow = {
          takeStart: bite.takeStart,
          windowEnd: bite.windowEnd,
          strikeT: bite.t,
          strikeResult: clean ? 'clean' : 'hooked',
        };
        const sp = speciesById(bite.speciesId);
        const weatherId = save.weatherToday?.[session.waterId] || 'clear';
        const weatherRunMult = weatherId === 'storm' ? 1.1 : 1.0;
        const coldFactor = session.waterId === 'frostlight' ? 0.8 : 1.0;
        session.fight = createFight({
          species: sp,
          weightLb: bite.weightLb,
          rod,
          reel,
          line,
          startDistanceM: Math.max(2, session.landingM),
          clean,
          ice: session.waterId === 'frostlight'
            ? { holeX: session.holeX ?? session.floatX, hookDepth: session.depthM }
            : null,
          known: bite.known,
          coldFactor,
          weatherRunMult,
          random: session.castRandom,
        });
        session.reelArmed = false;
        session.lastStrainWarn = false;
        session.lastOverloadWarn = false;
        session.lastSlackWarn = false;
        session.lastSnagWarn = false;
        session.lastMoodKey = `${session.fight.mood}:${session.fight.runDir}`;
        session.lastLeaping = false;
        applySessionEvent(session, 'hooked', events);
        events.push({ type: 'strike:result', data: { result: judged.result, reaction: judged.reaction } });
        if (clean) {
          events.push({ type: 'toast', data: { text: 'Clean hook-set!', kind: 'good' } });
        }
        const spName = bite.known ? sp.name : 'a fish';
        events.push({ type: 'announce', data: { text: `Hooked ${spName}` } });
      } else if (judged.result === 'too-soon') {
        bite.result = 'too-soon';
        session.traceWindow = {
          takeStart: bite.takeStart,
          windowEnd: bite.windowEnd,
          strikeT: bite.t,
          strikeResult: 'too-soon',
        };
        session.bite = null;
        session.waitLeft = nextBiteDelay(session.oddsInfo.odds, live);
        applySessionEvent(session, 'too-soon', events);
        events.push({ type: 'strike:result', data: { result: 'too-soon', reaction: null } });
        events.push({ type: 'toast', data: { text: 'Too soon — that was a tap', kind: 'warn' } });
      } else {
        // Twitch during approach or pre-take: fish spooks and swims off cleanly
        session.bite = null;
        session.waitLeft = nextBiteDelay(session.oddsInfo.odds, live);
        applySessionEvent(session, 'missed', events);
        events.push({ type: 'strike:result', data: { result: 'twitch', reaction: null } });
      }
    } else if (bite) {
      const biteEvents = stepBite(bite, dt);
      let eventKind = null;
      for (const ev of biteEvents) {
        if (ev.startsWith('event:')) {
          eventKind = ev.slice(6);
          events.push({ type: 'bite:event', data: { kind: eventKind } });
        } else if (ev === 'take') {
          eventKind = 'take';
          if (learnerMarksApply(bite.speciesId, save)) {
            session.takeMarkTimer = 0.7;
          }
          events.push({ type: 'bite:take', data: { known: bite.known } });
        } else if (ev === 'window-closed') {
          session.traceWindow = {
            takeStart: bite.takeStart,
            windowEnd: bite.windowEnd,
            strikeT: null,
            strikeResult: 'missed',
          };
          session.bite = null;
          session.waitLeft = nextBiteDelay(session.oddsInfo.odds, live);
          applySessionEvent(session, 'missed', events);
          events.push({ type: 'strike:result', data: { result: 'missed', reaction: null } });
          events.push({ type: 'toast', data: { text: 'It dropped the bait', kind: 'warn' } });
          break;
        }
      }
      if (session.state === 'biting' && bite.phase === 'hand') {
        const off = floatOffsetAt(bite.timeline, bite.t);
        pushTraceSample(session.trace, session.elapsed, off.downPx, eventKind);
      }
    }
  } else if (session.state === 'fighting') {
    const fight = session.fight;
    if (!fight.frozen) {
      if (!session.reelArmed && (released.has('primary') || !held.has('primary'))) {
        session.reelArmed = true;
      }
      const reeling = held.has('primary') && session.reelArmed;
      let lean = 0;
      if (held.has('aimLeft')) lean = -1;
      else if (held.has('aimRight')) lean = 1;
      else if (save.settings?.mouseLean && inputFrame?.pointer?.inStage) {
        if (inputFrame.pointer.x < 320) lean = -1;
        else if (inputFrame.pointer.x > 640) lean = 1;
      }

      stepFight(fight, { reeling, lean }, dt, session.castRandom);
      const rd = fightReadout(fight);

      const moodKey = `${fight.mood}:${fight.runDir}:${fight.tell ? fight.tell.dir : 0}`;
      if (moodKey !== session.lastMoodKey) {
        session.lastMoodKey = moodKey;
        events.push({
          type: 'fight:mood',
          data: { mood: fight.mood, runDir: fight.runDir, tell: fight.tell ? { ...fight.tell } : null },
        });
      }

      const strainOn = fight.T > 0.85;
      if (strainOn !== session.lastStrainWarn) {
        session.lastStrainWarn = strainOn;
        events.push({ type: 'fight:warning', data: { kind: 'strain', on: strainOn } });
      }
      if (rd.overloadOn !== session.lastOverloadWarn) {
        session.lastOverloadWarn = rd.overloadOn;
        events.push({ type: 'fight:warning', data: { kind: 'overload', on: rd.overloadOn } });
      }
      if (rd.slackWarn !== session.lastSlackWarn) {
        session.lastSlackWarn = rd.slackWarn;
        events.push({ type: 'fight:warning', data: { kind: 'slack', on: rd.slackWarn } });
      }
      const snagOn = fight.snag > 0.05;
      if (snagOn !== session.lastSnagWarn) {
        session.lastSnagWarn = snagOn;
        events.push({ type: 'fight:warning', data: { kind: 'snag', on: snagOn } });
      }
      if (rd.leaping !== session.lastLeaping) {
        session.lastLeaping = rd.leaping;
        events.push({ type: 'fight:leap', data: { on: rd.leaping } });
      }

      const outcome = fightOutcome(fight);
      if (outcome) {
        events.push({ type: 'fight:warning', data: { kind: 'strain', on: false } });
        if (outcome === 'landed') {
          const sp = speciesById(fight.speciesId);
          const startPt = fightFishPosition(session, fight, sp);
          session.landing = startLanding({
            speciesId: fight.speciesId,
            weightLb: fight.weightLb,
            point: { x: startPt.x, y: startPt.y },
            holeX: session.holeX ?? session.floatX,
          }, session.waterId);
          applySessionEvent(session, 'landed', events);
        } else {
          session.lost = { reason: outcome, timeLeft: LOST_DURATION_S };
          applySessionEvent(session, outcome, events);
          events.push({ type: 'fight:end', data: { outcome } });
          const toastMap = {
            snapped: 'Snap! The line broke.',
            thrown: 'The hook pulled free.',
            snagged: session.waterId === 'frostlight'
              ? 'Snagged on the ice edge — the line cut.'
              : 'Snagged in the reeds — the line cut.',
            spooled: 'Spooled! It took all your line.',
          };
          events.push({ type: 'toast', data: { text: toastMap[outcome] || 'Fish lost.', kind: 'bad' } });
        }
      }
    }
  } else if (session.state === 'landing') {
    const res = stepLanding(session.landing, dt);
    if (res.brokeSurfaceNow) {
      events.push({
        type: 'landing:surface',
        data: { x: res.point.x, weightLb: session.fight.weightLb },
      });
    }
    if (res.done) {
      const fight = session.fight;
      const landedFish = {
        waterId: session.waterId,
        zoneId: session.oddsInfo.zone.id,
        minute: save.minute,
        speciesId: fight.speciesId,
        handId: session.bite?.handId || speciesById(fight.speciesId).handId,
        weightLb: fight.weightLb,
        clean: session.bite?.result === 'clean',
        perfect: fight.worstOverload <= 0.2 && fight.worstSlack <= 0.8,
      };
      session.showcasePoint = { ...res.point };
      session.showcaseTimeLeft = SHOWCASE_AUTO_CLOSE_S;
      applySessionEvent(session, 'landing-done', events);
      events.push({ type: 'catch:landed', data: landedFish });
    }
  } else if (session.state === 'showcase') {
    if (!session.fight?.frozen) {
      session.showcaseTimeLeft -= dt;
      if (pressed.has('anyKey') || session.showcaseTimeLeft <= 0) {
        applySessionEvent(session, 'card-closed', events);
        events.push({ type: 'card:closed', data: {} });
      }
    }
  } else if (session.state === 'lost') {
    if (session.lost) {
      session.lost.timeLeft -= dt;
      if (session.lost.timeLeft <= 0) {
        applySessionEvent(session, 'lost-done', events);
      }
    }
  }

  return events;
}

/**
 * Returns the read-only snapshot used by UI panels and canvas painters (§6.8).
 */
export function sessionView(session, save = null) {
  const fight = session.fight;
  const readout = fight ? fightReadout(fight) : null;
  const sp = fight ? speciesById(fight.speciesId) : (session.bite ? speciesById(session.bite.speciesId) : null);
  const floatOffset = session.bite?.phase === 'hand'
    ? floatOffsetAt(session.bite.timeline, session.bite.t)
    : { downPx: 0, sidePx: 0, tiltDeg: 0 };
  const fightPos = fight && sp ? fightFishPosition(session, fight, sp) : null;

  return {
    waterId: session.waterId,
    state: session.state,
    aimM: session.aimM,
    power: session.power,
    perfectCast: session.perfectCast,
    landingM: session.landingM,
    floatX: session.floatX,
    holeX: session.holeX,
    depthM: session.depthM,
    lureY: session.lureY,
    tooShallow: session.tooShallow,
    dayOver: session.dayOver,
    zone: session.oddsInfo.zone,
    floorM: session.oddsInfo.floorM,
    odds: session.oddsInfo.odds,
    topOdds: session.topOddsList,
    quietTip: session.quietTipShown ? session.quietTip : '',
    flyPoint: session.flyPoint,
    floatOffset,
    bite: session.bite,
    fight,
    readout,
    fightAdvice: readout ? currentFightAdvice(readout, session.waterId) : '',
    fightFishPos: fightPos,
    landing: session.landing,
    caught: session.caught,
    showcasePoint: session.showcasePoint,
    lost: session.lost,
    trace: session.trace,
    traceWindow: session.traceWindow,
    takeMarkActive: session.takeMarkTimer > 0,
    perfectMarkFlash: session.perfectMarkFlash > 0,
    reachM: save ? itemById(save.equipped.rod)?.reachM : 22,
  };
}
