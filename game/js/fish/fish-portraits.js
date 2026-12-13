// Offscreen cached fish portraits and generic unknown-fish silhouette (§3.15).

import { speciesById } from '../data/species-roster.js';
import { drawFish, fitFishInBox } from './fish-painter.js';

const portraitCache = new Map();
const dataUrlCache = new Map();

/**
 * Returns a cached offscreen canvas rendering of a species portrait fitted inside w x h.
 */
export function getFishPortraitCanvas(speciesId, w = 120, h = 56, { unknown = false } = {}) {
  const key = `${unknown ? 'unknown' : speciesId}|${w}x${h}`;
  if (portraitCache.has(key)) return portraitCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (unknown) {
    // Generic dark fish silhouette identical for every unknown species (§4.4)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const L = w * 0.66;
    const H = h * 0.42;
    ctx.fillStyle = 'rgba(107, 86, 66, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-0.34 * L, 0);
    ctx.quadraticCurveTo(-0.05 * L, -0.5 * H, 0.38 * L, 0);
    ctx.quadraticCurveTo(-0.05 * L, 0.5 * H, -0.34 * L, 0);
    ctx.lineTo(-0.5 * L, -0.36 * H);
    ctx.lineTo(-0.44 * L, 0);
    ctx.lineTo(-0.5 * L, 0.36 * H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    const species = speciesById(speciesId);
    if (species) {
      const { L, box } = fitFishInBox(species, w, h, 0.08);
      ctx.save();
      ctx.translate(w * 0.5 - box.cx, h * 0.5 - box.cy);
      drawFish(ctx, {
        species,
        L,
        dir: 1,
        phase: 0,
        bendAmp: 0,
        withShadow: true,
      });
      ctx.restore();
    }
  }

  portraitCache.set(key, canvas);
  return canvas;
}

/**
 * Returns a cached PNG data URL for DOM portrait <img> elements with explicit width/height.
 */
export function getFishPortraitUrl(speciesId, w = 120, h = 56, options = {}) {
  const key = `${options.unknown ? 'unknown' : speciesId}|${w}x${h}`;
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  const canvas = getFishPortraitCanvas(speciesId, w, h, options);
  const url = canvas.toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}
