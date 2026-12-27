import { qwikVite } from '@builder.io/qwik/optimizer';
import { mergeConfig } from 'vite';

/**
 * Generates the shared Vitest configuration for leve-ui packages with Qwik transform
 * and V8 coverage reporting enabled.
 *
 * @type {import('./testing').defineVitestConfig}
 */
export function defineVitestConfig(overrides = {}) {
  return mergeConfig(
    {
      plugins: [qwikVite()],
      test: {
        include: ['src/**/*.test.{ts,tsx}'],
        coverage: {
          provider: 'v8',
          reporter: ['text', 'json', 'lcov'],
          include: ['src/**/*.{ts,tsx}'],
          exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts'],
          thresholds: {
            statements: 50,
            branches: 40,
            functions: 70,
            lines: 45,
          },
        },
      },
    },
    overrides,
  );
}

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

/**
 * Wraps `el.style` so CSS custom properties (`--*`) work on Qwik's mock DOM implementation.
 *
 * @param {HTMLElement} el
 */
function installCustomPropertyStyleProxy(el) {
  const origStyle = /** @type {any} */ (el.style);
  if (!origStyle || typeof origStyle !== 'object' || !origStyle._parsed?.property) return;

  const styleProxy = new Proxy(origStyle, {
    get(target, prop, receiver) {
      if (prop === 'setProperty') {
        return (property, value) => {
          if (property.startsWith('--')) {
            if (value === '') {
              delete target._parsed.property[property];
              target._serialize();
              return;
            }
            target._parsed.property[property] = String(value);
            target._serialize();
            return;
          }
          return target.setProperty(property, value);
        };
      }
      if (prop === 'removeProperty') {
        return (property) => {
          if (property.startsWith('--')) {
            const prev = target._parsed.property[property] ?? '';
            delete target._parsed.property[property];
            target._serialize();
            return prev;
          }
          return target.removeProperty(property);
        };
      }
      if (prop === 'getPropertyValue') {
        return (property) => {
          if (property.startsWith('--')) {
            return target._parsed.property[property] ?? '';
          }
          return target.getPropertyValue(property);
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  });

  Object.defineProperty(el, 'style', {
    get: () => styleProxy,
    configurable: true,
  });
}

/**
 * Patches Qwik's `createDOM()` document with a tracked `activeElement` property and `el.focus()`,
 * plus optional window, element constructor, `getComputedStyle`, and CSS custom property shims.
 *
 * @type {import('./testing').installDocumentFocusMock}
 */
export function installDocumentFocusMock(doc, options = {}) {
  const g = /** @type {Record<string, unknown>} */ (globalThis);
  const prevDocument = g.document;
  const prevWindow = g.window;
  const prevHTMLElement = g.HTMLElement;
  const prevElement = g.Element;
  const prevNode = g.Node;
  const prevActiveElementDescriptor = Object.getOwnPropertyDescriptor(doc, 'activeElement');
  const prevCreateElementDescriptor = Object.getOwnPropertyDescriptor(doc, 'createElement');

  g.document = doc;
  const win = doc.defaultView;
  let prevGetComputedStyleDescriptor;

  if (options.patchWindow && win) {
    g.window = win;
  }

  if (options.patchElementGlobals) {
    const sampleDiv = doc.createElement('div');
    const htmlDivProto = Object.getPrototypeOf(sampleDiv);
    const htmlElementProto = Object.getPrototypeOf(htmlDivProto);
    const elementProto = Object.getPrototypeOf(htmlElementProto);
    const nodeProto = Object.getPrototypeOf(elementProto);
    g.HTMLElement = htmlElementProto.constructor;
    g.Element = elementProto.constructor;
    g.Node = nodeProto.constructor;
  }

  if (options.stubComputedStyle && win && typeof win.getComputedStyle !== 'function') {
    prevGetComputedStyleDescriptor = Object.getOwnPropertyDescriptor(win, 'getComputedStyle');
    /** @type {any} */ (win).getComputedStyle = () => ({
      getPropertyValue: () => '',
      paddingRight: '',
      scrollbarGutter: '',
    });
  }

  /** @type {HTMLElement | null} */
  let currentActiveElement = null;
  Object.defineProperty(doc, 'activeElement', {
    get: () => currentActiveElement,
    set: (el) => {
      currentActiveElement = el;
    },
    configurable: true,
  });

  const originalCreateElement = doc.createElement.bind(doc);
  doc.createElement = (tagName, createOptions) => {
    const el = originalCreateElement(tagName, createOptions);
    Object.defineProperty(el, 'focus', {
      value: () => {
        currentActiveElement = /** @type {HTMLElement} */ (el);
      },
      writable: true,
      configurable: true,
    });
    if (options.proxyCustomProperties) {
      installCustomPropertyStyleProxy(/** @type {HTMLElement} */ (el));
    }
    return el;
  };

  return {
    getActiveElement() {
      return currentActiveElement;
    },
    setActiveElement(el) {
      currentActiveElement = el;
    },
    resetActiveElement() {
      currentActiveElement = null;
    },
    restore() {
      currentActiveElement = null;
      if (prevCreateElementDescriptor) {
        Object.defineProperty(doc, 'createElement', prevCreateElementDescriptor);
      } else {
        delete (/** @type {any} */ (doc).createElement);
      }
      if (prevActiveElementDescriptor) {
        Object.defineProperty(doc, 'activeElement', prevActiveElementDescriptor);
      } else {
        delete (/** @type {any} */ (doc).activeElement);
      }
      if (options.stubComputedStyle && win) {
        if (prevGetComputedStyleDescriptor) {
          Object.defineProperty(win, 'getComputedStyle', prevGetComputedStyleDescriptor);
        } else {
          delete (/** @type {any} */ (win).getComputedStyle);
        }
      }
      if (options.patchElementGlobals) {
        g.HTMLElement = prevHTMLElement;
        g.Element = prevElement;
        g.Node = prevNode;
      }
      if (options.patchWindow && win) {
        g.window = prevWindow;
      }
      g.document = prevDocument;
    },
  };
}

/**
 * Dispatches a bubbling, cancelable `keydown` event compatible with Qwik's mock DOM.
 *
 * @type {import('./testing').dispatchKeyDown}
 */
export function dispatchKeyDown(doc, target, key, options = {}) {
  const shiftKey = options.shiftKey ?? false;
  const altKey = options.altKey ?? false;
  const ctrlKey = options.ctrlKey ?? false;
  const metaKey = options.metaKey ?? false;
  const isComposing = options.isComposing ?? false;

  /** @type {KeyboardEvent} */
  let event;
  const assignFallbackProps = () => {
    event = /** @type {KeyboardEvent} */ (doc.createEvent('Event'));
    event.initEvent('keydown', true, true);
    Object.defineProperty(event, 'key', { value: key });
    Object.defineProperty(event, 'shiftKey', { value: shiftKey });
    Object.defineProperty(event, 'altKey', { value: altKey });
    Object.defineProperty(event, 'ctrlKey', { value: ctrlKey });
    Object.defineProperty(event, 'metaKey', { value: metaKey });
    Object.defineProperty(event, 'isComposing', { value: isComposing });
  };

  if (typeof KeyboardEvent !== 'undefined') {
    try {
      event = new KeyboardEvent('keydown', {
        key,
        shiftKey,
        altKey,
        ctrlKey,
        metaKey,
        bubbles: true,
        cancelable: true,
      });
      if (options.isComposing !== undefined) {
        Object.defineProperty(event, 'isComposing', { value: isComposing });
      }
    } catch {
      assignFallbackProps();
    }
  } else {
    assignFallbackProps();
  }

  target.dispatchEvent(event);
  return event;
}
