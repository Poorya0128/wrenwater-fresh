// Stage camera shake arbitration (strongest active wins) and landing freeze zoom (§3.12).

/**
 * Manages stage camera shake and landing zoom without overlapping additive shake spikes.
 */
export function createStageCamera() {
  let shakeAmp = 0;
  let shakeTimeLeft = 0;
  let shakeDuration = 0.1;
  let zoomTimeLeft = 0;
  let zoomFocus = { x: 480, y: 280 };

  function triggerShake(amplitudePx, durationSec, reduceMotion = false) {
    if (reduceMotion) return;
    // Strongest active shake wins; never sum multiple overlapping shakes
    const currentRemaining = shakeTimeLeft > 0 ? shakeAmp * (shakeTimeLeft / shakeDuration) : 0;
    if (amplitudePx >= currentRemaining) {
      shakeAmp = amplitudePx;
      shakeDuration = Math.max(0.05, durationSec);
      shakeTimeLeft = shakeDuration;
    }
  }

  function triggerLandingZoom(focusX, focusY, durationSec = 0.25, reduceMotion = false) {
    if (reduceMotion) return;
    zoomFocus = { x: focusX, y: focusY };
    zoomTimeLeft = durationSec;
  }

  function step(dt) {
    if (shakeTimeLeft > 0) {
      shakeTimeLeft = Math.max(0, shakeTimeLeft - dt);
    }
    if (zoomTimeLeft > 0) {
      zoomTimeLeft = Math.max(0, zoomTimeLeft - dt);
    }
  }

  function getTransform(animTime) {
    let offsetX = 0;
    let offsetY = 0;
    if (shakeTimeLeft > 0) {
      const mag = shakeAmp * (shakeTimeLeft / shakeDuration);
      offsetX = Math.sin(animTime * 91.3) * mag;
      offsetY = Math.cos(animTime * 73.7) * mag * 0.7;
    }
    const zoom = zoomTimeLeft > 0 ? 1.04 : 1.0;
    return { offsetX, offsetY, zoom, zoomFocus };
  }

  return { triggerShake, triggerLandingZoom, step, getTransform };
}
