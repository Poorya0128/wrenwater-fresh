// Web Audio orchestrator unlocked on first gesture with squared buses, delay, and compressor (§5, §6.12).

import { clamp } from '../core/math-kit.js';
import { createRandom } from '../core/seeded-random.js';
import { createSfxSynth } from './sfx-synth.js';
import { createAmbienceBed } from './ambience-bed.js';
import { createMusicBox } from './music-box.js';

function createNoiseBuffer(audioCtx) {
  const len = audioCtx.sampleRate * 2;
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  const rng = createRandom(9001);
  for (let i = 0; i < len; i++) {
    data[i] = rng.range(-1, 1);
  }
  return buf;
}

function squaredCurve(pct) {
  const n = clamp(Number(pct) || 0, 0, 100) / 100;
  return n * n;
}

/**
 * Creates the silent-until-first-gesture Web Audio sound engine (§6.12).
 */
export function createSoundEngine() {
  let audioCtx = null;
  let masterBus = null;
  let musicBus = null;
  let effectsBus = null;
  let ambienceBus = null;
  let delayInput = null;

  let sfx = null;
  let ambience = null;
  let music = null;

  const rng = createRandom(4242);
  const warnedUnknown = new Set();

  let volumes = { master: 80, music: 70, effects: 80, ambience: 75 };
  let ducked = false;
  let pendingAmbience = null;
  let pendingMusic = null;

  function applyBusGains() {
    if (!audioCtx || !masterBus) return;
    const now = audioCtx.currentTime;
    const duck = ducked ? 0.45 : 1.0;
    masterBus.gain.setTargetAtTime(squaredCurve(volumes.master), now, 0.04);
    musicBus.gain.setTargetAtTime(squaredCurve(volumes.music) * duck, now, 0.08);
    effectsBus.gain.setTargetAtTime(squaredCurve(volumes.effects), now, 0.04);
    ambienceBus.gain.setTargetAtTime(squaredCurve(volumes.ambience) * duck, now, 0.08);
  }

  function initAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return true;
    }
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return false;
    try {
      audioCtx = new Ctx();
      masterBus = audioCtx.createGain();
      musicBus = audioCtx.createGain();
      effectsBus = audioCtx.createGain();
      ambienceBus = audioCtx.createGain();

      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-18, audioCtx.currentTime);
      comp.ratio.setValueAtTime(4, audioCtx.currentTime);

      masterBus.connect(comp);
      comp.connect(audioCtx.destination);
      musicBus.connect(masterBus);
      effectsBus.connect(masterBus);
      ambienceBus.connect(masterBus);

      // Shared feedback delay (0.18 s, 0.3 feedback, 0.25 wet)
      const delay = audioCtx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.18, audioCtx.currentTime);
      const fb = audioCtx.createGain();
      fb.gain.setValueAtTime(0.3, audioCtx.currentTime);
      const wet = audioCtx.createGain();
      wet.gain.setValueAtTime(0.25, audioCtx.currentTime);
      delayInput = audioCtx.createGain();
      delayInput.gain.setValueAtTime(1.0, audioCtx.currentTime);

      delayInput.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(musicBus);

      const noiseBuf = createNoiseBuffer(audioCtx);
      sfx = createSfxSynth(audioCtx, effectsBus, noiseBuf, delayInput, rng);
      ambience = createAmbienceBed(audioCtx, ambienceBus, noiseBuf, rng);
      music = createMusicBox(audioCtx, musicBus, delayInput, rng);

      applyBusGains();
      if (pendingAmbience) ambience.applyTargets(pendingAmbience);
      if (pendingMusic !== null) music.setScale(pendingMusic);
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return true;
    } catch {
      audioCtx = null;
      return false;
    }
  }

  function isAudioReady() {
    return Boolean(audioCtx);
  }

  function playSfx(name, options = {}) {
    if (!audioCtx || !sfx) return;
    const ok = sfx.play(name, options);
    if (!ok && !warnedUnknown.has(name)) {
      warnedUnknown.add(name);
      console.warn(`Unknown sound name: ${name}`);
    }
  }

  function startLoop(name, params = {}) {
    if (!audioCtx || !sfx) return;
    sfx.startLoop(name, params);
  }

  function updateLoop(name, params = {}) {
    if (!audioCtx || !sfx) return;
    sfx.updateLoop(name, params);
  }

  function stopLoop(name) {
    if (!audioCtx || !sfx) return;
    sfx.stopLoop(name);
  }

  function setVolumes(settings = {}) {
    volumes = {
      master: settings.masterVolume ?? settings.master ?? volumes.master,
      music: settings.musicVolume ?? settings.music ?? volumes.music,
      effects: settings.effectsVolume ?? settings.effects ?? volumes.effects,
      ambience: settings.ambienceVolume ?? settings.ambience ?? volumes.ambience,
    };
    applyBusGains();
  }

  function setAmbience(params = {}) {
    pendingAmbience = { ...(pendingAmbience || {}), ...params };
    if (!audioCtx || !ambience) return;
    ambience.applyTargets(pendingAmbience);
  }

  function setMusic(scaleId) {
    pendingMusic = scaleId || null;
    if (!audioCtx || !music) return;
    music.setScale(pendingMusic);
  }

  function setDucked(isDucked) {
    ducked = Boolean(isDucked);
    applyBusGains();
  }

  function setSuspended(hidden) {
    if (!audioCtx) return;
    if (hidden) {
      stopLoop('reel');
      stopLoop('strain');
      if (audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
    } else if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function step(dt) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    sfx?.step(dt);
    ambience?.step(dt);
    music?.step(dt);
  }

  return {
    initAudio,
    isAudioReady,
    playSfx,
    startLoop,
    updateLoop,
    stopLoop,
    setVolumes,
    setAmbience,
    setMusic,
    setDucked,
    setSuspended,
    step,
  };
}

const defaultEngine = createSoundEngine();
export const {
  initAudio,
  isAudioReady,
  playSfx,
  startLoop,
  updateLoop,
  stopLoop,
  setVolumes,
  setAmbience,
  setMusic,
  setDucked,
  setSuspended,
  step: stepAudio,
} = defaultEngine;
