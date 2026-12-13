// The 24 species of Willow Dock and Frostlight Shelf (§2.15 & Appendix A.4).

const WEATHER_MAP = {
  C: 'clear',
  B: 'breezy',
  D: 'drizzle',
  F: 'fog',
  S: 'storm',
  N: 'snow',
};

const RARITY_MAP = {
  c: 'common',
  u: 'uncommon',
  r: 'rare',
  L: 'legendary',
};

function sp(
  id,
  name,
  waterId,
  archetype,
  zones,
  depth,
  hoursCode,
  weatherCodes,
  bestLures,
  rarityCode,
  minWeight,
  maxWeight,
  coinPerLb,
  handId,
  windowFactor,
  lineClass,
  stamina,
  runChance,
  runSpeed,
  note,
  extras = {},
) {
  return {
    id,
    name,
    waterId,
    archetype,
    zones,
    depth,
    hoursCode,
    hours: {
      dawn: Number(hoursCode[0]),
      day: Number(hoursCode[1]),
      dusk: Number(hoursCode[2]),
      night: Number(hoursCode[3]),
    },
    weather: weatherCodes.map((c) => WEATHER_MAP[c]),
    bestLures,
    rarity: RARITY_MAP[rarityCode],
    minWeight,
    maxWeight,
    median: minWeight + 0.3078 * (maxWeight - minWeight),
    coinPerLb,
    handId,
    windowFactor,
    lineClass,
    stamina,
    runChance,
    runSpeed,
    leaps: Boolean(extras.leaps),
    wary: Boolean(extras.wary),
    auroraOnly: Boolean(extras.auroraOnly),
    auroraBonus: extras.auroraBonus || 1,
    note,
  };
}

export const SPECIES_ROSTER = [
  // Willow Dock (12 species)
  sp('pebble-perch', 'Pebble Perch', 'willow', 'perch', ['lily', 'reeds'], [0.5, 3], '2310', ['C'], ['worm', 'grub'], 'c', 0.3, 1.8, 14, 'knock', 1.0, 3, 5, 0.25, 1.6,
    'Bold little stripes that knock twice before they bite. Every angler\'s first friend.'),
  sp('lilypad-sunfish', 'Lilypad Sunfish', 'willow', 'disc', ['lily'], [0.2, 1.5], '1310', ['C'], ['worm', 'cricket'], 'c', 0.2, 1.1, 16, 'rattle', 1.0, 2, 4, 0.15, 1.2,
    'Rattles at a worm under the lily pads; its belly glows like a dusk lamp.'),
  sp('silver-rudd', 'Silver Rudd', 'willow', 'minnow', ['lily'], [0.2, 1.2], '1320', ['C', 'B'], ['cricket', 'bread'], 'c', 0.2, 1.3, 12, 'snatch', 1.0, 2, 4, 0.30, 1.8,
    'Snatches insects off the surface. Its fins are red as rowan berries.'),
  sp('dusk-bream', 'Dusk Bream', 'willow', 'carp', ['reeds'], [2, 5], '1031', ['D'], ['corn', 'bread'], 'c', 0.6, 4.0, 15, 'lift', 1.1, 5, 7, 0.20, 1.4,
    'A slow lifter. When the float lies flat at dusk, the bream has taken.'),
  sp('moss-tench', 'Moss Tench', 'willow', 'carp', ['lily', 'reeds'], [1, 3], '3112', ['F', 'D'], ['worm', 'corn'], 'u', 1.0, 6.0, 20, 'lift', 1.1, 7, 10, 0.25, 1.6,
    'Green as moss, red-eyed, fond of misty dawns and warm nights in the shallows.'),
  sp('reedline-pike', 'Reedline Pike', 'willow', 'pike', ['reeds'], [1, 4], '1230', ['B', 'F'], ['spoon', 'plug'], 'u', 2.0, 14.0, 24, 'slide', 0.9, 10, 9, 0.55, 3.2,
    'Waits in the reeds like a dropped branch, then slides away with your float.', { leaps: true }),
  sp('marsh-bass', 'Marsh Bass', 'willow', 'percoid', ['reeds'], [0.2, 3], '2130', ['B'], ['cricket', 'plug'], 'u', 1.0, 7.0, 21, 'snatch', 1.0, 7, 8, 0.45, 2.6,
    'Explodes on a cricket at dawn or dusk and never strikes the same reed twice.', { leaps: true }),
  sp('copper-carp', 'Copper Carp', 'willow', 'carp', ['reeds', 'hollow'], [2, 7], '2131', ['D'], ['corn', 'gold'], 'u', 2.0, 12.0, 22, 'lift', 1.0, 10, 14, 0.40, 2.4,
    'Copper scales, a patient lift and a long run. Feeds at dusk in soft rain.'),
  sp('whiskered-mudcat', 'Whiskered Mudcat', 'willow', 'catfish', ['hollow'], 'bottom', '0113', ['D', 'S'], ['worm', 'shrimp'], 'u', 3.0, 16.0, 18, 'sink', 1.2, 12, 14, 0.30, 1.8,
    'Tastes the bottom with six whiskers and sinks your float slowly at night.'),
  sp('willow-eel', 'Willow Eel', 'willow', 'eel', ['lily', 'hollow'], 'bottom', '0013', ['S', 'D'], ['worm'], 'u', 1.0, 6.0, 26, 'sink', 1.0, 6, 10, 0.35, 2.0,
    'A ribbon in the dark mud. Comes into the shallows when the storm does.'),
  sp('ghost-koi', 'Ghost Koi', 'willow', 'carp', ['lily'], [0.5, 2], '3100', ['C', 'F'], ['gold', 'bread'], 'r', 3.0, 11.0, 40, 'lift', 1.0, 10, 12, 0.30, 2.0,
    'A pale wanderer of the shallows at first light. Shy of thick line.', { wary: true }),
  sp('old-gilt-jaw', 'Old Gilt-Jaw', 'willow', 'carp', ['hollow'], [7, 10], '1031', ['D', 'S'], ['gold'], 'L', 18.0, 34.0, 30, 'lift', 1.2, 20, 30, 0.50, 2.8,
    'Older than the dock. Rises from the Sunken Hollow at dusk, only in the rain.'),

  // Frostlight Shelf (12 species)
  sp('ice-smelt', 'Ice Smelt', 'frostlight', 'minnow', ['shelf'], [0.5, 2.5], '2103', ['N'], ['grub', 'glow'], 'c', 0.05, 0.3, 40, 'rattle', 0.9, 2, 2, 0.20, 1.2,
    'Smells of cucumber, glows faintly, and rattles a grub under the ice.'),
  sp('frost-perch', 'Frost Perch', 'frostlight', 'perch', ['shelf'], [1, 3], '1310', [], ['grub', 'worm'], 'c', 0.3, 1.5, 18, 'knock', 1.0, 3, 5, 0.25, 1.6,
    'A perch in winter clothes, knocking twice on the Shallow Shelf.'),
  sp('glass-cisco', 'Glass Cisco', 'frostlight', 'minnow', ['shelf', 'ledge'], [1, 4], '3110', ['C'], ['grub', 'glow'], 'c', 0.3, 1.5, 20, 'snatch', 1.0, 3, 5, 0.30, 2.0,
    'Fins like glass. Snatches at dawn when the ice sings.'),
  sp('frost-char', 'Frost Char', 'frostlight', 'salmonid', ['ledge'], [2, 6], '1023', ['N'], ['glow', 'grub'], 'c', 1.0, 6.0, 22, 'knock', 1.0, 6, 8, 0.35, 2.2,
    'A belly like a winter sunset. Takes a glow jig at night.'),
  sp('deepwater-sculpin', 'Deepwater Sculpin', 'frostlight', 'sculpin', ['deep'], 'bottom', '1111', [], ['grub', 'worm'], 'c', 0.1, 0.5, 30, 'rattle', 0.9, 2, 3, 0.10, 1.0,
    'A pale little goblin of the Black Deep\'s floor.'),
  sp('ice-pike', 'Ice Pike', 'frostlight', 'pike', ['ledge'], [1.5, 5], '3120', ['F'], ['plug', 'spoon'], 'u', 3.0, 15.0, 22, 'slide', 0.9, 10, 10, 0.50, 3.0,
    'A pale pike that hunts the Weed Ledge in the morning fog.'),
  sp('aurora-whitefish', 'Aurora Whitefish', 'frostlight', 'salmonid', ['ledge'], [3, 6], '0013', ['N'], ['glow'], 'u', 1.0, 5.0, 26, 'lift', 1.0, 6, 8, 0.25, 1.8,
    'Shimmers green and violet when the northern lights are up.', { auroraBonus: 2 }),
  sp('ribbon-burbot', 'Ribbon Burbot', 'frostlight', 'eel', ['deep'], 'bottom', '0013', ['N', 'S'], ['worm', 'glow'], 'u', 2.0, 10.0, 20, 'sink', 1.1, 8, 10, 0.30, 1.8,
    'A freshwater cod with one whisker that sinks the float slowly at night.'),
  sp('glacier-laker', 'Glacier Lake Trout', 'frostlight', 'salmonid', ['deep'], [5, 10], '1220', ['C'], ['spoon', 'plug'], 'u', 4.0, 20.0, 18, 'slide', 1.0, 14, 14, 0.45, 2.6,
    'Spotted like snowfall. Patrols the Black Deep in clear weather.'),
  sp('starlit-grayling', 'Starlit Grayling', 'frostlight', 'grayling', ['shelf'], [0.5, 2], '0003', ['N'], ['glow'], 'r', 1.0, 4.0, 40, 'knock', 1.0, 4, 7, 0.35, 2.2,
    'Its sail is full of stars. Rises only under the aurora.', { auroraOnly: true }),
  sp('midnight-muskie', 'Midnight Muskie', 'frostlight', 'pike', ['deep'], [3, 8], '0023', ['S', 'N'], ['plug'], 'r', 10.0, 40.0, 22, 'slide', 0.9, 20, 18, 0.60, 3.4,
    'Barred like reeds at night. The fish of ten thousand casts.'),
  sp('aurora-lanternjaw', 'Aurora Lanternjaw', 'frostlight', 'angler', ['deep'], [8, 10.5], '0003', ['N', 'C'], ['glow'], 'L', 12.0, 30.0, 50, 'sink', 1.1, 20, 30, 0.35, 2.0,
    'Carries its own light. Rises from the Black Deep only when the sky burns green.', { auroraOnly: true }),
];

export function speciesById(id) {
  return SPECIES_ROSTER.find((s) => s.id === id) || null;
}

export function speciesForWater(waterId) {
  return SPECIES_ROSTER.filter((s) => s.waterId === waterId);
}

export function bestPeriodForSpecies(species) {
  const order = ['dawn', 'day', 'dusk', 'night'];
  let best = 'dawn';
  let bestScore = -1;
  for (const p of order) {
    if (species.hours[p] > bestScore) {
      bestScore = species.hours[p];
      best = p;
    }
  }
  return best;
}
