// Coordinates the live fishing frame HUD modules (#top-bar, #journal-sidebar, #bottom-bar, stage overlays).

import { iconSvg } from './icon-set.js';
import { createTopBar } from './hud-topbar.js';
import { createBottomBar } from './bottom-bar.js';
import { createJournalSidebar } from './journal-sidebar.js';
import { createHeadlineRibbon } from './headline-ribbon.js';
import { createPowerMeter } from './power-meter.js';
import { createCatchCard } from './catch-card.js';

/**
 * Creates the unified live fishing frame controller bound to #fishing-frame DOM slots.
 */
export function createFishingFrame({
  onOpenAlmanac,
  onOpenMap,
  onOpenMenu,
  onStepLure,
  onStepDepth,
  onCloseCatchCard,
}) {
  const topBar = createTopBar({
    el: document.getElementById('top-bar'),
    onOpenAlmanac,
    onOpenMap,
    onOpenMenu,
  });

  const journal = createJournalSidebar({
    sidebarEl: document.getElementById('journal-sidebar'),
    waterNowEl: document.getElementById('journal-water-now'),
    onTheLineEl: document.getElementById('journal-on-the-line'),
    floatHandEl: document.getElementById('journal-float-hand'),
    creelEl: document.getElementById('journal-creel'),
  });

  const bottomBar = createBottomBar({
    hintsEl: document.getElementById('control-hints'),
    chipsEl: document.getElementById('loadout-chips'),
    stripEl: document.getElementById('content-strip'),
    onStepLure,
    onStepDepth,
  });

  const headline = createHeadlineRibbon(document.getElementById('headline-ribbon'));
  const powerMeter = createPowerMeter(document.getElementById('power-meter'));
  const catchCard = createCatchCard({
    el: document.getElementById('catch-card'),
    onClose: onCloseCatchCard,
  });

  function render({ save, view, animTime = 0, reduceMotion = false, hideHeadline = false }) {
    if (!save || !view) return;
    const canTravel = view.state === 'ready';
    topBar.render({ save, view, canTravel });
    journal.render({ save, view, animTime, reduceMotion });
    bottomBar.render({ save, view });
    headline.render({ save, view, hideHeadline });
    powerMeter.render({ save, view });
    catchCard.render({ save, view, animTime });
  }

  return { render };
}

/**
 * Renders the placeholder fishing frame populated with longest real strings for Step 1.3 layout verification.
 */
export function renderFishingFramePreview() {
  const frameEl = document.getElementById('fishing-frame');
  const topBar = document.getElementById('top-bar');
  const waterNow = document.getElementById('journal-water-now');
  const floatHand = document.getElementById('journal-float-hand');
  const creelEl = document.getElementById('journal-creel');
  const hintsEl = document.getElementById('control-hints');
  const chipsEl = document.getElementById('loadout-chips');
  const stripEl = document.getElementById('content-strip');
  const headlineEl = document.getElementById('headline-ribbon');
  const powerEl = document.getElementById('power-meter');
  const catchEl = document.getElementById('catch-card');

  frameEl.hidden = false;
  document.getElementById('journal-on-the-line').hidden = true;
  waterNow.hidden = false;

  const sidebar = document.getElementById('journal-sidebar');
  if (!sidebar.classList.contains('paper-panel')) {
    sidebar.classList.add('paper-panel');
  }
  if (sidebar.querySelectorAll('.journal-rule').length === 0) {
    const r1 = document.createElement('div');
    r1.className = 'journal-rule';
    const r2 = document.createElement('div');
    r2.className = 'journal-rule';
    floatHand.before(r1);
    creelEl.before(r2);
  }

  topBar.innerHTML = `
    <div class="topbar-box topbar-wordmark"><div class="wordmark-mini">WRENWATER</div></div>
    <div class="topbar-div"></div>
    <div class="topbar-box topbar-water">
      <div class="topbar-line1">FROSTLIGHT SHELF</div>
      <div class="topbar-line2">BLACK DEEP · 10.2 m DEEP</div>
    </div>
    <div class="topbar-div"></div>
    <div class="topbar-box topbar-day">
      <div class="topbar-big">DAY 7</div>
      <div class="topbar-line2" style="color:var(--dusk-400);">DUSK · 18:40</div>
    </div>
    <div class="topbar-div"></div>
    <div class="topbar-box topbar-hours">
      <div class="hour-strip-labels"><span>DAWN</span><span>DAY</span><span>DUSK</span><span>NIGHT</span></div>
      <div class="hour-strip-bar">
        <div class="hs-dawn"></div><div class="hs-day"></div><div class="hs-dusk"></div><div class="hs-night"></div>
        <div class="hour-marker" style="left:68%;"></div>
      </div>
      <div class="hour-strip-foot"><span>BEST BITES</span><span>DUSK · NIGHT</span></div>
    </div>
    <div class="topbar-div"></div>
    <div class="topbar-box topbar-weather">
      <span class="topbar-icon">${iconSvg('snow')}</span>
      <div class="topbar-col">
        <div class="topbar-line1">SNOW <span class="aurora-pill">AURORA</span></div>
        <div class="topbar-line2">fish run × 0.85</div>
      </div>
    </div>
    <div class="topbar-div"></div>
    <div class="topbar-box topbar-purse">
      <span class="topbar-icon">${iconSvg('coin')}</span>
      <div class="topbar-col">
        <div class="topbar-big" style="color:var(--gold-400);">2,404</div>
        <div class="topbar-line2">COIN</div>
      </div>
    </div>
    <div class="topbar-div"></div>
    <button type="button" class="topbar-box topbar-almanac" aria-label="Open almanac">
      <span class="topbar-icon">${iconSvg('book')}</span>
      <div class="topbar-col">
        <div class="topbar-line1">16/24 FISH</div>
        <div class="topbar-line2" style="color:var(--gold-400);">29/72 STAMPS</div>
      </div>
    </button>
    <div class="topbar-div"></div>
    <button type="button" class="topbar-map-btn" aria-label="Travel map">
      ${iconSvg('compass')}<span>2/2</span><span class="map-key-tag">M</span>
    </button>
    <button type="button" class="icon-btn" aria-label="Pause menu">${iconSvg('menu')}</button>
  `;

  waterNow.innerHTML = `
    <div class="j-head">
      <div class="j-title">The Water Now</div>
      <div class="j-meta">LIVE ODDS</div>
    </div>
    <div class="j-subline">BLACK DEEP · 8.5 m · NIGHT · SNOW · GLOW JIG</div>
    <div class="odds-list">
      <div class="odds-row">
        <div class="odds-thumb"></div>
        <div class="odds-name">Whiskered Mudcat</div>
        <div class="odds-bar"><div class="odds-bar-fill" style="width:63%;"></div></div>
        <div class="odds-pct">63%</div>
      </div>
      <div class="odds-row">
        <div class="odds-thumb"></div>
        <div class="odds-name">Aurora Lanternjaw</div>
        <div class="odds-bar"><div class="odds-bar-fill" style="width:25%;"></div></div>
        <div class="odds-pct">25%</div>
      </div>
      <div class="odds-row">
        <div class="odds-thumb"></div>
        <div class="odds-name">Unknown fish · a slider</div>
        <div class="odds-bar"><div class="odds-bar-fill" style="width:9%;"></div></div>
        <div class="odds-pct">9%</div>
      </div>
    </div>
    <div class="legend-banner">★ A LEGEND STIRS HERE</div>
    <div class="quiet-note">quiet water 42% · zone, depth, hour, weather and lure</div>
    <div class="water-strip">
      <span class="water-strip-label">FROSTLIGHT 5/12</span>
      <div class="water-strip-dots">${'<span class="mini-fish-pip"></span>'.repeat(12)}</div>
    </div>
  `;

  let traceCanvas = document.getElementById('float-trace');
  floatHand.innerHTML = `
    <div class="j-head">
      <div class="j-title">The Float's Hand</div>
      <div class="j-meta" style="color:var(--quill-soft);">THE LIFT</div>
    </div>
    <div class="float-graph-box"></div>
    <div class="float-summary">LIFT BITE · struck in 0.24 s · CLEAN +10%</div>
  `;
  if (!traceCanvas) {
    traceCanvas = document.createElement('canvas');
    traceCanvas.id = 'float-trace';
    traceCanvas.width = 288;
    traceCanvas.height = 56;
  }
  floatHand.querySelector('.float-graph-box').appendChild(traceCanvas);

  creelEl.innerHTML = `
    <div class="j-head">
      <div class="j-title">Today's Creel</div>
      <div class="j-meta" style="color:var(--teal-600);">ORDERS 1/2 · +70</div>
    </div>
    <div class="creel-list">
      <div class="creel-row">
        <div class="creel-row-thumb"></div>
        <div class="creel-row-name">Whiskered Mudcat</div>
        <div class="creel-row-wt">5.4 lb</div>
        <span class="size-badge size-L">L</span>
        <div class="creel-row-coin">248</div>
      </div>
      <div class="creel-row">
        <div class="creel-row-thumb"></div>
        <div class="creel-row-name">Glacier Lake Trout</div>
        <div class="creel-row-wt">12.1 lb</div>
        <span class="size-badge size-TROPHY">TROPHY</span>
        <div class="creel-row-coin">412</div>
      </div>
      <div class="creel-row">
        <div class="creel-row-thumb"></div>
        <div class="creel-row-name">Aurora Lanternjaw</div>
        <div class="creel-row-wt">14.2 lb</div>
        <span class="size-badge size-LEGEND">LEGEND</span>
        <div class="creel-row-coin">2,499</div>
      </div>
      <div class="creel-row">
        <div class="creel-row-thumb"></div>
        <div class="creel-row-name">Dusk Bream</div>
        <div class="creel-row-wt">3.2 lb</div>
        <span class="size-badge size-M">M</span>
        <div class="creel-row-coin">78</div>
      </div>
      <div class="creel-overflow-pill">+ 2 more in the ledger</div>
    </div>
    <div class="creel-totals">
      <div class="creel-counter">
        <span class="type-label" style="color:var(--quill-soft);">CATCH</span>
        <span class="creel-counter-num">6</span>
      </div>
      <div class="creel-counter">
        <span class="type-label" style="color:var(--quill-soft);">TODAY</span>
        <span class="creel-counter-num is-gold">2,969 coin</span>
      </div>
    </div>
  `;

  hintsEl.innerHTML = `
    <span class="hint-item"><span class="keycap">${iconSvg('mouseLeft')} / SPACE</span><span>CAST</span></span>
    <span class="hint-item"><span class="keycap">A D</span><span>AIM</span></span>
    <span class="hint-item"><span class="keycap">T</span><span>HOUR</span></span>
    <span class="hint-item"><span class="keycap">E</span><span>END</span></span>
  `;

  chipsEl.innerHTML = `
    <div class="loadout-chip"><span class="chip-slot">ROD</span><span>HERON ·</span><span class="chip-val">35 m</span></div>
    <div class="loadout-chip"><span class="chip-slot">REEL</span><span>HUSH ·</span><span class="chip-val">94%</span></div>
    <div class="loadout-chip"><span class="chip-slot">LINE</span><span>BRAID ·</span><span class="chip-val">20 lb</span></div>
    <div class="loadout-chip">
      <button type="button" class="chip-step-btn" aria-label="Previous lure">◀</button>
      <span class="chip-val">GLOW JIG</span>
      <button type="button" class="chip-step-btn" aria-label="Next lure">▶</button>
      <span class="chip-slot">[Q]</span>
    </div>
    <div class="loadout-chip">
      <span class="chip-slot">DEPTH</span><span class="chip-val">8.5 m</span>
      <button type="button" class="chip-step-btn" aria-label="Shallower">▲</button>
      <button type="button" class="chip-step-btn" aria-label="Deeper">▼</button>
    </div>
    <div class="loadout-chip"><span class="chip-slot">FLOAT</span><span>LANTERN</span></div>
  `;

  stripEl.innerHTML = `
    <span class="strip-num">2</span> WATERS ·
    <span class="strip-num">6</span> ZONES ·
    <span class="strip-num">4</span> HOURS ·
    <span class="strip-num">6</span> WEATHERS ·
    <span class="strip-num">24</span> FISH ·
    <span class="strip-num">6</span> BITE HANDS ·
    <span class="strip-num">31</span> TACKLE ·
    <span class="strip-num">72</span> ALMANAC STAMPS
  `;

  headlineEl.hidden = false;
  headlineEl.innerHTML = `
    <div class="headline-main">SOMETHING IS INTERESTED…</div>
    <div class="headline-hint">Stillwater Baitrunner · hold Space and let go on the gold mark</div>
  `;

  powerEl.hidden = true;
  catchEl.hidden = true;
}
