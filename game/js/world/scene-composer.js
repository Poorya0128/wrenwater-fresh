// Master 30-step stage painting composer (§3.18), using cached sky/far/mid layers.

import { STAGE_WIDTH, STAGE_HEIGHT, WY, waterById, floorDepthAt } from '../data/waters.js';
import { rgba } from '../core/color-kit.js';
import { resolvePalette, auroraStrength } from './palette-clock.js';
import { createLayerCache } from './layer-cache.js';
import { paintSkyGradient, drawCloudLayer } from './sky-painter.js';
import { drawStars, drawCelestialBody, drawAurora } from './celestial-painter.js';
import { drawReflectionBand, drawPerspectiveLakeShimmer, drawGlitterPath, drawSurfaceLineAndRipples } from './water-surface.js';
import { drawWaterBody, drawLightShafts, drawCaustics, drawLakebed, drawMotesAndBubbles, drawDepthHaze } from './underwater-painter.js';
import { paintWillowFarLand, paintWillowMidLand, drawWeepingWillows, paintWillowUnderwaterStatic, drawWillowUnderwaterProps, drawWillowSurfacePlants, drawWillowDockForeground, drawWillowLife } from './landscape-willow.js';
import { drawPostGrade } from './post-grade.js';

function qHex(hex) {
  const n = parseInt(String(hex || '#000000').slice(1), 16);
  return `${((n >> 16) & 0xf0).toString(16)},${((n >> 8) & 0xf0).toString(16)},${(n & 0xf0).toString(16)}`;
}

/**
 * Creates the stage composer that renders the 960x664 cross-section in §3.18 order.
 */
export function createSceneComposer() {
  const layerCache = createLayerCache();

  function renderStage(ctx, state) {
    const {
      waterId = 'willow',
      minute = 1120,
      weatherId = 'clear',
      aurora = false,
      animTime = 12.0,
      k = 1.0,
      grain = false,
      reduceMotion = false,
      catches = [],
      ripples = [],
      bubbles = [],
      camera = null,
      drawAmbientFish = null,
      drawActiveFishAndRig = null,
      drawSurfaceRig = null,
      drawCharacters = null,
      drawAboveLine = null,
      drawLeapingOrLandedFish = null,
      drawWeather = null,
      drawParticlesAndMarks = null,
      drawFrostlightLandscape = null,
    } = state;

    const water = waterById(waterId) || waterById('willow');
    const palette = resolvePalette(water.id, minute, weatherId);
    const aurLevel = water.id === 'frostlight' ? auroraStrength(minute, aurora) : 0;
    const wave = water.waveBase * (weatherId === 'storm' ? 2.2 : weatherId === 'breezy' ? 1.5 : 1.0);
    const sway = water.id === 'frostlight'
      ? 0.6
      : weatherId === 'storm'
        ? 3.0
        : weatherId === 'breezy'
          ? 2.0
          : 1.0;

    const lightBucket = Math.round(palette.light * 20);
    const aurBucket = Math.round(aurLevel * 5);
    const lxBucket = Math.round((palette.celestial?.lightX ?? 480) / 160);
    const palSig = `${qHex(palette.upper)}|${qHex(palette.horizon)}|${qHex(palette.haze)}|${lightBucket}|${aurBucket}|${lxBucket}`;
    const palSigStatic = `${qHex(palette.water.deep)}|${qHex(palette.water.floorTop)}|${lightBucket}|${aurBucket}${water.id === 'willow' ? `|${lxBucket}` : ''}`;
    const cacheParams = { waterId: water.id, weatherId, minute, auroraLevel: aurLevel, k, palSig };
    const staticCacheParams = { waterId: water.id, weatherId, minute, auroraLevel: aurLevel, k, palSig: palSigStatic };

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.clip();

    if (camera) {
      if (camera.zoom > 1.001) {
        ctx.translate(camera.zoomFocus.x, camera.zoomFocus.y);
        ctx.scale(camera.zoom, camera.zoom);
        ctx.translate(-camera.zoomFocus.x, -camera.zoomFocus.y);
      }
      ctx.translate(camera.offsetX || 0, camera.offsetY || 0);
    }

    // 1–9: Sky & Land above water (clipped to 0..WY+2)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_WIDTH, WY + 2);
    ctx.clip();

    // 1. Sky gradient (cached: 1px strip stretched on night sky without sun bloom, full buffer otherwise)
    const hasSunBloom = Boolean(palette.celestial?.sun && palette.celestial.sun.alpha > 0.05) || !palette.isNight;
    if (!hasSunBloom) {
      const skyStrip = layerCache.getOrDraw('skyStrip', 1, WY, cacheParams, (c) => paintSkyGradient(c, palette));
      ctx.drawImage(skyStrip, 0, 0, 1, WY, 0, 0, STAGE_WIDTH, WY);
    } else {
      const skyCanvas = layerCache.getOrDraw('sky', STAGE_WIDTH, WY, cacheParams, (c) => paintSkyGradient(c, palette));
      ctx.drawImage(skyCanvas, 0, 0, STAGE_WIDTH, WY);
    }

    // 2. Stars
    drawStars(ctx, palette, animTime, reduceMotion);

    // 3. Sun or moon
    drawCelestialBody(ctx, palette);

    // 4. Far clouds
    drawCloudLayer(ctx, palette, weatherId, 'far', animTime, aurLevel > 0.1);

    // 5. Far land layer (cached; Frostlight peaks sit below y=64)
    const farCanvas = layerCache.getOrDraw('farLand', STAGE_WIDTH, WY + 4, cacheParams, (c) => {
      if (water.id === 'willow') paintWillowFarLand(c, palette, weatherId);
      else if (drawFrostlightLandscape) drawFrostlightLandscape('far', c, palette, weatherId, aurLevel);
    });
    if (water.id === 'frostlight') {
      ctx.drawImage(farCanvas, 0, 64 * k, STAGE_WIDTH * k, (WY + 4 - 64) * k, 0, 64, STAGE_WIDTH, WY + 4 - 64);
    } else {
      ctx.drawImage(farCanvas, 0, 0, STAGE_WIDTH, WY + 4);
    }

    // 6. Near clouds
    drawCloudLayer(ctx, palette, weatherId, 'near', animTime, aurLevel > 0.1);

    // 7. Aurora (after clouds)
    if (aurLevel > 0) {
      drawAurora(ctx, aurLevel, animTime, reduceMotion);
    }

    // 8. Mid land layer (cached; Frostlight folds static snowbanks into midLand to save a full-stage blit)
    const midCanvas = layerCache.getOrDraw('midLand', STAGE_WIDTH, WY + 4, cacheParams, (c) => {
      if (water.id === 'willow') {
        paintWillowMidLand(c, palette, weatherId);
      } else if (drawFrostlightLandscape) {
        drawFrostlightLandscape('mid', c, palette, weatherId);
        drawFrostlightLandscape('near', c, palette, weatherId, aurLevel, animTime);
      }
    });
    if (water.id === 'frostlight') {
      ctx.drawImage(midCanvas, 0, 110 * k, STAGE_WIDTH * k, (WY + 4 - 110) * k, 0, 110, STAGE_WIDTH, WY + 4 - 110);
    } else {
      ctx.drawImage(midCanvas, 0, 0, STAGE_WIDTH, WY + 4);
    }

    // 9. Perspective lake surface shimmer & near land above water
    if (water.id === 'willow') {
      drawPerspectiveLakeShimmer(ctx, palette, water.id, animTime);
      drawWeepingWillows(ctx, palette, animTime, sway);
    }
    ctx.restore();

    // 10–19: Underwater body & background (clipped to WY..664)
    const uwTop = water.id === 'frostlight' ? 292 : WY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, uwTop, STAGE_WIDTH, STAGE_HEIGHT - uwTop);
    ctx.clip();

    // 10. Water body gradient (cached 1px strip stretched smoothly across width — avoids 960x664 offscreen blit)
    const waterBodyStrip = layerCache.getOrDraw('waterBodyStrip', 1, STAGE_HEIGHT, staticCacheParams, (c) => {
      drawWaterBody(c, palette, uwTop);
    });
    ctx.drawImage(waterBodyStrip, 0, uwTop, 1, STAGE_HEIGHT - uwTop, 0, uwTop, STAGE_WIDTH, STAGE_HEIGHT - uwTop);

    // 11. Light shafts
    drawLightShafts(ctx, palette, water, weatherId, animTime, aurLevel);

    // 12. Caustic shimmer
    drawCaustics(ctx, palette, water, animTime);

    // 13. Lakebed, static boulders, pebbles & sunken boat (cached together into one sub-rect blit)
    const lakebedCanvas = layerCache.getOrDraw('lakebed', STAGE_WIDTH, STAGE_HEIGHT, staticCacheParams, (c) => {
      drawLakebed(c, palette, water, floorDepthAt);
      if (water.id === 'willow') {
        paintWillowUnderwaterStatic(c, palette);
      } else if (drawFrostlightLandscape) {
        drawFrostlightLandscape('underwaterStatic', c, palette, weatherId);
      }
    });
    const bedTop = water.id === 'frostlight' ? 348 : uwTop;
    const bedH = STAGE_HEIGHT - bedTop;
    ctx.drawImage(lakebedCanvas, 0, bedTop * k, STAGE_WIDTH * k, bedH * k, 0, bedTop, STAGE_WIDTH, bedH);

    // 14. Animated underwater plants and plankton
    if (water.id === 'willow') {
      drawWillowUnderwaterProps(ctx, palette, animTime, sway);
    } else if (drawFrostlightLandscape) {
      drawFrostlightLandscape('underwater', ctx, palette, weatherId, aurLevel, animTime);
    }

    // 15. Ambient fish
    if (drawAmbientFish) drawAmbientFish(ctx, palette);

    // 16. Motes and ambient bubbles
    drawMotesAndBubbles(ctx, palette, animTime, bubbles);

    // 17. Depth haze (cached 1px strip stretched smoothly across width)
    const hazeStrip = layerCache.getOrDraw('depthHazeStrip', 1, STAGE_HEIGHT, staticCacheParams, (c) => {
      drawDepthHaze(c, palette);
    });
    ctx.drawImage(hazeStrip, 0, WY + 60, 1, STAGE_HEIGHT - (WY + 60), 0, WY + 60, STAGE_WIDTH, STAGE_HEIGHT - (WY + 60));

    // 18. Reflection band over top of water
    if (water.id !== 'frostlight') {
      drawReflectionBand(ctx, palette, water.id, animTime);
    } else if (drawFrostlightLandscape) {
      drawFrostlightLandscape('underIceBand', ctx, palette, weatherId);
    }

    // 19. Glitter path
    drawGlitterPath(ctx, palette, water.id, animTime, weatherId);

    // 20. Active fish, lure, hook, underwater line (drawn AFTER depth haze)
    if (drawActiveFishAndRig) drawActiveFishAndRig(ctx, palette);

    ctx.restore();

    // 21. Surface line & ripple rings
    drawSurfaceLineAndRipples(ctx, palette, water.id, animTime, wave, ripples);

    // 22. Surface objects (lily pads, reeds above water, float, aim ring)
    if (water.id === 'willow') {
      drawWillowSurfacePlants(ctx, palette, animTime, wave, sway);
    }
    if (drawSurfaceRig) drawSurfaceRig(ctx, palette);

    // 23. Fog bands (when foggy or faint mist)
    if (weatherId === 'fog' || state.fogAlpha > 0) {
      const fogStrength = weatherId === 'fog' ? 0.35 : state.fogAlpha;
      const fogCol = palette.isNight ? '#4A5670' : '#E6ECF2';
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const fx = ((160 + i * 320 + animTime * 6) % (STAGE_WIDTH + 600)) - 300;
        const fy = 195 + i * 28;
        const g = ctx.createRadialGradient(fx, fy, 20, fx, fy, 450);
        g.addColorStop(0, rgba(fogCol, fogStrength));
        g.addColorStop(1, rgba(fogCol, 0));
        ctx.fillStyle = g;
        ctx.fillRect(fx - 450, fy - 60, 900, 120);
      }
      ctx.restore();
    }

    // 24. Frostlight ice slab and holes (cached; tight vertical sub-rect blit)
    if (water.id === 'frostlight' && drawFrostlightLandscape) {
      const iceCanvas = layerCache.getOrDraw('frostIce', STAGE_WIDTH, 320, staticCacheParams, (c) => {
        drawFrostlightLandscape('iceSlab', c, palette, weatherId, aurLevel, animTime);
      });
      ctx.drawImage(iceCanvas, 0, 252 * k, STAGE_WIDTH * k, 64 * k, 0, 252, STAGE_WIDTH, 64);
    }

    // 25. Foreground: dock or ice hut, lantern, creel, Biscuit, Wren + rod
    if (water.id === 'willow') {
      drawWillowDockForeground(ctx, palette, minute, catches, animTime, reduceMotion);
    } else if (drawFrostlightLandscape) {
      drawFrostlightLandscape('foreground', ctx, palette, weatherId, aurLevel, animTime);
    }
    if (drawCharacters) drawCharacters(ctx, palette);

    // 26. Above-water line
    if (drawAboveLine) drawAboveLine(ctx, palette);

    // 27. Leaping or landed fish
    if (drawLeapingOrLandedFish) drawLeapingOrLandedFish(ctx, palette);

    // 28. Weather (rain/snow/lightning)
    if (drawWeather) drawWeather(ctx, palette);

    // 29. Particles, life (dragonflies / fireflies), and take mark
    if (water.id === 'willow') {
      drawWillowLife(ctx, minute, animTime, reduceMotion);
    }
    if (drawParticlesAndMarks) drawParticlesAndMarks(ctx, palette);

    // 30. Grade, vignette, grain
    drawPostGrade(ctx, palette, { grain, animTime });

    ctx.restore();
  }

  return { renderStage, clearCache: () => layerCache.clear() };
}
