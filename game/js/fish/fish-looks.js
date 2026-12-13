// Species visual definitions for all 24 fish (§3.16).

export const FISH_LOOKS = {
  'pebble-perch': {
    back: '#5E6B2E', side: '#C9B24A', belly: '#F2E6C2', fin: '#E2763A', iris: '#E8B54A',
    patterns: [{ type: 'bars', count: 6, color: '#3B3F1E', alpha: 0.55 }],
    spinyEdge: '#3B3F1E',
    lowerFinColor: '#E2763A',
  },
  'lilypad-sunfish': {
    back: '#3F7A6E', side: '#7CC0A8', belly: '#F2A24A', fin: '#5E9A8A', iris: '#C9483A',
    patterns: [{ type: 'spots', count: 18, color: '#E8D06A', region: 'upper', rMin: 1.2, rMax: 2.4 }],
    earFlap: { fill: '#1E2A2A', rim: '#D9544D' },
    cheekLines: '#9FF0E0',
  },
  'silver-rudd': {
    back: '#4F6B5A', side: '#D8DCD2', belly: '#F4F1EA', fin: '#D9443A', iris: '#E0A030',
    patterns: [{ type: 'sheen', from: '#FFFFFF', to: '#E8D27A', alpha: 0.25 }],
  },
  'dusk-bream': {
    px: 84, aspect: 0.45, barbels: 0, mouthStyle: 'small',
    back: '#5A4F3A', side: '#C9B07A', belly: '#EFE3C8', fin: '#6A5A44', iris: '#D8C27A',
    patterns: [{ type: 'scales', rows: 6, cols: 12, color: '#8A7650', alpha: 0.35 }],
  },
  'moss-tench': {
    px: 90, aspect: 0.34, tail: 'rounded',
    back: '#2F4A26', side: '#6E8F3A', belly: '#C9C27A', fin: '#2F4A26', iris: '#E5533D',
    patterns: [
      { type: 'scales', rows: 8, cols: 16, color: '#1F341A', alpha: 0.2 },
      { type: 'sheen', from: '#C9E07A', to: '#C9E07A', alpha: 0.12 },
    ],
    roundedFins: true,
  },
  'reedline-pike': {
    back: '#3F5A2E', side: '#7E9A4A', belly: '#F0EBD2', fin: '#B8943A', iris: '#E8C04A',
    patterns: [{ type: 'spots', count: 24, color: '#E8E2B0', region: 'all', bean: true, alpha: 0.7 }],
    finBlotches: '#3B4220',
  },
  'marsh-bass': {
    back: '#3E5A2A', side: '#9CB06A', belly: '#F2EFD8', fin: '#6E7F3A', iris: '#C9483A',
    patterns: [{ type: 'darkBand', color: '#2A3A1E', alpha: 0.72 }],
  },
  'copper-carp': {
    px: 136, aspect: 0.37,
    back: '#5C3C18', side: '#CC8432', belly: '#F7DF9E', fin: '#B85C22', iris: '#F5C442',
    patterns: [
      { type: 'scales', rows: 7, cols: 13, color: '#6E4114', highlight: '#FFD88A', alpha: 0.52 },
      { type: 'sheen', from: '#FFE09E', to: '#F6C77A', alpha: 0.18 },
    ],
  },
  'whiskered-mudcat': {
    back: '#3A3F44', side: '#6E747A', belly: '#D8D4C8', fin: '#4A4F54', iris: '#C9B07A',
    patterns: [{ type: 'mottled', count: 14, color: '#2A2E33', alpha: 0.4 }],
  },
  'willow-eel': {
    back: '#3A4A2A', side: '#7A8A4A', belly: '#D8D0A0', fin: '#4A5A34', iris: '#E0C04A',
    patterns: [{ type: 'sheen', from: '#9CB86A', to: '#4A5A34', alpha: 0.16 }],
  },
  'ghost-koi': {
    px: 100, pectoralLen: 0.42,
    back: '#F4F1EA', side: '#F4F1EA', belly: '#F8F6F0', fin: '#F4ECE0', finAlpha: 0.7, iris: '#2B2B35',
    patterns: [
      { type: 'patches', count: 5, color: '#F2732E', alpha: 0.9 },
      { type: 'patches', count: 2, color: '#2B2B35', small: true, alpha: 0.85 },
    ],
    dawnGlow: '#FFFDF5',
  },
  'old-gilt-jaw': {
    px: 200, aspect: 0.38,
    back: '#7A5A1E', side: '#E0A030', belly: '#FFE7A3', fin: '#C98A2A', iris: '#FFF1D0',
    patterns: [
      { type: 'scales', rows: 7, cols: 14, color: '#9C6B12', highlight: '#FFE7A3', alpha: 0.5 },
    ],
    mossBlobs: 4,
    scarLine: true,
    curledBarbels: true,
    frayedFins: true,
    glowColor: '#FFE7A3',
    glowAlpha: 0.12,
  },
  'ice-smelt': {
    px: 34, bodyAlpha: 0.85,
    back: '#5A7A8A', side: '#D8E8F0', belly: '#F4F8FA', fin: '#C8D8E0', finAlpha: 0.5, iris: '#2B2B35',
    patterns: [
      { type: 'stripe', yFrac: -0.04, thick: 0.16, color: '#9FE8FF', alpha: 0.75 },
      { type: 'glowdots', count: 6, color: '#9FFFFF', nightOnly: true },
    ],
  },
  'frost-perch': {
    px: 52,
    back: '#3E5A4A', side: '#C9C27A', belly: '#F2EEDA', fin: '#E2763A', iris: '#E8C04A',
    patterns: [
      { type: 'bars', count: 6, color: '#2A3A2E', alpha: 0.55 },
      { type: 'sheen', from: '#E8F8FF', to: '#E8F8FF', alpha: 0.12 },
    ],
  },
  'glass-cisco': {
    px: 60,
    back: '#3A5A7A', side: '#D8E2EC', belly: '#F4F6F8', fin: '#B8C8D8', finAlpha: 0.6, iris: '#C9D3E6',
    patterns: [{ type: 'sheen', from: '#E8F0FF', to: '#9FE8FF', alpha: 0.25 }],
  },
  'frost-char': {
    px: 84,
    back: '#2F3F4A', side: '#7A8A8A', belly: '#F2763A', fin: '#E5533D', iris: '#E8C04A',
    patterns: [{ type: 'spots', count: 18, color: '#F4D8C8', region: 'all', rMin: 1.4, rMax: 2.8 }],
    whiteFinEdges: true,
  },
  'deepwater-sculpin': {
    px: 38,
    back: '#6A6A7A', side: '#A8A8B8', belly: '#E8E8F0', fin: '#8A8A9A', iris: '#C9D3E6',
    patterns: [{ type: 'mottled', count: 10, color: '#4A4A5A', alpha: 0.45 }],
  },
  'ice-pike': {
    px: 120,
    back: '#4A6A6A', side: '#9AB8B0', belly: '#F0F4F2', fin: '#A8B898', iris: '#E8C04A',
    patterns: [
      { type: 'spots', count: 22, color: '#E8F4EC', region: 'all', bean: true, alpha: 0.72 },
      { type: 'sheen', from: '#E8F8FF', to: '#CFE8FF', alpha: 0.14 },
    ],
  },
  'aurora-whitefish': {
    px: 74, mouthStyle: 'small',
    back: '#4A6A7A', side: '#D8E4EC', belly: '#F4F8FA', fin: '#A8C0CC', iris: '#C9D3E6',
    patterns: [{ type: 'sheen', from: '#7FFFD0', to: '#9FA8FF', alpha: 0.25 }],
  },
  'ribbon-burbot': {
    px: 110, barbels: 1,
    back: '#4A4A2E', side: '#8A8A5A', belly: '#D8D4B8', fin: '#5A5A3A', iris: '#C9B07A',
    patterns: [{ type: 'mottled', count: 16, color: '#2E2E1E', alpha: 0.5 }],
  },
  'glacier-laker': {
    px: 120, tail: 'forked',
    back: '#3A4A44', side: '#8A9A90', belly: '#E8ECE8', fin: '#C9783A', iris: '#E8C04A',
    patterns: [{ type: 'spots', count: 50, color: '#E8F0E8', region: 'all', rMin: 1.0, rMax: 2.2 }],
    whiteFinEdges: true,
  },
  'starlit-grayling': {
    px: 76,
    back: '#2A3A5A', side: '#8A9AC8', belly: '#E8ECF8', fin: '#9A7BFF', iris: '#C9D3E6',
    patterns: [{ type: 'sheen', from: '#9A7BFF', to: '#CFE8FF', alpha: 0.18 }],
    sailGlowDots: 10,
    nightGlow: '#9A7BFF',
  },
  'midnight-muskie': {
    px: 170,
    back: '#2F3F3A', side: '#7A8A6A', belly: '#E8E8D8', fin: '#8A6A3A', iris: '#E8C04A',
    patterns: [{ type: 'bars', count: 12, color: '#1E2A24', alpha: 0.65 }],
  },
  'aurora-lanternjaw': {
    back: '#1A2440', side: '#2A3A64', belly: '#3A4A7A', fin: '#24345F', iris: '#7FFFD0',
    patterns: [{ type: 'glowdots', count: 14, color: '#7FFFD0', nightOnly: false }],
    teethColor: '#E8F0FF',
    bulbColor: '#7FFFD0',
    auroraCycle: true,
  },
};

export function lookById(speciesId) {
  return FISH_LOOKS[speciesId] || null;
}
