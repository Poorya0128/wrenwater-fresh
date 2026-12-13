// Day clock utilities: minutes since 00:00 (05:00 = 300 to 02:00 next day = 1560), periods, formatting.

export const DAY_START_MINUTE = 300;
export const DAY_END_MINUTE = 1560;

/**
 * Returns the period id ("dawn", "day", "dusk", "night") for a clock minute.
 */
export function periodAt(minute) {
  if (minute >= 300 && minute < 480) return 'dawn';
  if (minute >= 480 && minute < 1020) return 'day';
  if (minute >= 1020 && minute < 1200) return 'dusk';
  return 'night';
}

/**
 * Formats a minute value as "HH:MM", wrapping minutes >= 1440 to the next morning.
 */
export function formatClock(minute) {
  const total = ((Math.floor(minute) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Returns the start minute of the next period, or null if already in night.
 */
export function nextPeriodStart(minute) {
  const period = periodAt(minute);
  if (period === 'dawn') return 480;
  if (period === 'day') return 1020;
  if (period === 'dusk') return 1200;
  return null;
}

/**
 * Advances the clock at 2 game minutes per real second scaled by timescale, capped at 1560.
 */
export function advanceClock(minute, realSeconds, timescale = 1) {
  return Math.min(DAY_END_MINUTE, minute + realSeconds * 2 * timescale);
}
