// Pure fishing session state transition table (§6.4).

const TRANSITIONS = {
  ready: {
    'press-primary': () => 'charging',
    'day-over': () => 'over',
  },
  charging: {
    'release-primary': () => 'flying',
    'cancel': () => 'ready',
    'day-over': () => 'over',
  },
  flying: {
    'arrived': () => 'splashdown',
    'skitter': () => 'skitter',
    'day-over': () => 'over',
  },
  skitter: {
    'retrieved': () => 'ready',
    'day-over': () => 'over',
  },
  splashdown: {
    'settled': () => 'sinking',
    'day-over': () => 'over',
  },
  sinking: {
    'at-depth': () => 'waiting',
    'day-over': () => 'over',
  },
  waiting: {
    'bite-starts': () => 'biting',
    'reel-in': () => 'ready',
    'lure-change': () => 'ready',
    'day-over': () => 'over',
  },
  biting: {
    'hooked': () => 'fighting',
    'too-soon': () => 'waiting',
    'missed': () => 'waiting',
    'day-over': () => 'over',
  },
  fighting: {
    'landed': () => 'landing',
    'snapped': () => 'lost',
    'thrown': () => 'lost',
    'snagged': () => 'lost',
    'spooled': () => 'lost',
    'day-over': () => 'fighting',
  },
  landing: {
    'landing-done': () => 'showcase',
  },
  showcase: {
    'card-closed': (flags) => (flags?.dayOver ? 'over' : 'ready'),
  },
  lost: {
    'lost-done': (flags) => (flags?.dayOver ? 'over' : 'ready'),
  },
  over: {},
};

/**
 * Computes the next fishing session state for an event and flags ({ dayOver }).
 */
export function nextSessionState(state, event, flags = {}) {
  const row = TRANSITIONS[state];
  if (!row) return state;
  const handler = row[event];
  return handler ? handler(flags) : state;
}
