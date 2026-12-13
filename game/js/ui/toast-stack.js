// Owns #toast-stack (max 2 stacked pills, queued during showcase catch card) (§4.1 & §4.6).

import { iconSvg } from './icon-set.js';

const TOAST_TTL = 1.8;

/**
 * Creates the toast queue controller driven by frame dt (no setTimeout needed).
 */
export function createToastStack(el) {
  let heldWhileShowcase = false;
  const queue = [];
  const active = [];
  let lastHtml = '';

  function iconForKind(kind) {
    if (kind === 'good') return iconSvg('check');
    if (kind === 'warn') return iconSvg('warn');
    if (kind === 'bad') return iconSvg('snap');
    return iconSvg('fish');
  }

  function renderDOM() {
    if (!el) return;
    if (active.length === 0) {
      if (lastHtml !== '') {
        el.innerHTML = '';
        lastHtml = '';
      }
      return;
    }
    const html = active
      .map(
        (t) =>
          `<div class="toast toast-${t.kind}">${iconForKind(t.kind)}<span>${t.text}</span></div>`,
      )
      .join('');
    if (html !== lastHtml) {
      el.innerHTML = html;
      lastHtml = html;
    }
  }

  function push(text, kind = 'good') {
    const clsKind = kind === 'warn' ? 'warning' : kind;
    if (!text) return;
    if (heldWhileShowcase) {
      queue.push({ text, kind: clsKind });
      return;
    }
    if (active.length >= 2) active.shift();
    active.push({ text, kind: clsKind, left: TOAST_TTL });
    renderDOM();
  }

  function setHeldForShowcase(flag) {
    heldWhileShowcase = Boolean(flag);
    if (!heldWhileShowcase && queue.length > 0) {
      while (queue.length > 0) {
        const next = queue.shift();
        if (active.length >= 2) active.shift();
        active.push({ text: next.text, kind: next.kind, left: TOAST_TTL });
      }
      renderDOM();
    }
  }

  function update(dt) {
    if (active.length === 0) return;
    let changed = false;
    for (let i = active.length - 1; i >= 0; i--) {
      active[i].left -= dt;
      if (active[i].left <= 0) {
        active.splice(i, 1);
        changed = true;
      }
    }
    if (changed) renderDOM();
  }

  function clear() {
    queue.length = 0;
    active.length = 0;
    renderDOM();
  }

  return { push, setHeldForShowcase, update, clear };
}
