// Quiet generative music box playing period and shop pentatonic scales (§5).

import { clamp } from '../core/math-kit.js';

const SCALES = {
  dawn: {
    notes: [587.33, 659.25, 739.99, 880.0, 987.77], // D major pentatonic oct 5
    root: 146.83, // D3
    bpm: 66,
  },
  day: {
    notes: [783.99, 880.0, 987.77, 1174.66, 1318.51], // G major pentatonic oct 5
    root: 196.0, // G3
    bpm: 66,
  },
  dusk: {
    notes: [659.25, 783.99, 880.0, 987.77, 1174.66], // E minor pentatonic oct 5
    root: 164.81, // E3
    bpm: 66,
  },
  night: {
    notes: [880.0, 1046.5, 1174.66, 1318.51, 1567.98], // A minor pentatonic oct 5
    root: 220.0, // A3
    bpm: 66,
  },
  shop: {
    notes: [783.99, 880.0, 987.77, 1174.66, 1318.51], // G major pentatonic oct 5
    root: 196.0, // G3
    bpm: 56,
  },
};

/**
 * Steps a seeded generative music box feeding into musicBus and shared delay.
 */
export function createMusicBox(audioCtx, musicBus, delaySend, rng) {
  let activeScaleId = null;
  let beatAccum = 0;
  let beatCount = 0;
  let scaleIdx = 2;

  function playPluck(freq, duration = 0.9, peak = 0.07) {
    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(env);
    osc2.connect(env);
    env.connect(musicBus);
    if (delaySend) env.connect(delaySend);

    osc1.onended = () => {
      try {
        osc1.disconnect();
        osc2.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    };

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  function setScale(scaleId) {
    if (!scaleId || !SCALES[scaleId]) {
      activeScaleId = null;
      beatAccum = 0;
      return;
    }
    if (activeScaleId !== scaleId) {
      activeScaleId = scaleId;
      beatAccum = 0;
    }
  }

  function step(dt) {
    if (!activeScaleId) return;
    const spec = SCALES[activeScaleId];
    if (!spec) return;
    const beatLen = 60 / spec.bpm;
    beatAccum += dt;
    while (beatAccum >= beatLen) {
      beatAccum -= beatLen;
      beatCount++;
      if (rng.next() < 0.55) {
        const delta = rng.int(1, 2) * (rng.next() < 0.5 ? -1 : 1);
        scaleIdx = clamp(scaleIdx + delta, 0, spec.notes.length - 1);
        playPluck(spec.notes[scaleIdx], 0.9, 0.07);
      }
      if (beatCount % 4 === 0) {
        playPluck(spec.root, 2.0, 0.045);
      }
    }
  }

  return { setScale, step };
}
