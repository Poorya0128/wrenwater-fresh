// Owns #journal-sidebar: Section A ("The Water Now" / "On the Line"), Section B ("The Float's Hand"), Section C ("Today's Creel") (§4.4).

import { periodAt } from '../core/game-clock.js';
import { clamp } from '../core/math-kit.js';
import { waterById } from '../data/waters.js';
import { speciesById, speciesForWater } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { handById } from '../data/bite-hands.js';
import { topOdds } from '../fishing/spawn-odds.js';
import { getFishPortraitUrl } from '../fish/fish-portraits.js';
import { drawTensionDial } from './tension-dial.js';
import { drawFloatTrace } from './float-trace.js';
import { createCreelLog } from './creel-log.js';

function formatBest(w) {
  return w < 1 ? `${w.toFixed(2)} lb` : `${w.toFixed(1)} lb`;
}

/**
 * Creates the #journal-sidebar owner controller.
 */
export function createJournalSidebar({
  sidebarEl,
  waterNowEl,
  onTheLineEl,
  floatHandEl,
  creelEl,
}) {
  const creelLog = createCreelLog(creelEl);
  let lastWaterNowKey = '';
  let lastFloatSummaryKey = '';

  function ensureStructure() {
    if (!sidebarEl) return;
    if (!sidebarEl.classList.contains('paper-panel')) {
      sidebarEl.classList.add('paper-panel');
    }
    if (sidebarEl.querySelectorAll('.journal-rule').length === 0) {
      const r1 = document.createElement('div');
      r1.className = 'journal-rule';
      const r2 = document.createElement('div');
      r2.className = 'journal-rule';
      floatHandEl.before(r1);
      creelEl.before(r2);
    }
  }

  function renderWaterNow({ save, view }) {
    if (!waterNowEl) return;
    const water = waterById(view.waterId) || waterById('willow');
    const rod = itemById(save.equipped.rod);
    const lure = itemById(save.equipped.lure);
    const period = periodAt(save.minute);
    const weatherId = save.weatherToday?.[water.id] || 'clear';
    const weatherName = weatherById(weatherId)?.name || 'Clear';
    const oddsResult = view.odds;
    const isBiting = view.state === 'biting';

    const legendEntry = oddsResult?.entries?.find((e) => e.isLegendary);
    const legendWeight = legendEntry?.weight || 0;
    const legendBittenToday = (save.legendBitten || []).includes(water.id);
    const legendSpecies = speciesForWater(water.id).find((s) => s.rarity === 'legendary');
    const legendKnown = legendSpecies ? Boolean(save.almanac?.[legendSpecies.id]) : false;

    const topNonLegend = topOdds(oddsResult, 4).filter((e) => {
      const sp = speciesById(e.speciesId);
      return sp && sp.rarity !== 'legendary';
    });
    const maxShown = legendWeight > 0 || legendBittenToday ? 3 : 4;
    const shownRows = topNonLegend.slice(0, maxShown);

    const waterSpecies = speciesForWater(water.id);
    const foundCount = waterSpecies.filter((s) => Boolean(save.almanac?.[s.id])).length;
    const outOfReach = view.zone && view.zone.startM > rod.reachM;

    const key = [
      water.id,
      view.zone?.id,
      view.depthM.toFixed(1),
      period,
      weatherId,
      lure.id,
      rod.id,
      isBiting,
      foundCount,
      legendWeight > 0,
      legendBittenToday,
      legendKnown,
      shownRows.map((r) => `${r.speciesId}:${r.pct}`).join(','),
      Math.round((oddsResult?.quiet || 1) * 100),
    ].join('|');
    if (key === lastWaterNowKey) return;
    lastWaterNowKey = key;

    const title = isBiting ? 'Something is interested…' : 'The Water Now';
    const subline = `${(view.zone?.name || 'LAKE').toUpperCase()} · ${view.depthM.toFixed(1)} m · ${period.toUpperCase()} · ${weatherName.toUpperCase()} · ${lure.name.toUpperCase()}`;

    let rowsHtml = '';
    if (!oddsResult || oddsResult.total <= 0) {
      rowsHtml = `<div class="odds-empty">Nothing bites here now — try another zone, depth, hour or bait.</div>`;
    } else {
      rowsHtml = shownRows.map((entry) => {
        const sp = speciesById(entry.speciesId);
        const known = Boolean(save.almanac?.[entry.speciesId]);
        const thumbUrl = getFishPortraitUrl(entry.speciesId, 44, 22, { unknown: !known });
        const handHint = handById(sp.handId)?.hintLabel || 'a biter';
        const displayName = known ? sp.name : `Unknown fish · ${handHint}`;
        const barW = clamp(entry.pct, 2, 100);
        return `
          <div class="odds-row">
            <img class="odds-thumb" src="${thumbUrl}" width="44" height="22" alt="${displayName}">
            <div class="odds-name">${displayName}</div>
            <div class="odds-bar"><div class="odds-bar-fill" style="width:${barW}%;"></div></div>
            <div class="odds-pct">${entry.pct}%</div>
          </div>
        `;
      }).join('');
    }

    let bannerHtml = '';
    if (legendWeight > 0) {
      bannerHtml = `<div class="legend-banner">★ A LEGEND STIRS HERE</div>`;
    } else if (legendBittenToday && legendSpecies) {
      const legendText = legendKnown
        ? `★ LEGEND LANDED TODAY · ${legendSpecies.name.toUpperCase()}`
        : '★ A LEGEND STIRRED TODAY';
      bannerHtml = `<div class="legend-banner">${legendText}</div>`;
    }

    const quietPct = Math.round((oddsResult?.quiet ?? 1) * 100);
    const quietHtml = outOfReach
      ? `<div class="quiet-note is-danger">OUT OF REACH — ${view.zone.name} starts at ${view.zone.startM} m; ${rod.name} casts ${rod.reachM} m</div>`
      : `<div class="quiet-note">quiet water ${quietPct}% · zone, depth, hour, weather and lure change the odds</div>`;

    const pipsHtml = waterSpecies.map((sp) => {
      const caught = Boolean(save.almanac?.[sp.id]);
      if (caught) {
        const miniUrl = getFishPortraitUrl(sp.id, 18, 12);
        return `<img class="mini-fish-img" src="${miniUrl}" width="18" height="12" title="${sp.name}" alt="${sp.name}">`;
      }
      return `<span class="mini-fish-pip" title="Unknown fish">?</span>`;
    }).join('');

    waterNowEl.innerHTML = `
      <div class="j-head">
        <div class="j-title">${title}</div>
        <div class="j-meta">${isBiting ? 'BITE' : 'LIVE ODDS'}</div>
      </div>
      <div class="j-subline">${subline}</div>
      <div class="odds-list">${rowsHtml}</div>
      ${bannerHtml}
      ${quietHtml}
      <div class="water-strip">
        <span class="water-strip-label">${water.name.split(' ')[0].toUpperCase()} ${foundCount}/${waterSpecies.length}</span>
        <div class="water-strip-dots">${pipsHtml}</div>
      </div>
    `;
  }

  function renderOnTheLine({ save, view, animTime, reduceMotion }) {
    if (!onTheLineEl || !view.fight || !view.readout) return;
    const f = view.fight;
    const rd = view.readout;
    const sp = speciesById(f.speciesId);
    const known = Boolean(f.known);

    let dialCanvas = onTheLineEl.querySelector('#tension-dial');
    if (!dialCanvas) {
      dialCanvas = document.createElement('canvas');
      dialCanvas.id = 'tension-dial';
      dialCanvas.width = 288;
      dialCanvas.height = 116;
      dialCanvas.setAttribute('aria-label', 'Line tension gauge');
    }

    if (!onTheLineEl.querySelector('.fight-shell')) {
      onTheLineEl.innerHTML = `
        <div class="j-head fight-shell">
          <div class="j-title">On the Line</div>
          <div class="j-meta fight-dist" style="color:var(--quill);"></div>
        </div>
        <div class="dial-slot"></div>
        <div class="fight-fish-row"></div>
        <div class="mood-rail"></div>
        <div class="fight-advice"></div>
        <div class="stamina-snag-row"></div>
        <div class="fight-status-row"></div>
      `;
      onTheLineEl.querySelector('.dial-slot').appendChild(dialCanvas);
    }

    drawTensionDial(dialCanvas, rd, {
      lineLb: f.lineLb,
      overload: f.overload,
      T: f.T,
      animTime,
      reduceMotion,
    });

    onTheLineEl.querySelector('.fight-dist').textContent = `${rd.distanceM.toFixed(1)} m OUT`;

    const thumbUrl = getFishPortraitUrl(f.speciesId, 40, 20, { unknown: !known });
    const fName = known ? sp.name : 'Unknown fish';
    const estWeight = known ? formatBest(f.weightLb) : `≈ ${Math.max(1, Math.round(f.weightLb))} lb`;
    const bestEntry = known ? save.almanac?.[f.speciesId] : null;
    const bestLabel = bestEntry ? `best ${formatBest(bestEntry.bestWeightLb)}` : '';
    onTheLineEl.querySelector('.fight-fish-row').innerHTML = `
      <img class="fight-fish-thumb" src="${thumbUrl}" width="40" height="20" alt="${fName}">
      <span class="fight-fish-name">${fName}</span>
      <span class="fight-fish-wt">${estWeight}</span>
      ${bestLabel ? `<span class="fight-fish-best">${bestLabel}</span>` : ''}
    `;

    const isRunActive = rd.mood === 'run' || rd.tellDir !== null;
    const runDir = rd.tellDir ?? rd.runDir;
    const runLabel = runDir < 0 ? 'RUN ←' : 'RUN →';
    const tellBlink = rd.tellDir !== null && !reduceMotion && Math.floor(animTime * 8) % 2 === 0;
    const moods = [
      { id: 'run', label: runLabel, active: isRunActive, cls: 'is-run' },
      { id: 'shake', label: 'SHAKE', active: !isRunActive && rd.mood === 'shake', cls: 'is-shake' },
      { id: 'roll', label: 'ROLL', active: !isRunActive && rd.mood === 'roll', cls: 'is-roll' },
      { id: 'rest', label: 'REST', active: !isRunActive && rd.mood === 'rest', cls: 'is-rest' },
    ];
    onTheLineEl.querySelector('.mood-rail').innerHTML = moods
      .map((m) => `<span class="mood-pill ${m.active ? `${m.cls} ${tellBlink ? 'is-tell-blink' : ''}` : ''}">${m.label}</span>`)
      .join('');

    onTheLineEl.querySelector('.fight-advice').textContent = view.fightAdvice;

    const stamColor = rd.staminaPct > 50 ? 'var(--reed-400)' : rd.staminaPct > 20 ? 'var(--amber-400)' : 'var(--berry-400)';
    onTheLineEl.querySelector('.stamina-snag-row').innerHTML = `
      <div class="mini-stat-box">
        <span class="mini-stat-lbl">STAMINA ${rd.staminaPct}%</span>
        <span class="mini-stat-track"><span class="mini-stat-fill" style="width:${rd.staminaPct}%; background:${stamColor};"></span></span>
      </div>
      <div class="mini-stat-box">
        <span class="mini-stat-lbl">SNAG ${rd.snagPct}%</span>
        <span class="mini-stat-track"><span class="mini-stat-fill" style="width:${rd.snagPct}%; background:var(--lure-400);"></span></span>
      </div>
    `;

    const statusEl = onTheLineEl.querySelector('.fight-status-row');
    if (rd.overloadOn) {
      statusEl.innerHTML = `<div class="fight-warn-pill is-overload">EASE OFF!</div>`;
    } else if (rd.slackWarn) {
      statusEl.innerHTML = `<div class="fight-warn-pill is-slack">KEEP IT TIGHT!</div>`;
    } else {
      const leftPill = rd.leanGood
        ? `<span class="fight-stat-pill is-teal">✓ LEAN −${rd.leanCutPct}% PULL</span>`
        : `<span class="fight-stat-pill is-teal">DRAG AT ${rd.dragPct}%</span>`;
      const rightPill = rd.perfectAlive
        ? `<span class="fight-stat-pill is-gold">PERFECT PACE +20%</span>`
        : '';
      statusEl.innerHTML = `${leftPill}${rightPill}`;
    }
  }

  function renderFloatHand({ view }) {
    if (!floatHandEl) return;
    let traceCanvas = floatHandEl.querySelector('#float-trace');
    if (!traceCanvas) {
      traceCanvas = document.createElement('canvas');
      traceCanvas.id = 'float-trace';
      traceCanvas.width = 288;
      traceCanvas.height = 56;
      traceCanvas.setAttribute('aria-label', 'Float movement trace over the last five seconds');
    }

    const revealedHand =
      view.state === 'fighting' || view.state === 'landing' || view.state === 'showcase'
        ? view.bite?.handId || (view.fight ? speciesById(view.fight.speciesId)?.handId : null) || view.caught?.handId
        : null;
    const handObj = revealedHand ? handById(revealedHand) : null;
    const handTag = handObj ? handObj.name.toUpperCase() : view.state === 'biting' ? 'READING…' : 'READY';

    let summary = 'Watch the float trace for taps, dips, lifts, or slides.';
    if (view.caught) {
      const hName = handById(view.caught.handId)?.name?.toUpperCase() || 'BITE';
      summary = `${hName.replace('THE ', '')} BITE · ${view.caught.clean ? 'CLEAN +10%' : 'LANDED'}`;
    } else if (view.traceWindow?.strikeResult === 'clean') {
      const rSec = (view.traceWindow.strikeT - view.traceWindow.takeStart).toFixed(2);
      summary = `${handTag.replace('THE ', '')} BITE · struck in ${rSec} s · CLEAN +10%`;
    } else if (view.traceWindow?.strikeResult === 'hooked') {
      const rSec = (view.traceWindow.strikeT - view.traceWindow.takeStart).toFixed(2);
      summary = `${handTag.replace('THE ', '')} BITE · struck in ${rSec} s · HOOKED`;
    } else if (view.traceWindow?.strikeResult === 'too-soon') {
      summary = 'STRUCK ON A TAP — TOO SOON';
    } else if (view.traceWindow?.strikeResult === 'missed') {
      summary = 'TAKE WINDOW CLOSED — MISSED';
    } else if (view.state === 'biting') {
      summary = view.bite?.phase === 'approach' ? 'A fish approaches the bait…' : 'Play the bite — strike on the take!';
    }

    const sumKey = `${handTag}|${summary}`;
    if (!floatHandEl.querySelector('.float-graph-box')) {
      floatHandEl.innerHTML = `
        <div class="j-head">
          <div class="j-title">The Float's Hand</div>
          <div class="j-meta float-hand-tag" style="color:var(--quill-soft);"></div>
        </div>
        <div class="float-graph-box"></div>
        <div class="float-summary"></div>
      `;
      floatHandEl.querySelector('.float-graph-box').appendChild(traceCanvas);
    }

    if (sumKey !== lastFloatSummaryKey) {
      lastFloatSummaryKey = sumKey;
      floatHandEl.querySelector('.float-hand-tag').textContent = handTag;
      floatHandEl.querySelector('.float-summary').textContent = summary;
    }

    drawFloatTrace(traceCanvas, {
      trace: view.trace,
      traceWindow: view.traceWindow,
      bite: view.bite,
      elapsed: view.fight?.elapsed || view.bite?.t || 0,
    });
  }

  function render({ save, view, animTime = 0, reduceMotion = false }) {
    ensureStructure();
    const isFighting = view.state === 'fighting';
    if (waterNowEl) waterNowEl.hidden = isFighting;
    if (onTheLineEl) onTheLineEl.hidden = !isFighting;

    if (isFighting) {
      renderOnTheLine({ save, view, animTime, reduceMotion });
    } else {
      renderWaterNow({ save, view });
    }
    renderFloatHand({ view });
    creelLog.render({ save });
  }

  return { render };
}
