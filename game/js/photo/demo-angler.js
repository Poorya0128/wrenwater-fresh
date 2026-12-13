// Skilled autopilot ("Watch Wren fish") using only official InputFrame actions (§6.8, §6.14, §9.2).

import { clamp } from '../core/math-kit.js';
import { itemById } from '../data/tackle-catalog.js';
import { waterById } from '../data/waters.js';

/**
 * Creates a demo controller seeded for deterministic replay.
 */
export function createDemoAngler(random) {
  return {
    random,
    aimTargetM: 18,
    aimSetForCast: false,
    needFreshPress: true,
    timer: 0,
  };
}

function emptyFrame() {
  return {
    held: new Set(),
    pressed: new Set(),
    released: new Set(),
    pointer: { x: 480, y: 344, inStage: false },
    wheel: 0,
    shift: false,
  };
}

/**
 * Produces one InputFrame for the demo angler (§6.8 & §9.2 skilled policy).
 */
export function demoInput(demo, view, readout, save = null) {
  const frame = emptyFrame();
  if (!view) return frame;
  const st = view.state;

  if (st === 'ready') {
    if (!demo.aimSetForCast) {
      const water = waterById(view.waterId);
      const rod = save ? itemById(save.equipped.rod) : { reachM: 35 };
      if (water?.holes?.length) {
        const hole = demo.random.pick(water.holes.filter((h) => h.distM <= rod.reachM)) || water.holes[0];
        demo.aimTargetM = hole.distM;
      } else {
        demo.aimTargetM = clamp(Math.round(demo.random.range(14, Math.min(28, rod.reachM))), 8, rod.reachM);
      }
      demo.aimSetForCast = true;
    }

    if (Math.abs(view.aimM - demo.aimTargetM) >= 1) {
      frame.pressed.add(view.aimM < demo.aimTargetM ? 'aimRight' : 'aimLeft');
      return frame;
    }

    frame.pressed.add('primary');
    frame.held.add('primary');
    return frame;
  }

  demo.aimSetForCast = false;

  if (st === 'charging') {
    const rod = save ? itemById(save.equipped.rod) : { reachM: 35, markWidth: 0.22 };
    const pNeed = clamp(view.aimM / Math.max(1, rod.reachM), 0, 1);
    if (Math.abs(view.power - pNeed) <= Math.max(0.04, (rod.markWidth || 0.14) * 0.45)) {
      frame.released.add('primary');
    } else {
      frame.held.add('primary');
    }
    return frame;
  }

  if (st === 'biting' && view.bite?.phase === 'hand') {
    if (view.bite.t >= view.bite.takeStart + 0.08) {
      frame.pressed.add('primary');
      frame.held.add('primary');
      demo.needFreshPress = true;
    }
    return frame;
  }

  if (st === 'fighting' && readout && view.fight) {
    if (demo.needFreshPress) {
      frame.released.add('primary');
      demo.needFreshPress = false;
      return frame;
    }

    let lean = 0;
    if (readout.leaping) lean = 1;
    else if (readout.tellDir !== null) lean = -readout.tellDir;
    else if (readout.mood === 'run') lean = -readout.runDir;

    if (lean < 0) frame.held.add('aimLeft');
    else if (lean > 0) frame.held.add('aimRight');

    const T = view.fight.T;
    const shouldReel =
      readout.mood !== 'run' &&
      T < 0.78 &&
      !(readout.mood === 'shake' && T > 0.6);

    if (shouldReel) {
      frame.held.add('primary');
    }
    return frame;
  }

  return frame;
}
