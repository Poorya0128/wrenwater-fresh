// Pure top-level screen transition table (§6.4).

/**
 * Computes next screen given current screen, action, and context { saveScreen, firstCastDone, shopReturn } (§6.4).
 */
export function nextScreen(screen, action, ctx = {}) {
  if (screen === 'title') {
    if (action === 'begin') return 'map';
    if (action === 'continue') {
      if (ctx.dayClosed) return 'ledger';
      const s = ctx.saveScreen;
      if (s === 'fishing' || s === 'ledger' || s === 'shop') return s;
      return 'map';
    }
    if (action === 'demo') return 'fishing';
    return screen;
  }

  if (screen === 'map') {
    if (action === 'fish-here') return 'fishing';
    if (action === 'visit-shop') {
      if (ctx.mapMode === 'travel' || ctx.firstCastDone) return 'map';
      return 'shop';
    }
    if (action === 'back') {
      return ctx.mapMode === 'travel' ? 'fishing' : 'title';
    }
    return screen;
  }

  if (screen === 'fishing') {
    if (action === 'travel') {
      return ctx.sessionState === 'ready' ? 'map' : 'fishing';
    }
    if (action === 'end-day') return 'ledger';
    if (action === 'quit') return 'title';
    return screen;
  }

  if (screen === 'ledger') {
    if (action === 'visit-shop') return 'shop';
    if (action === 'sleep') return 'map';
    return screen;
  }

  if (screen === 'shop') {
    if (action === 'back') {
      if (ctx.dayClosed) return 'ledger';
      return ctx.shopReturn === 'ledger' ? 'ledger' : 'map';
    }
    return screen;
  }

  return screen;
}
