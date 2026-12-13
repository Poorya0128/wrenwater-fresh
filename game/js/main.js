// Main WRENWATER bootstrap: waits for fonts, scales the 1280x800 screen, and drives the loop.

import { loadGameFonts } from './core/font-loader.js';
import { fitScreen, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './core/screen-scaler.js';
import { createGameLoop } from './core/game-loop.js';
import { initPaperGrain } from './ui/icon-set.js';
import { renderComponentSheet } from './ui/component-sheet.js';
import { renderFishingFramePreview } from './ui/fishing-frame.js';
import { createSceneComposer } from './world/scene-composer.js';
import { drawWren } from './characters/wren-angler.js';
import { drawBiscuit } from './characters/biscuit-cat.js';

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

  let animTime = photoMode === 'look' ? 12.0 : 0;
  const lookWater = params.get('water') || 'willow';
  const lookMinute = Number(params.get('minute') ?? 1120);
  const lookWeather = params.get('weather') || 'clear';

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
