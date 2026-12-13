// Fits #screen to the viewport, sizes canvases with bounded DPR, and converts pointer coordinates.

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 800;

/**
 * Fits `#screen` proportionally inside the window and sets backing dimensions on canvases.
 */
export function fitScreen(screenEl, canvases = []) {
  const scale = Math.min(window.innerWidth / LOGICAL_WIDTH, window.innerHeight / LOGICAL_HEIGHT);
  const safeScale = scale > 0 ? scale : 1;
  screenEl.style.transform = `translate(-50%, -50%) scale(${safeScale})`;

  const dpr = window.devicePixelRatio || 1;
  const k = Math.min(2.5, Math.max(0.5, safeScale * dpr));
  for (const canvas of canvases) {
    if (!canvas) continue;
    const targetW = Math.round(LOGICAL_WIDTH * k);
    const targetH = Math.round(LOGICAL_HEIGHT * k);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(k, 0, 0, k, 0, 0);
    }
  }
  return { scale: safeScale, k };
}

/**
 * Converts client coordinates into 1280x800 logical stage coordinates using getBoundingClientRect.
 */
export function toLogicalPoint(screenEl, clientX, clientY) {
  const rect = screenEl.getBoundingClientRect();
  const w = rect.width || LOGICAL_WIDTH;
  const h = rect.height || LOGICAL_HEIGHT;
  return {
    x: ((clientX - rect.left) * LOGICAL_WIDTH) / w,
    y: ((clientY - rect.top) * LOGICAL_HEIGHT) / h,
  };
}
