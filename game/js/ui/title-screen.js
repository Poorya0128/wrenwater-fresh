// Owns #title-screen: WRENWATER logo, menu column, Continue vs New Day confirm, idle demo (§4.8).

import { buildContentStripHtml } from './bottom-bar.js';

const LOGO_FISH_SVG = '<svg class="logo-fish" viewBox="0 0 60 28" width="54" height="26" aria-hidden="true"><path d="M4 18C18 4 38 4 52 16C40 13 24 14 14 21L6 24L10 18Z" fill="#F5C542" stroke="#9C7414" stroke-width="1.4"/><circle cx="42" cy="12" r="1.5" fill="#2B2118"/></svg>';
const LOGO_WAVE_SVG = '<svg class="logo-wave" viewBox="0 0 420 20" width="420" height="20" aria-hidden="true"><path d="M4 11Q54 4 106 11T210 11T314 11T416 11" fill="none" stroke="#F7D56C" stroke-width="2.2" stroke-linecap="round"/><path d="M18 15Q74 9 130 15T242 15T354 15T408 14" fill="none" stroke="#2FB5A8" stroke-width="2" stroke-linecap="round"/><circle cx="332" cy="8" r="4.5" fill="#E8443A"/><path d="M332 8a4.5 4.5 0 0 0 0 4.5z" fill="#F4F1EA"/></svg>';

/**
 * Creates the #title-screen owner controller (§4.8).
 */
export function createTitleScreen({
  el,
  onBeginNew,
  onContinue,
  onOpenAlmanac,
  onOpenHowTo,
  onStartDemo,
  onOpenSettings,
}) {
  let confirmNewArmed = false;
  let confirmTimer = 0;

  function render({ hasSave, savedDay = 1 }) {
    if (!el) return;
    confirmNewArmed = false;
    confirmTimer = 0;

    let primaryBtns = '';
    if (hasSave) {
      primaryBtns = `
        <button type="button" class="btn btn-primary btn-lg cta" data-title-act="continue">CONTINUE · DAY ${savedDay}</button>
        <button type="button" class="btn btn-ghost-dark" data-title-act="begin">BEGIN A NEW DAY</button>
      `;
    } else {
      primaryBtns = `
        <button type="button" class="btn btn-primary btn-lg cta" data-title-act="begin">BEGIN A NEW DAY</button>
      `;
    }

    el.innerHTML = `
      <div class="title-shade"></div>

      <div class="title-logo-block">
        <div class="title-logo-wrap">
          ${LOGO_FISH_SVG}
          <div class="title-logo">WRENWATER</div>
          ${LOGO_WAVE_SVG}
        </div>
        <div class="title-subtitle">a fishing almanac of the two waters</div>
        <div class="title-tagline">EVERY FISH BITES IN ITS OWN HAND</div>
      </div>

      <nav class="title-menu" aria-label="Title menu">
        ${primaryBtns}
        <button type="button" class="btn btn-ghost-dark" data-title-act="almanac">THE ALMANAC</button>
        <button type="button" class="btn btn-ghost-dark" data-title-act="howto">HOW TO FISH</button>
        <button type="button" class="btn btn-ghost-dark" data-title-act="demo">WATCH WREN FISH</button>
        <button type="button" class="btn btn-ghost-dark" data-title-act="settings">SETTINGS</button>
      </nav>

      <div class="title-bottom-band">
        <div id="title-content-strip">${buildContentStripHtml()}</div>
        <div class="title-version">v1.0</div>
      </div>
    `;

    el.querySelector('[data-title-act="continue"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onContinue?.();
    });

    const beginBtn = el.querySelector('[data-title-act="begin"]');
    beginBtn?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      btn.blur();
      if (hasSave && !confirmNewArmed) {
        confirmNewArmed = true;
        confirmTimer = 3.0;
        btn.textContent = 'This starts a new almanac. Press again to confirm.';
        return;
      }
      onBeginNew?.();
    });

    el.querySelector('[data-title-act="almanac"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenAlmanac?.();
    });
    el.querySelector('[data-title-act="howto"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenHowTo?.();
    });
    el.querySelector('[data-title-act="demo"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onStartDemo?.();
    });
    el.querySelector('[data-title-act="settings"]')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      onOpenSettings?.();
    });
  }

  function update(dt) {
    if (confirmNewArmed) {
      confirmTimer -= dt;
      if (confirmTimer <= 0) {
        confirmNewArmed = false;
        const btn = el?.querySelector('[data-title-act="begin"]');
        if (btn) btn.textContent = 'BEGIN A NEW DAY';
      }
    }
  }

  function handleKey(code) {
    const btns = Array.from(el?.querySelectorAll('.title-menu button') || []);
    if (btns.length === 0) return false;
    const activeIdx = btns.indexOf(document.activeElement);
    if (code === 'ArrowDown') {
      const next = btns[(activeIdx + 1) % btns.length];
      next?.focus();
      return true;
    }
    if (code === 'ArrowUp') {
      const prev = btns[(activeIdx - 1 + btns.length) % btns.length];
      prev?.focus();
      return true;
    }
    return false;
  }

  return { render, update, handleKey };
}
