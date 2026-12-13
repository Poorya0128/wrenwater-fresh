// Synthesized one-shot and continuous fishing SFX generators via Web Audio API (§5, §6.12).

import { clamp } from '../core/math-kit.js';

const MAX_ACTIVE_VOICES = 14;

/**
 * Creates the procedural SFX bank routing through the effects bus and optional feedback delay.
 */
export function createSfxSynth(audioCtx, effectsBus, noiseBuffer, delayInput, rng) {
  let activeVoices = 0;
  let lastTickAt = -1;
  let strainNodes = null;
  let reelState = { active: false, accum: 0, reelId: 'wooden' };

  function trackNode(node, releaseAt) {
    activeVoices++;
    node.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      try {
        node.disconnect();
      } catch {
        // Ignore already disconnected node.
      }
    };
    node.stop(releaseAt);
  }

  function makeGainEnv(at, peak, attack, decay, targetBus = effectsBus) {
    const g = audioCtx.createGain();
    g.gain.cancelScheduledValues(at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), at + Math.max(0.002, attack));
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.004, attack) + Math.max(0.01, decay));
    g.connect(targetBus);
    return g;
  }

  function playTone({
    type = 'sine',
    freq = 440,
    endFreq = null,
    at = audioCtx.currentTime,
    attack = 0.003,
    decay = 0.06,
    gain = 0.1,
    pan = 0,
    filter = null,
    useDelay = false,
  }) {
    if (activeVoices >= MAX_ACTIVE_VOICES) return;
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), at);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), at + attack + decay);
    }

    let tailTarget = effectsBus;
    let panner = null;
    if (pan !== 0 && audioCtx.createStereoPanner) {
      panner = audioCtx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -1, 1), at);
      panner.connect(effectsBus);
      tailTarget = panner;
    }

    const env = makeGainEnv(at, gain, attack, decay, tailTarget);
    if (useDelay && delayInput) {
      env.connect(delayInput);
    }

    if (filter) {
      const bq = audioCtx.createBiquadFilter();
      bq.type = filter.type || 'lowpass';
      bq.frequency.setValueAtTime(filter.freq || 1000, at);
      if (filter.endFreq) {
        bq.frequency.exponentialRampToValueAtTime(Math.max(40, filter.endFreq), at + attack + decay);
      }
      if (filter.Q) bq.Q.setValueAtTime(filter.Q, at);
      osc.connect(bq);
      bq.connect(env);
    } else {
      osc.connect(env);
    }

    osc.start(at);
    trackNode(osc, at + attack + decay + 0.03);
  }

  function playNoise({
    at = audioCtx.currentTime,
    attack = 0.01,
    decay = 0.15,
    peakAt = null,
    gain = 0.2,
    filterType = 'bandpass',
    freq = 1200,
    endFreq = null,
    Q = 1,
    tremoloHz = 0,
  }) {
    if (activeVoices >= MAX_ACTIVE_VOICES || !noiseBuffer) return;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const bq = audioCtx.createBiquadFilter();
    bq.type = filterType;
    bq.frequency.setValueAtTime(Math.max(30, freq), at);
    if (endFreq !== null) {
      bq.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), at + attack + decay);
    }
    bq.Q.setValueAtTime(Q, at);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    if (peakAt !== null) {
      env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), at + peakAt);
      env.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    } else {
      env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), at + Math.max(0.003, attack));
      env.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    }

    if (tremoloHz > 0) {
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.setValueAtTime(tremoloHz, at);
      lfoGain.gain.setValueAtTime(gain * 0.45, at);
      lfo.connect(lfoGain);
      lfoGain.connect(env.gain);
      lfo.start(at);
      lfo.stop(at + attack + decay + 0.04);
    }

    src.connect(bq);
    bq.connect(env);
    env.connect(effectsBus);

    const offset = rng ? rng.range(0, 1.5) : 0.2;
    src.start(at, offset);
    trackNode(src, at + attack + decay + 0.04);
  }

  function playNotePair(freq, at, gain, decay = 0.6, useDelay = false) {
    playTone({ type: 'sine', freq, at, attack: 0.005, decay, gain, useDelay });
    playTone({ type: 'triangle', freq: freq * 2, at, attack: 0.005, decay, gain: gain * 0.3, useDelay });
  }

  function play(name, opts = {}) {
    const now = audioCtx.currentTime;
    const gScale = clamp(opts.gain ?? 1, 0, 2);
    const pitch = clamp(opts.pitch ?? 1, 0.4, 2.5);
    const pan = clamp(opts.pan ?? 0, -1, 1);

    switch (name) {
      case 'ui-click':
        playTone({ type: 'sine', freq: 660 * pitch, endFreq: 520 * pitch, at: now, attack: 0.002, decay: 0.025, gain: 0.12 * gScale, pan });
        break;
      case 'ui-hover':
        playTone({ type: 'sine', freq: 880 * pitch, at: now, attack: 0.002, decay: 0.015, gain: 0.05 * gScale, pan });
        break;
      case 'ui-back':
        playTone({ type: 'sine', freq: 440 * pitch, endFreq: 330 * pitch, at: now, attack: 0.002, decay: 0.03, gain: 0.09 * gScale, pan });
        break;
      case 'cast':
        playNoise({ at: now, attack: 0.12, decay: 0.23, peakAt: 0.12, gain: 0.35 * gScale, filterType: 'bandpass', freq: 2500, endFreq: 700, Q: 1.2 });
        break;
      case 'splash':
        playNoise({ at: now, attack: 0.01, decay: 0.24, gain: 0.3 * gScale, filterType: 'lowpass', freq: 1200 });
        playTone({ type: 'sine', freq: 420 * pitch, endFreq: 180 * pitch, at: now, attack: 0.004, decay: 0.12, gain: 0.2 * gScale, pan });
        break;
      case 'tap':
        playTone({ type: 'sine', freq: 900 * pitch, at: now, attack: 0.003, decay: 0.04, gain: 0.08 * gScale, pan });
        break;
      case 'dip':
        playTone({ type: 'sine', freq: 600 * pitch, endFreq: 480 * pitch, at: now, attack: 0.004, decay: 0.06, gain: 0.08 * gScale, pan });
        break;
      case 'take':
        playTone({ type: 'sine', freq: 300 * pitch, endFreq: 110 * pitch, at: now, attack: 0.004, decay: 0.18, gain: 0.35 * gScale, pan });
        playNoise({ at: now, attack: 0.002, decay: 0.01, gain: 0.15 * gScale, filterType: 'highpass', freq: 2000 });
        break;
      case 'hook-set':
        playTone({
          type: 'sawtooth',
          freq: 1200,
          endFreq: 2200,
          at: now,
          attack: 0.004,
          decay: 0.08,
          gain: 0.18 * gScale,
          filter: { type: 'highpass', freq: 800 },
        });
        playTone({ type: 'sine', freq: 90, endFreq: 65, at: now, attack: 0.003, decay: 0.1, gain: 0.25 * gScale });
        break;
      case 'drag-slip':
        playNoise({ at: now, attack: 0.003, decay: 0.055, gain: clamp(0.14 * gScale, 0.03, 0.25), filterType: 'bandpass', freq: 3000, Q: 8 });
        break;
      case 'snap':
        playNoise({ at: now, attack: 0.002, decay: 0.06, gain: 0.4 * gScale, filterType: 'highpass', freq: 3000 });
        playTone({ type: 'sine', freq: 600, endFreq: 80, at: now, attack: 0.004, decay: 0.25, gain: 0.25 * gScale });
        break;
      case 'landing-splash':
        playNoise({ at: now, attack: 0.01, decay: 0.39, gain: 0.4 * gScale, filterType: 'lowpass', freq: 2000 });
        for (let i = 0; i < 6; i++) {
          const bf = rng ? rng.range(1500, 3000) : 1700 + i * 210;
          playTone({ type: 'sine', freq: bf, at: now + i * 0.048, attack: 0.002, decay: 0.02, gain: 0.07 * gScale, pan });
        }
        break;
      case 'chime':
      case 'chime-legend': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => playNotePair(f, now + idx * 0.08, 0.14 * gScale, 0.6, true));
        if (name === 'chime-legend') {
          const pad = [261.63, 329.63, 392.0, 493.88];
          pad.forEach((f) => playTone({ type: 'sine', freq: f, at: now, attack: 0.12, decay: 1.9, gain: 0.05 * gScale, useDelay: true }));
        }
        break;
      }
      case 'coin': {
        const jitter = rng ? rng.range(0.95, 1.05) : 1;
        [2200, 2600, 3100].forEach((f, idx) => {
          playTone({ type: 'triangle', freq: f * jitter * pitch, at: now + idx * 0.04, attack: 0.002, decay: 0.058, gain: 0.1 * gScale, pan });
        });
        break;
      }
      case 'thunder':
        playNoise({ at: now, attack: 0.06, decay: 2.44, peakAt: 0.06, gain: 0.5 * gScale, filterType: 'lowpass', freq: 180 });
        playTone({ type: 'sine', freq: 48, endFreq: 32, at: now, attack: 0.08, decay: 1.8, gain: 0.18 * gScale });
        break;
      case 'mew': {
        const osc = audioCtx.createOscillator();
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(700, now);
        osc.frequency.linearRampToValueAtTime(900, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(650, now + 0.35);
        lfo.frequency.setValueAtTime(8, now);
        lfoGain.gain.setValueAtTime(18, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        const env = makeGainEnv(now, 0.06 * gScale, 0.02, 0.33);
        osc.connect(env);
        osc.start(now);
        lfo.start(now);
        lfo.stop(now + 0.38);
        trackNode(osc, now + 0.38);
        break;
      }
      case 'purchase':
        [1318.51, 1046.5].forEach((f, idx) => {
          const t = now + idx * 0.11;
          playTone({ type: 'sine', freq: f, at: t, attack: 0.003, decay: 0.28, gain: 0.12 * gScale });
          playTone({ type: 'sine', freq: f * 2.76, at: t, attack: 0.003, decay: 0.14, gain: 0.036 * gScale });
        });
        break;
      case 'equip':
        playTone({ type: 'square', freq: 1200, at: now, attack: 0.002, decay: 0.01, gain: 0.08 * gScale });
        playTone({ type: 'square', freq: 1200, at: now + 0.06, attack: 0.002, decay: 0.01, gain: 0.08 * gScale });
        break;
      case 'too-soon':
        playTone({ type: 'sine', freq: 220, endFreq: 165, at: now, attack: 0.003, decay: 0.05, gain: 0.15 * gScale });
        playNoise({ at: now, attack: 0.001, decay: 0.005, gain: 0.12 * gScale, filterType: 'highpass', freq: 1200 });
        break;
      case 'missed':
        playTone({ type: 'sine', freq: 660, at: now, attack: 0.003, decay: 0.09, gain: 0.08 * gScale });
        playTone({ type: 'sine', freq: 440, at: now + 0.09, attack: 0.003, decay: 0.09, gain: 0.08 * gScale });
        break;
      case 'pop':
        playTone({ type: 'sine', freq: 500, endFreq: 900, at: now, attack: 0.003, decay: 0.05, gain: 0.15 * gScale });
        break;
      case 'snag':
        playNoise({ at: now, attack: 0.02, decay: 0.38, gain: 0.15 * gScale, filterType: 'bandpass', freq: 1200, Q: 2.5, tremoloHz: 30 });
        break;
      case 'zip':
        playNoise({ at: now, attack: 0.01, decay: 0.49, gain: 0.2 * gScale, filterType: 'bandpass', freq: 800, endFreq: 4000, Q: 2.2 });
        break;
      case 'tell':
        playNoise({ at: now, attack: 0.02, decay: 0.18, gain: 0.06 * gScale, filterType: 'bandpass', freq: 300, Q: 1.5 });
        break;
      case 'leap':
        play('landing-splash', opts);
        playNoise({ at: now + 0.28, attack: 0.01, decay: 0.22, gain: 0.25 * gScale, filterType: 'lowpass', freq: 1200 });
        playTone({ type: 'sine', freq: 400, endFreq: 180, at: now + 0.28, attack: 0.004, decay: 0.11, gain: 0.16 * gScale });
        break;
      case 'skitter':
        for (let i = 0; i < 12; i++) {
          playNoise({ at: now + i * 0.032, attack: 0.002, decay: 0.018, gain: 0.1 * gScale, filterType: 'highpass', freq: 4000 });
        }
        break;
      case 'page':
        playNoise({ at: now, attack: 0.04, decay: 0.08, peakAt: 0.04, gain: 0.08 * gScale, filterType: 'bandpass', freq: 1800, Q: 1.4 });
        break;
      case 'card':
        playNoise({ at: now, attack: 0.02, decay: 0.06, peakAt: 0.025, gain: 0.06 * gScale, filterType: 'bandpass', freq: 2500, Q: 1.8 });
        break;
      case 'tick':
        if (lastTickAt < 0 || now - lastTickAt >= 0.04) {
          lastTickAt = now;
          playTone({ type: 'sine', freq: 1500, at: now, attack: 0.002, decay: 0.015, gain: 0.04 * gScale });
        }
        break;
      case 'order':
        [783.99, 987.77, 1174.66].forEach((f, idx) => {
          playTone({ type: 'triangle', freq: f, at: now + idx * 0.07, attack: 0.004, decay: 0.18, gain: 0.1 * gScale });
        });
        break;
      case 'travel':
        playNoise({ at: now, attack: 0.15, decay: 0.55, peakAt: 0.22, gain: 0.22 * gScale, filterType: 'bandpass', freq: 2500, endFreq: 700, Q: 1.2 });
        playNotePair(1046.5, now + 0.35, 0.1 * gScale, 0.55, true);
        break;
      case 'sleep':
        [523.25, 392.0, 329.63].forEach((f, idx) => {
          playTone({ type: 'triangle', freq: f, at: now + idx * 0.3, attack: 0.01, decay: 0.36, gain: 0.08 * gScale, useDelay: true });
        });
        break;
      default:
        return false;
    }
    return true;
  }

  function ensureStrainNodes() {
    if (strainNodes) return strainNodes;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);

    const vib = audioCtx.createOscillator();
    vib.frequency.setValueAtTime(8, now);
    const vibGain = audioCtx.createGain();
    vibGain.gain.setValueAtTime(12, now);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, now);

    osc.connect(gainNode);
    gainNode.connect(effectsBus);
    osc.start(now);
    vib.start(now);
    strainNodes = { osc, vib, gainNode };
    return strainNodes;
  }

  function startLoop(name, params = {}) {
    if (name === 'reel') {
      reelState.active = true;
      reelState.reelId = params.reelId || reelState.reelId;
    } else if (name === 'strain') {
      ensureStrainNodes();
      updateLoop('strain', params);
    }
  }

  function updateLoop(name, params = {}) {
    if (name === 'reel') {
      reelState.reelId = params.reelId || reelState.reelId;
      if (typeof params.active === 'boolean') reelState.active = params.active;
      return;
    }
    if (name === 'strain') {
      const T = Number(params.tension ?? 0);
      if (T < 0.8) {
        stopLoop('strain');
        return;
      }
      if (!strainNodes) ensureStrainNodes();
      const now = audioCtx.currentTime;
      const target = T >= 0.85 ? clamp((T - 0.85) * 0.6, 0, 0.18) : 0;
      strainNodes.gainNode.gain.cancelScheduledValues(now);
      strainNodes.gainNode.gain.setTargetAtTime(target, now, 0.04);
    }
  }

  function stopLoop(name) {
    if (name === 'reel') {
      reelState.active = false;
      reelState.accum = 0;
    } else if (name === 'strain' && strainNodes) {
      const now = audioCtx.currentTime;
      strainNodes.gainNode.gain.cancelScheduledValues(now);
      strainNodes.gainNode.gain.setTargetAtTime(0, now, 0.03);
    }
  }

  function step(dt) {
    if (!reelState.active) return;
    reelState.accum += dt;
    while (reelState.accum >= 0.06) {
      reelState.accum -= 0.06;
      const id = reelState.reelId;
      let freq = 1800;
      let gain = 0.04;
      if (id === 'tin-clicker') gain = 0.07;
      else if (id === 'silver-hush' || id === 'stillwater-baitrunner') {
        freq = 1400;
        gain = 0.02;
      }
      playTone({ type: 'square', freq, at: audioCtx.currentTime, attack: 0.002, decay: 0.012, gain });
    }
  }

  return { play, startLoop, updateLoop, stopLoop, step };
}
