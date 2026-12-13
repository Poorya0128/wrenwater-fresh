// Owns #live-announcer polite ARIA announcements (§6.11).

/**
 * Creates a deduplicated ARIA live-region announcer controller.
 */
export function createLiveAnnouncer(el) {
  let lastText = '';

  function announce(text) {
    if (!el || !text) return;
    if (text === lastText) {
      el.textContent = '';
    }
    el.textContent = text;
    lastText = text;
  }

  return { announce };
}
