// Owns the stage #power-meter capsule shown only while charging (§3.14 & §4.3).

import { clamp } from '../core/math-kit.js';
import { itemById } from '../data/tackle-catalog.js';

/**
 * Creates the #power-meter controller.
 */
export function createPowerMeter(el) {
  function render({ save, view }) {
    if (!el || !view) return;
    const active = view.state === 'charging' || view.perfectMarkFlash;
    if (!active) {
      el.hidden = true;
      return;
    }
    el.hidden = false;

    const rod = itemById(save.equipped.rod);
    const pNeed = clamp(view.aimM / Math.max(1, rod.reachM), 0, 1);
    const markW = rod.markWidth || 0.12;
    const markLeft = clamp((pNeed - markW * 0.5) * 100, 0, 100);
    const markPctW = clamp(markW * 100, 2, 100 - markLeft);
    const fillW = clamp((view.power || 0) * 100, 0, 100);
    const zoneLabel = (view.zone?.name || 'WATER').toUpperCase();
    const markBg = view.perfectMarkFlash ? 'rgba(255, 255, 255, 0.72)' : 'rgba(245, 197, 66, 0.35)';

    el.innerHTML = `
      <div class="power-label-row">
        <span>POWER</span>
        <span>AIM ${view.aimM.toFixed(0)} m · ${zoneLabel}</span>
      </div>
      <div class="power-track">
        <div class="power-fill" style="width:${fillW.toFixed(1)}%;"></div>
        <div class="power-mark" style="left:${markLeft.toFixed(1)}%; width:${markPctW.toFixed(1)}%; background:${markBg};">
          <div class="power-mark-center"></div>
        </div>
      </div>
    `;
  }

  return { render };
}
