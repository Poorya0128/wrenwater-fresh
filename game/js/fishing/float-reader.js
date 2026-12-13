// Pure bite-hand timelines, float offset evaluation, take window, and 5-second trace (§2.9).

import { clamp, easeOutCubic } from '../core/math-kit.js';
import { handById } from '../data/bite-hands.js';
import { weatherById } from '../data/weather-kinds.js';

/**
 * Builds a deterministic HandEvent sequence for a bite hand (§2.9).
 */
export function buildHandTimeline(handId, random, ampFactor = 1.0, tapMult = 1.0) {
  const events = [];
  let t = 0;

  if (handId === 'knock') {
    events.push({ kind: 'tap', start: t, duration: 0.25, downPx: 3 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
    t += 0.25 + random.range(0.45, 0.75);
    events.push({ kind: 'tap', start: t, duration: 0.25, downPx: 3 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
    t += 0.25 + random.range(0.45, 0.75);
    events.push({ kind: 'plunge', start: t, duration: 0.12, downPx: 22 * ampFactor, sidePx: 0, tiltDeg: 0, isTake: true, takeDelay: 0 });
  } else if (handId === 'lift') {
    events.push({ kind: 'dip', start: t, duration: 0.35, downPx: 4 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
    t += 0.35 + random.range(0.6, 1.0);
    events.push({
      kind: 'lift',
      start: t,
      duration: 0.5,
      downPx: -8 * ampFactor,
      sidePx: 0,
      tiltDeg: 80,
      isTake: true,
      takeDelay: 0.5 * (60 / 80), // tilt passes 60 deg
    });
  } else if (handId === 'slide') {
    events.push({ kind: 'dip', start: t, duration: 0.3, downPx: 3 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
    t += 0.3 + random.range(0.3, 0.6);
    const side = random.range(40, 70) * (random.next() < 0.5 ? 1 : -1);
    events.push({ kind: 'slide', start: t, duration: 0.6, downPx: 6 * ampFactor, sidePx: side, tiltDeg: side > 0 ? 18 : -18, isTake: true, takeDelay: 0 });
  } else if (handId === 'sink') {
    const tapCount = random.int(1, 2);
    for (let i = 0; i < tapCount; i++) {
      events.push({ kind: 'tap', start: t, duration: 0.25, downPx: 3 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
      t += 0.25 + (i < tapCount - 1 ? 0.5 : 0.6);
    }
    events.push({
      kind: 'sink',
      start: t,
      duration: 1.2,
      downPx: 18 * ampFactor,
      sidePx: 0,
      tiltDeg: 0,
      isTake: true,
      takeDelay: 1.2 * (10 / 18), // float is 10 px down
    });
  } else if (handId === 'snatch') {
    events.push({ kind: 'plunge', start: 0, duration: 0.06, downPx: 26 * ampFactor, sidePx: 0, tiltDeg: 0, isTake: true, takeDelay: 0 });
  } else if (handId === 'rattle') {
    const n = random.int(6, 8);
    for (let i = 0; i < n; i++) {
      events.push({ kind: 'micro', start: t, duration: 0.06, downPx: 2 * ampFactor * tapMult, sidePx: 0, tiltDeg: 0, isTake: false });
      t += 0.125; // 8 per second
    }
    t += 0.25;
    events.push({ kind: 'dip', start: t, duration: 0.3, downPx: 9 * ampFactor, sidePx: 0, tiltDeg: 0, isTake: true, takeDelay: 0 });
  }

  return events;
}

/**
 * Computes takeStart and last warning event end time from a timeline.
 */
export function timelineMarkers(timeline) {
  let takeStart = 0;
  let lastEventEnd = -Infinity;
  for (const ev of timeline) {
    if (ev.isTake) {
      takeStart = ev.start + (ev.takeDelay || 0);
      break;
    }
    lastEventEnd = Math.max(lastEventEnd, ev.start + ev.duration);
  }
  return { takeStart, lastEventEnd };
}

/**
 * Evaluates float { downPx, sidePx, tiltDeg } at hand elapsed time t (§2.9).
 */
export function floatOffsetAt(timeline, t) {
  let downPx = 0;
  let sidePx = 0;
  let tiltDeg = 0;

  for (const ev of timeline) {
    if (t < ev.start) continue;
    const local = t - ev.start;
    const p = clamp(local / Math.max(0.01, ev.duration), 0, 1);

    if (ev.kind === 'tap' || ev.kind === 'micro' || (ev.kind === 'dip' && !ev.isTake)) {
      if (local <= ev.duration) {
        // Fast down in first 40%, slower ease-out recovery in remaining 60%
        const amp = p <= 0.4 ? p / 0.4 : 1 - easeOutCubic((p - 0.4) / 0.6);
        downPx += ev.downPx * amp;
      }
    } else if (ev.kind === 'dip' && ev.isTake) {
      const amp = p <= 0.4 ? p / 0.4 : 1;
      downPx += ev.downPx * amp;
    } else if (ev.kind === 'plunge' || ev.kind === 'sink') {
      downPx += ev.downPx * p;
    } else if (ev.kind === 'lift') {
      downPx += ev.downPx * easeOutCubic(p);
      tiltDeg += ev.tiltDeg * easeOutCubic(p);
    } else if (ev.kind === 'slide') {
      downPx += ev.downPx * Math.min(1, p * 2);
      sidePx += ev.sidePx * p;
      tiltDeg += ev.tiltDeg * Math.min(1, p * 2);
    }
  }

  return { downPx, sidePx, tiltDeg };
}

/**
 * Computes the final strike window in seconds (>= 0.25 s) (§2.9).
 */
export function takeWindow(species, handId, floatItem, reelItem, weatherId) {
  const hand = handById(handId);
  const base = hand?.baseWindow ?? 0.5;
  const spFactor = species?.windowFactor ?? 1.0;
  const floatBonus = floatItem?.windowBonus ?? 0;
  const reelBonus = reelItem?.bonusHands?.includes(handId) ? (reelItem.takeBonus || 0) : 0;
  const weatherDelta = weatherById(weatherId)?.takeWindowDelta ?? 0;
  return Math.max(0.25, base * spFactor + floatBonus + reelBonus + weatherDelta);
}

/**
 * Appends a float trace sample and trims samples older than 5 seconds (§2.9 & §4.4).
 */
export function pushTraceSample(trace, t, downPx, eventKind = null) {
  trace.push({ t, downPx, event: eventKind });
  const cutoff = t - 5.0;
  while (trace.length > 0 && trace[0].t < cutoff) {
    trace.shift();
  }
  return trace;
}
