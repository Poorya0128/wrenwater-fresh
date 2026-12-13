// Pure strike timing judge (§2.10).

/**
 * Judges a player strike against the current Bite timeline and take window (§2.10).
 */
export function judgeStrike(bite) {
  if (!bite || bite.phase !== 'hand') {
    return { result: 'twitch', reaction: null };
  }
  const t = bite.t;
  const windowLen = Math.max(0.01, bite.windowEnd - bite.takeStart);

  if (t >= bite.takeStart && t <= bite.windowEnd) {
    const reaction = t - bite.takeStart;
    const result = reaction <= 0.4 * windowLen ? 'clean' : 'hooked';
    return { result, reaction };
  }

  if (t < bite.takeStart && bite.lastEventEnd > -Infinity && t - bite.lastEventEnd <= 0.6) {
    return { result: 'too-soon', reaction: null };
  }

  return { result: 'twitch', reaction: null };
}
