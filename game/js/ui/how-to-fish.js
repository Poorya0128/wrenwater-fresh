// Owns #how-to-fish-overlay: 4 step cards with plain language guide rules (§4.13).

/**
 * Creates the #how-to-fish-overlay controller (§4.13).
 */
export function createHowToFish({ el, onClose }) {
  function render() {
    if (!el) return;
    const cards = [
      {
        num: '1',
        title: 'Cast',
        body: 'Hold Space or the left mouse button, then let go on the gold mark. Better rods reach farther water.',
      },
      {
        num: '2',
        title: 'Read the float',
        body: 'Small taps are only interest. Strike on the take: the plunge, the lift, the slide or the sink.',
      },
      {
        num: '3',
        title: 'Strike',
        body: 'Click or press Space. A fast strike sets the hook clean (+10%).',
      },
      {
        num: '4',
        title: 'Fight',
        body: 'Ease off when it runs, lean against the run, reel when it rolls. Keep the needle green.',
      },
    ];

    el.innerHTML = `
      <div class="howto-panel paper-panel">
        <div class="set-head">
          <h2 class="set-title">How to Fish</h2>
          <button type="button" class="btn btn-ghost-paper btn-sm" data-action="close">CLOSE [Esc]</button>
        </div>

        <div class="howto-grid">
          ${cards.map((c) => `
            <article class="howto-card">
              <div class="hc-badge">${c.num}</div>
              <h3 class="hc-title">${c.title}</h3>
              <p class="hc-body">${c.body}</p>
            </article>
          `).join('')}
        </div>

        <div class="howto-foot">
          <span>Every fish bites in its own hand. Your almanac remembers each one.</span>
          <button type="button" class="btn btn-primary btn-sm" data-action="close">GOT IT</button>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => onClose?.()),
    );
  }

  return { render };
}
