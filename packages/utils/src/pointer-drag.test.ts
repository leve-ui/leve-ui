import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getElementDirection,
  type PointerDragGeometry,
  startPointerDrag,
  stopPointerDrag,
} from './pointer-drag';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;
(globalThis as unknown as { document: Document }).document = doc;

interface TrackedListener {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
}

class TrackedWindow extends EventTarget {
  readonly entries: TrackedListener[] = [];

  private normalizeCapture(
    options?: boolean | AddEventListenerOptions | EventListenerOptions,
  ): boolean {
    return typeof options === 'boolean' ? options : Boolean(options?.capture);
  }

  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void {
    if (!listener) return;
    const capture = this.normalizeCapture(options);
    const exists = this.entries.some(
      (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
    );
    super.addEventListener(type, listener, options);
    if (!exists) {
      this.entries.push({ type, listener, capture });
    }
  }

  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options);
    if (!listener) return;
    const capture = this.normalizeCapture(options);
    const index = this.entries.findIndex(
      (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
    );
    if (index !== -1) {
      this.entries.splice(index, 1);
    }
  }

  getComputedStyle: (el: Element) => CSSStyleDeclaration = (el) =>
    ((el as HTMLElement).style || { direction: '' }) as unknown as CSSStyleDeclaration;

  getTotalActiveListeners(): number {
    return this.entries.length;
  }

  hasListener(type: string, capture?: boolean): boolean {
    return this.entries.some(
      (entry) => entry.type === type && (capture === undefined || entry.capture === capture),
    );
  }
}

function createFakeRaf() {
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();
  const cancelledIds: number[] = [];

  return {
    requestAnimationFrame: vi.fn((cb: FrameRequestCallback) => {
      const id = nextId++;
      callbacks.set(id, cb);
      return id;
    }),
    cancelAnimationFrame: vi.fn((id: number) => {
      cancelledIds.push(id);
      callbacks.delete(id);
    }),
    flush(time = 16) {
      const pending = Array.from(callbacks.entries());
      callbacks.clear();
      for (const [, cb] of pending) {
        cb(time);
      }
    },
    get pendingCount() {
      return callbacks.size;
    },
    cancelledIds,
  };
}

function dispatchPointerEvent(
  target: EventTarget,
  type: 'pointermove' | 'pointerup' | 'pointercancel',
  init: { clientX?: number; clientY?: number; pointerId?: number } = {},
) {
  const event = new Event(type);
  if (init.clientX !== undefined) {
    Object.defineProperty(event, 'clientX', { value: init.clientX });
  }
  if (init.clientY !== undefined) {
    Object.defineProperty(event, 'clientY', { value: init.clientY });
  }
  if (init.pointerId !== undefined) {
    Object.defineProperty(event, 'pointerId', { value: init.pointerId });
  }
  target.dispatchEvent(event);
}

function makeRect(left: number, top = 0, width = 100, height = 20): DOMRect {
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

describe('pointer-drag', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  let trackedWindow: TrackedWindow;
  let fakeRaf: ReturnType<typeof createFakeRaf>;
  const ownersToCleanup: HTMLElement[] = [];

  function registerOwner(el: HTMLElement): HTMLElement {
    ownersToCleanup.push(el);
    return el;
  }

  beforeEach(() => {
    trackedWindow = new TrackedWindow();
    fakeRaf = createFakeRaf();
    (globalThis as { window: unknown }).window = trackedWindow;
    globalThis.requestAnimationFrame = fakeRaf.requestAnimationFrame;
    globalThis.cancelAnimationFrame = fakeRaf.cancelAnimationFrame;
  });

  afterEach(() => {
    for (const owner of ownersToCleanup.splice(0)) {
      stopPointerDrag(owner);
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = originalWindow;
    }
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancelRaf;
  });

  it('coalesces multiple pointermove events per animation frame and keeps the latest coordinates', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 200, 20);
    const onMove = vi.fn();

    startPointerDrag(owner, { onMove });

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 25, clientY: 10 });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 50, clientY: 10 });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 120, clientY: 10 });

    expect(fakeRaf.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();

    fakeRaf.flush();
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(
      { clientX: 120, clientY: 10 },
      expect.objectContaining({
        direction: 'ltr',
        rect: expect.objectContaining({ left: 0, width: 200 }),
      }),
    );
  });

  it('caches bounding rect & direction on start and lazily refreshes after resize or capture scroll', () => {
    const owner = registerOwner(doc.createElement('div'));
    const measureEl = doc.createElement('div');
    let currentRect = makeRect(10, 20, 200, 20);
    let currentDirection = 'ltr';

    const getBoundingClientRect = vi.fn(() => currentRect);
    measureEl.getBoundingClientRect = getBoundingClientRect;
    trackedWindow.getComputedStyle = vi.fn(
      () => ({ direction: currentDirection }) as unknown as CSSStyleDeclaration,
    );

    const onMove = vi.fn();
    startPointerDrag(owner, { measureEl, onMove });

    expect(getBoundingClientRect).toHaveBeenCalledTimes(1);
    expect(trackedWindow.getComputedStyle).toHaveBeenCalledTimes(1);

    // Burst of pointermoves does not trigger extra layout reads
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 40, clientY: 30 });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 80, clientY: 30 });
    fakeRaf.flush();

    expect(getBoundingClientRect).toHaveBeenCalledTimes(1);
    expect(trackedWindow.getComputedStyle).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]?.[1]).toEqual({ rect: currentRect, direction: 'ltr' });

    // Resize invalidates cache lazily (no immediate read until next frame)
    currentRect = makeRect(50, 20, 400, 20);
    trackedWindow.dispatchEvent(new Event('resize'));
    expect(getBoundingClientRect).toHaveBeenCalledTimes(1);

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 150, clientY: 30 });
    fakeRaf.flush();
    expect(getBoundingClientRect).toHaveBeenCalledTimes(2);
    expect(trackedWindow.getComputedStyle).toHaveBeenCalledTimes(2);
    expect(onMove.mock.calls[1]?.[1]).toEqual({ rect: currentRect, direction: 'ltr' });

    // Capture-phase scroll also refreshes cached geometry
    currentRect = makeRect(0, 40, 400, 20);
    currentDirection = 'rtl';
    trackedWindow.dispatchEvent(new Event('scroll'));
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 200, clientY: 50 });
    fakeRaf.flush();
    expect(getBoundingClientRect).toHaveBeenCalledTimes(3);
    expect(onMove.mock.calls[2]?.[1]).toEqual({ rect: currentRect, direction: 'rtl' });
  });

  it('skips initial layout read when initialGeometry is supplied', () => {
    const owner = registerOwner(doc.createElement('div'));
    const measureEl = doc.createElement('div');
    const getBoundingClientRect = vi.fn(() => makeRect(0));
    measureEl.getBoundingClientRect = getBoundingClientRect;

    const initialGeometry: PointerDragGeometry = {
      rect: makeRect(5, 5, 150, 20),
      direction: 'ltr',
    };
    const onMove = vi.fn();

    startPointerDrag(owner, { measureEl, initialGeometry, onMove });
    expect(getBoundingClientRect).not.toHaveBeenCalled();

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 30, clientY: 10 });
    fakeRaf.flush();
    expect(onMove).toHaveBeenCalledWith({ clientX: 30, clientY: 10 }, initialGeometry);
  });

  it('flushes pending pointermove on pointerup before calling onEnd and removes all listeners', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);

    const events: string[] = [];
    const onMove = vi.fn((point) => events.push(`move:${point.clientX}`));
    const onEnd = vi.fn((reason) => events.push(`end:${reason}`));

    startPointerDrag(owner, { onMove, onEnd });
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);
    expect(trackedWindow.hasListener('scroll', true)).toBe(true);
    expect(trackedWindow.hasListener('scroll', false)).toBe(false);

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 88, clientY: 10 });
    expect(fakeRaf.pendingCount).toBe(1);

    // Release in the same frame before rAF fires
    dispatchPointerEvent(trackedWindow, 'pointerup');

    expect(events).toEqual(['move:88', 'end:pointerup']);
    expect(fakeRaf.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(fakeRaf.pendingCount).toBe(0);
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);
  });

  it('cancels pending rAF without flushing on pointercancel and cleans up all listeners', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
    const onMove = vi.fn();
    const onEnd = vi.fn();

    startPointerDrag(owner, { onMove, onEnd });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 70, clientY: 10 });
    dispatchPointerEvent(trackedWindow, 'pointercancel');

    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledWith('pointercancel');
    expect(fakeRaf.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);

    // Flushing afterwards is a no-op
    fakeRaf.flush();
    expect(onMove).not.toHaveBeenCalled();
  });

  it('isolates drags per owner element via WeakMap when stopping another instance', () => {
    const ownerA = registerOwner(doc.createElement('div'));
    const ownerB = registerOwner(doc.createElement('div'));
    ownerA.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
    ownerB.getBoundingClientRect = () => makeRect(200, 0, 100, 20);

    const onMoveA = vi.fn();
    const onCancelA = vi.fn();
    const onEndA = vi.fn();
    const onMoveB = vi.fn();
    const onCancelB = vi.fn();
    const onEndB = vi.fn();

    startPointerDrag(ownerA, { onMove: onMoveA, onCancel: onCancelA, onEnd: onEndA });
    startPointerDrag(ownerB, { onMove: onMoveB, onCancel: onCancelB, onEnd: onEndB });
    expect(trackedWindow.getTotalActiveListeners()).toBe(10);

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 40, clientY: 10 });
    stopPointerDrag(ownerA);

    expect(onCancelA).toHaveBeenCalledTimes(1);
    expect(onEndA).not.toHaveBeenCalled();
    expect(onCancelB).not.toHaveBeenCalled();
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);

    fakeRaf.flush();
    expect(onMoveA).not.toHaveBeenCalled();
    expect(onMoveB).toHaveBeenCalledTimes(1);

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 275, clientY: 10 });
    dispatchPointerEvent(trackedWindow, 'pointerup');
    expect(onMoveB).toHaveBeenCalledTimes(2);
    expect(onEndB).toHaveBeenCalledWith('pointerup');
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);
  });

  it('replaces an active drag on the same owner cleanly and makes stop idempotent', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);

    const onCancel1 = vi.fn();
    const onMove1 = vi.fn();
    const onMove2 = vi.fn();
    const onEnd2 = vi.fn();

    const stop1 = startPointerDrag(owner, { onMove: onMove1, onCancel: onCancel1 });
    const stop2 = startPointerDrag(owner, { onMove: onMove2, onEnd: onEnd2 });

    expect(onCancel1).toHaveBeenCalledTimes(1);
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);

    // Calling stale stop1 must not affect the newer drag
    stop1();
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 55, clientY: 10 });
    dispatchPointerEvent(trackedWindow, 'pointerup');

    expect(onMove1).not.toHaveBeenCalled();
    expect(onMove2).toHaveBeenCalledTimes(1);
    expect(onEnd2).toHaveBeenCalledWith('pointerup');
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);

    // Stopping after completion is a safe no-op
    stop2();
    stopPointerDrag(owner);
  });

  it('filters events by pointerId when specified', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
    const onMove = vi.fn();
    const onEnd = vi.fn();

    startPointerDrag(owner, { pointerId: 2, onMove, onEnd });

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 10, pointerId: 1 });
    dispatchPointerEvent(trackedWindow, 'pointerup', { pointerId: 1 });
    fakeRaf.flush();
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();

    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 60, pointerId: 2 });
    dispatchPointerEvent(trackedWindow, 'pointerup', { pointerId: 2 });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith('pointerup');
  });

  it('falls back to synchronous updates when requestAnimationFrame is unavailable and resolves dir attribute', () => {
    // @ts-expect-error testing missing requestAnimationFrame fallback
    globalThis.requestAnimationFrame = undefined;
    // @ts-expect-error testing missing cancelAnimationFrame fallback
    globalThis.cancelAnimationFrame = undefined;

    const container = doc.createElement('div');
    container.setAttribute('dir', 'rtl');
    const owner = registerOwner(doc.createElement('div'));
    container.appendChild(owner);
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);

    expect(getElementDirection(owner)).toBe('rtl');

    const onMove = vi.fn();
    startPointerDrag(owner, { onMove });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 42, clientY: 10 });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(
      { clientX: 42, clientY: 10 },
      expect.objectContaining({ direction: 'rtl' }),
    );
  });

  it('invokes onStart only when listeners attach and skips it when no target exists', () => {
    const owner = registerOwner(doc.createElement('div'));
    owner.getBoundingClientRect = () => makeRect(0, 0, 100, 20);
    const onStartAttached = vi.fn();

    startPointerDrag(owner, { onStart: onStartAttached, onMove: vi.fn() });
    expect(onStartAttached).toHaveBeenCalledTimes(1);
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);

    // Without window or ownerDocument, no drag target exists so onStart must not fire.
    delete (globalThis as { window?: unknown }).window;
    const orphan = doc.createElement('div');
    Object.defineProperty(orphan, 'ownerDocument', { value: null, configurable: true });
    const onStartMissing = vi.fn();
    const stopMissing = startPointerDrag(orphan, { onStart: onStartMissing, onMove: vi.fn() });
    expect(onStartMissing).not.toHaveBeenCalled();
    stopMissing();
  });

  it('auto-cancels as a safety net when ownerEl becomes disconnected mid-drag', () => {
    const ownerA = registerOwner(doc.createElement('div'));
    doc.body.appendChild(ownerA);
    ownerA.getBoundingClientRect = () => makeRect(0, 0, 100, 20);

    const onMoveA = vi.fn();
    const onEndA = vi.fn();
    const onCancelA = vi.fn();
    startPointerDrag(ownerA, { onMove: onMoveA, onEnd: onEndA, onCancel: onCancelA });
    expect(trackedWindow.getTotalActiveListeners()).toBe(5);

    // Simulate out-of-band DOM removal without explicit stopPointerDrag
    ownerA.remove();
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 50, clientY: 10 });
    fakeRaf.flush();

    expect(onCancelA).toHaveBeenCalledTimes(1);
    expect(onMoveA).not.toHaveBeenCalled();
    expect(onEndA).not.toHaveBeenCalled();
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);

    // Also verify pending rAF -> disconnect -> pointerup does not commit/flush
    const ownerB = registerOwner(doc.createElement('div'));
    doc.body.appendChild(ownerB);
    ownerB.getBoundingClientRect = () => makeRect(0, 0, 100, 20);

    const onMoveB = vi.fn();
    const onEndB = vi.fn();
    const onCancelB = vi.fn();
    startPointerDrag(ownerB, { onMove: onMoveB, onEnd: onEndB, onCancel: onCancelB });
    dispatchPointerEvent(trackedWindow, 'pointermove', { clientX: 70, clientY: 10 });
    expect(fakeRaf.pendingCount).toBe(1);

    ownerB.remove();
    dispatchPointerEvent(trackedWindow, 'pointerup', { clientX: 70, clientY: 10 });
    fakeRaf.flush();

    expect(onCancelB).toHaveBeenCalledTimes(1);
    expect(onMoveB).not.toHaveBeenCalled();
    expect(onEndB).not.toHaveBeenCalled();
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);
  });

  it('requires identical (type, listener, capture) on removeEventListener in TrackedWindow', () => {
    const listener = vi.fn();
    trackedWindow.addEventListener('scroll', listener, true);
    expect(trackedWindow.getTotalActiveListeners()).toBe(1);

    // Mismatched capture flag must NOT remove the listener
    trackedWindow.removeEventListener('scroll', listener, false);
    expect(trackedWindow.getTotalActiveListeners()).toBe(1);
    expect(trackedWindow.hasListener('scroll', true)).toBe(true);

    trackedWindow.removeEventListener('scroll', listener, true);
    expect(trackedWindow.getTotalActiveListeners()).toBe(0);
  });
});
