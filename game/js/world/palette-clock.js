// Resolves time-of-day sky/water palettes, weather tints, and celestial positions (§3.5 & §3.6).

import { clamp, smoothstep } from '../core/math-kit.js';
import { mixHex, mulLight } from '../core/color-kit.js';
import {
  SKY_KEYFRAMES,
  FROSTLIGHT_NIGHT_OVERRIDE,
  WEATHER_PALETTE_MIX,
  WATER_COLORS,
} from '../data/sky-palettes.js';
import { WY } from '../data/waters.js';

function lerpColorField(a, b, field, t) {
  return mixHex(a[field], b[field], t);
}

/**
 * Resolves the complete colour palette and light parameters for waterId, minute, and weatherId.
 */
export function resolvePalette(waterId, minute, weatherId = 'clear') {
  const m = clamp(minute, 180, 1620);
  // Build cyclic keyframes with night-deep wrapping at minute 1620 (03:00 next morning)
  const frames = [...SKY_KEYFRAMES, { ...SKY_KEYFRAMES[0], minute: 1620 }];

  let kfA = frames[0];
  let kfB = frames[1];
  for (let i = 0; i < frames.length - 1; i++) {
    if (m >= frames[i].minute && m <= frames[i + 1].minute) {
      kfA = frames[i];
      kfB = frames[i + 1];
      break;
    }
  }

  const span = Math.max(1, kfB.minute - kfA.minute);
  const rawT = clamp((m - kfA.minute) / span, 0, 1);
  const t = smoothstep(rawT);

  let zenith = lerpColorField(kfA, kfB, 'zenith', t);
  let upper = lerpColorField(kfA, kfB, 'upper', t);
  let horizon = lerpColorField(kfA, kfB, 'horizon', t);
  let haze = lerpColorField(kfA, kfB, 'haze', t);
  let rim = lerpColorField(kfA, kfB, 'rim', t);
  let core = lerpColorField(kfA, kfB, 'core', t);
  let glow = lerpColorField(kfA, kfB, 'glow', t);
  let cloudLit = lerpColorField(kfA, kfB, 'cloudLit', t);
  let cloudShade = lerpColorField(kfA, kfB, 'cloudShade', t);
  const gradeTint = lerpColorField(kfA, kfB, 'gradeTint', t);
  const waterMix = lerpColorField(kfA, kfB, 'waterMix', t);

  let light = kfA.light + (kfB.light - kfA.light) * t;
  const stars = kfA.stars + (kfB.stars - kfA.stars) * t;
  const gradeAlpha = kfA.gradeAlpha + (kfB.gradeAlpha - kfA.gradeAlpha) * t;
  const waterMixAmount = kfA.waterMixAmount + (kfB.waterMixAmount - kfA.waterMixAmount) * t;

  // Frostlight Shelf teal night override (20:00 to 05:00)
  if (waterId === 'frostlight') {
    const nightM = m >= 1200 ? m : m + 1440;
    if (nightM >= 1170 && nightM <= 1740) {
      const blendIn = smoothstep(1170, 1215, nightM);
      const blendOut = 1 - smoothstep(1710, 1740, nightM);
      const fBlend = Math.min(blendIn, blendOut);
      horizon = mixHex(horizon, FROSTLIGHT_NIGHT_OVERRIDE.horizon, fBlend);
      haze = mixHex(haze, FROSTLIGHT_NIGHT_OVERRIDE.haze, fBlend);
    }
  }

  // Weather sky and light adjustments
  const isNight = m >= 1200 || m < 330;
  if (weatherId === 'drizzle') {
    const w = WEATHER_PALETTE_MIX.drizzle;
    zenith = mixHex(zenith, w.target, w.amount);
    upper = mixHex(upper, w.target, w.amount);
    horizon = mixHex(horizon, w.target, w.amount);
    haze = mixHex(haze, w.target, w.amount);
    cloudLit = mixHex(cloudLit, w.target, w.amount);
    light *= w.lightMult;
  } else if (weatherId === 'fog') {
    const w = WEATHER_PALETTE_MIX.fog;
    const target = isNight ? w.nightTarget : w.dayTarget;
    zenith = mixHex(zenith, target, w.amount);
    upper = mixHex(upper, target, w.amount);
    horizon = mixHex(horizon, target, w.amount);
    haze = mixHex(haze, target, w.amount);
    cloudLit = mixHex(cloudLit, target, w.amount);
    light *= w.lightMult;
  } else if (weatherId === 'storm') {
    const w = WEATHER_PALETTE_MIX.storm;
    zenith = mixHex(zenith, w.target, w.amount);
    upper = mixHex(upper, w.target, w.amount);
    horizon = mixHex(horizon, w.target, w.amount);
    haze = mixHex(haze, w.target, w.amount);
    cloudLit = mixHex(cloudLit, w.target, w.amount);
    cloudShade = mixHex(cloudShade, w.target, w.amount * 0.6);
    light *= w.lightMult;
  }

  // Water colours blended toward scene waterMix and scaled by light
  const baseWater = WATER_COLORS[waterId] || WATER_COLORS.willow;
  const waterLight = 0.42 + 0.58 * light; // keeps underwater readable at night without black crush
  const water = {
    surface: mulLight(mixHex(baseWater.surface, waterMix, waterMixAmount), waterLight),
    mid: mulLight(mixHex(baseWater.mid, waterMix, waterMixAmount * 0.85), waterLight),
    deep: mulLight(mixHex(baseWater.deep, waterMix, waterMixAmount * 0.7), waterLight),
    floorTop: mulLight(mixHex(baseWater.floorTop, waterMix, waterMixAmount * 0.5), waterLight),
    floorBottom: mulLight(mixHex(baseWater.floorBottom, waterMix, waterMixAmount * 0.4), waterLight),
    ray: mixHex(baseWater.ray, rim, 0.35),
  };

  const celestial = resolveCelestial(m);

  return {
    minute: m,
    zenith,
    upper,
    horizon,
    haze,
    light,
    rim,
    stars,
    core,
    glow,
    cloudLit,
    cloudShade,
    gradeTint,
    gradeAlpha,
    waterMix,
    waterMixAmount,
    water,
    celestial,
    isNight,
  };
}

/**
 * Computes sun and moon stage positions, radii, and alpha visibility (§3.6).
 */
export function resolveCelestial(minute) {
  let sun = null;
  if (minute >= 340 && minute <= 1180) {
    const q = clamp((minute - 340) / 840, 0, 1);
    const arc = Math.sin(Math.PI * q);
    sun = {
      q,
      x: 40 + 880 * q,
      y: WY - 10 - 230 * arc,
      radius: 26 + 10 * (1 - arc),
      alpha: clamp(Math.min(q / 0.04, (1 - q) / 0.04), 0, 1),
    };
  }

  const m = minute >= 1170 ? minute : minute + 1440;
  let moon = null;
  if (m >= 1170 && m <= 1770) {
    const q = clamp((m - 1170) / 600, 0, 1);
    const arc = Math.sin(Math.PI * q);
    const fadeIn = smoothstep(0, 0.04, q);
    const fadeOut = 1 - smoothstep(0.96, 1.0, q);
    moon = {
      q,
      x: 60 + 840 * q,
      y: WY - 20 - 200 * arc,
      radius: 18,
      alpha: Math.min(fadeIn, fadeOut),
    };
  }

  const lightX = sun ? sun.x : moon ? moon.x : 480;
  const lightY = sun ? sun.y : moon ? moon.y : 80;
  return { sun, moon, lightX, lightY };
}

/**
 * Returns aurora visibility strength (0..1) at Frostlight Shelf (§3.6 step 5).
 */
export function auroraStrength(minute, auroraEnabled) {
  if (!auroraEnabled) return 0;
  const m = minute >= 1170 ? minute : minute + 1440;
  if (m < 1230 || m > 1740) return 0; // before 20:30 or after 05:00
  if (m < 1260) return (m - 1230) / 30;
  if (m > 1710) return (1740 - m) / 30;
  return 1;
}

/**
 * Computes atmospheric depth colour for a landscape layer (§3.9).
 */
export function landLayerColor(baseHex, hazeHex, light, k) {
  const lit = mulLight(baseHex, light);
  return mixHex(hazeHex, lit, k);
}
