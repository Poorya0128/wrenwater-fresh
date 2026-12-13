// Generative continuous ambience bed (water, wind, rain, birds, crickets, ice) (§5).

import { clamp } from '../core/math-kit.js';

/**
 * Builds persistent looping noise beds and scheduled nature chirps/crickets/ice groans.
 */
export function createAmbienceBed(audioCtx, ambienceBus, noiseBuffer, rng) {
  let started = false;
  let current = {
    waterId: 'willow',
    period: 'dawn',
    weatherId: 'clear',
    aurora: false,
    screen: 'title',
  };

  let birdTimer = 2.5;
  let cricketTimer = 0.8;
  let iceTimer = 8.0;
  let nodes = null;

  function ensureStarted() {
    if (started || !noiseBuffer) return;
    started = true;
    const now = audioCtx.currentTime;

    // 1. Water lapping noise bed
    const waterSrc = audioCtx.createBufferSource();
    waterSrc.buffer = noiseBuffer;
    waterSrc.loop = true;
    const waterLp = audioCtx.createBiquadFilter();
    waterLp.type = 'lowpass';
    waterLp.frequency.setValueAtTime(500, now);
    const waterGain = audioCtx.createGain();
    waterGain.gain.setValueAtTime(0.06, now);
    const waterLfo = audioCtx.createOscillator();
    waterLfo.frequency.setValueAtTime(0.2, now);
    const waterLfoGain = audioCtx.createGain();
    waterLfoGain.gain.setValueAtTime(0.02, now);
    waterLfo.connect(waterLfoGain);
    waterLfoGain.connect(waterGain.gain);
    waterSrc.connect(waterLp);
    waterLp.connect(waterGain);
    waterGain.connect(ambienceBus);
    waterSrc.start(now, 0);
    waterLfo.start(now);

    // 2. Wind noise bed
    const windSrc = audioCtx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windBp = audioCtx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.setValueAtTime(400, now);
    windBp.Q.setValueAtTime(0.7, now);
    const windGain = audioCtx.createGain();
    windGain.gain.setValueAtTime(0, now);
    const windLfo = audioCtx.createOscillator();
    windLfo.frequency.setValueAtTime(0.14, now);
    const windLfoGain = audioCtx.createGain();
    windLfoGain.gain.setValueAtTime(75, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBp.frequency);
    windSrc.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(ambienceBus);
    windSrc.start(now, 0.5);
    windLfo.start(now);

    // 3. Rain noise bed
    const rainSrc = audioCtx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainHp = audioCtx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.setValueAtTime(1500, now);
    const rainGain = audioCtx.createGain();
    rainGain.gain.setValueAtTime(0, now);
    rainSrc.connect(rainHp);
    rainHp.connect(rainGain);
    rainGain.connect(ambienceBus);
    rainSrc.start(now, 1.0);

    nodes = { waterLp, waterGain, waterLfoGain, windGain, rainGain };
  }

  function applyTargets(params = {}) {
    ensureStarted();
    current = { ...current, ...params };
    if (!nodes) return;

    const now = audioCtx.currentTime;
    const isActiveOutdoor = current.screen === 'title' || current.screen === 'fishing';
    const isFrost = current.waterId === 'frostlight';
    const w = current.weatherId || 'clear';

    const waterCutoff = isFrost ? 250 : 500;
    const waterCenter = isActiveOutdoor ? (isFrost ? 0.03 : 0.06) : 0.015;
    const waterSwing = isActiveOutdoor ? (isFrost ? 0.01 : 0.02) : 0.005;

    nodes.waterLp.frequency.setTargetAtTime(waterCutoff, now, 0.5);
    nodes.waterGain.gain.setTargetAtTime(waterCenter, now, 0.5);
    nodes.waterLfoGain.gain.setTargetAtTime(waterSwing, now, 0.5);

    const windTarget = isActiveOutdoor && (w === 'breezy' || w === 'storm' || isFrost)
      ? (w === 'storm' ? 0.09 : 0.045)
      : 0;
    nodes.windGain.gain.setTargetAtTime(windTarget, now, 0.5);

    const rainTarget = isActiveOutdoor && !isFrost && (w === 'drizzle' || w === 'storm')
      ? (w === 'storm' ? 0.12 : 0.05)
      : 0;
    nodes.rainGain.gain.setTargetAtTime(rainTarget, now, 0.5);
  }

  function triggerBirdChirp() {
    const now = audioCtx.currentTime;
    const count = rng.int(2, 4);
    const pan = clamp(rng.range(-0.65, 0.65), -1, 1);
    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(pan, now);
      panner.connect(ambienceBus);
    }
    const target = panner || ambienceBus;

    for (let i = 0; i < count; i++) {
      const t = now + i * 0.11;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2500, t);
      osc.frequency.exponentialRampToValueAtTime(4000, t + 0.08);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.03, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(env);
      env.connect(target);
      osc.onended = () => {
        try {
          osc.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      };
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  function triggerCrickets() {
    const now = audioCtx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.028;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4500, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.02, t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
      osc.connect(env);
      env.connect(ambienceBus);
      osc.onended = () => {
        try {
          osc.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      };
      osc.start(t);
      osc.stop(t + 0.03);
    }
  }

  function triggerIceGroan() {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 1.2);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(140, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.04, now + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc.connect(lp);
    lp.connect(env);
    env.connect(ambienceBus);
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    };
    osc.start(now);
    osc.stop(now + 1.25);
  }

  function step(dt) {
    if (!started) return;
    if (current.screen !== 'title' && current.screen !== 'fishing') return;
    const isFrost = current.waterId === 'frostlight';
    const w = current.weatherId || 'clear';

    if ((current.period === 'dawn' || current.period === 'day') && w !== 'storm') {
      birdTimer -= dt;
      if (birdTimer <= 0) {
        birdTimer = rng.range(2.0, 6.0);
        triggerBirdChirp();
      }
    }

    if (!isFrost && (current.period === 'dusk' || current.period === 'night') && w !== 'storm') {
      cricketTimer -= dt;
      if (cricketTimer <= 0) {
        cricketTimer = rng.range(0.5, 1.5);
        triggerCrickets();
      }
    }

    if (isFrost) {
      iceTimer -= dt;
      if (iceTimer <= 0) {
        iceTimer = rng.range(8.0, 16.0);
        triggerIceGroan();
      }
    }
  }

  return { applyTargets, step };
}
