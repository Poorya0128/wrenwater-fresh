// Main WRENWATER bootstrap: waits for fonts, scales the 1280x800 screen, and drives the loop.

import { loadGameFonts, canvasFont } from './core/font-loader.js';
import { fitScreen, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './core/screen-scaler.js';
import { createGameLoop } from './core/game-loop.js';
import { initPaperGrain } from './ui/icon-set.js';
import { renderComponentSheet } from './ui/component-sheet.js';
import { renderFishingFramePreview } from './ui/fishing-frame.js';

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

  const applyScale = () => fitScreen(screenEl, [worldCanvas, fxCanvas]);
  applyScale();
  window.addEventListener('resize', applyScale);

  if (photoMode === 'components') {
    renderComponentSheet(uiEl);
    document.documentElement.dataset.photoReady = 'yes';
    return;
  }

  let animTime = 0;

  function renderStagePlaceholder() {
    worldCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    worldCtx.fillStyle = '#0B0F1A';
    worldCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Stage viewport (0, 64, 960, 664) placeholder sky-to-water gradient until Step 1.7
    worldCtx.save();
    worldCtx.translate(0, 64);
    const skyGrad = worldCtx.createLinearGradient(0, 0, 0, 280);
    skyGrad.addColorStop(0, '#2B2A5A');
    skyGrad.addColorStop(0.55, '#7A4B8C');
    skyGrad.addColorStop(1, '#F08A6A');
    worldCtx.fillStyle = skyGrad;
    worldCtx.fillRect(0, 0, 960, 280);

    const waterGrad = worldCtx.createLinearGradient(0, 280, 0, 664);
    waterGrad.addColorStop(0, '#5FA7A0');
    waterGrad.addColorStop(0.4, '#2F6F74');
    waterGrad.addColorStop(1, '#133944');
    worldCtx.fillStyle = waterGrad;
    worldCtx.fillRect(0, 280, 960, 384);

    worldCtx.fillStyle = '#FFF4DC';
    worldCtx.font = canvasFont('serif', 400, 24, false);
    worldCtx.fillText('WRENWATER stage ready', 32, 48);
    worldCtx.restore();
  }

  const loop = createGameLoop({
    manualStep: stepMode,
    onStep(dt) {
      animTime += dt;
    },
    onRender() {
      renderStagePlaceholder();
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
  renderStagePlaceholder();

  if (photoMode === 'look') {
    renderFishingFramePreview();
    document.documentElement.dataset.photoReady = 'yes';
  }
}

boot();
