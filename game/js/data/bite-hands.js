// The six bite hands defining float language and take windows (§2.9).

export const BITE_HANDS = [
  {
    id: 'knock',
    name: 'The Knock',
    shortName: 'Knock',
    hintLabel: 'a knocker',
    baseWindow: 0.5,
    description: 'Two firm taps with pauses, then a sharp plunge.',
  },
  {
    id: 'lift',
    name: 'The Lift',
    shortName: 'Lift',
    hintLabel: 'a lifter',
    baseWindow: 0.9,
    description: 'One dip, a pause, then the float rises and tips flat.',
  },
  {
    id: 'slide',
    name: 'The Slide',
    shortName: 'Slide',
    hintLabel: 'a slider',
    baseWindow: 0.6,
    description: 'One dip, a pause, then the float glides sideways with a wake.',
  },
  {
    id: 'sink',
    name: 'The Sink',
    shortName: 'Sink',
    hintLabel: 'a sinker',
    baseWindow: 1.0,
    description: 'Gentle taps, then a slow, steady sink beneath the surface.',
  },
  {
    id: 'snatch',
    name: 'The Snatch',
    shortName: 'Snatch',
    hintLabel: 'a snatcher',
    baseWindow: 0.35,
    description: 'No warning taps — a sudden, splashing plunge.',
  },
  {
    id: 'rattle',
    name: 'The Rattle',
    shortName: 'Rattle',
    hintLabel: 'a rattler',
    baseWindow: 0.45,
    description: 'Rapid micro-taps, a brief pause, then a firm dip.',
  },
];

export function handById(id) {
  return BITE_HANDS.find((h) => h.id === id) || null;
}
