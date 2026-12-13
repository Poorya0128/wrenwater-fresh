// Owns #journal-creel (Section C): orders progress, up to 5 rows or 4 + overflow pill, counters (§4.4).

import { formatInt } from '../core/math-kit.js';
import { speciesById } from '../data/species-roster.js';
import { getFishPortraitUrl } from '../fish/fish-portraits.js';
import { iconSvg } from './icon-set.js';

function formatWeight(w) {
  return w < 1 ? `${w.toFixed(2)} lb` : `${w.toFixed(1)} lb`;
}

/**
 * Creates the #journal-creel owner controller.
 */
export function createCreelLog(el) {
  let prevCount = 0;
  let prevTodayCoin = 0;
  let lastKey = '';

  function render({ save }) {
    if (!el || !save) return;
    const catches = save.ledger?.catches || [];
    const orders = save.orders || [];
    const filledOrders = orders.filter((o) => Boolean(o.filledBy));
    const orderRewardSum = filledOrders.reduce((s, o) => s + (o.reward || 0), 0);
    const todayCoin = catches.reduce((s, c) => s + (c.coin || 0), 0);

    const bouncedCount = catches.length > prevCount;
    const bouncedCoin = todayCoin > prevTodayCoin;
    prevCount = catches.length;
    prevTodayCoin = todayCoin;

    const key = [
      catches.length,
      todayCoin,
      filledOrders.length,
      orderRewardSum,
      catches[catches.length - 1]?.id || '',
    ].join('|');
    if (key === lastKey && !bouncedCount && !bouncedCoin) return;
    lastKey = key;

    const ordersLabel = filledOrders.length > 0
      ? `<div class="j-meta" style="color:var(--teal-600);">ORDERS ${filledOrders.length}/${orders.length || 2} · +${formatInt(orderRewardSum)}</div>`
      : `<div class="j-meta" style="color:var(--quill-soft);">ORDERS 0/${orders.length || 2}</div>`;

    let listHtml = '';
    if (catches.length === 0) {
      listHtml = `<div class="creel-empty">Nothing in the creel yet. Hold Space or the left mouse button to cast.</div>`;
    } else {
      const reversed = [...catches].reverse();
      const hasOverflow = reversed.length > 5;
      const shown = hasOverflow ? reversed.slice(0, 4) : reversed.slice(0, 5);
      listHtml = shown.map((rec) => {
        const sp = speciesById(rec.speciesId);
        const thumbUrl = getFishPortraitUrl(rec.speciesId, 44, 22);
        const orderIcon = rec.orderId ? `<span class="creel-order-check" title="Order filled">${iconSvg('check')}</span>` : '';
        return `
          <div class="creel-row">
            <img class="creel-row-thumb" src="${thumbUrl}" width="44" height="22" alt="${sp?.name || rec.speciesId}">
            <div class="creel-row-name">${sp?.name || rec.speciesId}</div>
            ${orderIcon}
            <div class="creel-row-wt">${formatWeight(rec.weightLb)}</div>
            <span class="size-badge size-${rec.sizeClass}">${rec.sizeClass}</span>
            <div class="creel-row-coin">${formatInt(rec.coin)}</div>
          </div>
        `;
      }).join('');
      if (hasOverflow) {
        listHtml += `<div class="creel-overflow-pill">+ ${catches.length - 4} more in the ledger</div>`;
      }
    }

    el.innerHTML = `
      <div class="j-head">
        <div class="j-title">Today's Creel</div>
        ${ordersLabel}
      </div>
      <div class="creel-list">${listHtml}</div>
      <div class="creel-totals">
        <div class="creel-counter ${bouncedCount ? 'is-bouncing' : ''}">
          <span class="type-label" style="color:var(--quill-soft);">CATCH</span>
          <span class="creel-counter-num">${catches.length}</span>
        </div>
        <div class="creel-counter ${bouncedCoin ? 'is-bouncing' : ''}">
          <span class="type-label" style="color:var(--quill-soft);">TODAY</span>
          <span class="creel-counter-num is-gold">${formatInt(todayCoin)} coin</span>
        </div>
      </div>
    `;
  }

  return { render };
}
