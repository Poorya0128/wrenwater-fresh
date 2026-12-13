// Loads the five local game font faces and builds validated canvas font strings.

const REQUIRED_FACES = [
  '500 16px "WW Condensed"',
  '600 16px "WW Condensed"',
  '800 16px "WW Condensed"',
  '16px "WW Serif"',
  'italic 16px "WW Serif"',
];

const SERIF_STACK = '"WW Serif", Georgia, "Times New Roman", serif';
const CONDENSED_STACK = '"WW Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif';

/**
 * Waits for all five @font-face declarations to load, with a 4s timeout fallback.
 */
export async function loadGameFonts() {
  if (typeof document === 'undefined' || !document.fonts || typeof document.fonts.load !== 'function') {
    return { ok: false, loaded: [] };
  }

  let timeoutId = null;
  const loadAll = Promise.all(
    REQUIRED_FACES.map(async (spec) => {
      try {
        const list = await document.fonts.load(spec);
        if (!Array.isArray(list) || list.length === 0) {
          console.warn(`Font face did not match any @font-face rule: ${spec}`);
          return { spec, ok: false };
        }
        return { spec, ok: true };
      } catch (err) {
        console.warn(`Font face failed to load (${spec}):`, err);
        return { spec, ok: false };
      }
    }),
  );

  const timeoutPromise = new Promise((resolve) => {
    timeoutId = setTimeout(() => {
      console.warn('Timed out after 4s waiting for game fonts; continuing with fallback stack.');
      resolve(null);
    }, 4000);
  });

  const result = await Promise.race([loadAll, timeoutPromise]);
  if (timeoutId !== null) clearTimeout(timeoutId);
  if (result === null) {
    return { ok: false, loaded: [] };
  }
  return {
    ok: result.every((r) => r.ok),
    loaded: result.filter((r) => r.ok).map((r) => r.spec),
  };
}

/**
 * Returns a validated canvas font string for WW Serif (400) or WW Condensed (500, 600, 800).
 */
export function canvasFont(family, weight, sizePx, italic = false) {
  if (typeof sizePx !== 'number' || !Number.isFinite(sizePx) || sizePx <= 0) {
    throw new Error(`Invalid canvas font size: ${sizePx}`);
  }
  if (family === 'serif') {
    if (weight !== 400) {
      throw new Error(`WW Serif only supports weight 400, got ${weight}`);
    }
    const prefix = italic ? 'italic ' : '';
    return `${prefix}400 ${sizePx}px ${SERIF_STACK}`;
  }
  if (family === 'condensed') {
    if (weight !== 500 && weight !== 600 && weight !== 800) {
      throw new Error(`WW Condensed only supports weights 500, 600, 800, got ${weight}`);
    }
    if (italic) {
      throw new Error('WW Condensed does not have an italic font file');
    }
    return `${weight} ${sizePx}px ${CONDENSED_STACK}`;
  }
  throw new Error(`Unknown font family: ${family}`);
}
