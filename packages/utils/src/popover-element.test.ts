import type { QRL, ReadonlySignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;
(globalThis as unknown as { document: Document }).document = doc;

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

// Mock startFloating so onUpdate runs immediately and synchronously in unit tests
vi.mock('./floating', () => ({
  startFloating: (_anchor: unknown, _floating: unknown, opts?: { onUpdate?: () => void }) => {
    opts?.onUpdate?.();
    return () => {};
  },
}));

const { openPopoverElement } = await import('./popover-element');

function makeSignal<T>(initial: T): ReadonlySignal<T> & { value: T } {
  return { value: initial } as ReadonlySignal<T> & { value: T };
}

function makePopoverHost() {
  const container = doc.createElement('div');
  const trigger = doc.createElement('button');
  const outside = doc.createElement('button');
  const popover = doc.createElement('div');
  const firstBtn = doc.createElement('button');
  const lastBtn = doc.createElement('button');

  popover.appendChild(firstBtn);
  popover.appendChild(lastBtn);
  container.appendChild(trigger);
  container.appendChild(popover);
  container.appendChild(outside);
  doc.body.appendChild(container);

  let popoverOpen = false;
  Object.defineProperty(popover, 'showPopover', {
    value: () => {
      popoverOpen = true;
    },
    configurable: true,
  });
  Object.defineProperty(popover, 'hidePopover', {
    value: () => {
      popoverOpen = false;
    },
    configurable: true,
  });
  const origMatches = popover.matches.bind(popover);
  Object.defineProperty(popover, 'matches', {
    value: (selector: string) => {
      if (selector === ':popover-open') return popoverOpen;
      return origMatches(selector);
    },
    configurable: true,
  });

  return { container, trigger, outside, popover, firstBtn, lastBtn };
}

function dispatchKeyDown(target: EventTarget, key: string, shiftKey = false) {
  const event = doc.createEvent('Event') as unknown as KeyboardEvent;
  event.initEvent('keydown', true, true);
  Object.defineProperty(event, 'key', { value: key });
  Object.defineProperty(event, 'shiftKey', { value: shiftKey });
  Object.defineProperty(event, 'ctrlKey', { value: false });
  Object.defineProperty(event, 'metaKey', { value: false });
  Object.defineProperty(event, 'altKey', { value: false });
  Object.defineProperty(event, 'isComposing', { value: false });
  target.dispatchEvent(event);
  return event;
}

describe('openPopoverElement', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length > 0) {
      cleanups.pop()?.();
    }
    doc.body.innerHTML = '';
    currentActiveElement = null;
  });

  it('closes on focus moving outside when trapFocus is omitted/false', async () => {
    const { trigger, outside, popover, firstBtn } = makePopoverHost();
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(doc.activeElement).toBe(firstBtn);

    // Focus moves outside
    outside.focus();
    const focusIn = doc.createEvent('Event');
    focusIn.initEvent('focusin', true, false);
    outside.dispatchEvent(focusIn);

    expect(setOpenSpy).toHaveBeenCalledWith(false);
  });

  it('traps Tab focus and does not close on focusout/focusin when trapFocus is true', async () => {
    const { trigger, outside, popover, firstBtn, lastBtn } = makePopoverHost();
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      trapFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(doc.activeElement).toBe(firstBtn);

    // Shift+Tab from first wraps to last
    const shiftTab = dispatchKeyDown(firstBtn, 'Tab', true);
    expect(shiftTab.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(lastBtn);

    // Tab from last wraps to first
    const tab = dispatchKeyDown(lastBtn, 'Tab', false);
    expect(tab.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(firstBtn);

    // Simulated WebKit focusout with relatedTarget=null should NOT close a trapped popover
    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(setOpenSpy).not.toHaveBeenCalled();

    // Focus moving outside is pulled back inside instead of closing
    outside.focus();
    const focusIn = doc.createEvent('Event');
    focusIn.initEvent('focusin', true, false);
    outside.dispatchEvent(focusIn);
    expect(setOpenSpy).not.toHaveBeenCalled();
    expect(popover.contains(doc.activeElement)).toBe(true);

    // Escape still closes and restores focus to trigger
    dispatchKeyDown(firstBtn, 'Escape');
    expect(setOpenSpy).toHaveBeenCalledWith(false);

    cleanup();
    expect(doc.activeElement).toBe(trigger);
  });
});
