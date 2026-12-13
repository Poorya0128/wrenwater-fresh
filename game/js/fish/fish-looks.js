// Species visual definitions for all 24 fish (§3.16).

export const FISH_LOOKS = {
  'pebble-perch': {
    back: '#4E7A30', side: '#F2C848', belly: '#FAF0C8', fin: '#F26028', iris: '#F5C442',
    patterns: [{ type: 'bars', count: 6, color: '#263014', alpha: 0.78 }],
    spinyEdge: '#263014',
    lowerFinColor: '#F26028',
  },
  'lilypad-sunfish': {
    back: '#2D8B86', side: '#5AD2BC', belly: '#FF9C38', fin: '#48B09A', iris: '#D64234',
    patterns: [{ type: 'spots', count: 18, color: '#FFE066', region: 'upper', rMin: 1.5, rMax: 2.8 }],
    earFlap: { fill: '#182A2B', rim: '#EB4238' },
    cheekLines: '#8CF5EE',
  },
  'silver-rudd': {
    back: '#3F6E8C', side: '#E8EEF2', belly: '#FAFCFF', fin: '#E83630', iris: '#E8A832',
    patterns: [{ type: 'sheen', from: '#FFFFFF', to: '#F2DA7E', alpha: 0.32 }],
  },
  'dusk-bream': {
    px: 84, aspect: 0.45, barbels: 0, mouthStyle: 'small',
    back: '#6B4E42', side: '#DEC286', belly: '#F7ECD2', fin: '#965C3B', iris: '#E5CE82',
    patterns: [{ type: 'scales', rows: 6, cols: 12, color: '#8A6C44', alpha: 0.45 }],
  },
  'moss-tench': {
    px: 90, aspect: 0.34, tail: 'rounded',
    back: '#265B34', side: '#8BB03E', belly: '#EAD87A', fin: '#356838', iris: '#F24830',
    patterns: [
      { type: 'scales', rows: 8, cols: 16, color: '#1A381D', alpha: 0.28 },
      { type: 'sheen', from: '#D4EC7A', to: '#D4EC7A', alpha: 0.16 },
    ],
    roundedFins: true,
  },
  'reedline-pike': {
    back: '#28645A', side: '#5EAE94', belly: '#F2F4DC', fin: '#E28C32', iris: '#F0C646',
    patterns: [{ type: 'spots', count: 24, color: '#FFF4A8', region: 'all', bean: true, alpha: 0.88 }],
    finBlotches: '#384624',
  },
  'marsh-bass': {
    back: '#3C6E34', side: '#B8D078', belly: '#F8F5DF', fin: '#7C9442', iris: '#D64234',
    patterns: [{ type: 'darkBand', color: '#1E2E22', alpha: 0.84 }],
  },
  'copper-carp': {
    px: 136, aspect: 0.37,
    back: '#6B3612', side: '#E28A30', belly: '#FFE7A3', fin: '#CC5A1E', iris: '#F5C442',
    patterns: [
      { type: 'scales', rows: 7, cols: 13, color: '#754112', highlight: '#FFE096', alpha: 0.56 },
      { type: 'sheen', from: '#FFE8A6', to: '#F8CA7A', alpha: 0.22 },
    ],
  },
  'whiskered-mudcat': {
    back: '#36465C', side: '#6E849C', belly: '#EADCC0', fin: '#485A70', iris: '#D6BE7A',
    patterns: [{ type: 'mottled', count: 14, color: '#222D3D', alpha: 0.55 }],
  },
  'willow-eel': {
    back: '#3B5E3A', side: '#8CA852', belly: '#EFE296', fin: '#4C6E3B', iris: '#ECC84A',
    patterns: [{ type: 'sheen', from: '#A8CA68', to: '#4C6E3B', alpha: 0.20 }],
  },
  'ghost-koi': {
    px: 100, pectoralLen: 0.42,
    back: '#FAF8F2', side: '#FAF8F2', belly: '#FFFFFF', fin: '#FAF2E6', finAlpha: 0.78, iris: '#222630',
    patterns: [
      { type: 'patches', count: 5, color: '#FF5D26', alpha: 0.95 },
      { type: 'patches', count: 2, color: '#222630', small: true, alpha: 0.90 },
    ],
    dawnGlow: '#FFFDF5',
  },
  'old-gilt-jaw': {
    px: 200, aspect: 0.38,
    back: '#875B14', side: '#F2B430', belly: '#FFF0B5', fin: '#D98E24', iris: '#FFF4D4',
    patterns: [
      { type: 'scales', rows: 7, cols: 14, color: '#9C6B12', highlight: '#FFF0B5', alpha: 0.56 },
    ],
    mossBlobs: 4,
    scarLine: true,
    curledBarbels: true,
    frayedFins: true,
    glowColor: '#FFE7A3',
    glowAlpha: 0.14,
  },
  'ice-smelt': {
    px: 34, bodyAlpha: 0.88,
    back: '#4C8BB5', side: '#C2ECFF', belly: '#F4FAFF', fin: '#AEDCF2', finAlpha: 0.58, iris: '#222836',
    patterns: [
      { type: 'stripe', yFrac: -0.04, thick: 0.16, color: '#7CF2FF', alpha: 0.85 },
      { type: 'glowdots', count: 6, color: '#8CFFFF', nightOnly: true },
    ],
  },
  'frost-perch': {
    px: 52,
    back: '#2B6A64', side: '#E8DA6E', belly: '#F8F4D8', fin: '#F06E38', iris: '#F0C646',
    patterns: [
      { type: 'bars', count: 6, color: '#1E332C', alpha: 0.68 },
      { type: 'sheen', from: '#E8FAFF', to: '#E8FAFF', alpha: 0.16 },
    ],
  },
  'glass-cisco': {
    px: 60,
    back: '#3668A8', side: '#D4E4F8', belly: '#F6FAFF', fin: '#9CC4E8', finAlpha: 0.65, iris: '#CFE0F5',
    patterns: [{ type: 'sheen', from: '#E8F2FF', to: '#8CE8FF', alpha: 0.34 }],
  },
  'frost-char': {
    px: 84,
    back: '#224258', side: '#6C92A8', belly: '#FF6B32', fin: '#F04632', iris: '#F0C646',
    patterns: [{ type: 'spots', count: 18, color: '#FFE4D2', region: 'all', rMin: 1.5, rMax: 3.0 }],
    whiteFinEdges: true,
  },
  'deepwater-sculpin': {
    px: 38,
    back: '#6E587A', side: '#A894B4', belly: '#F0E4EC', fin: '#8C789C', iris: '#D4C8EB',
    patterns: [{ type: 'mottled', count: 10, color: '#463652', alpha: 0.56 }],
  },
  'ice-pike': {
    px: 120,
    back: '#2F6E7A', side: '#7EC4C8', belly: '#F2FAFC', fin: '#D4B86E', iris: '#F0C646',
    patterns: [
      { type: 'spots', count: 22, color: '#F2FCFF', region: 'all', bean: true, alpha: 0.84 },
      { type: 'sheen', from: '#E8FAFF', to: '#BFE4FF', alpha: 0.18 },
    ],
  },
  'aurora-whitefish': {
    px: 74, mouthStyle: 'small',
    back: '#3A7A8C', side: '#E4F2F8', belly: '#F6FAFC', fin: '#9CC8D8', iris: '#CFE0F5',
    patterns: [{ type: 'sheen', from: '#68FFCC', to: '#B094FF', alpha: 0.36 }],
  },
  'ribbon-burbot': {
    px: 110, barbels: 1,
    back: '#6B5228', side: '#B8984C', belly: '#EFE2B8', fin: '#7C6232', iris: '#D6BA74',
    patterns: [{ type: 'mottled', count: 16, color: '#382812', alpha: 0.65 }],
  },
  'glacier-laker': {
    px: 120, tail: 'forked',
    back: '#2A5652', side: '#8CB8B2', belly: '#ECF4F2', fin: '#E87834', iris: '#F0C646',
    patterns: [{ type: 'spots', count: 50, color: '#F0FAF6', region: 'all', rMin: 1.1, rMax: 2.4 }],
    whiteFinEdges: true,
  },
  'starlit-grayling': {
    px: 76,
    back: '#2A3E7A', side: '#7E8EE0', belly: '#ECF0FC', fin: '#B672FF', iris: '#D4DCFA',
    patterns: [{ type: 'sheen', from: '#B672FF', to: '#BFE4FF', alpha: 0.28 }],
    sailGlowDots: 12,
    nightGlow: '#B672FF',
  },
  'midnight-muskie': {
    px: 170,
    back: '#224A46', side: '#9CB07E', belly: '#ECF0DC', fin: '#C96432', iris: '#F0C646',
    patterns: [{ type: 'bars', count: 12, color: '#162624', alpha: 0.78 }],
  },
  'aurora-lanternjaw': {
    back: '#1A2854', side: '#324E8C', belly: '#4668AD', fin: '#2A4278', iris: '#7FFFD0',
    patterns: [{ type: 'glowdots', count: 14, color: '#7FFFD0', nightOnly: false }],
    teethColor: '#E8F4FF',
    bulbColor: '#7FFFD0',
    auroraCycle: true,
  },
};

export function lookById(speciesId) {
  return FISH_LOOKS[speciesId] || null;
}
