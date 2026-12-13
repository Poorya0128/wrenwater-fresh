// Owns #pause-overlay: Resume, How to Fish, Settings, Travel (ready only), End the Day, Quit to Title (§4.13).

/**
 * Creates the #pause-overlay controller.
 */
export function createPauseMenu({ el, onResume, onHowTo, onSettings, onTravel, onEndDay, onQuit }) {
  function render({ sessionState, canTravel }) {
    if (!el) return;
    const travelHtml = sessionState === 'ready'
      ? `<button type="button" class="btn btn-secondary" data-pause="travel" ${canTravel ? '' : 'disabled'}>TRAVEL</button>`
      : '';
    const canEndDay = sessionState === 'ready' || sessionState === 'waiting';

    el.innerHTML = `
      <div class="pause-panel ink-panel">
        <h2 class="pause-title">Paused</h2>
        <button type="button" class="btn btn-primary" data-pause="resume">RESUME</button>
        <button type="button" class="btn btn-ghost-dark" data-pause="howto">HOW TO FISH</button>
        <button type="button" class="btn btn-ghost-dark" data-pause="settings">SETTINGS</button>
        ${travelHtml}
        <button type="button" class="btn btn-secondary" data-pause="end-day" ${canEndDay ? '' : 'disabled'}>END THE DAY</button>
        <button type="button" class="btn btn-ghost-dark" data-pause="quit">QUIT TO TITLE</button>
      </div>
    `;

    el.querySelector('[data-pause="resume"]')?.addEventListener('click', () => onResume?.());
    el.querySelector('[data-pause="howto"]')?.addEventListener('click', () => onHowTo?.());
    el.querySelector('[data-pause="settings"]')?.addEventListener('click', () => onSettings?.());
    el.querySelector('[data-pause="travel"]')?.addEventListener('click', () => onTravel?.());
    el.querySelector('[data-pause="end-day"]')?.addEventListener('click', () => onEndDay?.());
    el.querySelector('[data-pause="quit"]')?.addEventListener('click', () => onQuit?.());
  }

  return { render };
}
