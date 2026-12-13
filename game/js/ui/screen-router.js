// Owns showing/hiding screens, fishing frame, overlays, transitions, and focus restoration (§6.11 & §4.14).

/**
 * Creates the #ui visibility and focus-trapping router (Layer 7 hub).
 */
export function createScreenRouter() {
  const containers = {
    fishing: document.getElementById('fishing-frame'),
    title: document.getElementById('title-screen'),
    map: document.getElementById('valley-map-screen'),
    shop: document.getElementById('tackle-shop-screen'),
    ledger: document.getElementById('day-ledger-screen'),
  };

  const overlays = {
    almanac: document.getElementById('almanac-overlay'),
    pause: document.getElementById('pause-overlay'),
    settings: document.getElementById('settings-overlay'),
    howto: document.getElementById('how-to-fish-overlay'),
  };

  let lastScreen = null;
  let lastOverlay = null;
  let focusBeforeOverlay = null;

  function showScreen(screenName) {
    if (lastScreen === screenName) return;
    lastScreen = screenName;
    for (const [name, node] of Object.entries(containers)) {
      if (!node) continue;
      const isShow = name === screenName;
      node.hidden = !isShow;
      node.classList.remove('screen-enter');
      if (isShow) {
        // Trigger a single CSS entrance without delaying clicks
        void node.offsetWidth;
        node.classList.add('screen-enter');
      }
    }
  }

  function showOverlay(overlayName) {
    if (lastOverlay === overlayName) return;
    if (!lastOverlay && overlayName) {
      focusBeforeOverlay = document.activeElement;
    }
    const closing = lastOverlay && !overlayName;
    lastOverlay = overlayName;

    for (const [name, node] of Object.entries(overlays)) {
      if (!node) continue;
      const isShow = name === overlayName;
      node.hidden = !isShow;
      node.classList.remove('overlay-enter');
      if (isShow) {
        void node.offsetWidth;
        node.classList.add('overlay-enter');
        const firstBtn = node.querySelector('button, input, [tabindex="0"]');
        firstBtn?.focus();
      }
    }

    if (closing && focusBeforeOverlay && typeof focusBeforeOverlay.focus === 'function' && document.contains(focusBeforeOverlay)) {
      focusBeforeOverlay.focus();
      focusBeforeOverlay = null;
    }
  }

  function setReduceMotion(flag) {
    const screen = document.getElementById('screen');
    if (screen) screen.classList.toggle('reduce-motion', Boolean(flag));
  }

  return {
    showScreen,
    showOverlay,
    setReduceMotion,
    overlayNode: (name) => overlays[name] || null,
    screenNode: (name) => containers[name] || null,
  };
}
