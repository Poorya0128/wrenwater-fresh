// Owns #settings-overlay: volume sliders, learner marks, mouse lean, screen shake, reduce motion, hints, reset (§4.13).

/**
 * Creates the #settings-overlay controller.
 */
export function createSettingsPanel({ el, onUpdateSettings, onResetProgress, onClose }) {
  let resetArmed = false;

  function render({ save }) {
    if (!el || !save) return;
    const s = save.settings;
    resetArmed = false;

    const sliderRow = (key, label, val) => `
      <div class="set-row">
        <label class="set-lbl" for="set-${key}">${label}</label>
        <input class="set-slider" id="set-${key}" type="range" min="0" max="100" value="${val}" data-setting-range="${key}">
        <span class="set-val">${val}%</span>
      </div>
    `;

    const toggleRow = (key, label, on) => `
      <div class="set-row">
        <span class="set-lbl">${label}</span>
        <button type="button" class="set-toggle ${on ? 'is-on' : ''}" data-setting-toggle="${key}" role="switch" aria-checked="${Boolean(on)}">
          <span class="set-knob"></span>
        </button>
      </div>
    `;

    const learnerModes = ['auto', 'always', 'never'];
    const learnerHtml = learnerModes.map((m) => `
      <button type="button" class="tab-pill ${s.learnerMarks === m ? 'is-active' : ''}" data-learner="${m}">${m.toUpperCase()}</button>
    `).join('');

    el.innerHTML = `
      <div class="settings-panel paper-panel">
        <div class="set-head">
          <h2 class="set-title">Settings</h2>
          <button type="button" class="btn btn-ghost-paper btn-sm" data-action="close">CLOSE [Esc]</button>
        </div>

        <div class="set-body">
          ${sliderRow('master', 'Master Volume', s.master)}
          ${sliderRow('music', 'Music', s.music)}
          ${sliderRow('effects', 'Effects', s.effects)}
          ${sliderRow('ambience', 'Ambience', s.ambience)}

          <div class="set-row">
            <span class="set-lbl">Learner Bite Marks</span>
            <div class="set-seg">${learnerHtml}</div>
          </div>

          ${toggleRow('mouseLean', 'Mouse Leaning', s.mouseLean)}
          ${toggleRow('screenShake', 'Screen Shake', s.screenShake)}
          ${toggleRow('reduceMotion', 'Reduce Motion', s.reduceMotion)}
          ${toggleRow('controlHints', 'Show Control Hints', s.controlHints)}
        </div>

        <div class="set-foot">
          <button type="button" class="btn btn-danger btn-sm" data-action="reset">RESET PROGRESS</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="close">DONE</button>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-setting-range]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        const key = e.currentTarget.dataset.settingRange;
        const val = Number(e.currentTarget.value);
        e.currentTarget.nextElementSibling.textContent = `${val}%`;
        onUpdateSettings?.({ [key]: val });
      }),
    );

    el.querySelectorAll('[data-setting-toggle]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        const key = e.currentTarget.dataset.settingToggle;
        onUpdateSettings?.({ [key]: !save.settings[key] });
        render({ save });
      }),
    );

    el.querySelectorAll('[data-learner]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        onUpdateSettings?.({ learnerMarks: e.currentTarget.dataset.learner });
        render({ save });
      }),
    );

    const resetBtn = el.querySelector('[data-action="reset"]');
    resetBtn?.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'PRESS AGAIN TO ERASE SAVE';
        return;
      }
      onResetProgress?.();
    });

    el.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => onClose?.()),
    );
  }

  return { render };
}
