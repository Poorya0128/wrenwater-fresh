// Simple synchronous publish/subscribe event bus with per-listener error isolation.

/**
 * Creates a lightweight event bus that isolates listener exceptions.
 */
export function createEventBus() {
  const listeners = new Map();
  const brokenListeners = new WeakSet();

  function on(event, handler) {
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    set.add(handler);
    return () => off(event, handler);
  }

  function off(event, handler) {
    const set = listeners.get(event);
    if (set) {
      set.delete(handler);
    }
  }

  function emit(event, data) {
    const set = listeners.get(event);
    if (!set || set.size === 0) return;
    for (const handler of [...set]) {
      try {
        handler(data);
      } catch (err) {
        if (!brokenListeners.has(handler)) {
          brokenListeners.add(handler);
          console.error(`Event listener error on "${event}":`, err);
        }
      }
    }
  }

  return { on, off, emit };
}
