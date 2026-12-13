// Offscreen canvas layer cache keyed by water, weather, 5-min clock bucket, aurora, and scale (§6.6).

/**
 * Creates a cache manager for static stage layers (sky gradient, far land, mid land).
 */
export function createLayerCache() {
  const entries = new Map();

  function makeKey(layerName, { waterId, weatherId, minute, auroraLevel, k }) {
    const minBucket = Math.floor(minute / 5) * 5;
    const aurBucket = Math.round((auroraLevel || 0) * 10) / 10;
    const kBucket = Math.round((k || 1) * 100) / 100;
    return `${layerName}|${waterId}|${weatherId}|${minBucket}|${aurBucket}|${kBucket}`;
  }

  function getOrDraw(layerName, width, height, params, drawFn) {
    const k = params.k || 1;
    const key = makeKey(layerName, params);
    let item = entries.get(layerName);
    const targetW = Math.max(1, Math.round(width * k));
    const targetH = Math.max(1, Math.round(height * k));

    if (!item) {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      item = { key: '', canvas, ctx: canvas.getContext('2d') };
      entries.set(layerName, item);
    }

    if (item.key !== key || item.canvas.width !== targetW || item.canvas.height !== targetH) {
      if (item.canvas.width !== targetW || item.canvas.height !== targetH) {
        item.canvas.width = targetW;
        item.canvas.height = targetH;
      }
      const ctx = item.ctx;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawFn(ctx);
      item.key = key;
    }
    return item.canvas;
  }

  function clear() {
    entries.clear();
  }

  return { getOrDraw, clear };
}
