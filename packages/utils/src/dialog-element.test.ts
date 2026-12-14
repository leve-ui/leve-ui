import type { QRL, ReadonlySignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;
(globalThis as unknown as { document: Document }).document = doc;
const win = (screen.ownerDocument as unknown as { defaultView: Window }).defaultView;
(globalThis as unknown as { window: Window }).window = win;

const sampleDiv = doc.createElement('div');
const HTMLDivProto = Object.getPrototypeOf(sampleDiv);
const HTMLElementProto = Object.getPrototypeOf(HTMLDivProto);
const ElementProto = Object.getPrototypeOf(HTMLElementProto);
const NodeProto = Object.getPrototypeOf(ElementProto);
(globalThis as unknown as { HTMLElement: unknown }).HTMLElement = HTMLElementProto.constructor;
(globalThis as unknown as { Element: unknown }).Element = ElementProto.constructor;
(globalThis as unknown as { Node: unknown }).Node = NodeProto.constructor;

if (typeof (win as unknown as { getComputedStyle?: unknown }).getComputedStyle !== 'function') {
  (win as unknown as { getComputedStyle: unknown }).getComputedStyle = () =>
    ({
      getPropertyValue: () => '',
      paddingRight: '',
      scrollbarGutter: '',
    }) as unknown as CSSStyleDeclaration;
}

let currentActiveElement: HTMLElement | null = null;
Object.defineProperty(doc, 'activeElement', {
  get: () => currentActiveElement,
  set: (el: HTMLElement | null) => {
    currentActiveElement = el;
  },
  configurable: true,
});

const originalCreateElement = doc.createElement.bind(doc);
doc.createElement = <K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  options?: ElementCreationOptions,
): HTMLElementTagNameMap[K] => {
  const el = originalCreateElement(tagName, options);
  Object.defineProperty(el, 'focus', {
    value: () => {
      currentActiveElement = el as HTMLElement;
    },
    writable: true,
    configurable: true,
  });
  return el as HTMLElementTagNameMap[K];
};

const { openDialogElement } = await import('./dialog-element');
const { getScrollLockCount } = await import('./scroll-lock');

function makeSignal<T>(initial: T): ReadonlySignal<T> & { value: T } {
  return { value: initial } as ReadonlySignal<T> & { value: T };
}

function makeDialogHost(options: { includeTabbable?: boolean } = {}) {
  const container = doc.createElement('div');
  const trigger = doc.createElement('button');
  trigger.id = 'dialog-trigger';
  const outside = doc.createElement('button');
  const dialog = doc.createElement('dialog') as HTMLDialogElement;
  dialog.setAttribute('tabindex', '-1');

  let closeBtn: HTMLButtonElement | null = null;
  if (options.includeTabbable !== false) {
    closeBtn = doc.createElement('button');
    dialog.appendChild(closeBtn);
  }

  container.appendChild(trigger);
  container.appendChild(dialog);
  container.appendChild(outside);
  doc.body.appendChild(container);

  let dialogOpen = false;
  let popoverOpen = false;
  Object.defineProperty(dialog, 'open', {
    get: () => dialogOpen,
    set: (next: boolean) => {
      dialogOpen = Boolean(next);
    },
    configurable: true,
  });
  Object.defineProperty(dialog, 'showModal', {
    value: () => {
      dialogOpen = true;
    },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(dialog, 'close', {
    value: () => {
      dialogOpen = false;
    },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(dialog, 'showPopover', {
    value: () => {
      popoverOpen = true;
    },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(dialog, 'hidePopover', {
    value: () => {
      popoverOpen = false;
    },
    writable: true,
    configurable: true,
  });
  const origMatches = dialog.matches.bind(dialog);
  Object.defineProperty(dialog, 'matches', {
    value: (selector: string) => {
      if (selector === ':popover-open') return popoverOpen;
      return origMatches(selector);
    },
    writable: true,
    configurable: true,
  });

  return { container, trigger, outside, dialog, closeBtn };
}

function dispatchKeyDown(target: EventTarget, key: string) {
  const event = doc.createEvent('Event') as unknown as KeyboardEvent;
  event.initEvent('keydown', true, true);
  Object.defineProperty(event, 'key', { value: key });
  Object.defineProperty(event, 'shiftKey', { value: false });
  Object.defineProperty(event, 'ctrlKey', { value: false });
  Object.defineProperty(event, 'metaKey', { value: false });
  Object.defineProperty(event, 'altKey', { value: false });
  Object.defineProperty(event, 'isComposing', { value: false });
  target.dispatchEvent(event);
  return event;
}

describe('openDialogElement', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length > 0) {
      cleanups.pop()?.();
    }
    doc.body.innerHTML = '';
    doc.documentElement.removeAttribute('data-leve-scroll-locked');
    doc.documentElement.removeAttribute('style');
    currentActiveElement = null;
    vi.restoreAllMocks();
  });

  it('opens a modal dialog with scroll lock and focus trap, then restores on cleanup', () => {
    const { trigger, outside, dialog, closeBtn } = makeDialogHost();
    trigger.focus();

    const open = makeSignal(true);
    const cleanup = openDialogElement(dialog, {
      modal: true,
      open,
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(dialog.open).toBe(true);
    expect(getScrollLockCount()).toBe(1);
    expect(doc.documentElement.hasAttribute('data-leve-scroll-locked')).toBe(true);
    expect(doc.activeElement).toBe(closeBtn);

    // Focus trap intercepts Tab while open
    if (!closeBtn) throw new Error('Expected closeBtn');
    const trapTab = dispatchKeyDown(closeBtn, 'Tab');
    expect(trapTab.defaultPrevented).toBe(true);

    cleanup();
    expect(dialog.open).toBe(false);
    expect(getScrollLockCount()).toBe(0);
    expect(doc.documentElement.hasAttribute('data-leve-scroll-locked')).toBe(false);
    expect(doc.activeElement).toBe(trigger);

    // Focus trap is no longer active after cleanup
    outside.focus();
    const afterTab = dispatchKeyDown(outside, 'Tab');
    expect(afterTab.defaultPrevented).toBe(false);
  });

  it('destroys focusScope and unlocks scroll even when dialog.close() throws during unmount', () => {
    const { trigger, outside, dialog, closeBtn } = makeDialogHost();
    trigger.focus();

    const cleanup = openDialogElement(dialog, {
      modal: true,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(getScrollLockCount()).toBe(1);
    expect(doc.activeElement).toBe(closeBtn);

    // Simulate closing/detaching failure when an open dialog unmounts
    Object.defineProperty(dialog, 'close', {
      value: () => {
        throw new DOMException('InvalidStateError');
      },
      configurable: true,
    });

    expect(() => cleanup()).not.toThrow();
    expect(getScrollLockCount()).toBe(0);
    expect(doc.documentElement.hasAttribute('data-leve-scroll-locked')).toBe(false);
    expect(doc.activeElement).toBe(trigger);

    outside.focus();
    const tabAfterCleanup = dispatchKeyDown(outside, 'Tab');
    expect(tabAfterCleanup.defaultPrevented).toBe(false);
  });

  it('destroys focusScope even when hidePopover() or matches() throws on a non-modal dialog', () => {
    const { trigger, dialog, closeBtn } = makeDialogHost();
    trigger.focus();

    const cleanup = openDialogElement(dialog, {
      modal: false,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(doc.activeElement).toBe(closeBtn);

    Object.defineProperty(dialog, 'hidePopover', {
      value: () => {
        throw new DOMException('InvalidStateError');
      },
      configurable: true,
    });
    expect(() => cleanup()).not.toThrow();
    expect(doc.activeElement).toBe(trigger);

    // Also guard against matches(':popover-open') throwing on disconnected nodes
    trigger.focus();
    const cleanup2 = openDialogElement(dialog, {
      modal: false,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);
    const origMatches = dialog.matches.bind(dialog);
    Object.defineProperty(dialog, 'matches', {
      value: (selector: string) => {
        if (selector === ':popover-open') throw new Error('Detached');
        return origMatches(selector);
      },
      configurable: true,
    });
    expect(() => cleanup2()).not.toThrow();
    expect(doc.activeElement).toBe(trigger);
  });

  it('focuses the <dialog> itself as fallback when no tabbable descendants exist', () => {
    const { trigger, dialog } = makeDialogHost({ includeTabbable: false });
    trigger.focus();

    const cleanup = openDialogElement(dialog, {
      modal: true,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(doc.activeElement).toBe(dialog);
    const tabEvent = dispatchKeyDown(dialog, 'Tab');
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(dialog);

    cleanup();
    expect(doc.activeElement).toBe(trigger);
  });
});
