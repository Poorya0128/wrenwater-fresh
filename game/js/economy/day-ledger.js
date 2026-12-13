// Pure DayLedger and idempotent closeDay settlement (§2.14, §6.7, §6.8, §6.15).

/**
 * Creates a fresh DayLedger for a new morning (§6.7).
 */
export function createDayLedger(day, startPurse, initialWater = 'willow') {
  return {
    day,
    startPurse,
    waters: initialWater ? [initialWater] : [],
    catches: [],
    casts: 0,
    snaps: 0,
    thrown: 0,
    snags: 0,
    spools: 0,
    summary: null,
  };
}

/**
 * Records a CatchRecord onto the active DayLedger and returns it (§6.8).
 */
export function recordCatch(ledger, record) {
  if (!ledger || !record) return ledger;
  ledger.catches.push(record);
  if (record.waterId && !ledger.waters.includes(record.waterId)) {
    ledger.waters.push(record.waterId);
  }
  return ledger;
}

/**
 * Settles a day once: computes fishSold, bonuses, dayTotal, updates save.purse and save.dayClosed (§2.14 & §6.15).
 */
export function closeDay(save) {
  if (!save || !save.ledger) return null;
  if (save.dayClosed && save.ledger.summary) {
    return save.ledger.summary;
  }

  const ledger = save.ledger;
  const catches = ledger.catches || [];

  let fishSold = 0;
  let newSpecies = 0;
  let clean = 0;
  let perfect = 0;
  let bestCatch = null;

  for (const c of catches) {
    fishSold += c.coin || 0;
    if (c.isNew) newSpecies += 1;
    if (c.clean) clean += 1;
    if (c.perfect) perfect += 1;
    if (!bestCatch || (c.coin || 0) > (bestCatch.coin || 0)) {
      bestCatch = c;
    }
  }

  const newSpeciesBonus = newSpecies * 50;
  const filledOrders = (save.orders || []).filter((o) => Boolean(o.filledBy));
  const orderBonus = filledOrders.reduce((s, o) => s + (o.reward || 0), 0);
  const bestCatchBonus = bestCatch ? Math.round((bestCatch.coin || 0) * 0.1) : 0;

  const dayTotal = fishSold + newSpeciesBonus + orderBonus + bestCatchBonus;
  const purseBefore = save.purse || 0;
  const purseAfter = purseBefore + dayTotal;

  const summary = {
    fishSold,
    newSpecies,
    newSpeciesBonus,
    orderBonus,
    bestCatchBonus,
    dayTotal,
    purseBefore,
    purseAfter,
    ordersFilled: filledOrders.map((o) => o.id),
    bestCatchId: bestCatch ? bestCatch.id : null,
    counts: {
      casts: ledger.casts || 0,
      catches: catches.length,
      clean,
      perfect,
      snaps: ledger.snaps || 0,
    },
  };

  save.purse = purseAfter;
  ledger.summary = summary;
  save.dayClosed = true;
  return summary;
}
