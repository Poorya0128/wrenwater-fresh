// Renders the ?photo=components reference sheet showing every §4.1 component and state.

import { iconSvg, squiggleSvg } from './icon-set.js';

/**
 * Mounts the full component state sheet inside `#ui` for visual and measured QA.
 */
export function renderComponentSheet(uiRoot) {
  uiRoot.innerHTML = '';
  const sheet = document.createElement('div');
  sheet.id = 'component-sheet';
  sheet.style.cssText = [
    'position:absolute',
    'inset:0',
    'padding:20px 24px',
    'display:grid',
    'grid-template-columns:612px 604px',
    'gap:16px',
    'background:var(--page-bg)',
    'pointer-events:auto',
    'overflow:hidden',
  ].join(';');

  sheet.innerHTML = `
    <div class="ink-panel" style="padding:16px; display:flex; flex-direction:column; gap:12px;">
      <div style="display:flex; align-items:center; justify-content:space-between;">
        <div class="type-panel-title" style="color:var(--ink-text);">Dark Surface Controls (§4.1)</div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button type="button" class="icon-btn" aria-label="Open menu">${iconSvg('menu')}</button>
          <button type="button" class="icon-btn is-hover" aria-label="Hovered menu">${iconSvg('compass')}</button>
          <button type="button" class="icon-btn is-focus" aria-label="Focused menu">${iconSvg('book')}</button>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; align-items:center;">
        <button type="button" class="btn btn-primary btn-filled cta btn-sm"><span class="btn-label">Primary CTA</span></button>
        <button type="button" class="btn btn-primary btn-filled is-hover btn-sm"><span class="btn-label">Hover</span></button>
        <button type="button" class="btn btn-primary btn-filled is-pressed btn-sm"><span class="btn-label">Pressed</span></button>
        <button type="button" class="btn btn-primary btn-filled btn-sm" disabled><span class="btn-label">Disabled</span></button>

        <button type="button" class="btn btn-secondary btn-filled btn-sm"><span class="btn-label">Secondary</span></button>
        <button type="button" class="btn btn-secondary btn-filled is-hover btn-sm"><span class="btn-label">Hover</span></button>
        <button type="button" class="btn btn-secondary btn-filled is-focus btn-sm"><span class="btn-label">Focus</span></button>
        <button type="button" class="btn btn-secondary btn-filled btn-sm" disabled><span class="btn-label">Disabled</span></button>

        <button type="button" class="btn btn-coin btn-filled btn-sm">${iconSvg('coin')}<span class="btn-label">BUY 1,450</span></button>
        <button type="button" class="btn btn-coin btn-filled is-hover btn-sm">${iconSvg('coin')}<span class="btn-label">Hover</span></button>
        <button type="button" class="btn btn-coin btn-filled btn-sm" disabled><span class="btn-label">NEED 230 MORE</span></button>
        <button type="button" class="btn btn-danger btn-filled btn-sm"><span class="btn-label">Reset</span></button>

        <button type="button" class="btn btn-ghost-dark btn-sm"><span class="btn-label">Ghost Dark</span></button>
        <button type="button" class="btn btn-ghost-dark is-hover btn-sm"><span class="btn-label">Hover</span></button>
        <button type="button" class="btn btn-ghost-dark is-focus btn-sm"><span class="btn-label">Focus</span></button>
        <button type="button" class="btn btn-ghost-dark btn-sm" disabled><span class="btn-label">Disabled</span></button>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
        <span class="keycap">${iconSvg('mouseLeft')}</span>
        <span class="keycap">SPACE</span>
        <span class="keycap">SHIFT+Q</span>
        <span class="keycap">A</span>
        <span class="keycap">D</span>
        <span class="keycap">ESC</span>
        <span class="size-badge size-S">S</span>
        <span class="size-badge size-M">M</span>
        <span class="size-badge size-L">L</span>
        <span class="size-badge size-TROPHY">TROPHY</span>
        <span class="size-badge size-LEGEND">${iconSvg('star')}<span>LEGEND</span></span>
      </div>

      <div style="display:flex; flex-direction:column; align-items:flex-start; gap:8px;">
        <div class="toast toast-good" style="animation:none;">${iconSvg('check')}<span>Clean hook-set! · Whiskered Mudcat</span></div>
        <div class="toast toast-warning" style="animation:none;">${iconSvg('warn')}<span>Too soon — that was a tap</span></div>
        <div class="toast toast-bad" style="animation:none;">${iconSvg('warn')}<span>Snap! The line broke.</span></div>
      </div>

      <div style="display:flex; gap:14px; align-items:center; justify-content:space-between;">
        <div class="tooltip">Finish this fish to travel (M)</div>
        <div style="display:flex; flex-direction:column; gap:4px; min-width:260px;">
          <div class="type-label" style="color:var(--ink-muted);">SOMETHING IS INTERESTED…</div>
          <div class="type-body" style="color:var(--ink-text);">Stillwater Baitrunner · Aurora Lanternjaw</div>
        </div>
      </div>
    </div>

    <div class="paper-panel" style="padding:18px; display:flex; flex-direction:column; gap:12px;">
      <div style="display:flex; align-items:center; justify-content:space-between;">
        <div class="section-title"><span>Field Journal &amp; Shop</span>${squiggleSvg(84)}</div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-ghost-paper btn-sm"><span class="btn-label">Ghost Paper</span></button>
          <button type="button" class="btn btn-ghost-paper is-hover btn-sm"><span class="btn-label">Hover</span></button>
        </div>
      </div>

      <div class="tab-row">
        <button type="button" class="tab-pill is-active">RODS <span class="tab-count">2/5</span></button>
        <button type="button" class="tab-pill is-hover">REELS <span class="tab-count">2/5</span></button>
        <button type="button" class="tab-pill">LURES <span class="tab-count">3/10</span></button>
        <button type="button" class="tab-pill">PASS <span class="tab-count">0/1</span></button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="item-card is-selected">
          <div class="card-selected-ribbon">SELECTED</div>
          <div class="type-panel-title" style="font-size:19px;">Heron Carbon</div>
          <div class="type-note" style="color:var(--quill-soft); margin:4px 0 8px;">Casts 35 m to the Hollow</div>
          <div class="stat-row">
            <span class="stat-label">REACH</span>
            <span class="stat-track"><span class="stat-fill" style="width:63%;"></span><span class="stat-delta" style="left:63%; width:22%;"></span></span>
            <span class="stat-val">35 m</span>
          </div>
          <div class="stat-row" style="margin-top:4px;">
            <span class="stat-label">AIM</span>
            <span class="stat-track"><span class="stat-fill" style="width:62%;"></span><span class="stat-delta" style="left:62%; width:22%;"></span></span>
            <span class="stat-val">0.22</span>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-coin btn-filled btn-sm" style="width:100%;">${iconSvg('coin')}<span class="btn-label">BUY · 1,450</span></button>
          </div>
        </div>

        <div class="item-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div class="type-panel-title" style="font-size:19px;">Stillwater Baitrunner</div>
            <span class="label-owned">OWNED</span>
          </div>
          <div class="type-note" style="color:var(--quill-soft); margin:4px 0 8px;">+0.20 s window on Lift &amp; Sink</div>
          <div class="stat-row">
            <span class="stat-label">SPEED</span>
            <span class="stat-track"><span class="stat-fill" style="width:88%;"></span></span>
            <span class="stat-val">2.4 m/s</span>
          </div>
          <div class="stat-row" style="margin-top:4px;">
            <span class="stat-label">DRAG</span>
            <span class="stat-track"><span class="stat-fill" style="width:92%;"></span></span>
            <span class="stat-val">92%</span>
          </div>
          <div style="margin-top:8px; display:flex; justify-content:space-between; align-items:center;">
            <span class="badge-equipped">${iconSvg('check')}<span>EQUIPPED</span></span>
            <span class="type-note" style="color:var(--quill-soft);">Frostlight Sled Pass</span>
          </div>
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
        <span class="ink-stamp stamp-new">NEW</span>
        <span class="ink-stamp stamp-clean">CLEAN</span>
        <span class="ink-stamp stamp-perfect">PERFECT</span>
        <div style="flex:1 1 auto; display:flex; flex-direction:column; gap:6px;">
          <div class="stamina-bar"><div class="stamina-bar-fill" style="width:74%;"></div></div>
          <div class="stamina-bar"><div class="stamina-bar-fill is-mid" style="width:38%;"></div></div>
          <div class="stamina-bar"><div class="stamina-bar-fill is-low" style="width:15%;"></div></div>
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; padding-top:4px;">
        <label style="display:flex; align-items:center; gap:10px; font-size:15px;">
          <span>Master</span>
          <input type="range" class="ww-slider" min="0" max="100" value="80" aria-label="Master volume">
        </label>
        <div style="display:flex; align-items:center; gap:12px;">
          <button type="button" class="ww-toggle" role="switch" aria-checked="true" aria-label="Mouse leaning on"></button>
          <button type="button" class="ww-toggle" role="switch" aria-checked="false" aria-label="Reduce motion off"></button>
        </div>
      </div>
    </div>
  `;

  uiRoot.appendChild(sheet);
}
