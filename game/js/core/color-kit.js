// Hex and RGB colour parsing, linear mixing, light scaling, and rgba formatting.

import { clamp } from './math-kit.js';

const hexCache = new Map();

export function hexToRgb(hex) {
  const key = String(hex);
  const cached = hexCache.get(key);
  if (cached) return cached;
  const clean = key.trim().replace('#', '');
  const out = clean.length === 3
    ? {
        r: parseInt(clean[0] + clean[0], 16),
        g: parseInt(clean[1] + clean[1], 16),
        b: parseInt(clean[2] + clean[2], 16),
      }
    : {
        r: parseInt(clean.slice(0, 2), 16) || 0,
        g: parseInt(clean.slice(2, 4), 16) || 0,
        b: parseInt(clean.slice(4, 6), 16) || 0,
      };
  if (hexCache.size > 512) hexCache.clear();
  hexCache.set(key, out);
  return out;
}

export function rgbToHex(r, g, b) {
  const toByte = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function mixHex(hexA, hexB, t) {
  const f = clamp(t, 0, 1);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * f,
    a.g + (b.g - a.g) * f,
    a.b + (b.b - a.b) * f,
  );
}

export function mulLight(hex, light) {
  const rgb = hexToRgb(hex);
  const f = Math.max(0, light);
  return rgbToHex(rgb.r * f, rgb.g * f, rgb.b * f);
}

export function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function shadeHex(hex, amount) {
  return mixHex(hex, '#000000', amount);
}

export function lightenHex(hex, amount) {
  return mixHex(hex, '#FFFFFF', amount);
}
