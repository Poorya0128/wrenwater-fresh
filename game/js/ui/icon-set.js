// Inline domain SVG icons (without xmlns) and deterministic paper-grain texture setup.

/**
 * Generates a subtle 128x128 paper grain PNG data URL and attaches it to `--paper-grain-url`.
 */
export function initPaperGrain(root = document.documentElement) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(128, 128);
  let state = 0x517cc1b7;
  for (let i = 0; i < img.data.length; i += 4) {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const val = ((t ^ (t >>> 14)) >>> 0) % 256;
    const warm = val > 128 ? 255 : 43;
    img.data[i] = warm;
    img.data[i + 1] = warm === 255 ? 245 : 33;
    img.data[i + 2] = warm === 255 ? 232 : 24;
    img.data[i + 3] = 15; // ~6% alpha paper grain
  }
  ctx.putImageData(img, 0, 0);
  root.style.setProperty('--paper-grain-url', `url("${canvas.toDataURL('image/png')}")`);
}

const ICONS = {
  fish: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12c3.5-4.2 8.5-5.5 13-2.5l3.5-3v11l-3.5-3C12.5 17.5 7.5 16.2 4 12Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="11.2" r="1.3" fill="currentColor"/></svg>`,
  hook: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14 4v9.5a4.5 4.5 0 0 1-9 0V11l2.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="4" r="1.5" fill="currentColor"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#F5C542" stroke="#9C6B12" stroke-width="2"/><circle cx="12" cy="12" r="6" stroke="#FFE7A3" stroke-width="1.3"/><path d="M12 8.5v7M10 10.5h4" stroke="#9C6B12" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v12.5H7.5A2.5 2.5 0 0 0 5 22V4.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 9h7M8.5 13h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  compass: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.9"/><path d="m14.8 9.2-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8Z" fill="currentColor"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  rod: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20 19 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="16" r="2.2" stroke="currentColor" stroke-width="1.6"/><path d="M19 4v7" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 2"/></svg>`,
  reel: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 5V3M17 17l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  line: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="5" width="12" height="14" rx="2" stroke="currentColor" stroke-width="2"/><path d="M6 9.5h12M6 14.5h12" stroke="currentColor" stroke-width="1.6"/></svg>`,
  lure: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><ellipse cx="11" cy="12" rx="6" ry="3.5" stroke="currentColor" stroke-width="2"/><path d="M17 12h3.5M11 15.5v3a2 2 0 0 1-4 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  float: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v4M12 16v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="11.5" rx="4" ry="5" stroke="currentColor" stroke-width="2"/><path d="M8.5 11.5h7" stroke="currentColor" stroke-width="1.8"/></svg>`,
  pass: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" stroke-width="2"/><path d="M8 10h8M8 14h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" stroke-width="2"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3.5 2.5 5.4 5.9.8-4.3 4.1 1.1 5.9-5.2-2.9-5.2 2.9 1.1-5.9-4.3-4.1 5.9-.8L12 3.5Z" fill="currentColor"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4 21 19.5H3L12 4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  mouseLeft: `<svg viewBox="0 0 16 18" fill="none" aria-hidden="true"><rect x="2" y="1.5" width="12" height="15" rx="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.5v6.5H2V7.5A6 6 0 0 1 8 1.5Z" fill="currentColor"/><path d="M2 8h12" stroke="currentColor" stroke-width="1.3"/></svg>`,
  clear: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#F5C542"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="#F5C542" stroke-width="2" stroke-linecap="round"/></svg>`,
  breezy: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 9h12.5a2.5 2.5 0 1 0-2.5-2.5M3 13.5h15a2.5 2.5 0 1 1-2.5 2.5M4 17.5h8" stroke="#7EC8F2" stroke-width="2" stroke-linecap="round"/></svg>`,
  drizzle: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.6-1A3.8 3.8 0 0 0 6.5 14.5Z" stroke="#BFB49B" stroke-width="1.8"/><path d="M8.5 17.5 7.5 20M12.5 17.5 11.5 20M16.5 17.5 15.5 20" stroke="#7EC8F2" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  fog: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9h16M6 13h14M3 17h15" stroke="#BFB49B" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  storm: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 14h11a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.6-1A3.8 3.8 0 0 0 6.5 14Z" stroke="#BFB49B" stroke-width="1.8"/><path d="m13 14-2.5 4h3l-2 4" stroke="#F5C542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  snow: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v16M5.1 8l13.8 8M18.9 8 5.1 16" stroke="#CFE8FF" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#CFE8FF"/></svg>`,
};

/**
 * Returns an inline SVG markup string (never containing xmlns) for a named UI icon.
 */
export function iconSvg(name, className = '') {
  const raw = ICONS[name] ?? ICONS.fish;
  if (!className) return raw;
  return raw.replace('<svg ', `<svg class="${className}" `);
}

/**
 * Returns the short gold squiggle SVG used under paper section headings (§4.1).
 */
export function squiggleSvg(width = 84) {
  return `<svg class="squiggle" viewBox="0 0 84 6" width="${width}" height="6" fill="none" aria-hidden="true"><path d="M1 3.5c9-2.8 18 2.8 27 0s18-2.8 27 0 18 2.8 28 0" stroke="#E0A030" stroke-width="2" stroke-linecap="round"/></svg>`;
}
