// Bite delay, weighted biter selection, approach phase, and hand progression (§2.13).

import { clamp } from '../core/math-kit.js';
import { timelineMarkers } from './float-reader.js';

/**
 * Draws the wait time until the next bite roll in seconds, or null if A = 0 (§2.13).
 */
export function nextBiteDelay(oddsResult, random) {
  if (!oddsResult || oddsResult.total <= 0) return null;
  const mean = 3 + (14 * 20) / (oddsResult.total + 20);
  return clamp(random.exponential(mean), 2.5, 30);
}

/**
 * Picks a biting species or null ("quiet") using species weights + 12 no-bite weight (§2.13).
 */
export function chooseBiter(oddsResult, random) {
  if (!oddsResult || oddsResult.total <= 0) return null;
  const totalWithQuiet = oddsResult.total + 12;
  let roll = random.next() * totalWithQuiet;
  if (roll < 12) return null;
  roll -= 12;
  for (const e of oddsResult.entries) {
    roll -= e.weight;
    if (roll <= 0) return e.speciesId;
  }
  return oddsResult.entries[oddsResult.entries.length - 1]?.speciesId || null;
}

/**
 * Creates a Bite object starting in the underwater approach phase (§2.13 & §6.7).
 */
export function startBite(speciesId, known, weightLb, handId, timeline, windowSec, extras = {}) {
  const { takeStart, lastEventEnd } = timelineMarkers(timeline);
  return {
    speciesId,
    known,
    weightLb,
    fishIndex: extras.fishIndex ?? -1,
    approachDuration: extras.approachDuration ?? 1.8,
    approachT: 0,
    approachStartX: extras.approachStartX ?? 0,
    approachStartY: extras.approachStartY ?? 0,
    phase: extras.skipApproach ? 'hand' : 'approach',
    handId,
    timeline,
    t: 0,
    prevT: -1e-4,
    takeStart,
    windowEnd: takeStart + windowSec,
    lastEventEnd,
    takeFired: false,
    result: null,
    reaction: null,
  };
}

/**
 * Advances a Bite by dt seconds and returns event names triggered this step.
 */
export function stepBite(bite, dt) {
  const events = [];
  if (!bite || bite.phase === 'over') return events;

  if (bite.phase === 'approach') {
    bite.approachT += dt;
    if (bite.approachT >= bite.approachDuration) {
      bite.phase = 'hand';
      bite.t = 0;
      bite.prevT = -1e-4;
      events.push('hand-started');
    } else {
      return events;
    }
  }

  const prev = bite.prevT;
  const next = bite.t + dt;

  for (const ev of bite.timeline) {
    if (ev.start > prev && ev.start <= next && !ev.isTake) {
      events.push(`event:${ev.kind}`);
    }
  }

  if (!bite.takeFired && next >= bite.takeStart) {
    bite.takeFired = true;
    events.push('take');
  }

  bite.t = next;
  bite.prevT = next;

  if (next > bite.windowEnd) {
    bite.phase = 'over';
    bite.result = 'missed';
    events.push('window-closed');
  }

  return events;
}
