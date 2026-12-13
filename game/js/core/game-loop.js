// Fixed 1/60s simulation loop with accumulator cap, manual stepping, and frame-time statistics.

export const STEP_DT = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const MAX_STAT_SAMPLES = 600;

/**
 * Creates a fixed-timestep game loop supporting live rAF and deterministic manual step mode.
 */
export function createGameLoop({ onStep, onRender, manualStep = false }) {
  let running = false;
  let rafId = 0;
  let lastTs = 0;
  let accumulator = 0;
  const frameSamples = [];

  function recordSample(ms) {
    frameSamples.push(ms);
    if (frameSamples.length > MAX_STAT_SAMPLES) {
      frameSamples.shift();
    }
  }

  function frame(ts) {
    if (!running) return;
    const t0 = performance.now();
    if (!manualStep) {
      if (lastTs === 0) lastTs = ts;
      const elapsed = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= STEP_DT && steps < MAX_STEPS_PER_FRAME) {
        onStep(STEP_DT);
        accumulator -= STEP_DT;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) {
        accumulator = 0;
      }
    }
    onRender();
    const dtMs = performance.now() - t0;
    if (!manualStep) {
      recordSample(dtMs);
    }
    rafId = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTs = 0;
      accumulator = 0;
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    advance(n = 1) {
      const count = Math.max(0, Math.floor(n));
      const t0 = performance.now();
      for (let i = 0; i < count; i++) {
        onStep(STEP_DT);
      }
      onRender();
      recordSample(performance.now() - t0);
    },
    getFrameStats() {
      if (frameSamples.length === 0) {
        return { avgMs: 0, p95Ms: 0, p99Ms: 0, samples: 0 };
      }
      const sorted = [...frameSamples].sort((a, b) => a - b);
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const idx95 = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
      const idx99 = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99));
      return {
        avgMs: Number((sum / sorted.length).toFixed(3)),
        p95Ms: Number(sorted[idx95].toFixed(3)),
        p99Ms: Number(sorted[idx99].toFixed(3)),
        samples: sorted.length,
      };
    },
  };
}
