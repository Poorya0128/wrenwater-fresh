// Main WRENWATER bootstrap: waits for fonts, scales the 1280x800 screen, and drives the loop.

import { loadGameFonts, canvasFont } from './core/font-loader.js';
import { fitScreen, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './core/screen-scaler.js';
import { createGameLoop } from './core/game-loop.js';
import { createRandom, hashSeed } from './core/seeded-random.js';
import { waterById } from './data/waters.js';
import { speciesForWater } from './data/species-roster.js';
import { initPaperGrain } from './ui/icon-set.js';
import { renderComponentSheet } from './ui/component-sheet.js';
import { renderFishingFramePreview } from './ui/fishing-frame.js';
import { createSceneComposer } from './world/scene-composer.js';
import { drawWren } from './characters/wren-angler.js';
import { drawBiscuit } from './characters/biscuit-cat.js';
import { drawFish, fitFishInBox } from './fish/fish-painter.js';
import { createFishSchool, stepFishSchool, drawFishSchool } from './fish/fish-school.js';

async function boot() {
  const screenEl = document.getElementById('screen');
  const uiEl = document.getElementById('ui');
  const worldCanvas = document.getElementById('world-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const worldCtx = worldCanvas.getContext('2d');

  const params = new URLSearchParams(window.location.search);
  const debugEnabled = params.get('debug') === '1';
  const stepMode = debugEnabled && params.get('step') === '1';
  const photoMode = params.get('photo');

  const consoleErrors = [];
  window.addEventListener('error', (e) => {
    consoleErrors.push(e.message || 'Unknown error');
  });
  window.addEventListener('unhandledrejection', (e) => {
    consoleErrors.push(String(e.reason || 'Unhandled rejection'));
  });

  await loadGameFonts();
  initPaperGrain();

  const composer = createSceneComposer();
  let scaleInfo = fitScreen(screenEl, [worldCanvas, fxCanvas]);
  const applyScale = () => {
    scaleInfo = fitScreen(screenEl, [worldCanvas, fxCanvas]);
  };
  window.addEventListener('resize', applyScale);

  if (photoMode === 'components') {
    renderComponentSheet(uiEl);
    document.documentElement.dataset.photoReady = 'yes';
    return;
  }

  if (photoMode === 'parade') {
    const waterId = params.get('water') || 'willow';
    const silhouetteBlack = params.get('silhouette') === '1';
    const speciesList = speciesForWater(waterId);
    worldCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    worldCtx.fillStyle = '#F4E9D2';
    worldCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    worldCtx.fillStyle = '#2B2118';
    worldCtx.font = canvasFont('serif', 400, 30, false);
    worldCtx.textAlign = 'center';
    worldCtx.fillText(
      `WRENWATER Fish Parade — ${waterById(waterId)?.name || waterId}`,
      LOGICAL_WIDTH * 0.5,
      46,
    );

    const cols = 4;
    const cellW = 280;
    const cellH = 140;
    const gapX = 24;
    const gapY = 36;
    const startX = (LOGICAL_WIDTH - (cols * cellW + (cols - 1) * gapX)) * 0.5;
    const startY = 76;

    speciesList.forEach((species, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = startX + col * (cellW + gapX);
      const by = startY + row * (cellH + gapY);

      worldCtx.fillStyle = '#FBF5E8';
      worldCtx.strokeStyle = '#D8C49C';
      worldCtx.lineWidth = 1.5;
      worldCtx.beginPath();
      worldCtx.roundRect(bx, by, cellW, cellH, 10);
      worldCtx.fill();
      worldCtx.stroke();

      const { L, box } = fitFishInBox(species, cellW, cellH - 22, 0.06);
      worldCtx.save();
      worldCtx.translate(bx + cellW * 0.5 - box.cx, by + (cellH - 22) * 0.5 - box.cy);
      drawFish(worldCtx, {
        species,
        L,
        dir: 1,
        phase: 0,
        bendAmp: 0,
        silhouetteBlack,
        withShadow: !silhouetteBlack,
      });
      worldCtx.restore();

      worldCtx.fillStyle = '#2B2118';
      worldCtx.font = canvasFont('condensed', 800, 15, false);
      worldCtx.textAlign = 'center';
      worldCtx.fillText(`${species.name} (${species.archetype})`, bx + cellW * 0.5, by + cellH + 18);
    });

    document.documentElement.dataset.photoReady = 'yes';
    return;
  }

  let animTime = photoMode === 'look' ? 12.0 : 0;
  const lookWater = params.get('water') || 'willow';
  const lookMinute = Number(params.get('minute') ?? 1120);
  const lookWeather = params.get('weather') || 'clear';
  const schoolRng = createRandom(hashSeed('look-school', lookWater, lookMinute));
  const school = createFishSchool(lookWater, lookMinute, false, schoolRng);
  const activeWater = waterById(lookWater);

  function renderStageFrame() {
    worldCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    worldCtx.fillStyle = '#0B0F1A';
    worldCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    worldCtx.save();
    worldCtx.translate(0, 64);
    composer.renderStage(worldCtx, {
      waterId: lookWater,
      minute: lookMinute,
      weatherId: lookWeather,
      animTime,
      k: scaleInfo.k,
      grain: photoMode !== 'look',
      catches: photoMode === 'look' ? [1, 2] : [],
      drawAmbientFish(ctx, palette) {
        drawFishSchool(ctx, school, activeWater, palette, animTime, false);
      },
      drawCharacters(ctx, palette) {
        if (lookWater === 'willow') {
          drawBiscuit(ctx, { x: 196, y: 268, palette, animTime, winter: false });
          drawWren(ctx, { x: 120, y: 268, palette, animTime, pose: 'ready', winter: false });
        }
      },
    });
    worldCtx.restore();
  }

  const loop = createGameLoop({
    manualStep: stepMode || photoMode === 'look',
    onStep(dt) {
      animTime += dt;
      stepFishSchool(school, activeWater, dt, schoolRng);
    },
    onRender() {
      renderStageFrame();
    },
  });

  if (debugEnabled) {
    window.wrenwaterDebug = {
      getState() {
        return {
          screen: 'boot',
          animTime,
          sessionState: null,
        };
      },
      advance(n) {
        if (!stepMode) return this.getState();
        loop.advance(n);
        return this.getState();
      },
      getFrameStats() {
        return loop.getFrameStats();
      },
      getConsoleErrors() {
        return [...consoleErrors];
      },
    };
  }

  loop.start();
  renderStageFrame();

  if (photoMode === 'look') {
    renderFishingFramePreview();
    document.documentElement.dataset.photoReady = 'yes';
  }
}

boot();
