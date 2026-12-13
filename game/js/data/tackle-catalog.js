// Complete catalog of 31 tackle items across rods, reels, lines, lures, floats, and pass (§2.16).

export const RODS = [
  { id: 'willow-switch', kind: 'rod', name: 'Willow Switch', shortName: 'SWITCH', price: 0, reachM: 22, markWidth: 0.14, leanPower: 1.0, chargePeriod: 1.2, glowNight: false, blankHex: '#B98B5A', wrapHex: '#6B4426', note: 'Starter switch, 22 m reach' },
  { id: 'reedcane', kind: 'rod', name: 'Reedcane Rod', shortName: 'REEDCANE', price: 300, reachM: 26, markWidth: 0.16, leanPower: 1.05, chargePeriod: 1.2, glowNight: false, blankHex: '#C9B26B', wrapHex: '#7A5A2E', note: '26 m reach · reaches Reed Drop-off' },
  { id: 'ashwood', kind: 'rod', name: 'Ashwood Caster', shortName: 'ASHWOOD', price: 700, reachM: 30, markWidth: 0.18, leanPower: 1.1, chargePeriod: 1.2, glowNight: false, blankHex: '#D8B07A', wrapHex: '#3B2A1E', note: '30 m reach · enters Sunken Hollow' },
  { id: 'heron-carbon', kind: 'rod', name: 'Heron Carbon', shortName: 'HERON', price: 1450, reachM: 35, markWidth: 0.22, leanPower: 1.25, chargePeriod: 1.2, glowNight: false, blankHex: '#2E3440', wrapHex: '#1FA6A6', note: '35 m reach · reaches Black Deep' },
  { id: 'starlit-spey', kind: 'rod', name: 'Starlit Spey', shortName: 'SPEY', price: 3600, reachM: 41, markWidth: 0.26, leanPower: 1.4, chargePeriod: 1.4, glowNight: true, blankHex: '#3B3F7A', wrapHex: '#C9D3E6', note: '41 m reach · calm 1.4 s meter' },
];

export const REELS = [
  { id: 'tin-clicker', kind: 'reel', name: 'Tin Clicker', shortName: 'CLICKER', price: 0, speed: 1.6, smooth: 1.0, dragAt: 0.99, slip: 0.75, takeBonus: 0, bonusHands: [], colorHex: '#9AA3AE', note: 'Loud click · slips late at 99%' },
  { id: 'brass-purr', kind: 'reel', name: 'Brass Purr', shortName: 'PURR', price: 400, speed: 2.0, smooth: 0.92, dragAt: 0.97, slip: 0.5, takeBonus: 0, bonusHands: [], colorHex: '#C9A04A', note: 'Smooth brass drag at 97%' },
  { id: 'cedar-centrepin', kind: 'reel', name: 'Cedar Centrepin', shortName: 'CEDAR', price: 850, speed: 1.8, smooth: 0.8, dragAt: 0.95, slip: 0.4, takeBonus: 0, bonusHands: [], colorHex: '#8A5A3C', note: 'Gentle pull · 95% drag' },
  { id: 'silver-hush', kind: 'reel', name: 'Silver Hush', shortName: 'HUSH', price: 1600, speed: 2.6, smooth: 0.85, dragAt: 0.94, slip: 0.35, takeBonus: 0, bonusHands: [], colorHex: '#D8DEE8', note: 'Fast 2.6 m/s · 94% drag' },
  { id: 'stillwater', kind: 'reel', name: 'Stillwater Baitrunner', shortName: 'STILLWATER', price: 2800, speed: 2.4, smooth: 0.78, dragAt: 0.92, slip: 0.3, takeBonus: 0.2, bonusHands: ['lift', 'sink'], colorHex: '#2FB5A8', note: '+0.20 s window on Lift & Sink' },
];

export const LINES = [
  { id: 'cotton', kind: 'line', name: 'Cotton Thread', shortName: 'COTTON', price: 0, strengthLb: 6, stealth: 0.8, colorHex: '#F3EBDD', opacity: 1.0, glowNight: false, note: '6 lb test · 80% stealth' },
  { id: 'clear-mono', kind: 'line', name: 'Clearwater Mono', shortName: 'MONO', price: 250, strengthLb: 10, stealth: 0.95, colorHex: '#CFE8FF', opacity: 0.95, glowNight: false, note: '10 lb test · 95% stealth' },
  { id: 'fluoro-ghost', kind: 'line', name: 'Fluoro Ghost', shortName: 'FLUORO', price: 600, strengthLb: 12, stealth: 1.0, colorHex: '#E6F7FF', opacity: 0.5, glowNight: false, note: '12 lb test · 100% invisible' },
  { id: 'greenbraid', kind: 'line', name: 'Greenbraid', shortName: 'BRAID', price: 900, strengthLb: 20, stealth: 0.85, colorHex: '#6FAF6A', opacity: 1.0, glowNight: false, note: '20 lb test · heavy carp & pike' },
  { id: 'iron-braid', kind: 'line', name: 'Iron Braid', shortName: 'IRON', price: 1500, strengthLb: 30, stealth: 0.85, colorHex: '#F28C5B', opacity: 1.0, glowNight: false, note: '30 lb test · muskie & deep fish' },
  { id: 'moonsilk', kind: 'line', name: 'Moonsilk', shortName: 'MOONSILK', price: 3000, strengthLb: 40, stealth: 1.0, colorHex: '#BFF6FF', opacity: 1.0, glowNight: true, note: '40 lb test · 100% stealth · night glow' },
];

export const LURES = [
  { id: 'worm', kind: 'lure', name: 'Garden Worm', shortName: 'WORM', price: 0, defaultDepthM: 1.5, minDepthM: 0.5, sinkSpeed: 0.6, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['perch', 'disc', 'minnow', 'carp', 'catfish', 'eel', 'sculpin', 'salmonid'], note: 'All-round live worm · 0.5 m+' },
  { id: 'bread', kind: 'lure', name: 'Bread Flake', shortName: 'BREAD', price: 40, defaultDepthM: 0.6, minDepthM: 0.3, sinkSpeed: 0.2, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['minnow', 'carp'], note: 'Slow-sinking flake · 0.3 m+' },
  { id: 'grub', kind: 'lure', name: 'Red Grub', shortName: 'GRUB', price: 60, defaultDepthM: 1.0, minDepthM: 0.5, sinkSpeed: 0.5, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['perch', 'disc', 'grayling', 'sculpin', 'salmonid', 'minnow'], note: 'Bright winter & perch grub' },
  { id: 'corn', kind: 'lure', name: 'Sweetcorn Dough', shortName: 'CORN', price: 90, defaultDepthM: 3.0, minDepthM: 0.5, sinkSpeed: 0.4, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['carp', 'minnow'], note: 'Bream, tench & carp dough' },
  { id: 'cricket', kind: 'lure', name: 'Cricket Fly', shortName: 'CRICKET', price: 120, defaultDepthM: 0.2, minDepthM: 0.2, sinkSpeed: 0, surfaceOnly: true, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['minnow', 'disc', 'percoid'], note: 'Surface fly · fixed at 0.2 m' },
  { id: 'spoon', kind: 'lure', name: 'Silver Spoon', shortName: 'SPOON', price: 220, defaultDepthM: 3.0, minDepthM: 1.0, sinkSpeed: 1.2, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['pike', 'salmonid', 'percoid'], note: 'Flashing blade for predators' },
  { id: 'shrimp', kind: 'lure', name: 'Shrimp Jig', shortName: 'SHRIMP', price: 260, defaultDepthM: 8.0, minDepthM: 0.2, sinkSpeed: 1.0, surfaceOnly: false, bottomOnly: true, nightBonus: 1.0, alsoTakes: ['sculpin', 'percoid', 'eel', 'catfish'], note: 'Bottom jig · rests on lakebed' },
  { id: 'plug', kind: 'lure', name: 'Minnow Plug', shortName: 'PLUG', price: 320, defaultDepthM: 2.0, minDepthM: 0.5, sinkSpeed: 0.8, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['pike', 'percoid', 'salmonid'], note: 'Diving lure · pike, bass & muskie' },
  { id: 'glow', kind: 'lure', name: 'Glow Jig', shortName: 'GLOW JIG', price: 540, defaultDepthM: 7.0, minDepthM: 1.0, sinkSpeed: 1.4, surfaceOnly: false, bottomOnly: false, nightBonus: 1.5, alsoTakes: ['salmonid', 'eel', 'angler', 'minnow', 'grayling'], note: 'Glows · ×1.5 lure match at night' },
  { id: 'gold', kind: 'lure', name: 'Golden Corn', shortName: 'GOLD CORN', price: 1200, defaultDepthM: 6.0, minDepthM: 1.0, sinkSpeed: 0.5, surfaceOnly: false, bottomOnly: false, nightBonus: 1.0, alsoTakes: ['carp'], note: 'Sparkles underwater · koi & legends' },
];

export const FLOATS = [
  { id: 'cork', kind: 'float', name: 'Cork Classic', shortName: 'CORK', price: 0, amplitude: 1.0, windowBonus: 0, waveFactor: 1.0, glowNight: false, note: 'Balanced 1.0× cork float' },
  { id: 'feather', kind: 'float', name: 'Feather Float', shortName: 'FEATHER', price: 200, amplitude: 1.8, windowBonus: 0.08, waveFactor: 1.2, glowNight: false, note: '1.8× bite show · +0.08 s take' },
  { id: 'slider', kind: 'float', name: 'Slider Float', shortName: 'SLIDER', price: 450, amplitude: 1.2, windowBonus: 0.05, waveFactor: 0.4, glowNight: false, note: '0.4× wave noise · steady in wind' },
  { id: 'lantern', kind: 'float', name: 'Lantern Float', shortName: 'LANTERN', price: 800, amplitude: 1.4, windowBonus: 0.12, waveFactor: 1.0, glowNight: true, note: 'Glows & flashes at night · +0.12 s' },
];

export const PASSES = [
  { id: 'frostlight-sled', kind: 'pass', name: 'Frostlight Sled Pass', shortName: 'SLED PASS', price: 1200, unlocksWater: 'frostlight', note: 'Unlocks Frostlight Shelf ice fishing' },
];

export const TACKLE_CATALOG = [
  ...RODS,
  ...REELS,
  ...LINES,
  ...LURES,
  ...FLOATS,
  ...PASSES,
];

export const STARTER_OWNED = [
  'willow-switch',
  'tin-clicker',
  'cotton',
  'worm',
  'cork',
];

export const STARTER_EQUIPPED = {
  rod: 'willow-switch',
  reel: 'tin-clicker',
  line: 'cotton',
  lure: 'worm',
  float: 'cork',
};

export function itemById(id) {
  return TACKLE_CATALOG.find((item) => item.id === id) || null;
}

export function itemsByKind(kind) {
  return TACKLE_CATALOG.filter((item) => item.kind === kind);
}
