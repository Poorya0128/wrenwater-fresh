// Maps keyboard and stage canvas pointer/wheel events into deterministic InputFrame snapshots (§6.9).

import { toLogicalPoint } from './screen-scaler.js';

const STAGE_WIDTH = 960;
const STAGE_TOP = 64;
const STAGE_BOTTOM = 728;
const AIM_REPEAT_INTERVAL = 0.1;

function mapKeyToAction(e) {
  const code = e.code;
  const key = (e.key || '').toLowerCase();
  if (code === 'Space' || key === ' ') return 'primary';
  if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a' || key === 'arrowleft') return 'aimLeft';
  if (code === 'KeyD' || code === 'ArrowRight' || key === 'd' || key === 'arrowright') return 'aimRight';
  if (code === 'KeyW' || code === 'ArrowUp' || key === 'w' || key === 'arrowup') return 'depthUp';
  if (code === 'KeyS' || code === 'ArrowDown' || key === 's' || key === 'arrowdown') return 'depthDown';
  if (code === 'KeyQ' || key === 'q') return e.shiftKey ? 'lurePrev' : 'lureNext';
  if (code === 'KeyR' || key === 'r') return 'reelIn';
  if (code === 'KeyT' || key === 't') return 'nextHour';
  if (code === 'KeyM' || key === 'm') return 'travel';
  if (code === 'KeyJ' || key === 'j') return 'almanac';
  if (code === 'Escape' || key === 'escape') return 'back';
  if (code === 'KeyE' || key === 'e') return 'endDay';
  if (code === 'Enter' || key === 'enter') return 'confirm';
  if (code === 'Digit1' || key === '1') return 'tab1';
  if (code === 'Digit2' || key === '2') return 'tab2';
  if (code === 'Digit3' || key === '3') return 'tab3';
  if (code === 'Digit4' || key === '4') return 'tab4';
  if (code === 'Digit5' || key === '5') return 'tab5';
  if (code === 'Digit6' || key === '6') return 'tab6';
  return null;
}

/**
 * Creates the input router attached to window keyboard and #world-canvas pointer/wheel listeners.
 */
export function createInputRouter({
  screenEl,
  worldCanvas,
  shouldInterceptGameKeys = () => false,
  onFirstGesture = null,
}) {
  const held = new Set();
  let pendingPressed = new Set();
  let pendingReleased = new Set();
  let pendingWheel = 0;
  let shiftHeld = false;
  let pointer = { x: 420, y: 344, inStage: false };
  let activePointerId = null;
  let aimRepeatDir = 0;
  let aimRepeatTimer = 0;
  let firstGestureFired = false;

  function fireGesture() {
    if (!firstGestureFired) {
      firstGestureFired = true;
      if (typeof onFirstGesture === 'function') onFirstGesture();
    }
  }

  function updatePointer(clientX, clientY) {
    if (!screenEl) return;
    const pt = toLogicalPoint(screenEl, clientX, clientY);
    const inStage = pt.x >= 0 && pt.x <= STAGE_WIDTH && pt.y >= STAGE_TOP && pt.y <= STAGE_BOTTOM;
    pointer = { x: pt.x, y: pt.y, inStage };
  }

  function releaseAll() {
    for (const action of held) {
      pendingReleased.add(action);
    }
    held.clear();
    activePointerId = null;
    aimRepeatDir = 0;
    aimRepeatTimer = 0;
  }

  function onKeyDown(e) {
    fireGesture();
    shiftHeld = Boolean(e.shiftKey);
    if (e.repeat) {
      if (shouldInterceptGameKeys() && (e.code === 'Space' || e.key.startsWith('Arrow'))) {
        e.preventDefault();
      }
      return;
    }

    if (shouldInterceptGameKeys() && (e.code === 'Space' || e.key.startsWith('Arrow'))) {
      e.preventDefault();
    }

    pendingPressed.add('anyKey');
    const action = mapKeyToAction(e);
    if (!action) return;
    if (action === 'back') pendingPressed.add('pause');
    if (!held.has(action)) {
      held.add(action);
      pendingPressed.add(action);
    }
    if (action === 'aimLeft') {
      aimRepeatDir = -1;
      aimRepeatTimer = AIM_REPEAT_INTERVAL;
    } else if (action === 'aimRight') {
      aimRepeatDir = 1;
      aimRepeatTimer = AIM_REPEAT_INTERVAL;
    }
  }

  function onKeyUp(e) {
    shiftHeld = Boolean(e.shiftKey);
    const action = mapKeyToAction(e);
    if (!action) return;
    if (action === 'back') pendingReleased.add('pause');
    if (held.has(action)) {
      held.delete(action);
      pendingReleased.add(action);
    }
    // Handle Shift released before Q
    if (action === 'lureNext' && held.has('lurePrev')) {
      held.delete('lurePrev');
      pendingReleased.add('lurePrev');
    }
    if (action === 'lurePrev' && held.has('lureNext')) {
      held.delete('lureNext');
      pendingReleased.add('lureNext');
    }
    if (action === 'aimLeft' || action === 'aimRight') {
      if (held.has('aimLeft')) {
        aimRepeatDir = -1;
      } else if (held.has('aimRight')) {
        aimRepeatDir = 1;
      } else {
        aimRepeatDir = 0;
        aimRepeatTimer = 0;
      }
    }
  }

  function onPointerDown(e) {
    fireGesture();
    updatePointer(e.clientX, e.clientY);
    if (e.button !== 0) return;
    activePointerId = e.pointerId;
    if (typeof worldCanvas.setPointerCapture === 'function') {
      try {
        worldCanvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events without active pointer capture support
      }
    }
    pendingPressed.add('anyKey');
    if (!held.has('primary')) {
      held.add('primary');
      pendingPressed.add('primary');
    }
  }

  function onPointerMove(e) {
    updatePointer(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    updatePointer(e.clientX, e.clientY);
    if (e.button !== 0 && activePointerId !== e.pointerId) return;
    if (activePointerId === e.pointerId) activePointerId = null;
    if (held.has('primary')) {
      held.delete('primary');
      pendingReleased.add('primary');
    }
  }

  function onWheel(e) {
    e.preventDefault();
    updatePointer(e.clientX, e.clientY);
    if (e.deltaY < 0) {
      pendingWheel += 1;
      pendingPressed.add('depthUp');
    } else if (e.deltaY > 0) {
      pendingWheel -= 1;
      pendingPressed.add('depthDown');
    }
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    if (worldCanvas) {
      worldCanvas.addEventListener('pointerdown', onPointerDown);
      worldCanvas.addEventListener('pointermove', onPointerMove);
      worldCanvas.addEventListener('pointerup', onPointerUp);
      worldCanvas.addEventListener('pointercancel', releaseAll);
      worldCanvas.addEventListener('lostpointercapture', releaseAll);
      worldCanvas.addEventListener('wheel', onWheel, { passive: false });
      worldCanvas.addEventListener('contextmenu', onContextMenu);
    }
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', releaseAll);
    if (worldCanvas) {
      worldCanvas.removeEventListener('pointerdown', onPointerDown);
      worldCanvas.removeEventListener('pointermove', onPointerMove);
      worldCanvas.removeEventListener('pointerup', onPointerUp);
      worldCanvas.removeEventListener('pointercancel', releaseAll);
      worldCanvas.removeEventListener('lostpointercapture', releaseAll);
      worldCanvas.removeEventListener('wheel', onWheel);
      worldCanvas.removeEventListener('contextmenu', onContextMenu);
    }
  }

  function stepFrame(dt = 1 / 60) {
    if (aimRepeatDir !== 0) {
      aimRepeatTimer -= dt;
      if (aimRepeatTimer <= 0) {
        aimRepeatTimer += AIM_REPEAT_INTERVAL;
        pendingPressed.add(aimRepeatDir < 0 ? 'aimLeft' : 'aimRight');
      }
    }

    const frame = {
      held: new Set(held),
      pressed: pendingPressed,
      released: pendingReleased,
      pointer: { ...pointer },
      wheel: pendingWheel,
      shift: shiftHeld,
    };
    pendingPressed = new Set();
    pendingReleased = new Set();
    pendingWheel = 0;
    return frame;
  }

  attach();
  return { stepFrame, releaseAll, detach };
}
