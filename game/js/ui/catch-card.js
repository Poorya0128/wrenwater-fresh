// Owns #catch-card (420x260 at stage 520,4): portrait, stats, 3-seal stamps, badges, value (§4.6).

import { formatInt } from '../core/math-kit.js';
import { waterById } from '../data/waters.js';
import { speciesById, speciesForWater } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';
import { getFishPortraitUrl } from '../fish/fish-portraits.js';
import { iconSvg } from './icon-set.js';

const RARITY_COLOR = {
  common: 'var(--teal-600)',
  uncommon: 'var(--sky-400)',
  rare: 'var(--berry-400)',
  legendary: 'linear-gradient(90deg, #9C7414, #F5C542, #B87B16)',
};

function formatWeight(w) {
  return w < 1 ? `${w.toFixed(2)} lb` : `${w.toFixed(1)} lb`;
}

/**
 * Creates the #catch-card controller.
 */
export function createCatchCard({ el, onClose }) {
  let currentId = null;

  if (el) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onClose?.();
    });
  }

  function render({ save, view, animTime = 0 }) {
    if (!el || !view) return;
    if (view.state !== 'showcase' || !view.caught) {
      if (!el.hidden) {
        el.hidden = true;
        currentId = null;
      }
      return;
    }

    const rec = view.caught;
    el.hidden = false;
    if (currentId === rec.id) return;
    currentId = rec.id;

    const sp = speciesById(rec.speciesId);
    const water = waterById(rec.waterId);
    const waterSpecies = speciesForWater(rec.waterId);
    const waterFound = waterSpecies.filter((s) => Boolean(save.almanac?.[s.id])).length;
    const entry = save.almanac?.[rec.speciesId];
    const earnedStamps = entry?.stamps || [];
    const newStamps = rec.newStamps || [];

    const firstBait = sp?.bestLures?.[0] ? itemById(sp.bestLures[0])?.name?.toUpperCase() || sp.bestLures[0].toUpperCase() : 'WORM';
    let recordTag = `BAIT: ${firstBait}`;
    if (rec.prevBestLb === null || rec.weightLb > rec.prevBestLb) {
      recordTag = `RECORD (NEW!) · BAIT: ${firstBait}`;
    } else if (rec.prevBestLb > 0) {
      recordTag = `PREV BEST ${formatWeight(rec.prevBestLb)} · BAIT: ${firstBait}`;
    }

    const rarityLabel = (sp?.rarity || 'common').toUpperCase();
    const ribbonBg = RARITY_COLOR[sp?.rarity || 'common'] || 'var(--teal-600)';
    const portraitUrl = getFishPortraitUrl(rec.speciesId, 280, 78);

    // Three 22px circular seals with berry NEW dots
    const sealsHtml = ['FIRST', 'TROPHY', 'HOUR'].map((stamp) => {
      const has = earnedStamps.includes(stamp);
      const isNew = newStamps.includes(stamp);
      return `
        <span class="stamp-seal ${has ? 'is-earned' : ''}" title="${stamp}${isNew ? ' (NEW!)' : ''}">
          <span class="stamp-seal-circle">${has ? '✓' : ''}${isNew ? '<span class="stamp-new-dot"></span>' : ''}</span>
          <span>${stamp}</span>
        </span>
      `;
    }).join('');

    // Badges (max 2 shown)
    const badges = [];
    if (rec.isNew) badges.push('<span class="catch-pill catch-pill-new">NEW IN ALMANAC</span>');
    if (rec.clean) badges.push('<span class="catch-pill catch-pill-clean">CLEAN +10%</span>');
    if (rec.perfect) badges.push('<span class="catch-pill catch-pill-perfect">PERFECT +20%</span>');
    if (rec.orderId) badges.push('<span class="catch-pill catch-pill-order">ORDER FILLED</span>');

    let shownBadges = badges.slice(0, 2);
    if (badges.length > 2) {
      shownBadges.push(`<span class="catch-pill catch-pill-more">+${badges.length - 2}</span>`);
    }

    const catchIdx = save.ledger?.catches?.length || 1;
    el.className = 'paper-panel';
    el.innerHTML = `
      <div class="catch-ribbon" style="background:${ribbonBg};">
        <span>${rarityLabel} · ${(water?.name || 'WILLOW DOCK').toUpperCase()}</span>
        <span>${rec.zoneId.toUpperCase()}</span>
      </div>
      <div class="catch-body">
        <div class="catch-portrait-box">
          <img src="${portraitUrl}" width="260" height="72" alt="${sp?.name || rec.speciesId}">
        </div>
        <div class="catch-name">${sp?.name || rec.speciesId}</div>
        <div class="catch-meta">
          <span>${formatWeight(rec.weightLb)} · ${rec.lengthCm} cm</span>
          <span class="size-badge size-${rec.sizeClass}">${rec.sizeClass}</span>
          <span class="catch-record-tag">${recordTag}</span>
        </div>
        <div class="catch-stamps-bar">
          <span class="catch-stamps-label">STAMPS</span>
          <div class="catch-seals-row">${sealsHtml}</div>
          <span class="catch-water-prog">${(water?.name?.split(' ')[0] || 'WILLOW').toUpperCase()} ${waterFound}/${waterSpecies.length}</span>
        </div>
        <div class="catch-value-row">
          <div class="catch-badges-row">${shownBadges.join('')}</div>
          <div class="catch-coin-val">${iconSvg('coin')}<span>+${formatInt(rec.coin)}</span></div>
        </div>
        <div class="catch-foot">
          <span class="catch-note">${sp?.note || ''}</span>
          <span class="catch-continue">CATCH #${catchIdx} TODAY · ANY KEY</span>
        </div>
      </div>
    `;
  }

  return { render };
}
