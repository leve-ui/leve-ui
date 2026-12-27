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
  const origStyle = el.style as unknown as {
    _parsed: { property: Record<string, string>; priority: Record<string, string> };
    _serialize: () => void;
    removeProperty: (p: string) => string;
    setProperty: (p: string, v: string) => void;
    getPropertyValue: (p: string) => string;
  };
  const styleProxy = new Proxy(origStyle, {
    get(target, prop, receiver) {
      if (prop === 'setProperty') {
        return (property: string, value: string) => {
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
        return (property: string) => {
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
        return (property: string) => {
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
  return el as HTMLElementTagNameMap[K];
};

// Mock startFloating so positioning styles/attributes and onUpdate run synchronously in unit tests
vi.mock('./floating', () => ({
  startFloating: (
    _anchor: unknown,
    floating: HTMLElement,
    opts?: { arrow?: HTMLElement | null; cssVarPrefix?: string; onUpdate?: () => void },
  ) => {
    const prefix = opts?.cssVarPrefix ?? '--leve-test';
    floating.style.setProperty('position', 'fixed');
    floating.style.setProperty('left', '12px');
    floating.style.setProperty('top', '34px');
    floating.style.setProperty('right', 'auto');
    floating.style.setProperty('bottom', 'auto');
    floating.style.setProperty('margin', '0');
    floating.style.setProperty(`${prefix}-anchor-width`, '80px');
    floating.style.setProperty(`${prefix}-anchor-height`, '32px');
    floating.style.setProperty(`${prefix}-available-width`, '400px');
    floating.style.setProperty(`${prefix}-available-height`, '300px');
    floating.setAttribute('data-side', 'bottom');
    floating.setAttribute('data-align', 'start');
    if (opts?.arrow) {
      opts.arrow.style.setProperty('position', 'absolute');
      opts.arrow.style.setProperty('top', '0');
      opts.arrow.style.setProperty('left', '16px');
      opts.arrow.setAttribute('data-side', 'bottom');
    }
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

  it('resets triggerPressed on pointercancel so a subsequent focusout closes the popover', async () => {
    const { trigger, popover } = makePopoverHost();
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

    const pointerDown = doc.createEvent('Event');
    pointerDown.initEvent('pointerdown', true, true);
    trigger.dispatchEvent(pointerDown);

    const pointerCancel = doc.createEvent('Event');
    pointerCancel.initEvent('pointercancel', true, true);
    trigger.dispatchEvent(pointerCancel);

    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(setOpenSpy).toHaveBeenCalledWith(false);
  });

  it('resets triggerPressed when pointer is released off-trigger and detaches document listeners on cleanup', async () => {
    const { trigger, outside, popover } = makePopoverHost();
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

    const pointerDown = doc.createEvent('Event');
    pointerDown.initEvent('pointerdown', true, true);
    trigger.dispatchEvent(pointerDown);

    // Release on an unrelated outside element after dragging off the trigger
    const pointerUp = doc.createEvent('Event');
    pointerUp.initEvent('pointerup', true, true);
    outside.dispatchEvent(pointerUp);

    await new Promise((resolve) => setTimeout(resolve, 10));

    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(setOpenSpy).toHaveBeenCalledWith(false);

    // If closed while pointer is still down, cleanup must detach document pointerup/pointercancel listeners
    const removeSpy = vi.spyOn(doc, 'removeEventListener');
    open.value = true;
    const cleanup2 = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);

    const downAgain = doc.createEvent('Event');
    downAgain.initEvent('pointerdown', true, true);
    trigger.dispatchEvent(downAgain);

    cleanup2();
    const removedTypes = removeSpy.mock.calls.map(([type]) => type);
    expect(removedTypes).toContain('pointerup');
    expect(removedTypes).toContain('pointercancel');
    removeSpy.mockRestore();
  });

  it('clears pending 0ms timers in cleanup so delayed focusout does not fire after close', async () => {
    const { trigger, popover } = makePopoverHost();
    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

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

    const pointerDown = doc.createEvent('Event');
    pointerDown.initEvent('pointerdown', true, true);
    trigger.dispatchEvent(pointerDown);

    const pointerUp = doc.createEvent('Event');
    pointerUp.initEvent('pointerup', true, true);
    doc.dispatchEvent(pointerUp);

    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);

    cleanup();
    expect(clearTimeoutSpy).toHaveBeenCalledTimes(2);
    clearTimeoutSpy.mockRestore();

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(setOpenSpy).not.toHaveBeenCalled();
  });

  it('removes floating inline positioning styles, CSS vars, and data-side/data-align after hidePopover', () => {
    const { trigger, popover } = makePopoverHost();
    const arrow = doc.createElement('span');
    arrow.setAttribute('data-leve-test-arrow', '');
    popover.appendChild(arrow);
    popover.style.setProperty('color', 'red');

    const cleanup = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: {
        side: 'bottom',
        align: 'start',
        cssVarPrefix: '--leve-test',
        arrowSelector: '[data-leve-test-arrow]',
      },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    let snapshotAtHidePopover: { position: string; side: string | null } | null = null;
    const origHidePopover = popover.hidePopover.bind(popover);
    Object.defineProperty(popover, 'hidePopover', {
      value: () => {
        snapshotAtHidePopover = {
          position: popover.style.getPropertyValue('position'),
          side: popover.getAttribute('data-side'),
        };
        origHidePopover();
      },
      configurable: true,
    });

    expect(popover.getAttribute('data-side')).toBe('bottom');
    expect(popover.getAttribute('data-align')).toBe('start');
    expect(popover.style.getPropertyValue('left')).toBe('12px');
    expect(popover.style.getPropertyValue('--leve-test-anchor-width')).toBe('80px');
    expect(arrow.getAttribute('data-side')).toBe('bottom');
    expect(arrow.style.getPropertyValue('position')).toBe('absolute');

    cleanup();

    expect(snapshotAtHidePopover).toEqual({ position: 'fixed', side: 'bottom' });
    for (const prop of [
      'position',
      'left',
      'top',
      'right',
      'bottom',
      'margin',
      '--leve-test-anchor-width',
      '--leve-test-anchor-height',
      '--leve-test-available-width',
      '--leve-test-available-height',
    ]) {
      expect(popover.style.getPropertyValue(prop)).toBe('');
    }
    expect(popover.style.getPropertyValue('color')).toBe('red');
    expect(popover.hasAttribute('data-side')).toBe(false);
    expect(popover.hasAttribute('data-align')).toBe(false);
    for (const prop of ['position', 'top', 'right', 'bottom', 'left']) {
      expect(arrow.style.getPropertyValue(prop)).toBe('');
    }
    expect(arrow.hasAttribute('data-side')).toBe(false);
  });

  it('respects closeOnOutsideClick, invokes onOutsidePointerDown, and skips focus restore on outside dismiss', () => {
    const { trigger, outside, popover, firstBtn } = makePopoverHost();
    trigger.focus();

    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });
    const onOutsidePointerDown = vi.fn();
    const closeOnOutsideClick = makeSignal(false);

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      onOutsidePointerDown,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick,
    });
    cleanups.push(cleanup);
    expect(doc.activeElement).toBe(firstBtn);

    function dispatchOutsidePointerDown() {
      const event = doc.createEvent('Event');
      event.initEvent('pointerdown', true, true);
      outside.dispatchEvent(event);
    }

    // closeOnOutsideClick=false ignores outside pointerdown
    dispatchOutsidePointerDown();
    expect(onOutsidePointerDown).not.toHaveBeenCalled();
    expect(setOpenSpy).not.toHaveBeenCalled();

    // closeOnOutsideClick=true calls callback, closes, and skips restoring focus to trigger
    closeOnOutsideClick.value = true;
    dispatchOutsidePointerDown();
    expect(onOutsidePointerDown).toHaveBeenCalledWith(outside);
    expect(setOpenSpy).toHaveBeenCalledWith(false);

    cleanup();
    expect(doc.activeElement).toBe(firstBtn);
  });

  it('respects closeOnEscape=false and closes with focus restore when closeOnEscape=true', () => {
    const { trigger, popover, firstBtn } = makePopoverHost();
    trigger.focus();

    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });
    const closeOnEscape = makeSignal(false);

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape,
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    dispatchKeyDown(firstBtn, 'Escape');
    expect(setOpenSpy).not.toHaveBeenCalled();

    closeOnEscape.value = true;
    dispatchKeyDown(firstBtn, 'Escape');
    expect(setOpenSpy).toHaveBeenCalledWith(false);

    cleanup();
    expect(doc.activeElement).toBe(trigger);
  });

  it('keeps focus on trigger and ignores outside focus events when moveFocus is false', async () => {
    const { trigger, outside, popover } = makePopoverHost();
    trigger.focus();

    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: false,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    expect(doc.activeElement).toBe(trigger);

    outside.focus();
    const focusIn = doc.createEvent('Event');
    focusIn.initEvent('focusin', true, false);
    outside.dispatchEvent(focusIn);
    expect(setOpenSpy).not.toHaveBeenCalled();

    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(setOpenSpy).not.toHaveBeenCalled();
  });

  it('supports custom initialFocus element callback and initialFocus=false', () => {
    const { trigger, popover, lastBtn } = makePopoverHost();
    trigger.focus();

    const cleanup1 = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      initialFocus: () => lastBtn,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup1);
    expect(doc.activeElement).toBe(lastBtn);
    cleanup1();
    expect(doc.activeElement).toBe(trigger);

    const cleanup2 = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      initialFocus: false,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);
    expect(doc.activeElement).toBe(trigger);
    cleanup2();
  });

  it('skips restoring focus when activeElement is outside on cleanup and handles trigger=null', () => {
    const { trigger, outside, popover, firstBtn } = makePopoverHost();
    trigger.focus();

    const cleanup1 = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(false),
    });
    cleanups.push(cleanup1);
    expect(doc.activeElement).toBe(firstBtn);

    outside.focus();
    cleanup1();
    expect(doc.activeElement).toBe(outside);

    // Works cleanly when trigger is null
    const cleanup2 = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger: null,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup2);
    expect(doc.activeElement).toBe(firstBtn);
    expect(() => cleanup2()).not.toThrow();
  });

  it('excludes trigger and its descendants from outside click and suppresses focusout while trigger is pressed', async () => {
    const { trigger, popover } = makePopoverHost();
    const triggerChild = doc.createElement('span');
    trigger.appendChild(triggerChild);

    const open = makeSignal(true);
    const setOpenSpy = vi.fn((next: boolean) => {
      open.value = next;
    });
    const onOutsidePointerDown = vi.fn();

    const cleanup = openPopoverElement(popover, {
      open,
      setOpen$: setOpenSpy as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      onOutsidePointerDown,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });
    cleanups.push(cleanup);

    const childPointerDown = doc.createEvent('Event');
    childPointerDown.initEvent('pointerdown', true, true);
    triggerChild.dispatchEvent(childPointerDown);
    expect(onOutsidePointerDown).not.toHaveBeenCalled();
    expect(setOpenSpy).not.toHaveBeenCalled();

    // While triggerPressed is active (before pointerup), WebKit body focusout does not close
    currentActiveElement = doc.body;
    const focusOut = doc.createEvent('Event');
    focusOut.initEvent('focusout', true, false);
    popover.dispatchEvent(focusOut);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(setOpenSpy).not.toHaveBeenCalled();

    const triggerPointerDown = doc.createEvent('Event');
    triggerPointerDown.initEvent('pointerdown', true, true);
    trigger.dispatchEvent(triggerPointerDown);
    expect(onOutsidePointerDown).not.toHaveBeenCalled();
    expect(setOpenSpy).not.toHaveBeenCalled();
  });

  it('returns a noop cleanup without positioning or moving focus when showPopover throws', () => {
    const { trigger, popover } = makePopoverHost();
    trigger.focus();

    Object.defineProperty(popover, 'showPopover', {
      value: () => {
        throw new Error('Popover API not supported');
      },
      configurable: true,
    });

    const cleanup = openPopoverElement(popover, {
      open: makeSignal(true),
      setOpen$: vi.fn() as unknown as QRL<(open: boolean) => unknown>,
      trigger,
      floating: { side: 'bottom', align: 'start', cssVarPrefix: '--leve-test' },
      moveFocus: true,
      closeOnEscape: makeSignal(true),
      closeOnOutsideClick: makeSignal(true),
    });

    expect(doc.activeElement).toBe(trigger);
    expect(popover.hasAttribute('data-side')).toBe(false);
    expect(() => cleanup()).not.toThrow();
  });
});
