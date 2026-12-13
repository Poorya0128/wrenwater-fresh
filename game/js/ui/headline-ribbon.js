// Owns #headline-ribbon stage sky copy from Appendix A (§4.3 & Appendix A).

import { itemById } from '../data/tackle-catalog.js';
import { speciesById } from '../data/species-roster.js';
import { HEADLINE_TEXTS } from '../data/ui-text.js';

function resolveHeadline({ save, view, hideHeadline }) {
  if (hideHeadline || view.state === 'showcase') return null;

  const st = view.state;
  const rod = itemById(save.equipped.rod);
  const waterId = view.waterId;

  if (st === 'charging') {
    return {
      main: HEADLINE_TEXTS.charging.main,
      hint: HEADLINE_TEXTS.charging.hint
        .replace('{rod}', rod.name)
        .replace('{reach}', String(rod.reachM)),
    };
  }

  if (st === 'waiting') {
    if (view.quietTip) {
      return {
        main: HEADLINE_TEXTS.quietWater.main,
        hint: view.quietTip,
      };
    }
    if (save.day === 1) return HEADLINE_TEXTS.day1Waiting;
    return HEADLINE_TEXTS.waiting;
  }

  if (st === 'biting') {
    return HEADLINE_TEXTS.biting;
  }

  if (st === 'fighting' && view.readout && view.fight) {
    const rd = view.readout;
    if (rd.leaping) return HEADLINE_TEXTS.leap;
    if (rd.bolting) {
      return waterId === 'frostlight' ? HEADLINE_TEXTS.boltFrostlight : HEADLINE_TEXTS.boltWillow;
    }
    if (rd.slackWarn) return HEADLINE_TEXTS.slackWarn;
    if (rd.mood === 'run' || rd.tellDir !== null) {
      const dir = rd.tellDir ?? rd.runDir;
      if (dir < 0) {
        const snagHazard = waterId === 'frostlight' ? 'ICE EDGE' : 'REEDS';
        return {
          main: HEADLINE_TEXTS.runSnag.main.replace('{snagHazard}', snagHazard),
          hint: HEADLINE_TEXTS.runSnag.hint,
        };
      }
      const sp = speciesById(view.fight.speciesId);
      const known = Boolean(view.fight.known);
      const subject = known ? (sp?.name?.split(' ').pop() || 'FISH').toUpperCase() : 'FISH';
      const deepZone = waterId === 'frostlight' ? 'DEEP' : 'HOLLOW';
      return {
        main: HEADLINE_TEXTS.runAway.main.replace('{subject}', subject).replace('{deepZone}', deepZone),
        hint: HEADLINE_TEXTS.runAway.hint,
      };
    }
    if (rd.mood === 'shake') return HEADLINE_TEXTS.shake;
    if (rd.mood === 'roll') return HEADLINE_TEXTS.roll;
    if (save.day === 1) return HEADLINE_TEXTS.day1Fighting;
    return HEADLINE_TEXTS.rest;
  }

  if (st === 'lost' && view.lost) {
    const reason = view.lost.reason;
    if (reason === 'snagged') {
      const hazard = waterId === 'frostlight' ? 'ice edge' : 'reeds';
      return {
        main: HEADLINE_TEXTS.snagged.main,
        hint: HEADLINE_TEXTS.snagged.hint.replace('{snagHazard}', hazard),
      };
    }
    if (HEADLINE_TEXTS[reason]) return HEADLINE_TEXTS[reason];
  }

  if (save.minute >= 1470) {
    return HEADLINE_TEXTS.lateNow;
  }

  if (view.zone && view.zone.startM > rod.reachM) {
    return {
      main: HEADLINE_TEXTS.outOfReach.main,
      hint: HEADLINE_TEXTS.outOfReach.hint
        .replace('{zone}', view.zone.name)
        .replace('{m}', String(view.zone.startM))
        .replace('{rod}', rod.name)
        .replace('{reach}', String(rod.reachM)),
    };
  }

  if (view.odds?.total <= 0) {
    return HEADLINE_TEXTS.nothingBites;
  }

  if (save.day === 1) return HEADLINE_TEXTS.day1Ready;
  return { main: 'READY ON THE WATER', hint: `${rod.name} · cast into the ${view.zone?.name || 'lake'} or adjust aim` };
}

/**
 * Creates the #headline-ribbon owner controller.
 */
export function createHeadlineRibbon(el) {
  let lastKey = '';

  function render({ save, view, hideHeadline = false }) {
    if (!el) return;
    const msg = resolveHeadline({ save, view, hideHeadline });
    if (!msg) {
      el.hidden = true;
      lastKey = 'hidden';
      return;
    }
    el.hidden = false;
    const key = `${msg.main}|${msg.hint}`;
    if (key === lastKey) return;
    lastKey = key;
    el.innerHTML = `
      <div class="headline-main">${msg.main}</div>
      <div class="headline-hint">${msg.hint}</div>
    `;
  }

  return { render };
}
