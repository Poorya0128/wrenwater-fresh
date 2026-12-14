// Ambient fish school wandering in species depth bands and zones with smooth squash turns (§3.15).

import { clamp } from '../core/math-kit.js';
import { periodAt } from '../core/game-clock.js';
import { depthToStageY, floorDepthAt, waterById, WY } from '../data/waters.js';
import { speciesForWater } from '../data/species-roster.js';
import { drawFish, drawnFishLength, fishBoundingBox, clampFishInWater } from './fish-painter.js';
import { lookById } from './fish-looks.js';
import { archetypeById } from './fish-archetypes.js';

const ambientSpriteCache = new Map();

function getAmbientSprite(fish, cad, palette, aurora, budget) {
  const phaseIdx = ((Math.floor((fish.phase / (Math.PI * 2)) * 4) % 4) + 4) % 4;
  const lightB = Math.round((palette?.light ?? 1) * 10);
  const nightB = palette?.isNight ? 1 : 0;
  const aurB = aurora ? 1 : 0;
  const baseKey = `${fish.species.id}|${Math.round(fish.L)}|${lightB}|${nightB}|${aurB}`;
  const key = `${baseKey}|${phaseIdx}`;
  const hit = ambientSpriteCache.get(key);
  if (hit) return hit;

  // Throttle cache warm-up bursts (<= 1 sprite baked per frame) by falling back to any already-baked phase
  if (budget && budget.built >= 1) {
    for (let p = 0; p < 4; p++) {
      const alt = ambientSpriteCache.get(`${baseKey}|${p}`);
      if (alt) return alt;
    }
  }
  if (budget) budget.built++;

  const bb = fishBoundingBox(fish.species, fish.L);
  const look = lookById(fish.species.id);
  const arch = archetypeById(fish.species.archetype);
  const hasGlow = Boolean(look?.glowColor || (look?.nightGlow && palette?.isNight) || arch?.lureStalk);
  const pad = hasGlow ? Math.ceil(fish.L * 0.55) : 10;
  const w = Math.max(4, Math.ceil(bb.width + pad * 2));
  const h = Math.max(4, Math.ceil(bb.height + pad * 2));
  const ox = bb.left - pad;
  const oy = bb.top - pad;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const sCtx = canvas.getContext('2d');
  sCtx.translate(-ox, -oy);
  drawFish(sCtx, {
    species: fish.species,
    L: fish.L,
    dir: 1,
    phase: (phaseIdx / 4) * Math.PI * 2,
    bendAmp: cad.bend,
    palette,
    animTime: 0,
    depthFrac: 0,
    aurora,
  });

  if (ambientSpriteCache.size > 160) ambientSpriteCache.clear();
  const entry = { canvas, ox, oy };
  ambientSpriteCache.set(key, entry);
  return entry;
}

/**
 * Creates 6–10 ambient fish appropriate for the water, period, and aurora state.
 */
export function createFishSchool(waterId, minute, aurora, random) {
  const water = waterById(waterId);
  if (!water) return [];
  const period = periodAt(minute);
  const pool = speciesForWater(waterId).filter((s) => {
    if (s.rarity === 'legendary') return false;
    if (s.auroraOnly && !aurora) return false;
    return s.hours[period] > 0;
  });
  const activePool = pool.length > 0 ? pool : speciesForWater(waterId).filter((s) => s.rarity !== 'legendary');

  const count = Math.min(activePool.length, random.int(7, 9));
  const school = [];
  for (let i = 0; i < count; i++) {
    const species = activePool[i];
    const zoneId = random.pick(species.zones);
    const zone = water.zones.find((z) => z.id === zoneId) || water.zones[0];
    const xMin = water.id === 'frostlight'
      ? Math.max(200, zone.xMin - 90)
      : Math.max(150, Math.min(zone.xMin, 760));
    const xMax = water.id === 'frostlight'
      ? Math.min(920, zone.xMax + 90)
      : Math.max(xMin + 120, Math.min(910, zone.xMax + (zone.id === 'lily' ? 80 : 40)));

    let x = random.range(xMin, xMax);
    let f = floorDepthAt(water, x);
    let dMin = species.depth === 'bottom' ? Math.max(0.55, f - 1.1) : Math.min(species.depth[0], f - 0.35);
    let dMax = species.depth === 'bottom' ? Math.max(0.75, f - 0.25) : Math.min(species.depth[1], f - 0.28);
    let depthM = random.range(Math.min(dMin, dMax), Math.max(dMin, dMax));

    // Avoid crowding or stacking ambient fish in a diagonal line along shallow slopes
    for (let attempt = 0; attempt < 8; attempt++) {
      const candX = attempt === 0 ? x : random.range(xMin, xMax);
      const candF = floorDepthAt(water, candX);
      const minD = Math.max(0.42, Math.min(candF - 0.35, species.depth === 'bottom' ? candF - 1.25 : species.depth[0]));
      const maxD = Math.max(minD + 0.18, Math.min(candF - 0.24, species.depth === 'bottom' ? candF - 0.25 : species.depth[1]));
      const candD = random.range(minD, maxD);
      const candY = depthToStageY(candD);
      const inHeroSlot = water.id === 'willow' && candX > 365 && candX < 545 && candY > 380;
      const tooClose = inHeroSlot || school.some((other) => Math.abs(other.x - candX) < 82 && Math.abs(other.y - candY) < 46);
      if (!tooClose || attempt === 7) {
        x = candX;
        f = candF;
        dMin = minD;
        dMax = maxD;
        depthM = candD;
        if (!tooClose) break;
      }
    }

    const dir = random.next() < 0.5 ? 1 : -1;

    school.push({
      species,
      weightLb: species.median,
      L: Math.max(40, drawnFishLength(species, species.median)),
      x,
      y: depthToStageY(depthM),
      xMin,
      xMax,
      depthMinY: depthToStageY(Math.min(dMin, dMax)),
      depthMaxY: depthToStageY(Math.max(dMin, dMax)),
      dir,
      targetDir: dir,
      turnTimer: 0,
      speed: random.range(10, 26),
      phase: random.range(0, Math.PI * 2),
      pauseLeft: 0,
      fadeIn: 1,
    });
  }
  return school;
}

/**
 * Advances ambient fish positions, pauses, and 0.3 s turn squashes.
 */
function speciesCadence(species) {
  const arch = species?.archetype || 'carp';
  if (arch === 'eel') return { phaseMult: 1.35, bend: 0.095 };
  if (arch === 'minnow' || arch === 'perch' || arch === 'disc' || arch === 'sculpin') {
    return { phaseMult: 1.45, bend: 0.065 };
  }
  return { phaseMult: 0.72, bend: 0.048 };
}

export function stepFishSchool(school, water, dt, random) {
  for (const fish of school) {
    const cad = speciesCadence(fish.species);
    fish.fadeIn = Math.min(1, fish.fadeIn + dt / 0.4);
    if (fish.turnTimer > 0) {
      fish.turnTimer = Math.max(0, fish.turnTimer - dt);
      if (fish.turnTimer <= 0.15 && fish.dir !== fish.targetDir) {
        fish.dir = fish.targetDir;
      }
    }

    if (fish.pauseLeft > 0) {
      fish.pauseLeft = Math.max(0, fish.pauseLeft - dt);
      fish.phase += dt * 2.2 * cad.phaseMult;
      continue;
    }

    const moveScale = fish.turnTimer > 0 ? 0.25 : 1.0;
    fish.x += fish.dir * fish.speed * moveScale * dt;
    fish.phase += dt * (2.8 + fish.speed * 0.06) * cad.phaseMult;

    if (fish.x <= fish.xMin + 12 && fish.targetDir === -1) {
      fish.targetDir = 1;
      fish.turnTimer = 0.3;
    } else if (fish.x >= fish.xMax - 12 && fish.targetDir === 1) {
      fish.targetDir = -1;
      fish.turnTimer = 0.3;
    } else if (random && random.next() < dt * 0.12) {
      fish.pauseLeft = random.range(0.6, 1.8);
    }

    const clamped = clampFishInWater(fish.x, fish.y, fish.species, fish.L, water);
    fish.x = clamped.x;
    fish.y = clamp(clamped.y, Math.max(WY + 18, fish.depthMinY), Math.max(WY + 22, fish.depthMaxY));
  }
}

/**
 * Draws the ambient fish school in the underwater pass.
 */
export function drawFishSchool(ctx, school, water, palette, animTime, aurora = false) {
  const budget = { built: 0 };
  for (const fish of school) {
    const pos = clampFishInWater(fish.x, fish.y, fish.species, fish.L, water);
    const depthFrac = clamp((pos.y - WY) / 360, 0, 1);
    const turnSquashX = fish.turnTimer > 0
      ? Math.max(0.25, Math.abs(Math.cos((1 - fish.turnTimer / 0.3) * Math.PI)))
      : 1;

    const cad = speciesCadence(fish.species);
    ctx.save();
    ctx.globalAlpha = fish.fadeIn * 0.92;
    ctx.translate(pos.x, pos.y);
    if (typeof document !== 'undefined') {
      const spr = getAmbientSprite(fish, cad, palette, aurora, budget);
      ctx.scale(fish.dir * turnSquashX, 1);
      ctx.drawImage(spr.canvas, spr.ox, spr.oy);
    } else {
      ctx.scale(turnSquashX, 1);
      drawFish(ctx, {
        species: fish.species,
        L: fish.L,
        dir: fish.dir,
        phase: fish.phase,
        bendAmp: cad.bend,
        palette,
        animTime,
        depthFrac,
        aurora,
      });
    }
    ctx.restore();
  }
}
