// Main WRENWATER bootstrap, game loop, input/event wiring, stage rendering, debug & photo runner.
// Exact §6.2 top-15 import order governs dossier/judge outline ordering.

import { fightReadout } from './fishing/fight-model.js';
import { stepBite } from './fishing/bite-director.js';
import { floatOffsetAt } from './fishing/float-reader.js';
import { spawnOdds } from './fishing/spawn-odds.js';
import { powerAt } from './fishing/cast-controller.js';
import { stepFishingSession, stepEquippedLure, sessionView, refreshSessionOdds, applySessionEvent } from './fishing/fishing-session.js';
import { drawFish, fitFishInBox } from './fish/fish-painter.js';
import { createSceneComposer } from './world/scene-composer.js';
import { drawFrostlightLandscape } from './world/landscape-frostlight.js';
import { createFishingFrame, renderFishingFramePreview } from './ui/fishing-frame.js';
import { closeDay } from './economy/day-ledger.js';
import { createTackleShop } from './ui/tackle-shop.js';
import { createDayLedgerView } from './ui/day-ledger-view.js';
import { createSoundEngine } from './audio/sound-engine.js';
import {
  newSave,
  knownIds,
  createGameState,
  beginNewGame,
  beginDay,
  startFishing,
  travelTo,
  recordCast,
  recordLandedCatch,
  recordLostFish,
  requestEndDay,
  endDay,
  sleepToNextDay,
  persist,
  setClock,
  setWeather,
} from './state/game-state.js';
import { readPhotoRequest, stagePhotoScene } from './photo/scene-director.js';

import { loadGameFonts, canvasFont } from './core/font-loader.js';
import { clamp } from './core/math-kit.js';
import { fitScreen, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './core/screen-scaler.js';
import { createGameLoop } from './core/game-loop.js';
import { createRandom, hashSeed } from './core/seeded-random.js';
import { advanceClock, nextPeriodStart, periodAt, formatClock } from './core/game-clock.js';
import { loadSave, resetSave } from './core/save-vault.js';
import { createEventBus } from './core/event-bus.js';
import { createInputRouter } from './core/input-router.js';
import { STAGE_WIDTH, STAGE_HEIGHT, WY, waterById, playableWaters } from './data/waters.js';
import { speciesForWater, speciesById } from './data/species-roster.js';
import { TACKLE_CATALOG, itemById } from './data/tackle-catalog.js';
import { clampDepthStop } from './fishing/depth-rig.js';
import { buyItem, equipItem } from './economy/tackle-locker.js';
import { nextScreen } from './state/screen-flow.js';
import { createFishSchool, stepFishSchool, drawFishSchool } from './fish/fish-school.js';
import { drawWren } from './characters/wren-angler.js';
import { drawBiscuit } from './characters/biscuit-cat.js';
import { createStageCamera } from './world/stage-camera.js';
import { drawWeatherLayer, stormLightningAt } from './world/weather-layer.js';
import { createParticleField } from './world/particle-field.js';
import { makeRodDrawer, computeStageRodTip, buildStageRigCallbacks } from './world/rig-painter.js';
import { renderShopInterior } from './world/shop-interior-painter.js';
import { renderValleyMap } from './world/valley-map-painter.js';
import { initPaperGrain } from './ui/icon-set.js';
import { createScreenRouter } from './ui/screen-router.js';
import { createToastStack } from './ui/toast-stack.js';
import { createLiveAnnouncer } from './ui/live-announcer.js';
import { createCoinFlight } from './ui/coin-flight.js';
import { createValleyMap } from './ui/valley-map.js';
import { createTitleScreen } from './ui/title-screen.js';
import { createAlmanacBook } from './ui/almanac-book.js';
import { createPauseMenu } from './ui/pause-menu.js';
import { createSettingsPanel } from './ui/settings-panel.js';
import { createHowToFish } from './ui/how-to-fish.js';
import { renderComponentSheet } from './ui/component-sheet.js';
import { buildPhotoState } from './photo/photo-states.js';
import { createDemoAngler, demoInput } from './photo/demo-angler.js';

function randomSeed32() {
  return (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1;
}

async function boot() {
  const screenEl = document.getElementById('screen');
  const uiEl = document.getElementById('ui');
  const worldCanvas = document.getElementById('world-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const worldCtx = worldCanvas.getContext('2d', { alpha: false });

  const params = new URLSearchParams(window.location.search);
  const debugEnabled = params.get('debug') === '1';
  const stepMode = debugEnabled && params.get('step') === '1';
  const photoName = readPhotoRequest(window.location.search);
  const freshFlag = params.get('fresh') === '1';
  const demoUrl = params.get('demo') === '1';
  const unlockAll = freshFlag && params.get('unlock') === 'all';
  const timescaleParam = Number(params.get('timescale') || 1);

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
  window.addEventListener('resize', () => {
    scaleInfo = fitScreen(screenEl, [worldCanvas, fxCanvas]);
  });

  // Check page 1: component sheet
  if (photoName === 'components') {
    renderComponentSheet(uiEl);
    document.documentElement.dataset.photoReady = 'yes';
    return;
  }

  // Check page 2: species parade
  if (photoName === 'parade') {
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

  // Check page 3: raw look stage + preview frame
  if (photoName === 'look') {
    let animTime = 12.0;
    const lookWater = params.get('water') || 'willow';
    const lookMinute = Number(params.get('minute') ?? 1120);
    const lookWeather = params.get('weather') || 'clear';
    const lookAurora = params.get('aurora') === '1' || (lookWater === 'frostlight' && (lookMinute >= 1200 || lookMinute < 330));
    const schoolRng = createRandom(hashSeed('look-school', lookWater, lookMinute));
    const school = createFishSchool(lookWater, lookMinute, lookAurora, schoolRng);
    const activeWater = waterById(lookWater);

    worldCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    worldCtx.fillStyle = '#0B0F1A';
    worldCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    worldCtx.save();
    worldCtx.translate(0, 64);
    composer.renderStage(worldCtx, {
      waterId: lookWater,
      minute: lookMinute,
      weatherId: lookWeather,
      aurora: lookAurora,
      animTime,
      k: scaleInfo.k,
      grain: false,
      catches: [1, 2],
      drawFrostlightLandscape,
      drawAmbientFish(ctx, palette) {
        drawFishSchool(ctx, school, activeWater, palette, animTime, false);
      },
      drawCharacters(ctx, palette) {
        if (lookWater === 'willow') {
          drawBiscuit(ctx, { x: 196, y: 268, palette, animTime, winter: false });
          drawWren(ctx, { x: 120, y: 268, palette, animTime, pose: 'ready', winter: false });
        } else {
          drawBiscuit(ctx, { x: 114, y: 266, palette, animTime, winter: true });
          drawWren(ctx, { x: 150, y: 266, palette, animTime, pose: 'bucket', winter: true });
        }
      },
      drawWeather(ctx) {
        drawWeatherLayer(ctx, {
          waterId: lookWater,
          weatherId: lookWeather,
          windSide: 1,
          animTime,
          reduceMotion: false,
          photo: true,
        });
      },
    });
    worldCtx.restore();
    renderFishingFramePreview();
    document.documentElement.dataset.photoReady = 'yes';
    return;
  }

  // Initialize save & GameState
  const known = knownIds();
  const initialSeed = params.get('seed') ? (Number(params.get('seed')) >>> 0) || 1 : randomSeed32();
  const loaded = freshFlag || photoName ? { ok: false, save: null, reason: 'none' } : loadSave(known);
  const initialSave = loaded.ok && loaded.save ? loaded.save : newSave(initialSeed);

  const state = createGameState(initialSave, {
    fresh: freshFlag,
    debug: debugEnabled,
    demo: demoUrl,
    photo: photoName,
    timescale: freshFlag || debugEnabled ? Math.max(1, Math.min(60, timescaleParam)) : 1,
    initialScreen: 'title',
  });

  if (freshFlag && !photoName) {
    beginDay(state);
    state.screen = 'title';
    if (unlockAll) {
      for (const w of playableWaters()) {
        if (!state.save.unlockedWaters.includes(w.id)) state.save.unlockedWaters.push(w.id);
      }
      for (const it of TACKLE_CATALOG) {
        if (!state.save.owned.includes(it.id)) state.save.owned.push(it.id);
      }
    }
  }

  const bus = createEventBus();
  const screenRouter = createScreenRouter();
  const toasts = createToastStack(document.getElementById('toast-stack'));
  const announcer = createLiveAnnouncer(document.getElementById('live-announcer'));
  const fx = createCoinFlight(fxCanvas);
  const stageCamera = createStageCamera();
  const particleField = createParticleField(hashSeed(state.save.seed, 'particles'));
  const sound = createSoundEngine();
  const mewRng = createRandom(hashSeed(state.save.seed, 'mew'));

  let endDayConfirmLeft = 0;
  let mapBackConfirmLeft = 0;
  let titleIdleTimer = 0;
  let currentLean = 0;
  let castAnimElapsed = 0;
  let cheerTimer = 0;
  let catchFreezeTimer = 0;
  let lastStormPeriodIdx = -1;
  let lastDragSlipAt = -1;
  let lastUiHoverAt = -1;
  let biscuitAlert = 0;
  let biscuitHop = 0;
  let ottilieNod = 0;
  let hideHeadlinePhoto = false;
  let cachedLedgerBlurKey = '';
  let cachedLedgerBg = null;
  let offscreenMiniStage = null;
  let demoAngler = createDemoAngler(createRandom(hashSeed(state.save.seed, 'demo')));

  // Offscreen school per active water
  let schoolWater = '';
  let schoolRng = createRandom(1);
  let school = [];
  function ensureSchool(waterId, minute, aurora) {
    if (schoolWater !== waterId) {
      schoolWater = waterId;
      schoolRng = createRandom(hashSeed(state.save.seed, waterId, 'school'));
      school = createFishSchool(waterId, minute, aurora, schoolRng);
    }
  }

  function renderWaterThumbnailCanvas(targetCanvas, waterId, save) {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    if (!offscreenMiniStage) {
      offscreenMiniStage = document.createElement('canvas');
      offscreenMiniStage.width = STAGE_WIDTH;
      offscreenMiniStage.height = STAGE_HEIGHT;
    }
    const mCtx = offscreenMiniStage.getContext('2d');
    mCtx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    composer.renderStage(mCtx, {
      waterId,
      minute: save.minute,
      weatherId: save.weatherToday?.[waterId] || 'clear',
      aurora: waterId === 'frostlight' && Boolean(save.aurora),
      animTime: state.animTime,
      k: 1,
      grain: false,
      reduceMotion: Boolean(save.settings?.reduceMotion),
      drawFrostlightLandscape,
    });
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(offscreenMiniStage, 0, 60, STAGE_WIDTH, STAGE_HEIGHT - 120, 0, 0, targetCanvas.width, targetCanvas.height);
  }

  // UI controllers
  function setScreen(next) {
    const prev = state.screen;
    state.screen = next;
    state.clockRunning = next === 'fishing' && !state.overlay;
    if (next === 'ledger') dayLedgerView.render({ save: state.save });
    if (next === 'shop') tackleShop.render({ save: state.save });
    if (next === 'map') valleyMap.render({ save: state.save, mapMode: state.mapMode, confirmTitleBack: mapBackConfirmLeft > 0 });
    if (next === 'title') {
      const hasContinue = loaded.ok || state.save.firstCastDone || (state.save.ledger?.catches?.length || 0) > 0 || state.save.day > 1;
      titleScreen.render({ hasSave: hasContinue && !freshFlag, savedDay: state.save.day });
    }
    screenRouter.showScreen(next);
    bus.emit('screen:changed', { from: prev, to: next });
  }

  function openOverlay(name, returnOverlay = null) {
    const allowed = new Set();
    if (state.screen === 'title') allowed.add('almanac'), allowed.add('howto'), allowed.add('settings');
    else if (state.screen === 'map' || state.screen === 'ledger') allowed.add('almanac');
    else if (state.screen === 'fishing') {
      const st = state.session?.state;
      if (st === 'ready' || st === 'waiting') allowed.add('almanac');
      if (st !== 'showcase') allowed.add('pause');
    }
    if (state.overlay === 'pause' && (name === 'settings' || name === 'howto')) allowed.add(name);
    if (!allowed.has(name)) return;

    state.overlayReturn = returnOverlay;
    state.overlay = name;
    state.clockRunning = false;
    if (name === 'pause') {
      pauseMenu.render({
        sessionState: state.session?.state || 'ready',
        canTravel: state.save.minute + 60 <= 1500 && playableWaters().some((w) => w.id !== state.save.waterId && state.save.unlockedWaters.includes(w.id)),
      });
    } else if (name === 'almanac') {
      almanacBook.render({ save: state.save });
    } else if (name === 'settings') {
      settingsPanel.render({ save: state.save });
    } else if (name === 'howto') {
      howToFish.render();
    }
    screenRouter.showOverlay(name);
    bus.emit('overlay:changed', { overlay: name });
  }

  function closeOverlay() {
    if (!state.overlay) return;
    const ret = state.overlayReturn;
    state.overlay = null;
    state.overlayReturn = null;
    if (ret) {
      openOverlay(ret);
      return;
    }
    screenRouter.showOverlay(null);
    sound.playSfx('ui-back');
    state.clockRunning = state.screen === 'fishing';
    bus.emit('overlay:changed', { overlay: null });
  }

  const fishingFrame = createFishingFrame({
    onOpenAlmanac: () => openOverlay('almanac'),
    onOpenMap: () => {
      if (state.session?.state !== 'ready') return;
      if (state.save.minute + 60 > 1500) {
        toasts.push('Too late to travel — the day ends at 02:00', 'warning');
        return;
      }
      state.mapMode = 'travel';
      setScreen(nextScreen('fishing', 'travel', { sessionState: state.session?.state }));
    },
    onOpenMenu: () => openOverlay('pause'),
    onStepLure: (dir) => {
      if (!state.session) return;
      const evs = stepEquippedLure(state.session, state.save, dir);
      for (const e of evs) handleSessionEvent(e);
    },
    onStepDepth: (delta) => {
      if (!state.session) return;
      if (state.session.state !== 'ready' && state.session.state !== 'waiting') return;
      const water = waterById(state.session.waterId);
      const lure = itemById(state.save.equipped.lure);
      const next = clampDepthStop(state.session.depthM + delta, lure, state.session.oddsInfo.floorM);
      state.session.depthM = next.depthM;
      state.session.tooShallow = next.tooShallow;
      refreshSessionOdds(state.session, state.save);
    },
    onCloseCatchCard: () => {
      if (state.session?.state === 'showcase') {
        applySessionEvent(state.session, 'card-closed');
        toasts.setHeldForShowcase(false);
        bus.emit('card:closed', {});
        if (state.session.state === 'over') {
          const summary = endDay(state);
          setScreen('ledger');
          bus.emit('day:ended', { summary });
        }
      }
    },
  });

  const dayLedgerView = createDayLedgerView({
    el: document.getElementById('day-ledger-screen'),
    onVisitShop: () => {
      state.shopReturn = 'ledger';
      tackleShop.resetSpeech(state.save);
      setScreen(nextScreen('ledger', 'visit-shop', {}));
    },
    onSleep: () => {
      sleepToNextDay(state);
      state.mapMode = 'morning';
      setScreen('map');
    },
    onOpenAlmanac: () => openOverlay('almanac'),
  });

  const tackleShop = createTackleShop({
    el: document.getElementById('tackle-shop-screen'),
    onBuyItem: (itemId) => {
      const res = buyItem(state.save, itemId);
      if (res.ok) {
        ottilieNod = 1.0;
        persist(state);
        bus.emit('shop:bought', { itemId });
        toasts.push(`Bought: ${itemById(itemId)?.name || itemId}`, 'good');
        return true;
      }
      return false;
    },
    onEquipItem: (itemId) => {
      const res = equipItem(state.save, itemId);
      if (res.ok) {
        persist(state);
        bus.emit('shop:equipped', { itemId });
      }
    },
    onBack: () => {
      const target = nextScreen('shop', 'back', {
        dayClosed: state.save.dayClosed,
        shopReturn: state.shopReturn,
      });
      setScreen(target);
    },
  });

  const valleyMap = createValleyMap({
    el: document.getElementById('valley-map-screen'),
    onSelectWater: (wId) => {
      if (state.mapMode === 'travel') {
        if (wId === state.save.waterId) {
          setScreen('fishing');
          return;
        }
        const res = travelTo(state, wId);
        if (res.ok) {
          setScreen('fishing');
          toasts.push(`Travelled to ${waterById(wId)?.name} (+60 min)`, 'good');
          bus.emit('travel:done', { waterId: wId, minutes: 60 });
        } else if (res.reason === 'too-late') {
          toasts.push('Too late to travel — the day ends at 02:00', 'warning');
        }
      } else {
        startFishing(state, wId);
        ensureSchool(wId, state.save.minute, state.save.aurora);
        setScreen('fishing');
      }
    },
    onOpenShop: () => {
      if (state.save.firstCastDone) return;
      state.shopReturn = 'map';
      tackleShop.resetSpeech(state.save);
      setScreen('shop');
    },
    onOpenAlmanac: () => openOverlay('almanac'),
    onBack: () => {
      if (state.mapMode === 'travel') {
        setScreen('fishing');
      } else if (mapBackConfirmLeft <= 0) {
        mapBackConfirmLeft = 3.0;
        valleyMap.render({ save: state.save, mapMode: state.mapMode, confirmTitleBack: true });
      } else {
        mapBackConfirmLeft = 0;
        setScreen('title');
      }
    },
    renderWaterPreviewCanvas: renderWaterThumbnailCanvas,
  });

  const titleScreen = createTitleScreen({
    el: document.getElementById('title-screen'),
    onBeginNew: () => {
      beginNewGame(state, params.get('seed') ? Number(params.get('seed')) : randomSeed32());
      state.flags.demo = false;
      state.mapMode = 'morning';
      setScreen('map');
    },
    onContinue: () => {
      const target = nextScreen('title', 'continue', {
        saveScreen: state.save.screen,
        dayClosed: state.save.dayClosed,
      });
      if (target === 'fishing') {
        startFishing(state, state.save.waterId);
        setScreen('fishing');
      } else if (target === 'shop') {
        state.shopReturn = state.save.dayClosed ? 'ledger' : 'map';
        tackleShop.resetSpeech(state.save);
        setScreen('shop');
      } else if (target === 'ledger') {
        endDay(state);
        setScreen('ledger');
      } else {
        state.mapMode = 'morning';
        setScreen('map');
      }
    },
    onOpenAlmanac: () => openOverlay('almanac'),
    onOpenHowTo: () => openOverlay('howto'),
    onStartDemo: () => startDemoSession(),
    onOpenSettings: () => openOverlay('settings'),
  });

  const almanacBook = createAlmanacBook({
    el: document.getElementById('almanac-overlay'),
    onClose: closeOverlay,
  });

  const pauseMenu = createPauseMenu({
    el: document.getElementById('pause-overlay'),
    onResume: closeOverlay,
    onHowTo: () => openOverlay('howto', 'pause'),
    onSettings: () => openOverlay('settings', 'pause'),
    onTravel: () => {
      closeOverlay();
      if (state.session?.state === 'ready') {
        if (state.save.minute + 60 > 1500) {
          toasts.push('Too late to travel — the day ends at 02:00', 'warning');
          return;
        }
        state.mapMode = 'travel';
        setScreen('map');
      }
    },
    onEndDay: () => {
      closeOverlay();
      const req = requestEndDay(state);
      if (!req.ok) {
        toasts.push('Finish this fish first', 'warning');
      } else if (state.session?.state === 'over') {
        const summary = endDay(state);
        setScreen('ledger');
        bus.emit('day:ended', { summary });
      }
    },
    onQuit: () => {
      closeOverlay();
      persist(state);
      setScreen('title');
    },
  });

  const settingsPanel = createSettingsPanel({
    el: document.getElementById('settings-overlay'),
    onUpdateSettings: (patch) => {
      Object.assign(state.save.settings, patch);
      screenRouter.setReduceMotion(state.save.settings.reduceMotion);
      persist(state);
      bus.emit('settings:changed', state.save.settings);
    },
    onResetProgress: () => {
      resetSave();
      beginNewGame(state, randomSeed32());
      closeOverlay();
      setScreen('title');
    },
    onClose: closeOverlay,
  });

  const howToFish = createHowToFish({
    el: document.getElementById('how-to-fish-overlay'),
    onClose: closeOverlay,
  });

  function startDemoSession() {
    const demoSave = newSave(hashSeed(state.save.seed, 'demo'));
    const demoRng = createRandom(hashSeed(state.save.seed, 'demo-pick'));
    const playable = playableWaters();
    const chosenWater = demoRng.pick(playable) || playable[0];
    demoSave.day = 6;
    demoSave.unlockedWaters = playable.map((w) => w.id);
    demoSave.equipped = {
      rod: 'heron-carbon',
      reel: 'silver-hush',
      line: 'greenbraid',
      lure: chosenWater.id === 'frostlight' ? 'glow' : 'corn',
      float: 'feather',
    };
    demoSave.owned = [...demoSave.owned, 'heron-carbon', 'silver-hush', 'greenbraid', 'corn', 'glow', 'feather'];
    demoSave.minute = demoRng.int(300, 1380);

    state.save = demoSave;
    state.flags.demo = true;
    state.flags.timescale = 2;
    demoAngler = createDemoAngler(demoRng);
    startFishing(state, chosenWater.id);
    setScreen('fishing');
  }

  function handleSessionEvent(ev) {
    if (!ev) return;
    const redMotion = Boolean(state.save.settings?.reduceMotion);
    if (ev.type === 'cast:released') {
      recordCast(state);
      castAnimElapsed = 0.001;
      bus.emit('cast:released', ev.data);
    } else if (ev.type === 'cast:landed') {
      const lx = ev.data?.x || state.session?.floatX || 400;
      if (ev.data?.skitter) particleField.spawnRing(lx, WY);
      else particleField.spawnSplash(lx, WY, 1.5, redMotion);
      bus.emit('cast:landed', ev.data);
    } else if (ev.type === 'lure:reelled') {
      state.save.minute = Math.min(1560, state.save.minute + (ev.data.minutesAdded || 2));
      toasts.push(`Lure: ${itemById(ev.data.lureId)?.name || ev.data.lureId} (reeled in, +2 min)`, 'good');
    } else if (ev.type === 'bite:event') {
      particleField.spawnRing(state.session?.floatX || 400, WY);
      bus.emit('bite:event', ev.data);
    } else if (ev.type === 'bite:take') {
      biscuitAlert = 1.0;
      particleField.spawnRing(state.session?.floatX || 400, WY);
      bus.emit('bite:take', ev.data);
    } else if (ev.type === 'fight:leap') {
      if (ev.data?.on) {
        particleField.spawnSplash(state.session?.floatX || 420, WY, state.session?.fight?.weightLb || 3, redMotion);
      }
      bus.emit('fight:leap', ev.data);
    } else if (ev.type === 'landing:surface') {
      const lx = ev.data?.x || 280;
      const wLb = ev.data?.weightLb || 2;
      particleField.spawnSplash(lx, WY, wLb, redMotion);
      stageCamera.triggerShake(clamp(2 + 0.12 * wLb, 2, 7), 0.28, redMotion);
      sound.playSfx('landing-splash');
      if (!redMotion) {
        fx.triggerLandingFlash(0.25);
      }
    } else if (ev.type === 'catch:landed') {
      bus.emit('catch:landed', ev.data);
      const rec = recordLandedCatch(state, ev.data);
      const wLb = rec.weightLb || 1;
      const isWinter = rec.waterId === 'frostlight';
      const landX = isWinter ? 215 : 152;
      cheerTimer = 0.6;
      biscuitHop = 1.0;
      catchFreezeTimer = redMotion ? 0 : clamp(0.15 + wLb * 0.004, 0.15, 0.25);
      stageCamera.triggerLandingZoom(landX, 256, 0.25, redMotion);
      stageCamera.triggerShake(clamp(2.5 + 0.15 * wLb, 2.5, 8), 0.3, redMotion);
      particleField.spawnSparkle(landX, 252, rec.rarity === 'legendary' ? 14 : 9, redMotion);
      particleField.spawnHeart(isWinter ? 96 : 196, isWinter ? 236 : 238);
      toasts.setHeldForShowcase(true);
      fx.spawnCoins({
        from: { x: 860, y: 290 },
        to: { x: 1160, y: 690 },
        count: Math.min(10, Math.max(4, Math.ceil(rec.coin / 25))),
        reduceMotion: redMotion,
      });
      const spName = speciesById(rec.speciesId)?.name || rec.speciesId;
      announcer.announce(`Landed ${spName}, ${rec.weightLb} lb, plus ${rec.coin} coin`);
      bus.emit('catch:recorded', rec);
    } else if (ev.type === 'fight:end') {
      if (ev.data.outcome !== 'landed') {
        recordLostFish(state, ev.data.outcome);
      }
      bus.emit('fight:end', ev.data);
    } else if (ev.type === 'card:closed') {
      toasts.setHeldForShowcase(false);
      bus.emit('card:closed', {});
    } else if (ev.type === 'toast') {
      toasts.push(ev.data.text, ev.data.kind);
    } else if (ev.type === 'announce') {
      announcer.announce(ev.data.text);
    } else {
      bus.emit(ev.type, ev.data);
    }
  }

  // Sound & event bus wiring (§6.10, §6.12)
  function syncAudioEnvironment() {
    const s = state.save;
    const period = periodAt(s.minute);
    const wId = s.waterId || 'willow';
    sound.setAmbience({
      waterId: wId,
      period,
      weatherId: s.weatherToday?.[wId] || 'clear',
      aurora: Boolean(s.aurora),
      screen: state.screen,
    });
    if (state.screen === 'shop') sound.setMusic('shop');
    else if (state.screen === 'fishing' || state.screen === 'title') sound.setMusic(period);
    else sound.setMusic(null);
  }

  bus.on('screen:changed', ({ from, to }) => {
    if (from === 'fishing' && to !== 'fishing') {
      sound.stopLoop('reel');
      sound.stopLoop('strain');
    }
    syncAudioEnvironment();
    if (from === 'ledger' && to === 'map') {
      sound.playSfx('sleep');
    } else if (to === 'map' || to === 'ledger') {
      sound.playSfx('page');
    }
  });
  bus.on('overlay:changed', ({ overlay }) => {
    sound.setDucked(Boolean(overlay));
    if (overlay === 'almanac') sound.playSfx('page');
    if (overlay === 'pause') {
      sound.stopLoop('reel');
      sound.stopLoop('strain');
    }
  });
  bus.on('clock:period', () => syncAudioEnvironment());
  bus.on('settings:changed', (settings) => sound.setVolumes(settings));
  bus.on('cast:released', () => sound.playSfx('cast'));
  bus.on('cast:landed', (data) => sound.playSfx(data?.skitter ? 'skitter' : 'splash'));
  bus.on('bite:event', ({ kind } = {}) => {
    if (kind === 'tap' || kind === 'twitch') sound.playSfx('tap');
    else if (kind === 'dip' || kind === 'sink') sound.playSfx('dip');
    else if (kind === 'knock') sound.playSfx('too-soon', { gain: 0.55 });
  });
  bus.on('bite:take', () => sound.playSfx('take'));
  bus.on('strike:result', ({ result } = {}) => {
    if (result === 'clean') sound.playSfx('hook-set');
    else if (result === 'too-soon') sound.playSfx('too-soon');
    else if (result === 'missed') sound.playSfx('missed');
  });
  bus.on('fight:mood', ({ mood } = {}) => {
    if (mood === 'run') sound.playSfx('tell');
  });
  bus.on('fight:leap', ({ on } = {}) => {
    if (on) sound.playSfx('leap');
  });
  bus.on('fight:end', ({ outcome } = {}) => {
    sound.stopLoop('reel');
    sound.stopLoop('strain');
    if (outcome === 'snapped') sound.playSfx('snap');
    else if (outcome === 'pulled') sound.playSfx('pop');
    else if (outcome === 'snagged') sound.playSfx('snag');
    else if (outcome === 'spooled') sound.playSfx('zip');
  });
  bus.on('catch:recorded', (rec) => {
    sound.playSfx(rec.rarity === 'legendary' ? 'chime-legend' : 'chime');
    sound.playSfx('card');
    if (rec.orderId) sound.playSfx('order');
    if (mewRng.next() < 0.3) sound.playSfx('mew');
  });
  bus.on('shop:bought', () => sound.playSfx('purchase'));
  bus.on('shop:equipped', () => sound.playSfx('equip'));
  bus.on('travel:done', () => {
    sound.playSfx('travel');
    syncAudioEnvironment();
  });

  uiEl.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('button, [role="tab"], input[type="checkbox"]');
    if (!btn) return;
    if (
      btn.id === 'btn-map-back' ||
      btn.id === 'btn-shop-back' ||
      btn.id === 'btn-almanac-close' ||
      btn.id === 'btn-settings-close' ||
      btn.id === 'btn-howto-close' ||
      btn.id === 'pause-resume'
    ) {
      sound.playSfx('ui-back');
    } else {
      sound.playSfx('ui-click');
    }
  });
  uiEl.addEventListener(
    'mouseenter',
    (e) => {
      const btn = e.target?.closest?.('button, [role="tab"]');
      if (!btn || btn.disabled) return;
      if (state.animTime - lastUiHoverAt >= 0.06) {
        lastUiHoverAt = state.animTime;
        sound.playSfx('ui-hover');
      }
    },
    true,
  );

  // Input router & key handling (§6.9 & §6.13)
  const router = createInputRouter({
    screenEl,
    worldCanvas,
    shouldInterceptGameKeys: () => state.screen === 'fishing' && !state.overlay && !state.flags.demo,
    onFirstGesture: () => {
      if (sound.initAudio()) {
        sound.setVolumes(state.save.settings);
        syncAudioEnvironment();
      }
    },
  });

  // Pause when window loses focus
  window.addEventListener('blur', () => {
    router.releaseAll();
    sound.stopLoop('reel');
    sound.stopLoop('strain');
    if (state.screen === 'fishing' && !state.overlay && !state.flags.photo && !state.flags.demo && !stepMode) {
      openOverlay('pause');
    }
  });
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden';
    sound.setSuspended(hidden);
    if (hidden) persist(state);
  });
  window.addEventListener('pagehide', () => persist(state));

  let idleCharCache = null;
  let lastRenderedScreen = '';

  // Staging helper for rendering any screen onto worldCanvas
  function renderFrame({ grain = true, hideHeadline = false } = {}) {
    const s = state.save;
    const redMotion = Boolean(s.settings?.reduceMotion);
    screenRouter.setReduceMotion(redMotion);

    if (state.screen !== 'fishing' || lastRenderedScreen !== 'fishing') {
      worldCtx.fillStyle = '#0B0F1A';
      worldCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    lastRenderedScreen = state.screen;

    if (state.screen === 'title') {
      ensureSchool('willow', 350, false);
      worldCtx.save();
      worldCtx.scale(1.333334, 1.333334);
      worldCtx.translate(0, -43);
      composer.renderStage(worldCtx, {
        waterId: 'willow',
        minute: 350,
        weatherId: 'clear',
        fogAlpha: 0.2,
        animTime: state.animTime,
        k: scaleInfo.k,
        grain,
        reduceMotion: redMotion,
        camera: stageCamera.getTransform(state.animTime),
        drawAmbientFish(ctx, pal) {
          drawFishSchool(ctx, school, waterById('willow'), pal, state.animTime, redMotion);
        },
        drawCharacters(ctx, pal) {
          drawBiscuit(ctx, { x: 196, y: 268, palette: pal, animTime: state.animTime });
          drawWren(ctx, { x: 120, y: 268, palette: pal, animTime: state.animTime, pose: 'sitting' });
        },
        drawWeather(ctx) {
          drawWeatherLayer(ctx, {
            waterId: 'willow',
            weatherId: 'breezy',
            windSide: 1,
            animTime: state.animTime,
            reduceMotion: redMotion,
            photo: Boolean(state.flags.photo),
          });
        },
      });
      worldCtx.restore();
    } else if (state.screen === 'map') {
      renderValleyMap(worldCtx, {
        unlockedWaters: s.unlockedWaters,
        frostyPlayable: playableWaters().some((w) => w.id === 'frostlight'),
        mapMode: state.mapMode,
      });
    } else if (state.screen === 'shop') {
      renderShopInterior(worldCtx, {
        save: s,
        animTime: state.animTime,
        nodProgress: ottilieNod > 0 ? 1 - ottilieNod : 0,
        renderMiniStage: () => {
          if (!offscreenMiniStage) {
            offscreenMiniStage = document.createElement('canvas');
            offscreenMiniStage.width = 240;
            offscreenMiniStage.height = 170;
          }
          const mCtx = offscreenMiniStage.getContext('2d');
          mCtx.save();
          mCtx.scale(240 / STAGE_WIDTH, 170 / 480);
          composer.renderStage(mCtx, {
            waterId: s.waterId,
            minute: s.minute,
            weatherId: s.weatherToday?.[s.waterId] || 'clear',
            animTime: state.animTime,
            k: 1,
            grain: false,
            reduceMotion: redMotion,
            drawFrostlightLandscape,
            drawWeather(ctx) {
              drawWeatherLayer(ctx, {
                waterId: s.waterId,
                weatherId: s.weatherToday?.[s.waterId] || 'clear',
                windSide: 1,
                animTime: state.animTime,
                reduceMotion: redMotion,
                photo: Boolean(state.flags.photo),
              });
            },
          });
          mCtx.restore();
          return offscreenMiniStage;
        },
      });
    } else if (state.screen === 'ledger') {
      const blurKey = `${s.waterId}|${s.weatherToday?.[s.waterId]}|${s.day}`;
      if (blurKey !== cachedLedgerBlurKey) {
        cachedLedgerBlurKey = blurKey;
        if (!cachedLedgerBg) {
          cachedLedgerBg = document.createElement('canvas');
          cachedLedgerBg.width = LOGICAL_WIDTH;
          cachedLedgerBg.height = LOGICAL_HEIGHT;
        }
        const bCtx = cachedLedgerBg.getContext('2d');
        bCtx.save();
        bCtx.filter = 'blur(6px)';
        bCtx.scale(1.333334, 1.333334);
        bCtx.translate(0, -43);
        composer.renderStage(bCtx, {
          waterId: s.waterId,
          minute: 1290,
          weatherId: s.weatherToday?.[s.waterId] || 'clear',
          animTime: 12,
          k: 1,
          grain: false,
          drawFrostlightLandscape,
        });
        bCtx.restore();
      }
      worldCtx.drawImage(cachedLedgerBg, 0, 0);
    } else if (state.screen === 'fishing' && state.session) {
      const view = sessionView(state.session, s);
      const water = waterById(view.waterId);
      ensureSchool(view.waterId, s.minute, s.aurora);
      const weatherId = s.weatherToday?.[view.waterId] || 'clear';
      const rodItem = itemById(s.equipped.rod);
      const reelItem = itemById(s.equipped.reel);
      const lineItem = itemById(s.equipped.line);
      const leanVal = state.session.photoLean ?? currentLean;
      let pose = view.state;
      if (pose === 'flying' || castAnimElapsed > 0) pose = 'cast';
      else if (pose === 'landing' && cheerTimer > 0) pose = 'landed';
      else if (['lost', 'over', 'splashdown', 'sinking', 'skitter', 'showcase'].includes(pose)) {
        pose = 'waiting';
      }
      const isWinter = view.waterId === 'frostlight';
      const resolvedPose = isWinter ? 'bucket' : pose;
      let drawnWrenInfo = null;

      let rigCbs = null;
      const getRigCbs = (pal) => {
        if (!rigCbs) {
          rigCbs = buildStageRigCallbacks({
            view,
            save: s,
            palette: pal,
            animTime: state.animTime,
            reduceMotion: redMotion,
            pose: resolvedPose,
            lean: leanVal,
            power: view.power,
            castElapsed: castAnimElapsed,
          });
        }
        return rigCbs;
      };

      worldCtx.save();
      worldCtx.translate(0, 64);
      composer.renderStage(worldCtx, {
        waterId: view.waterId,
        minute: s.minute,
        weatherId,
        aurora: s.aurora,
        animTime: state.animTime,
        k: scaleInfo.k,
        grain,
        reduceMotion: redMotion,
        camera: stageCamera.getTransform(state.animTime),
        ripples: particleField.getRipples(),
        catches: s.ledger?.catches || [],
        drawFrostlightLandscape,
        drawAmbientFish(ctx, pal) {
          drawFishSchool(ctx, school, water, pal, state.animTime, Boolean(s.aurora && water.id === 'frostlight'));
        },
        drawActiveFishAndRig(ctx, pal) {
          getRigCbs(pal).drawActiveFishAndRig(ctx);
        },
        drawSurfaceRig(ctx, pal) {
          getRigCbs(pal).drawSurfaceRig(ctx);
        },
        drawCharacters(ctx, pal) {
          const canUseIdleCache = !state.flags.photo
            && (resolvedPose === 'bucket' || resolvedPose === 'ready')
            && leanVal === 0
            && view.power === 0
            && biscuitAlert <= 0
            && biscuitHop <= 0
            && castAnimElapsed <= 0
            && !view.fightFishPos
            && typeof document !== 'undefined';

          if (canUseIdleCache) {
            const animSlot = redMotion ? 0 : Math.floor(state.animTime * 0.8);
            const charKey = `${view.waterId}|${resolvedPose}|${s.equipped.rod}|${s.equipped.reel}|${s.equipped.line}|${Math.round(pal.light * 20)}|${pal.isNight ? 1 : 0}|${animSlot}`;
            if (!idleCharCache || idleCharCache.key !== charKey) {
              const ox = 55;
              const oy = 68;
              const cw = 265;
              const ch = 248;
              const c = idleCharCache ? idleCharCache.canvas : (() => {
                const nc = document.createElement('canvas');
                nc.width = cw;
                nc.height = ch;
                return nc;
              })();
              const cCtx = idleCharCache ? idleCharCache.ctx : c.getContext('2d');
              cCtx.clearRect(0, 0, cw, ch);
              cCtx.save();
              cCtx.translate(-ox, -oy);
              drawBiscuit(cCtx, {
                x: isWinter ? 114 : 196,
                y: isWinter ? 266 : 268,
                palette: pal,
                animTime: redMotion ? 12 : animSlot / 2,
                alertTimer: 0,
                hopProgress: 0,
                winter: isWinter,
              });
              const wrenInfo = drawWren(cCtx, {
                x: isWinter ? 150 : 120,
                y: isWinter ? 266 : 268,
                palette: pal,
                animTime: redMotion ? 12 : animSlot / 2,
                pose: resolvedPose,
                power: 0,
                lean: 0,
                castElapsed: 0,
                winter: isWinter,
                drawRodFn: makeRodDrawer(rodItem, reelItem, pal, 0, null, lineItem),
              });
              cCtx.restore();
              idleCharCache = { key: charKey, canvas: c, ctx: cCtx, ox, oy, wrenInfo };
            }
            drawnWrenInfo = idleCharCache.wrenInfo;
            ctx.drawImage(idleCharCache.canvas, idleCharCache.ox, idleCharCache.oy);
            return;
          }

          drawBiscuit(ctx, {
            x: isWinter ? 114 : 196,
            y: isWinter ? 266 : 268,
            palette: pal,
            animTime: state.animTime,
            alertTimer: biscuitAlert,
            hopProgress: biscuitHop > 0 ? 1 - biscuitHop : 0,
            winter: isWinter,
          });
          const pullTarget = view.fightFishPos
            ? { x: view.fightFishPos.x, y: view.fightFishPos.y }
            : ['splashdown', 'sinking', 'waiting', 'biting'].includes(view.state)
              ? { x: view.floatX + (view.floatOffset?.sidePx || 0), y: 244 + (view.floatOffset?.downPx || 0) }
              : view.state === 'landing' && view.landing?.point
                ? view.landing.point
                : null;
          drawnWrenInfo = drawWren(ctx, {
            x: isWinter ? 150 : 120,
            y: isWinter ? 266 : 268,
            palette: pal,
            animTime: state.animTime,
            pose: resolvedPose,
            power: view.power,
            lean: leanVal,
            castElapsed: castAnimElapsed,
            winter: isWinter,
            drawRodFn: makeRodDrawer(rodItem, reelItem, pal, view.fight?.T || 0, pullTarget, lineItem),
          });
        },
        drawAboveLine(ctx, pal) {
          const tip = computeStageRodTip({
            wrenResult: drawnWrenInfo,
            view,
            animTime: state.animTime,
            pose: resolvedPose,
            power: view.power,
            lean: leanVal,
            castElapsed: castAnimElapsed,
          });
          getRigCbs(pal).drawAboveLine(ctx, pal, tip);
        },
        drawLeapingOrLandedFish(ctx, pal) {
          getRigCbs(pal).drawLeapingOrLandedFish(ctx);
        },
        drawWeather(ctx) {
          drawWeatherLayer(ctx, {
            waterId: view.waterId,
            weatherId,
            windSide: 1,
            animTime: state.animTime,
            reduceMotion: redMotion,
            photo: Boolean(state.flags.photo),
          });
        },
        drawParticlesAndMarks(ctx, pal) {
          particleField.draw(ctx);
          getRigCbs(pal).drawParticlesAndMarks(ctx);
        },
      });
      worldCtx.restore();

      fishingFrame.render({
        save: s,
        view,
        animTime: state.animTime,
        reduceMotion: redMotion,
        hideHeadline: hideHeadlinePhoto || state.flags.photo === 'frostlight',
      });
    }

    fx.render(scaleInfo.k);
  }

  function stepSimulation(dt) {
    toasts.update(dt);
    fx.update(dt, () => sound.playSfx('coin'));
    stageCamera.step(dt);
    particleField.step(dt);
    sound.step(dt);
    tackleShop.update(dt);
    titleScreen.update(dt);
    const frozenVisual = catchFreezeTimer > 0;
    if (frozenVisual) {
      catchFreezeTimer = Math.max(0, catchFreezeTimer - dt);
    } else {
      state.animTime += dt;
    }
    if (biscuitAlert > 0) biscuitAlert = Math.max(0, biscuitAlert - dt);
    if (biscuitHop > 0) biscuitHop = Math.max(0, biscuitHop - dt * 3.5);
    if (ottilieNod > 0) ottilieNod = Math.max(0, ottilieNod - dt * 2.5);
    if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
    if (castAnimElapsed > 0) {
      castAnimElapsed += dt;
      if (castAnimElapsed > 0.35) castAnimElapsed = 0;
    }
    if (endDayConfirmLeft > 0) endDayConfirmLeft = Math.max(0, endDayConfirmLeft - dt);
    if (mapBackConfirmLeft > 0) mapBackConfirmLeft = Math.max(0, mapBackConfirmLeft - dt);

    const frame = router.stepFrame(dt);
    const pressed = frame.pressed;

    // Step ambient fish
    const activeW = waterById(state.screen === 'title' ? 'willow' : state.save.waterId);
    ensureSchool(activeW.id, state.save.minute, state.save.aurora);
    if (!frozenVisual) stepFishSchool(school, activeW, dt, schoolRng);

    if (state.flags.photo) return;

    // Exit demo on any input (§6.14)
    if (state.flags.demo) {
      if (pressed.size > 0) {
        state.flags.demo = false;
        state.flags.timescale = 1;
        setScreen('title');
        return;
      }
      const view = sessionView(state.session, state.save);
      const demoFrame = demoInput(demoAngler, view, view.readout, state.save);
      const evs = stepFishingSession(state.session, demoFrame, dt, { save: state.save, live: state.live });
      for (const e of evs) handleSessionEvent(e);
      if (state.session.state === 'showcase') {
        applySessionEvent(state.session, 'card-closed');
      }
      state.save.minute = Math.min(1560, advanceClock(state.save.minute, dt, state.flags.timescale));
      if (state.save.minute >= 1560) state.save.minute = 300;
      return;
    }

    // Overlays input
    if (state.overlay) {
      if (pressed.has('back') || pressed.has('pause') || (state.overlay === 'almanac' && pressed.has('almanac'))) {
        closeOverlay();
        return;
      }
      if (state.overlay === 'almanac') {
        for (const key of pressed) {
          if (key === 'tab1') almanacBook.handleKey('Digit1', state.save);
          else if (key === 'tab2') almanacBook.handleKey('Digit2', state.save);
          else if (key === 'aimLeft') almanacBook.handleKey('ArrowLeft', state.save);
          else if (key === 'aimRight') almanacBook.handleKey('ArrowRight', state.save);
          else if (key === 'depthUp') almanacBook.handleKey('ArrowUp', state.save);
          else if (key === 'depthDown') almanacBook.handleKey('ArrowDown', state.save);
        }
      } else if (state.overlay === 'howto' && pressed.has('confirm')) {
        closeOverlay();
      }
      return;
    }

    // Global screen inputs
    if (state.screen === 'title') {
      if (pressed.has('anyKey')) titleIdleTimer = 0;
      else titleIdleTimer += dt;
      if (titleIdleTimer >= 40) {
        titleIdleTimer = 0;
        startDemoSession();
        return;
      }
      if (pressed.has('almanac')) {
        openOverlay('almanac');
        return;
      }
      if (pressed.has('depthDown')) titleScreen.handleKey('ArrowDown');
      if (pressed.has('depthUp')) titleScreen.handleKey('ArrowUp');
      if (pressed.has('confirm') || pressed.has('primary')) {
        const focused = document.activeElement;
        if (focused && focused.closest('#title-screen')) {
          focused.click();
        } else {
          const firstBtn = document.querySelector('#title-screen .title-menu button');
          firstBtn?.click();
        }
      }
      return;
    }

    if (state.screen === 'map') {
      if (pressed.has('back') || pressed.has('pause')) {
        if (state.mapMode === 'travel') setScreen('fishing');
        else if (mapBackConfirmLeft <= 0) {
          mapBackConfirmLeft = 3.0;
          valleyMap.render({ save: state.save, mapMode: state.mapMode, confirmTitleBack: true });
        } else {
          mapBackConfirmLeft = 0;
          setScreen('title');
        }
        return;
      }
      if (pressed.has('almanac')) {
        openOverlay('almanac');
        return;
      }
      if (pressed.has('depthDown') && state.mapMode === 'morning' && !state.save.firstCastDone) {
        // Note: 'depthDown' maps S and ArrowDown; check mapKeyToAction uses S -> depthDown!
      }
      for (const act of pressed) {
        if (act === 'tab1') valleyMap.handleKey('Digit1', { save: state.save, mapMode: state.mapMode });
        else if (act === 'tab2') valleyMap.handleKey('Digit2', { save: state.save, mapMode: state.mapMode });
        else if (act === 'aimLeft') valleyMap.handleKey('ArrowLeft', { save: state.save, mapMode: state.mapMode });
        else if (act === 'aimRight') valleyMap.handleKey('ArrowRight', { save: state.save, mapMode: state.mapMode });
        else if (act === 'confirm') valleyMap.handleKey('Enter', { save: state.save, mapMode: state.mapMode });
        else if (act === 'depthDown') valleyMap.handleKey('KeyS', { save: state.save, mapMode: state.mapMode });
      }
      return;
    }

    if (state.screen === 'ledger') {
      if (pressed.has('confirm')) {
        sleepToNextDay(state);
        state.mapMode = 'morning';
        setScreen('map');
      } else if (pressed.has('depthDown')) {
        // S key on ledger visits shop (§6.13)
        state.shopReturn = 'ledger';
        tackleShop.resetSpeech(state.save);
        setScreen('shop');
      } else if (pressed.has('almanac')) {
        openOverlay('almanac');
      }
      return;
    }

    if (state.screen === 'shop') {
      if (pressed.has('back') || pressed.has('pause')) {
        const target = nextScreen('shop', 'back', { dayClosed: state.save.dayClosed, shopReturn: state.shopReturn });
        setScreen(target);
        return;
      }
      for (const act of pressed) {
        if (act.startsWith('tab')) tackleShop.handleKey(`Digit${act.slice(3)}`, state.save);
        else if (act === 'aimLeft') tackleShop.handleKey('ArrowLeft', state.save);
        else if (act === 'aimRight') tackleShop.handleKey('ArrowRight', state.save);
        else if (act === 'depthUp') tackleShop.handleKey('ArrowUp', state.save);
        else if (act === 'depthDown') tackleShop.handleKey('ArrowDown', state.save);
        else if (act === 'confirm') tackleShop.handleKey('Enter', state.save);
      }
      return;
    }

    // Fishing screen
    if (state.screen === 'fishing' && state.session) {
      const sess = state.session;
      if (sess.state !== 'showcase' && (pressed.has('back') || pressed.has('pause')) && sess.state !== 'charging') {
        openOverlay('pause');
        return;
      }

      if (sess.state === 'showcase' && pressed.has('anyKey')) {
        applySessionEvent(sess, 'card-closed');
        handleSessionEvent({ type: 'card:closed', data: {} });
        // Storm thunder audio sync
      const wId = state.save.waterId || 'willow';
      if (wId === 'willow' && state.save.weatherToday?.[wId] === 'storm') {
        const periodIdx = Math.floor(state.animTime / 9.6);
        const localT = state.animTime - periodIdx * 9.6;
        if (periodIdx !== lastStormPeriodIdx && localT < 0.15) {
          lastStormPeriodIdx = periodIdx;
          sound.playSfx('thunder', { gain: state.save.settings?.reduceMotion ? 0.5 : 1 });
        }
      }

      // Fight loop sounds (reel clicks, line strain, drag slip)
      if (sess.state === 'fighting' && sess.fight && !state.overlay) {
        if (sess.fight.reeling) {
          sound.startLoop('reel', { reelId: state.save.equipped.reel });
        } else {
          sound.stopLoop('reel');
        }
        sound.updateLoop('strain', { tension: sess.fight.T });
        const rd = fightReadout(sess.fight);
        if (rd.dragSlipping && state.animTime - lastDragSlipAt >= 0.16) {
          lastDragSlipAt = state.animTime;
          sound.playSfx('drag-slip', { gain: clamp((sess.fight.T - 0.6) * 1.5, 0.3, 1.4) });
        }
      } else {
        sound.stopLoop('reel');
        sound.stopLoop('strain');
      }

      if (sess.state === 'over') {
          const summary = endDay(state);
          setScreen('ledger');
          bus.emit('day:ended', { summary });
        }
        return;
      }

      if (pressed.has('almanac') && (sess.state === 'ready' || sess.state === 'waiting')) {
        openOverlay('almanac');
        return;
      }

      if (pressed.has('travel') && sess.state === 'ready') {
        if (state.save.minute + 60 > 1500) {
          toasts.push('Too late to travel — the day ends at 02:00', 'warning');
        } else {
          state.mapMode = 'travel';
          setScreen('map');
        }
        return;
      }

      if (pressed.has('nextHour') && sess.state === 'ready') {
        if (periodAt(state.save.minute) === 'night') {
          toasts.push('Night is the last hour — press E twice to end the day', 'warning');
        } else {
          const np = nextPeriodStart(state.save.minute);
          state.save.minute = np;
          refreshSessionOdds(sess, state.save);
        }
        return;
      }

      if (pressed.has('endDay')) {
        if (sess.state !== 'ready' && sess.state !== 'waiting') {
          toasts.push('Finish this fish first', 'warning');
        } else if (endDayConfirmLeft <= 0) {
          endDayConfirmLeft = 3.0;
          toasts.push('Press E again to end the day', 'warning');
        } else {
          endDayConfirmLeft = 0;
          requestEndDay(state);
          // Storm thunder audio sync
      const wId = state.save.waterId || 'willow';
      if (wId === 'willow' && state.save.weatherToday?.[wId] === 'storm') {
        const periodIdx = Math.floor(state.animTime / 9.6);
        const localT = state.animTime - periodIdx * 9.6;
        if (periodIdx !== lastStormPeriodIdx && localT < 0.15) {
          lastStormPeriodIdx = periodIdx;
          sound.playSfx('thunder', { gain: state.save.settings?.reduceMotion ? 0.5 : 1 });
        }
      }

      // Fight loop sounds (reel clicks, line strain, drag slip)
      if (sess.state === 'fighting' && sess.fight && !state.overlay) {
        if (sess.fight.reeling) {
          sound.startLoop('reel', { reelId: state.save.equipped.reel });
        } else {
          sound.stopLoop('reel');
        }
        sound.updateLoop('strain', { tension: sess.fight.T });
        const rd = fightReadout(sess.fight);
        if (rd.dragSlipping && state.animTime - lastDragSlipAt >= 0.16) {
          lastDragSlipAt = state.animTime;
          sound.playSfx('drag-slip', { gain: clamp((sess.fight.T - 0.6) * 1.5, 0.3, 1.4) });
        }
      } else {
        sound.stopLoop('reel');
        sound.stopLoop('strain');
      }

      if (sess.state === 'over') {
            const summary = endDay(state);
            setScreen('ledger');
            bus.emit('day:ended', { summary });
          }
        }
        return;
      }

      // Track lean for Wren's pose
      if (sess.state === 'fighting') {
        if (frame.held.has('aimLeft')) currentLean = -1;
        else if (frame.held.has('aimRight')) currentLean = 1;
        else if (state.save.settings?.mouseLean && frame.pointer?.inStage) {
          currentLean = frame.pointer.x < 320 ? -1 : frame.pointer.x > 640 ? 1 : 0;
        } else {
          currentLean = 0;
        }
      } else {
        currentLean = 0;
      }

      // Advance game clock
      if (state.clockRunning && !sess.dayOver) {
        const prevPeriod = periodAt(state.save.minute);
        const nextMin = advanceClock(state.save.minute, dt, state.flags.timescale);
        state.save.minute = Math.min(1560, nextMin);
        const newPeriod = periodAt(state.save.minute);
        if (newPeriod !== prevPeriod) {
          refreshSessionOdds(sess, state.save);
          bus.emit('clock:period', { period: newPeriod });
        }
        if (state.save.minute >= 1560) {
          applySessionEvent(sess, 'day-over');
        }
      }

      // Step fishing session
      const evs = stepFishingSession(sess, frame, dt, { save: state.save, live: state.live });
      for (const e of evs) handleSessionEvent(e);

      // Storm thunder audio sync
      const wId = state.save.waterId || 'willow';
      if (wId === 'willow' && state.save.weatherToday?.[wId] === 'storm') {
        const periodIdx = Math.floor(state.animTime / 9.6);
        const localT = state.animTime - periodIdx * 9.6;
        if (periodIdx !== lastStormPeriodIdx && localT < 0.15) {
          lastStormPeriodIdx = periodIdx;
          sound.playSfx('thunder', { gain: state.save.settings?.reduceMotion ? 0.5 : 1 });
        }
      }

      // Fight loop sounds (reel clicks, line strain, drag slip)
      if (sess.state === 'fighting' && sess.fight && !state.overlay) {
        if (sess.fight.reeling) {
          sound.startLoop('reel', { reelId: state.save.equipped.reel });
        } else {
          sound.stopLoop('reel');
        }
        sound.updateLoop('strain', { tension: sess.fight.T });
        const rd = fightReadout(sess.fight);
        if (rd.dragSlipping && state.animTime - lastDragSlipAt >= 0.16) {
          lastDragSlipAt = state.animTime;
          sound.playSfx('drag-slip', { gain: clamp((sess.fight.T - 0.6) * 1.5, 0.3, 1.4) });
        }
      } else {
        sound.stopLoop('reel');
        sound.stopLoop('strain');
      }

      if (sess.state === 'over') {
        const summary = endDay(state);
        setScreen('ledger');
        bus.emit('day:ended', { summary });
        return;
      }

      // 30-second autosave counted in steps
      state.lastAutosaveSec += dt;
      if (state.lastAutosaveSec >= 30) {
        state.lastAutosaveSec = 0;
        persist(state);
      }
    }
  }

  const loop = createGameLoop({
    manualStep: stepMode || Boolean(photoName),
    onStep: stepSimulation,
    onRender: () => renderFrame({ grain: !photoName }),
  });

  if (debugEnabled) {
    window.wrenwaterDebug = {
      getState() {
        const sess = state.session;
        return {
          screen: state.screen,
          overlay: state.overlay,
          mapMode: state.mapMode,
          sessionState: sess?.state || null,
          clock: formatClock(state.save.minute),
          minute: state.save.minute,
          waterId: state.save.waterId,
          day: state.save.day,
          purse: state.save.purse,
          dayClosed: Boolean(state.save.dayClosed),
          catches: state.save.ledger?.catches?.length || 0,
          todayCoin: (state.save.ledger?.catches || []).reduce((a, b) => a + b.coin, 0),
          casts: state.save.ledger?.casts || 0,
          tension: sess?.fight?.T ?? 0,
          stamina: sess?.fight?.S ?? 1,
          mood: sess?.fight?.mood ?? null,
          readout: sess?.fight ? fightReadout(sess.fight) : null,
          bitePhase: sess?.bite?.phase ?? null,
          biteTakeActive: Boolean(sess?.bite?.phase === 'hand' && sess.bite.t >= sess.bite.takeStart && sess.bite.t <= sess.bite.windowEnd),
          lastBiteEvent: sess?.trace?.length ? sess.trace[sess.trace.length - 1].event : null,
          aimM: sess?.aimM ?? 15,
          depthM: sess?.depthM ?? 1,
          animTime: state.animTime,
          owned: [...state.save.owned],
          equipped: { ...state.save.equipped },
          unlockedWaters: [...state.save.unlockedWaters],
        };
      },
      advance(n = 1) {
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
      persist() {
        const prevFresh = state.flags.fresh;
        state.flags.fresh = false;
        const r = persist(state);
        state.flags.fresh = prevFresh;
        return r;
      },
    };
  }

  // Handle photo scenes or URL direct-start
  if (photoName) {
    const photoState = buildPhotoState(photoName);
    if (photoState) {
      hideHeadlinePhoto = Boolean(photoState.hideHeadline);
      if (photoState.selectedShopTab || photoState.selectedShopItem) {
        tackleShop.setSelection(photoState.selectedShopTab, photoState.selectedShopItem);
      }
      stagePhotoScene(state, photoState, {
        stepAmbient(dt) {
          const activeW = waterById(state.save.waterId);
          ensureSchool(activeW.id, state.save.minute, state.save.aurora);
          stepFishSchool(school, activeW, dt, schoolRng);
        },
        renderFrame(opts) {
          setScreen(state.screen);
          renderFrame({ grain: false, hideHeadline: opts?.hideHeadline });
        },
      });
    } else {
      setScreen('title');
      renderFrame({ grain: false });
      document.documentElement.dataset.photoReady = 'yes';
    }
    return;
  }

  if (demoUrl) {
    startDemoSession();
  } else if (freshFlag && params.get('water')) {
    const wId = params.get('water') || 'willow';
    if (params.get('minute')) setClock(state, Number(params.get('minute')));
    if (params.get('weather')) setWeather(state, wId, params.get('weather'));
    startFishing(state, wId);
    setScreen('fishing');
  } else {
    setScreen('title');
  }

  renderFrame({ grain: true });
  loop.start();
}

boot();
