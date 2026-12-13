// Deterministic mulberry32 PRNG with readable state and FNV-1a seed hashing.

/**
 * Hashes arbitrary parts joined by "|" using 32-bit FNV-1a followed by a mulberry32 mix.
 */
export function hashSeed(...parts) {
  const input = parts.map((p) => String(p)).join('|');
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // One mulberry32 finalization mix
  let t = (h + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/**
 * Creates a deterministic mulberry32 random generator from an unsigned 32-bit integer seed.
 */
export function createRandom(seed = 1) {
  let state = seed >>> 0;

  function next() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(a, b) {
    return a + next() * (b - a);
  }

  function int(a, b) {
    const lo = Math.ceil(Math.min(a, b));
    const hi = Math.floor(Math.max(a, b));
    return lo + Math.floor(next() * (hi - lo + 1));
  }

  function pick(list) {
    if (!Array.isArray(list) || list.length === 0) return undefined;
    return list[Math.floor(next() * list.length)];
  }

  function weighted(list, weightOf) {
    if (!Array.isArray(list) || list.length === 0) return undefined;
    let total = 0;
    const weights = new Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const w = Math.max(0, Number(weightOf(list[i])) || 0);
      weights[i] = w;
      total += w;
    }
    if (total <= 0) return undefined;
    let roll = next() * total;
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i];
      if (roll < 0) return list[i];
    }
    return list[list.length - 1];
  }

  function exponential(mean) {
    const u = Math.max(1e-12, 1 - next());
    return -mean * Math.log(u);
  }

  function getState() {
    return state >>> 0;
  }

  function setState(nextState) {
    state = nextState >>> 0;
  }

  return { next, range, int, pick, weighted, exponential, getState, setState };
}
