// Pure PhotoState definitions for shots.json and QA check pages (§8.1).

import { waterById } from '../data/waters.js';
import { speciesById } from '../data/species-roster.js';
import { itemById } from '../data/tackle-catalog.js';
import { buildHandTimeline, takeWindow } from '../fishing/float-reader.js';
import { newSave } from '../state/game-state.js';

function postcardWillowSave() {
  const save = newSave(77);
  save.day = 3;
  save.purse = 883;
  save.waterId = 'willow';
  save.minute = 1120;
  save.windSide = 1;
  save.weatherToday = { willow: 'breezy', frostlight: 'snow' };
  save.forecast = { willow: 'drizzle', frostlight: 'snow' };
  save.owned = [
    'willow-switch', 'reedcane',
    'tin-clicker', 'brass-purr',
    'cotton', 'clear-mono',
    'worm', 'bread', 'corn',
    'cork', 'feather',
  ];
  save.equipped = {
    rod: 'reedcane',
    reel: 'brass-purr',
    line: 'clear-mono',
    lure: 'corn',
    float: 'feather',
  };
  save.almanac = {
    'pebble-perch': { count: 2, bestWeightLb: 1.0, bestClass: 'M', stamps: ['FIRST'], firstDay: 1 },
    'lilypad-sunfish': { count: 1, bestWeightLb: 0.6, bestClass: 'M', stamps: ['FIRST'], firstDay: 1 },
    'silver-rudd': { count: 1, bestWeightLb: 0.7, bestClass: 'M', stamps: ['FIRST'], firstDay: 1 },
    'reedline-pike': { count: 1, bestWeightLb: 6.4, bestClass: 'M', stamps: ['FIRST'], firstDay: 2 },
    'dusk-bream': { count: 1, bestWeightLb: 1.8, bestClass: 'M', stamps: ['FIRST'], firstDay: 2 },
    'copper-carp': { count: 1, bestWeightLb: 4.1, bestClass: 'M', stamps: ['FIRST'], firstDay: 2 },
  };
  save.ledger.day = 3;
  save.ledger.startPurse = 883;
  save.orders = [
    { id: 'd3-o1', speciesId: 'dusk-bream', minWeightLb: 2.5, reward: 70, filledBy: null },
    { id: 'd3-o2', speciesId: 'reedline-pike', minWeightLb: 10.0, reward: 470, filledBy: null },
  ];
  return save;
}

function postcardFrostlightSave() {
  const save = newSave(99);
  save.day = 7;
  save.purse = 2340;
  save.waterId = 'frostlight';
  save.minute = 1420;
  save.unlockedWaters = ['willow', 'frostlight'];
  save.weatherToday = { willow: 'clear', frostlight: 'snow' };
  save.forecast = { willow: 'breezy', frostlight: 'clear' };
  save.aurora = true;
  save.owned = [
    'willow-switch', 'reedcane', 'heron-carbon',
    'tin-clicker', 'brass-purr', 'silver-hush',
    'cotton', 'clear-mono', 'greenbraid',
    'worm', 'grub', 'corn', 'glow',
    'cork', 'feather', 'lantern',
    'frostlight-sled',
  ];
  save.equipped = {
    rod: 'heron-carbon',
    reel: 'silver-hush',
    line: 'greenbraid',
    lure: 'glow',
    float: 'lantern',
  };

  const pre11Willow = [
    'pebble-perch', 'lilypad-sunfish', 'silver-rudd', 'dusk-bream', 'moss-tench',
    'reedline-pike', 'marsh-bass', 'copper-carp', 'whiskered-mudcat', 'willow-eel', 'ghost-koi',
  ];
  save.almanac = {};
  for (const id of pre11Willow) {
    const sp = speciesById(id);
    save.almanac[id] = { count: 2, bestWeightLb: sp.median, bestClass: 'M', stamps: ['FIRST'], firstDay: 2 };
  }
  save.almanac['frost-char'] = { count: 2, bestWeightLb: 3.1, bestClass: 'M', stamps: ['FIRST', 'HOUR'], firstDay: 5 };
  save.almanac['ice-smelt'] = { count: 2, bestWeightLb: 0.19, bestClass: 'M', stamps: ['FIRST', 'HOUR'], firstDay: 5 };
  // 8 HOUR stamps across the specified 8 species + 1 TROPHY on Pebble Perch => 13 + 8 + 1 = 22 stamps
  for (const hId of ['pebble-perch', 'silver-rudd', 'dusk-bream', 'copper-carp', 'whiskered-mudcat', 'willow-eel']) {
    save.almanac[hId].stamps.push('HOUR');
  }
  save.almanac['pebble-perch'].stamps.push('TROPHY');

  save.ledger.day = 7;
  save.ledger.startPurse = 2340;
  save.ledger.waters = ['frostlight'];
  save.orders = [
    { id: 'd7-o1', speciesId: 'ice-smelt', minWeightLb: 0.20, reward: 20, filledBy: null },
    { id: 'd7-o2', speciesId: 'ice-pike', minWeightLb: 11.0, reward: 510, filledBy: null },
  ];
  return save;
}

const FIVE_DAY3_CATCHES = [
  { waterId: 'willow', zoneId: 'lily', minute: 372, speciesId: 'pebble-perch', handId: 'knock', weightLb: 1.2, clean: false, perfect: false },
  { waterId: 'willow', zoneId: 'lily', minute: 460, speciesId: 'lilypad-sunfish', handId: 'rattle', weightLb: 0.7, clean: false, perfect: false },
  { waterId: 'willow', zoneId: 'lily', minute: 665, speciesId: 'silver-rudd', handId: 'snatch', weightLb: 0.9, clean: false, perfect: false },
  { waterId: 'willow', zoneId: 'reeds', minute: 980, speciesId: 'reedline-pike', handId: 'slide', weightLb: 4.6, clean: true, perfect: false },
  { waterId: 'willow', zoneId: 'reeds', minute: 1075, speciesId: 'dusk-bream', handId: 'lift', weightLb: 3.2, clean: false, perfect: true },
];

const THREE_EVENING_DAY3_CATCHES = [
  { waterId: 'willow', zoneId: 'reeds', minute: 1132, speciesId: 'copper-carp', handId: 'lift', weightLb: 6.2, clean: true, perfect: true },
  { waterId: 'willow', zoneId: 'hollow', minute: 1241, speciesId: 'whiskered-mudcat', handId: 'sink', weightLb: 5.4, clean: false, perfect: false },
  { waterId: 'willow', zoneId: 'lily', minute: 1272, speciesId: 'pebble-perch', handId: 'knock', weightLb: 1.5, clean: false, perfect: false },
];

function liftTraceSample() {
  return [
    { t: 8.2, downPx: 0, event: null },
    { t: 9.0, downPx: 6, event: 'dip' },
    { t: 9.6, downPx: 0, event: null },
    { t: 10.15, downPx: -7, event: 'lift' },
    { t: 11.44, downPx: -8, event: null },
  ];
}

function sinkTraceSample() {
  return [
    { t: 8.4, downPx: 0, event: null },
    { t: 9.1, downPx: 4, event: 'tap' },
    { t: 9.8, downPx: 1, event: null },
    { t: 10.6, downPx: 10, event: 'sink' },
    { t: 11.51, downPx: 16, event: null },
  ];
}

/**
 * Pure builder returning a complete PhotoState for scene name (§8.1).
 */
export function buildPhotoState(name) {
  if (name === 'cover') {
    return {
      name: 'cover',
      screen: 'fishing',
      waterId: 'willow',
      save: postcardWillowSave(),
      minute: 1120,
      weatherId: 'breezy',
      windSide: 1,
      aurora: false,
      catches: FIVE_DAY3_CATCHES,
      hideHeadline: false,
      animTime: 12.0,
      grain: false,
      session: {
        state: 'fighting',
        aimM: 22,
        landingM: 22,
        depthM: 3.5,
        fightSpec: {
          speciesId: 'copper-carp',
          weightLb: 6.2,
          startDistanceM: 22,
          clean: true,
        },
        fightOverrides: {
          T: 0.74,
          S: 0.58,
          distance: 23.5,
          mood: 'run',
          runDir: 1,
          tell: null,
          worstOverload: 0,
          worstSlack: 0,
          lastLean: -1,
          frozen: true,
        },
        trace: liftTraceSample(),
        traceWindow: { takeStart: 1.2, windowEnd: 2.18, strikeT: 1.44, strikeResult: 'clean' },
        leanOverride: -1,
      },
    };
  }

  if (name === 'ledger') {
    return {
      name: 'ledger',
      screen: 'ledger',
      waterId: 'willow',
      save: postcardWillowSave(),
      minute: 1290,
      weatherId: 'breezy',
      windSide: 1,
      aurora: false,
      castsToRecord: 34,
      catches: [...FIVE_DAY3_CATCHES, ...THREE_EVENING_DAY3_CATCHES],
      lostOutcomes: ['snapped'],
      forecasts: { willow: 'drizzle', frostlight: 'snow' },
      closeDayAtEnd: true,
      hideHeadline: true,
      animTime: 12.0,
      grain: false,
    };
  }

  if (name === 'shop') {
    return {
      name: 'shop',
      screen: 'shop',
      waterId: 'willow',
      save: postcardWillowSave(),
      minute: 1290,
      weatherId: 'breezy',
      windSide: 1,
      aurora: false,
      castsToRecord: 34,
      catches: [...FIVE_DAY3_CATCHES, ...THREE_EVENING_DAY3_CATCHES],
      lostOutcomes: ['snapped'],
      forecasts: { willow: 'drizzle', frostlight: 'snow' },
      closeDayAtEnd: true,
      sleepAfterClose: true,
      shopMinute: 370,
      shopOrders: [
        { id: 'd4-o1', speciesId: 'copper-carp', minWeightLb: 9.0, reward: 390, filledBy: null },
        { id: 'd4-o2', speciesId: 'reedline-pike', minWeightLb: 10.0, reward: 470, filledBy: null },
      ],
      selectedShopTab: 'rod',
      selectedShopItem: 'heron-carbon',
      hideHeadline: true,
      animTime: 12.0,
      grain: false,
    };
  }

  if (name === 'frostlight') {
    const frostPlayable = Boolean(waterById('frostlight')?.playable);
    if (!frostPlayable) {
      // Phase 1 night variant at Willow Dock until Step 3.7
      return {
        name: 'frostlight',
        screen: 'fishing',
        waterId: 'willow',
        save: postcardWillowSave(),
        minute: 1380,
        weatherId: 'clear',
        windSide: 1,
        aurora: false,
        catches: [
          ...FIVE_DAY3_CATCHES,
          { waterId: 'willow', zoneId: 'hollow', minute: 1380, speciesId: 'whiskered-mudcat', handId: 'sink', weightLb: 7.8, clean: true, perfect: true },
        ],
        hideHeadline: true,
        animTime: 12.0,
        grain: false,
        session: {
          state: 'showcase',
          aimM: 32,
          landingM: 32,
          depthM: 8.5,
          showcaseLastCatch: true,
          trace: sinkTraceSample(),
          traceWindow: { takeStart: 1.2, windowEnd: 2.1, strikeT: 1.51, strikeResult: 'clean' },
        },
      };
    }

    return {
      name: 'frostlight',
      screen: 'fishing',
      waterId: 'frostlight',
      save: postcardFrostlightSave(),
      minute: 1420,
      weatherId: 'snow',
      windSide: 1,
      aurora: true,
      catches: [
        { waterId: 'frostlight', zoneId: 'ledge', minute: 1215, speciesId: 'frost-char', handId: 'knock', weightLb: 3.4, clean: false, perfect: false },
        { waterId: 'frostlight', zoneId: 'shelf', minute: 1262, speciesId: 'ice-smelt', handId: 'rattle', weightLb: 0.21, clean: false, perfect: false },
        { waterId: 'frostlight', zoneId: 'deep', minute: 1300, speciesId: 'ribbon-burbot', handId: 'sink', weightLb: 6.1, clean: false, perfect: false },
        { waterId: 'frostlight', zoneId: 'ledge', minute: 1350, speciesId: 'aurora-whitefish', handId: 'lift', weightLb: 2.8, clean: false, perfect: false },
        { waterId: 'frostlight', zoneId: 'ledge', minute: 1385, speciesId: 'frost-char', handId: 'knock', weightLb: 4.2, clean: false, perfect: false },
        { waterId: 'frostlight', zoneId: 'deep', minute: 1420, speciesId: 'aurora-lanternjaw', handId: 'sink', weightLb: 14.2, clean: true, perfect: false },
      ],
      hideHeadline: true,
      animTime: 12.0,
      grain: false,
      session: {
        state: 'showcase',
        aimM: 34,
        landingM: 34,
        depthM: 8.5,
        showcaseLastCatch: true,
        trace: [
          { t: 10.0, downPx: 0, event: null },
          { t: 10.5, downPx: 4, event: 'tap' },
          { t: 11.2, downPx: 14, event: 'sink' },
          { t: 11.51, downPx: 16, event: 'take' },
        ],
        traceWindow: { takeStart: 1.2, windowEnd: 2.4, strikeT: 1.51, strikeResult: 'clean' },
      },
    };
  }

  return null;
}
