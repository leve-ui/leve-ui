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

  it('handles Escape according to closeOnEscape and ignores close when open is already false', () => {
    const { dialog, closeBtn } = makeDialogHost();
    if (!closeBtn) throw new Error('Expected closeBtn');

    const closeOnEscape = makeSignal(false);
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openDialogElement(dialog, {
      modal: true,
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      triggerId: 'dialog-trigger',
      closeOnEscape,
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    dispatchKeyDown(closeBtn, 'Escape');
    expect(setOpenSpy).not.toHaveBeenCalled();

    closeOnEscape.value = true;
    dispatchKeyDown(closeBtn, 'Escape');
    expect(setOpenSpy).toHaveBeenCalledTimes(1);
    expect(setOpenSpy).toHaveBeenCalledWith(false);

    // Calling Escape again when open.value is already false does not re-invoke setOpen$
    dispatchKeyDown(closeBtn, 'Escape');
    expect(setOpenSpy).toHaveBeenCalledTimes(1);
  });

  it('closes modal dialog only on backdrop pointerdown outside bounding rect when closeOnOutsideClick is true', () => {
    const { dialog, closeBtn } = makeDialogHost();
    if (!closeBtn) throw new Error('Expected closeBtn');
    dialog.getBoundingClientRect = () =>
      ({
        left: 100,
        right: 300,
        top: 100,
        bottom: 300,
        width: 200,
        height: 200,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      }) as DOMRect;

    function dispatchPointerDown(target: EventTarget, clientX: number, clientY: number) {
      const event = doc.createEvent('Event') as unknown as PointerEvent;
      event.initEvent('pointerdown', true, true);
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'clientY', { value: clientY });
      Object.defineProperty(event, 'button', { value: 0 });
      target.dispatchEvent(event);
      return event;
    }

    const closeOnOutsideClick = makeSignal(false);
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openDialogElement(dialog, {
      modal: true,
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      triggerId: 'dialog-trigger',
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick,
    });
    cleanups.push(cleanup);

    // Disabled closeOnOutsideClick ignores outside backdrop click
    dispatchPointerDown(dialog, 10, 10);
    expect(setOpenSpy).not.toHaveBeenCalled();

    closeOnOutsideClick.value = true;
    // Pointerdown inside dialog rect does not close
    dispatchPointerDown(dialog, 150, 150);
    expect(setOpenSpy).not.toHaveBeenCalled();

    // Pointerdown targeting a child element does not close even outside rect
    dispatchPointerDown(closeBtn, 10, 10);
    expect(setOpenSpy).not.toHaveBeenCalled();

    // Pointerdown targeting dialog itself outside rect closes
    dispatchPointerDown(dialog, 10, 10);
    expect(setOpenSpy).toHaveBeenCalledTimes(1);
    expect(setOpenSpy).toHaveBeenCalledWith(false);
  });

  it('prevents native cancel event and syncs native close event only when open is true', () => {
    const { dialog } = makeDialogHost();
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openDialogElement(dialog, {
      modal: true,
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      triggerId: 'dialog-trigger',
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    const cancelEvent = doc.createEvent('Event');
    cancelEvent.initEvent('cancel', false, true);
    dialog.dispatchEvent(cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(setOpenSpy).not.toHaveBeenCalled();

    const closeEvent = doc.createEvent('Event');
    closeEvent.initEvent('close', false, false);
    dialog.dispatchEvent(closeEvent);
    expect(setOpenSpy).toHaveBeenCalledTimes(1);
    expect(setOpenSpy).toHaveBeenCalledWith(false);

    // Repeated native close event when already closed does not invoke setOpen$
    const closeEvent2 = doc.createEvent('Event');
    closeEvent2.initEvent('close', false, false);
    dialog.dispatchEvent(closeEvent2);
    expect(setOpenSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to triggerId when previous activeElement is body or disconnected', () => {
    const { trigger, dialog } = makeDialogHost();
    currentActiveElement = doc.body;

    const cleanup1 = openDialogElement(dialog, {
      modal: true,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup1);
    cleanup1();
    expect(doc.activeElement).toBe(trigger);

    const tempButton = doc.createElement('button');
    doc.body.appendChild(tempButton);
    tempButton.focus();

    const cleanup2 = openDialogElement(dialog, {
      modal: true,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);

    tempButton.remove();
    cleanup2();
    expect(doc.activeElement).toBe(trigger);
  });

  it('supports non-modal dialogs without scroll lock, focus trap, or outside dismissal', () => {
    const { trigger, outside, dialog, closeBtn } = makeDialogHost();
    if (!closeBtn) throw new Error('Expected closeBtn');
    dialog.getBoundingClientRect = () =>
      ({
        left: 100,
        right: 300,
        top: 100,
        bottom: 300,
        width: 200,
        height: 200,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      }) as DOMRect;
    trigger.focus();

    const setOpenSpy = vi.fn();
    const cleanup = openDialogElement(dialog, {
      modal: false,
      open: makeSignal(true),
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(dialog.open).toBe(false);
    expect(dialog.matches(':popover-open')).toBe(true);
    expect(getScrollLockCount()).toBe(0);
    expect(doc.activeElement).toBe(closeBtn);

    // Tab is not trapped in non-modal mode
    const tabEvent = dispatchKeyDown(closeBtn, 'Tab');
    expect(tabEvent.defaultPrevented).toBe(false);

    // Outside pointerdown and focusin do not dismiss non-modal dialogs
    const pointerDown = doc.createEvent('Event') as unknown as PointerEvent;
    pointerDown.initEvent('pointerdown', true, true);
    Object.defineProperty(pointerDown, 'clientX', { value: 10 });
    Object.defineProperty(pointerDown, 'clientY', { value: 10 });
    outside.dispatchEvent(pointerDown);

    outside.focus();
    const focusIn = doc.createEvent('Event');
    focusIn.initEvent('focusin', true, false);
    outside.dispatchEvent(focusIn);
    expect(setOpenSpy).not.toHaveBeenCalled();

    // Cleanup does not steal focus back from the page when focus moved outside
    cleanup();
    expect(dialog.matches(':popover-open')).toBe(false);
    expect(doc.activeElement).toBe(outside);

    // When focus remains inside the non-modal dialog on close, restore focus to trigger
    trigger.focus();
    const cleanup2 = openDialogElement(dialog, {
      modal: false,
      open: makeSignal(true),
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);
    expect(doc.activeElement).toBe(closeBtn);
    cleanup2();
    expect(doc.activeElement).toBe(trigger);
  });

  it('returns a noop cleanup without locking scroll when showModal or showPopover throws', () => {
    const { trigger, dialog } = makeDialogHost();
    trigger.focus();

    Object.defineProperty(dialog, 'showModal', {
      value: () => {
        throw new Error('Not supported');
      },
      configurable: true,
    });
    const modalCleanup = openDialogElement(dialog, {
      modal: true,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    expect(getScrollLockCount()).toBe(0);
    expect(doc.activeElement).toBe(trigger);
    expect(() => modalCleanup()).not.toThrow();

    Object.defineProperty(dialog, 'showPopover', {
      value: () => {
        throw new Error('Not supported');
      },
      configurable: true,
    });
    const nonModalCleanup = openDialogElement(dialog, {
      modal: false,
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      triggerId: trigger.id,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    expect(getScrollLockCount()).toBe(0);
    expect(doc.activeElement).toBe(trigger);
    expect(() => nonModalCleanup()).not.toThrow();
  });
});
