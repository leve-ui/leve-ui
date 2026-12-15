/**
 * Installs fake timers paired with numeric browser-style `window.setTimeout` / `clearTimeout` IDs
 * so Qwik components storing timer IDs in signals can be unit tested under `@builder.io/qwik/testing`.
 *
 * @param {import('./testing').BrowserTimerStubHost} vi
 */
export function installBrowserTimers(vi) {
  vi.useFakeTimers();
  const fakeSetTimeout = globalThis.setTimeout;
  const fakeClearTimeout = globalThis.clearTimeout;
  const handles = new Map();
  /** @type {number[]} */
  const scheduledIds = [];
  /** @type {number[]} */
  const clearedIds = [];
  let nextId = 1;

  const setTimer = (fn, delay, ...args) => {
    const id = nextId++;
    scheduledIds.push(id);
    const handle = fakeSetTimeout(() => {
      handles.delete(id);
      if (typeof fn === 'function') {
        fn(...args);
      }
    }, delay);
    handles.set(id, handle);
    return id;
  };

  const clearTimer = (id) => {
    if (typeof id !== 'number') return;
    clearedIds.push(id);
    const handle = handles.get(id);
    if (handle !== undefined) {
      handles.delete(id);
      fakeClearTimeout(handle);
    }
  };

  const existingWindow =
    typeof globalThis.window === 'object' && globalThis.window !== null ? globalThis.window : null;
  const winStub = existingWindow
    ? Object.defineProperties(Object.create(existingWindow), {
        setTimeout: { value: setTimer, configurable: true, writable: true, enumerable: true },
        clearTimeout: { value: clearTimer, configurable: true, writable: true, enumerable: true },
      })
    : { setTimeout: setTimer, clearTimeout: clearTimer };

  vi.stubGlobal('setTimeout', setTimer);
  vi.stubGlobal('clearTimeout', clearTimer);
  vi.stubGlobal('window', winStub);

  return {
    scheduledIds,
    clearedIds,
    cleanup() {
      handles.clear();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    },
  };
}
