import type { QRL, Signal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import type { PointerDragGeometry } from '@leve-ui/utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getPointerPercent1D,
  getPointerPercent1DFromGeometry,
  getPointerPercent2D,
  getPointerPercent2DFromGeometry,
  startAreaDrag,
  startChannelDrag,
} from './color-drag';
import type { ColorChannel, ColorSpace } from './color-utils';

type ChannelUpdateQrl = QRL<
  (channel: ColorChannel, value: number, colorSpace: ColorSpace) => Promise<void>
>;
type AreaUpdateQrl = QRL<
  (
    xChannel: ColorChannel,
    xValue: number,
    yChannel: ColorChannel,
    yValue: number,
    colorSpace: ColorSpace,
  ) => Promise<void>
>;

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;
(globalThis as unknown as { document: Document }).document = doc;

function makeRect(left = 0, top = 0, width = 100, height = 100): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

function makeSignal<T>(initial: T): Signal<T> {
  return { value: initial } as Signal<T>;
}

function createTrackedDragEnv() {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  class MockWindow extends EventTarget {
    entries: Array<{ type: string; listener: EventListenerOrEventListenerObject }> = [];
    getComputedStyle = (el: Element) =>
      ({
        direction: el.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr',
      }) as unknown as CSSStyleDeclaration;

    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ): void {
      if (!listener) return;
      super.addEventListener(type, listener, options);
      this.entries.push({ type, listener });
    }

    override removeEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ): void {
      super.removeEventListener(type, listener, options);
      if (!listener) return;
      const idx = this.entries.findIndex(
        (entry) => entry.type === type && entry.listener === listener,
      );
      if (idx !== -1) this.entries.splice(idx, 1);
    }
  }

  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const mockWindow = new MockWindow();

  (globalThis as { window: unknown }).window = mockWindow;
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id: number) => {
    rafQueue.delete(id);
  };

  return {
    mockWindow,
    flushRaf() {
      const pending = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of pending) cb(16);
    },
    dispatchPointer(type: 'pointermove' | 'pointerup' | 'pointercancel', clientX = 0, clientY = 0) {
      const event = new Event(type);
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'clientY', { value: clientY });
      mockWindow.dispatchEvent(event);
    },
    restore() {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = originalWindow;
      }
      globalThis.requestAnimationFrame = originalRaf;
      globalThis.cancelAnimationFrame = originalCancelRaf;
    },
  };
}

describe('color-drag geometry helpers', () => {
  afterEach(() => {
    doc.body.innerHTML = '';
  });

  it('computes 1D ratios for horizontal LTR/RTL, vertical, clamping, and zero dimensions', () => {
    const ltr: PointerDragGeometry = { rect: makeRect(10, 20, 200, 100), direction: 'ltr' };
    const rtl: PointerDragGeometry = { rect: makeRect(10, 20, 200, 100), direction: 'rtl' };
    const zero: PointerDragGeometry = { rect: makeRect(0, 0, 0, 0), direction: 'ltr' };

    expect(getPointerPercent1DFromGeometry(60, 50, ltr, 'horizontal')).toBe(0.25);
    expect(getPointerPercent1DFromGeometry(-50, 50, ltr, 'horizontal')).toBe(0);
    expect(getPointerPercent1DFromGeometry(300, 50, ltr, 'horizontal')).toBe(1);
    expect(getPointerPercent1DFromGeometry(60, 50, rtl, 'horizontal')).toBe(0.75);

    expect(getPointerPercent1DFromGeometry(50, 20, ltr, 'vertical')).toBe(1);
    expect(getPointerPercent1DFromGeometry(50, 120, ltr, 'vertical')).toBe(0);
    expect(getPointerPercent1DFromGeometry(50, 95, ltr, 'vertical')).toBe(0.25);

    expect(getPointerPercent1DFromGeometry(50, 50, zero, 'horizontal')).toBe(0);
    expect(getPointerPercent1DFromGeometry(50, 50, zero, 'vertical')).toBe(0);

    const env = createTrackedDragEnv();
    try {
      const el = doc.createElement('div');
      el.setAttribute('dir', 'rtl');
      el.getBoundingClientRect = () => makeRect(0, 0, 100, 40);
      expect(getPointerPercent1D(25, 20, el, 'horizontal')).toBe(0.75);
    } finally {
      env.restore();
    }
  });

  it('computes 2D ratios for LTR/RTL, clamping, and zero dimensions', () => {
    const ltr: PointerDragGeometry = { rect: makeRect(10, 20, 200, 100), direction: 'ltr' };
    const rtl: PointerDragGeometry = { rect: makeRect(10, 20, 200, 100), direction: 'rtl' };
    const zero: PointerDragGeometry = { rect: makeRect(0, 0, 0, 0), direction: 'ltr' };

    expect(getPointerPercent2DFromGeometry(60, 45, ltr)).toEqual({ x: 0.25, y: 0.75 });
    expect(getPointerPercent2DFromGeometry(60, 45, rtl)).toEqual({ x: 0.75, y: 0.75 });
    expect(getPointerPercent2DFromGeometry(-10, 500, ltr)).toEqual({ x: 0, y: 0 });
    expect(getPointerPercent2DFromGeometry(500, -10, ltr)).toEqual({ x: 1, y: 1 });
    expect(getPointerPercent2DFromGeometry(50, 50, zero)).toEqual({ x: 0, y: 0 });

    const env = createTrackedDragEnv();
    try {
      const el = doc.createElement('div');
      el.getBoundingClientRect = () => makeRect(0, 0, 100, 100);
      expect(getPointerPercent2D(40, 20, el)).toEqual({ x: 0.4, y: 0.8 });
    } finally {
      env.restore();
    }
  });
});

describe('startChannelDrag', () => {
  it('updates signals, snaps/deduplicates moves, awaits pending updates before commit, and handles errors', async () => {
    const env = createTrackedDragEnv();
    try {
      const ownerEl = doc.createElement('div');
      const trackEl = doc.createElement('div');
      trackEl.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
      const activeControl = makeSignal<string | null>(null);
      const activeOwner = makeSignal<HTMLElement | undefined>(undefined);

      const events: string[] = [];
      const deferred: { resolve: (() => void) | null } = { resolve: null };
      const initialUpdate = new Promise<void>((resolve) => {
        deferred.resolve = () => {
          events.push('initial');
          resolve();
        };
      });

      const onUpdateSpy = vi.fn(async (_ch: string, val: number) => {
        events.push(`update:${val}`);
      });
      const onCommitSpy = vi.fn(async () => {
        events.push('commit');
      });

      const stop = startChannelDrag({
        ownerEl,
        trackEl,
        controlId: 'hue-slider',
        channel: 'hue',
        colorSpace: 'hsl',
        orientation: 'horizontal',
        step: 10,
        initialValue: 0,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        initialUpdate,
        onUpdate$: onUpdateSpy as unknown as ChannelUpdateQrl,
        onCommit$: onCommitSpy as unknown as QRL<() => Promise<void>>,
      });

      expect(activeControl.value).toBe('hue-slider');
      expect(activeOwner.value).toBe(ownerEl);

      // Move to 0% (same as initial 0 -> deduplicated)
      env.dispatchPointer('pointermove', 0, 10);
      env.flushRaf();
      expect(onUpdateSpy).not.toHaveBeenCalled();

      // Move to 50% -> 180 on hue (0..360)
      env.dispatchPointer('pointermove', 50, 10);
      env.flushRaf();
      expect(onUpdateSpy).toHaveBeenCalledTimes(1);
      expect(onUpdateSpy).toHaveBeenCalledWith('hue', 180, 'hsl');

      // Moving to 50.5% still snaps to 180 with step=10 -> deduplicated
      env.dispatchPointer('pointermove', 50.5, 10);
      env.flushRaf();
      expect(onUpdateSpy).toHaveBeenCalledTimes(1);

      // Release pointer: commit must wait until initialUpdate resolves
      env.dispatchPointer('pointerup', 50, 10);
      expect(activeControl.value).toBeNull();
      expect(activeOwner.value).toBeUndefined();
      expect(onCommitSpy).not.toHaveBeenCalled();

      deferred.resolve?.();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(events).toEqual(['update:180', 'initial', 'commit']);
      expect(env.mockWindow.entries).toHaveLength(0);

      stop();
    } finally {
      env.restore();
    }
  });

  it('replaces a previous active owner, clears state on pointercancel/stop, and swallows callback rejections', async () => {
    const env = createTrackedDragEnv();
    try {
      const ownerA = doc.createElement('div');
      const ownerB = doc.createElement('div');
      const trackEl = doc.createElement('div');
      trackEl.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
      const activeControl = makeSignal<string | null>(null);
      const activeOwner = makeSignal<HTMLElement | undefined>(undefined);
      const commitA = vi.fn(async () => {});

      startChannelDrag({
        ownerEl: ownerA,
        trackEl,
        controlId: 'a',
        channel: 'red',
        colorSpace: 'hsb',
        orientation: 'horizontal',
        initialValue: 0,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        onUpdate$: vi.fn(async () => {}) as unknown as ChannelUpdateQrl,
        onCommit$: commitA as unknown as QRL<() => Promise<void>>,
      });
      expect(activeOwner.value).toBe(ownerA);

      // Starting on ownerB cancels ownerA without committing
      const commitB = vi.fn(async () => {
        throw new Error('commit failed');
      });
      startChannelDrag({
        ownerEl: ownerB,
        trackEl,
        controlId: 'b',
        channel: 'red',
        colorSpace: 'hsb',
        orientation: 'horizontal',
        initialValue: 0,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        initialUpdate: Promise.reject(new Error('initial failed')),
        onUpdate$: vi.fn(async () => {
          throw new Error('update failed');
        }) as unknown as ChannelUpdateQrl,
        onCommit$: commitB as unknown as QRL<() => Promise<void>>,
      });
      expect(activeOwner.value).toBe(ownerB);
      expect(activeControl.value).toBe('b');
      expect(commitA).not.toHaveBeenCalled();

      // Rejecting onUpdate$ and onCommit$ must not throw unhandled rejections
      env.dispatchPointer('pointermove', 50, 10);
      env.flushRaf();
      env.dispatchPointer('pointerup', 50, 10);
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(commitB).toHaveBeenCalledTimes(1);

      // pointercancel clears signals without committing
      const commitC = vi.fn(async () => {});
      startChannelDrag({
        ownerEl: ownerB,
        trackEl,
        controlId: 'c',
        channel: 'red',
        colorSpace: 'hsb',
        orientation: 'horizontal',
        initialValue: 0,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        onUpdate$: vi.fn(async () => {}) as unknown as ChannelUpdateQrl,
        onCommit$: commitC as unknown as QRL<() => Promise<void>>,
      });
      env.dispatchPointer('pointercancel', 0, 0);
      expect(activeControl.value).toBeNull();
      expect(activeOwner.value).toBeUndefined();
      expect(commitC).not.toHaveBeenCalled();
    } finally {
      env.restore();
    }
  });
});

describe('startAreaDrag', () => {
  it('updates 2D channels, deduplicates unchanged pairs, commits after pending updates, and supports cancel', async () => {
    const env = createTrackedDragEnv();
    try {
      const ownerA = doc.createElement('div');
      const ownerB = doc.createElement('div');
      const areaEl = doc.createElement('div');
      areaEl.getBoundingClientRect = () => makeRect(0, 0, 100, 100);
      const activeControl = makeSignal<string | null>(null);
      const activeOwner = makeSignal<HTMLElement | undefined>(undefined);

      const onUpdateSpy = vi.fn(async () => {});
      const onCommitSpy = vi.fn(async () => {});

      startAreaDrag({
        ownerEl: ownerA,
        areaEl,
        controlId: 'area-a',
        xChannel: 'saturation',
        yChannel: 'brightness',
        colorSpace: 'hsb',
        initialX: 0,
        initialY: 100,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        onUpdate$: vi.fn(async () => {}) as unknown as AreaUpdateQrl,
        onCommit$: vi.fn(async () => {}) as unknown as QRL<() => Promise<void>>,
      });

      // Replace ownerA with ownerB
      const stop = startAreaDrag({
        ownerEl: ownerB,
        areaEl,
        controlId: 'area-b',
        xChannel: 'saturation',
        yChannel: 'brightness',
        colorSpace: 'hsb',
        initialX: 25,
        initialY: 75,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        initialUpdate: Promise.reject(new Error('ignored')),
        onUpdate$: onUpdateSpy as unknown as AreaUpdateQrl,
        onCommit$: onCommitSpy as unknown as QRL<() => Promise<void>>,
      });

      expect(activeOwner.value).toBe(ownerB);
      expect(activeControl.value).toBe('area-b');

      // Same coordinates as initial (25, 75 -> clientX=25, clientY=25) are deduplicated
      env.dispatchPointer('pointermove', 25, 25);
      env.flushRaf();
      expect(onUpdateSpy).not.toHaveBeenCalled();

      // Move to (80, 40) -> clientX=80, clientY=60
      env.dispatchPointer('pointermove', 80, 60);
      env.flushRaf();
      expect(onUpdateSpy).toHaveBeenCalledTimes(1);
      expect(onUpdateSpy).toHaveBeenCalledWith('saturation', 80, 'brightness', 40, 'hsb');

      env.dispatchPointer('pointerup', 80, 60);
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(activeControl.value).toBeNull();
      expect(activeOwner.value).toBeUndefined();
      expect(onCommitSpy).toHaveBeenCalledTimes(1);

      // Manual stop cancels without calling onCommit$
      const stop2 = startAreaDrag({
        ownerEl: ownerB,
        areaEl,
        controlId: 'area-c',
        xChannel: 'saturation',
        yChannel: 'brightness',
        colorSpace: 'hsb',
        initialX: 0,
        initialY: 0,
        activeControlSignal: activeControl,
        activeDragOwnerSignal: activeOwner,
        onUpdate$: onUpdateSpy as unknown as AreaUpdateQrl,
        onCommit$: onCommitSpy as unknown as QRL<() => Promise<void>>,
      });
      stop2();
      expect(activeControl.value).toBeNull();
      expect(activeOwner.value).toBeUndefined();
      expect(onCommitSpy).toHaveBeenCalledTimes(1);
      stop();
    } finally {
      env.restore();
    }
  });
});
