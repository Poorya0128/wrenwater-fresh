// Owns #day-ledger-screen: two-page Day Ledger spread (§4.11).

import { formatClock, periodAt } from '../core/game-clock.js';
import { formatInt } from '../core/math-kit.js';
import { waterById, playableWaters } from '../data/waters.js';
import { speciesById, speciesForWater } from '../data/species-roster.js';
import { TACKLE_CATALOG, itemById } from '../data/tackle-catalog.js';
import { weatherById } from '../data/weather-kinds.js';
import { handById } from '../data/bite-hands.js';
import { almanacCounts } from '../economy/almanac-progress.js';
import { getFishPortraitUrl } from '../fish/fish-portraits.js';
import { iconSvg, squiggleSvg } from './icon-set.js';
import { buildContentStripHtml } from './bottom-bar.js';

function formatWt(w) {
  return w < 1 ? `${w.toFixed(2)} lb` : `${w.toFixed(1)} lb`;
}

function buildAffordabilityText(save, purseAfter) {
  const frostPlayable = Boolean(waterById('frostlight')?.playable);
  const pool = TACKLE_CATALOG.filter((i) => !save.owned.includes(i.id) && (i.kind !== 'pass' || frostPlayable));
  if (pool.length === 0) return `ALL ${frostPlayable ? 31 : 30} TACKLE OWNED!`;

  const affordable = pool.filter((i) => i.price <= purseAfter);
  if (affordable.length === 0) {
    const cheapest = [...pool].sort((a, b) => a.price - b.price)[0];
    return `NEXT UPGRADE: ${cheapest.name.toUpperCase()} (NEED ${formatInt(cheapest.price - purseAfter)} MORE)`;
  }

  affordable.sort((a, b) => {
    const rank = (it) => (it.kind === 'pass' ? 3 : it.kind === 'rod' ? 2 : 1);
    const rDiff = rank(b) - rank(a);
    return rDiff !== 0 ? rDiff : b.price - a.price;
  });

  const shown = affordable.slice(0, 2).map((i) => `${i.name.toUpperCase()} (${formatInt(i.price)})`);
  const rest = affordable.length - shown.length;
  const tail = rest > 0 ? ` · +${rest} MORE` : '';
  return `IN REACH AT THE BENT HOOK: ${shown.join(' · ')}${tail}`;
}

function pickForecastTip(waterId, weatherId) {
  const spList = speciesForWater(waterId);
  const matching = spList.find((s) => s.weather.includes(weatherId) && s.rarity !== 'legendary') || spList[0];
  if (!matching) return 'Quiet waters ahead.';
  const shortName = matching.name.split(' ').pop();
  const wName = weatherById(weatherId)?.name?.toLowerCase() || weatherId;
  return `${shortName} bite well in ${wName} weather.`;
}

/**
 * Creates the #day-ledger-screen owner controller.
 */
export function createDayLedgerView({ el, onVisitShop, onSleep, onOpenAlmanac }) {
  function render({ save }) {
    if (!el || !save || !save.ledger) return;
    const ledger = save.ledger;
    const summary = ledger.summary || {
      fishSold: 0,
      newSpecies: 0,
      newSpeciesBonus: 0,
      orderBonus: 0,
      bestCatchBonus: 0,
      dayTotal: 0,
      purseBefore: save.purse,
      purseAfter: save.purse,
      ordersFilled: [],
      bestCatchId: null,
      counts: { casts: ledger.casts || 0, catches: 0, clean: 0, perfect: 0, snaps: ledger.snaps || 0 },
    };

    const catches = ledger.catches || [];
    const lastWaterId = ledger.waters?.[ledger.waters.length - 1] || save.waterId || 'willow';
    const water = waterById(lastWaterId) || waterById('willow');
    const weatherId = save.weatherToday?.[water.id] || 'clear';
    const weatherName = weatherById(weatherId)?.name || 'Clear';
    const endClock = formatClock(save.minute);

    // Table rows (up to 9)
    let rowsHtml = '';
    if (catches.length === 0) {
      rowsHtml = `<div class="ledger-empty-rows">A quiet day on the water — no fish landed today.</div>`;
    } else {
      const visible = catches.slice(0, 9);
      rowsHtml = visible.map((c, idx) => {
        const sp = speciesById(c.speciesId);
        const z = waterById(c.waterId)?.zones?.find((zn) => zn.id === c.zoneId);
        const zShort = z?.short || c.zoneId;
        const hShort = handById(c.handId)?.shortName || c.handId;
        const portUrl = getFishPortraitUrl(c.speciesId, 48, 24);
        const badges = [
          c.clean ? '<span class="ledger-mini-icon is-teal" title="Clean hook-set">✓</span>' : '',
          c.perfect ? '<span class="ledger-mini-icon is-gold" title="Perfect fight">★</span>' : '',
        ].join('');
        const newStamp = c.isNew ? '<span class="ledger-new-pill">NEW</span>' : '';
        return `
          <div class="ledger-row ${idx % 2 === 1 ? 'is-alt' : ''}">
            <span class="lr-time">${formatClock(c.minute)}</span>
            <img class="lr-port" src="${portUrl}" width="44" height="22" alt="${sp?.name || c.speciesId}">
            <span class="lr-name"><span class="lr-name-txt">${sp?.name || c.speciesId}</span>${badges}${newStamp}</span>
            <span class="lr-zone">${zShort} / ${hShort}</span>
            <span class="lr-wt">${formatWt(c.weightLb)}</span>
            <span class="size-badge size-${c.sizeClass}">${c.sizeClass}</span>
            <span class="lr-coin">${formatInt(c.coin)}</span>
          </div>
        `;
      }).join('');
      if (catches.length > 9) {
        rowsHtml += `<div class="ledger-more-rows">+ ${catches.length - 9} more fish</div>`;
      }
    }

    // Bottom left cards: Ottilie's Orders + Stamps & Hours
    const orders = save.orders || [];
    const ordersHtml = orders.map((o) => {
      const sp = speciesById(o.speciesId);
      const filled = Boolean(o.filledBy);
      return `
        <div class="lcard-order-row ${filled ? 'is-filled' : ''}">
          <span class="lcard-mark">${filled ? '✓' : '○'}</span>
          <span class="lcard-ord-name">${sp?.name || o.speciesId} ≥ ${o.minWeightLb} lb</span>
          <span class="lcard-ord-pay">${filled ? `+${formatInt(o.reward)}` : formatInt(o.reward)}</span>
        </div>
      `;
    }).join('');

    const stampCounts = { FIRST: 0, TROPHY: 0, HOUR: 0 };
    const periodCounts = { dawn: 0, day: 0, dusk: 0, night: 0 };
    for (const c of catches) {
      for (const st of c.newStamps || []) {
        if (stampCounts[st] !== undefined) stampCounts[st] += 1;
      }
      const p = periodAt(c.minute);
      if (periodCounts[p] !== undefined) periodCounts[p] += 1;
    }
    const totalNewStamps = stampCounts.FIRST + stampCounts.TROPHY + stampCounts.HOUR;
    const stampParts = [];
    if (stampCounts.FIRST) stampParts.push(`${stampCounts.FIRST} FIRST`);
    if (stampCounts.TROPHY) stampParts.push(`${stampCounts.TROPHY} TROPHY`);
    if (stampCounts.HOUR) stampParts.push(`${stampCounts.HOUR} HOUR`);
    const stampText = totalNewStamps > 0
      ? `${totalNewStamps} STAMPS EARNED · ${stampParts.join(' · ')}`
      : '0 NEW STAMPS TODAY';

    // Best catch card
    const best = summary.bestCatchId ? catches.find((c) => c.id === summary.bestCatchId) : null;
    const bestSp = best ? speciesById(best.speciesId) : null;
    let bestCardHtml = '';
    if (best && bestSp) {
      const bestZone = waterById(best.waterId)?.zones?.find((z) => z.id === best.zoneId)?.name || best.zoneId;
      const bonusNote = best.clean && best.perfect
        ? ' · CLEAN & PERFECT'
        : best.clean
          ? ' · CLEAN'
          : best.perfect
            ? ' · PERFECT'
            : '';
      const recPart = best.prevBestLb !== null && best.weightLb > best.prevBestLb
        ? `RECORD (PREV ${formatWt(best.prevBestLb)})`
        : best.prevBestLb === null
          ? 'NEW RECORD'
          : `BEST ${formatWt(best.prevBestLb)}`;
      const likesPart = bestSp.bestLures
        .map((id) => (itemById(id)?.shortName || id).toUpperCase())
        .slice(0, 2)
        .join(', ');
      bestCardHtml = `
        <div class="ledger-best-card paper-panel">
          <div class="tape-strip is-left"></div>
          <div class="tape-strip is-right"></div>
          <div class="lbest-title">DAY'S BEST CATCH</div>
          <img class="lbest-port" src="${getFishPortraitUrl(best.speciesId, 160, 56)}" width="160" height="56" alt="${bestSp.name}">
          <div class="lbest-name">${bestSp.name}</div>
          <div class="lbest-meta"><span>${formatWt(best.weightLb)}</span><span class="size-badge size-${best.sizeClass}">${best.sizeClass}</span></div>
          <div class="lbest-cap">${bestZone.toUpperCase()} · +${formatInt(best.coin)} COIN${bonusNote}</div>
          <div class="lbest-rec">${recPart} · LIKES: ${likesPart}</div>
        </div>
      `;
    } else {
      bestCardHtml = `
        <div class="ledger-best-card paper-panel is-empty">
          <div class="tape-strip is-left"></div>
          <div class="tape-strip is-right"></div>
          <div class="lbest-title">DAY'S BEST CATCH</div>
          <div class="lbest-empty">No catches recorded today</div>
        </div>
      `;
    }

    // Almanac card + 12/24 mini-silhouette grid
    const playable = playableWaters();
    const frostPlayable = playable.some((w) => w.id === 'frostlight');
    const playableIds = playable.flatMap((w) => speciesForWater(w.id).map((s) => s.id));
    const alm = almanacCounts(save.almanac, playableIds);
    const makeMiniRow = (wId, locked = false) =>
      speciesForWater(wId).map((sp) => {
        const caught = Boolean(save.almanac?.[sp.id]);
        if (caught) {
          return `<img class="lalm-glyph" src="${getFishPortraitUrl(sp.id, 18, 14)}" width="18" height="14" title="${sp.name}" alt="${sp.name}">`;
        }
        return `<span class="lalm-pip" title="${locked ? 'Locked' : 'Uncaught'}">?</span>`;
      }).join('');

    const willowTomorrow = save.forecast?.willow || 'clear';
    const frostTomorrow = save.forecast?.frostlight || 'snow';
    const frostUnlocked = save.unlockedWaters.includes('frostlight');

    const filledNames = orders
      .filter((o) => o.filledBy)
      .map((o) => `${speciesById(o.speciesId)?.name || o.speciesId} ≥ ${o.minWeightLb} lb`)
      .join(', ');
    const orderRowLabel = filledNames ? `Ottilie's order: ${filledNames}` : 'Ottilie\'s orders';
    const bestRowLabel = bestSp ? `Day's best catch: ${bestSp.name}` : 'Day\'s best catch (10%)';

    const casts = summary.counts?.casts ?? ledger.casts ?? 0;
    const cleanCnt = summary.counts?.clean ?? 0;
    const perfCnt = summary.counts?.perfect ?? 0;
    const snapCnt = summary.counts?.snaps ?? ledger.snaps ?? 0;

    el.innerHTML = `
      <div class="book-spread paper-panel ledger-book">
        <div class="book-gutter"></div>
        <div class="book-ribbon"></div>

        <section class="ledger-page ledger-left">
          <div class="ledger-head">
            <div>
              <h1 class="ledger-title">Day ${save.day} · The Ledger</h1>
              <div class="ledger-sub">${water.name.toUpperCase()} · 05:00 → ${endClock} · ${weatherName.toUpperCase()}</div>
            </div>
            <div class="ledger-squiggle">${squiggleSvg(120)}</div>
          </div>

          <div class="ledger-cols">
            <span>TIME</span><span></span><span>FISH</span><span>ZONE / HAND</span><span>WEIGHT</span><span>SIZE</span><span style="text-align:right;">COIN</span>
          </div>
          <div class="ledger-rows">${rowsHtml}</div>

          <div class="ledger-stats-line">
            ${casts} CASTS · ${catches.length} FISH · ${cleanCnt} CLEAN HOOK-SETS · ${perfCnt} PERFECT FIGHTS · ${snapCnt} LINE SNAPPED
          </div>

          <div class="ledger-bottom-cards">
            <div class="ledger-subcard">
              <div class="lcard-title">OTTILIE'S ORDERS</div>
              ${ordersHtml}
            </div>
            <div class="ledger-subcard">
              <div class="lcard-title">STAMPS & HOURS</div>
              <div class="lcard-stamps-line">${stampText}</div>
              <div class="lcard-hour-bar">
                <span class="lhb-dawn"></span><span class="lhb-day"></span><span class="lhb-dusk"></span><span class="lhb-night"></span>
              </div>
              <div class="lcard-hours-line">DAWN ${periodCounts.dawn} · DAY ${periodCounts.day} · DUSK ${periodCounts.dusk} · NIGHT ${periodCounts.night}</div>
            </div>
          </div>
        </section>

        <section class="ledger-page ledger-right">
          <div class="ledger-worth-head">What the Day Was Worth</div>
          <div class="ledger-big-total">
            <span class="ledger-big-num">+${formatInt(summary.dayTotal)}</span>
            <span class="ledger-big-unit">coin</span>
          </div>

          <div class="ledger-breakdown">
            <div class="lb-line"><span>Fish sold</span><span class="lb-dots"></span><span class="lb-val">+${formatInt(summary.fishSold)}</span></div>
            <div class="lb-line"><span>New in the almanac × ${summary.newSpecies}</span><span class="lb-dots"></span><span class="lb-val">+${formatInt(summary.newSpeciesBonus)}</span></div>
            <div class="lb-line"><span>${orderRowLabel}</span><span class="lb-dots"></span><span class="lb-val">+${formatInt(summary.orderBonus)}</span></div>
            <div class="lb-line"><span>${bestRowLabel}</span><span class="lb-dots"></span><span class="lb-val">+${formatInt(summary.bestCatchBonus)}</span></div>
            <div class="lb-line is-total"><span>Day total</span><span class="lb-dots"></span><span class="lb-val">+${formatInt(summary.dayTotal)} coin</span></div>
          </div>

          <div class="ledger-purse-line">Purse: ${formatInt(summary.purseBefore)} → ${formatInt(summary.purseAfter)} coin</div>

          <div class="ledger-mid-grid">
            ${bestCardHtml}
            <div class="ledger-right-col">
              <button type="button" class="ledger-almanac-card" data-action="almanac" aria-label="Open almanac (J)">
                <div class="lalm-head">
                  <span>ALMANAC · ${alm.fish}/${alm.fishTotal} FISH</span>
                  <span class="lalm-stamps">${alm.stamps}/${alm.stampsTotal} STAMPS</span>
                </div>
                <div class="lalm-grid-row">${makeMiniRow('willow')}</div>
                ${frostPlayable ? `<div class="lalm-grid-row ${frostUnlocked ? '' : 'is-locked'}">${makeMiniRow('frostlight', !frostUnlocked)}</div>` : ''}
              </button>

              <div class="ledger-forecast-card">
                <div class="lfc-title">TOMORROW IN THE VALLEY</div>
                <div class="lfc-row">
                  <span class="lfc-swatch is-willow"></span>
                  <span class="lfc-ico">${iconSvg(willowTomorrow)}</span>
                  <span class="lfc-lbl">WILLOW · ${(weatherById(willowTomorrow)?.name || willowTomorrow).toUpperCase()}</span>
                  <span class="lfc-state is-open">OPEN</span>
                </div>
                <div class="lfc-tip">${pickForecastTip('willow', willowTomorrow)}</div>
                ${frostPlayable ? `
                  <div class="lfc-row">
                    <span class="lfc-swatch is-frost"></span>
                    <span class="lfc-ico">${iconSvg(frostTomorrow)}</span>
                    <span class="lfc-lbl">FROSTLIGHT · ${(weatherById(frostTomorrow)?.name || frostTomorrow).toUpperCase()}</span>
                    <span class="lfc-state ${frostUnlocked ? 'is-open' : 'is-pass'}">${frostUnlocked ? 'OPEN' : 'PASS 1,200'}</span>
                  </div>
                ` : `<div class="lfc-foot">MAP [M] · TRAVEL OPEN ON THE VALLEY MAP</div>`}
              </div>
            </div>
          </div>

          <div class="ledger-reach-ribbon">${buildAffordabilityText(save, summary.purseAfter)}</div>

          <div class="ledger-actions">
            <button type="button" class="btn btn-primary cta" data-action="shop">VISIT THE BENT HOOK</button>
            <button type="button" class="btn btn-secondary" data-action="sleep">SLEEP → DAY ${save.day + 1}</button>
            <button type="button" class="btn btn-ghost-paper" data-action="almanac">ALMANAC</button>
          </div>
          <div class="ledger-key-foot">[S] SHOP · [ENTER] SLEEP · [J] ALMANAC</div>
        </section>
      </div>
      <div class="ledger-bottom-strip">
        <div id="ledger-content-strip">${buildContentStripHtml()}</div>
      </div>
    `;

    el.querySelectorAll('[data-action="shop"]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onVisitShop?.();
      }),
    );
    el.querySelectorAll('[data-action="sleep"]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onSleep?.();
      }),
    );
    el.querySelectorAll('[data-action="almanac"]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.currentTarget.blur();
        onOpenAlmanac?.();
      }),
    );
  }

  return { render };
}
