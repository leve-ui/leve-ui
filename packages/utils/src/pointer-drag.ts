export type PointerDragDirection = 'ltr' | 'rtl';

export interface PointerDragGeometry {
  rect: DOMRect;
  direction: PointerDragDirection;
}

export interface PointerDragPoint {
  clientX: number;
  clientY: number;
}

export interface PointerDragOptions {
  /** Element whose bounding rect and writing direction are measured (defaults to `ownerEl`). */
  measureEl?: HTMLElement;
  /** Pre-read geometry from `pointerdown` to avoid duplicate layout reads on drag start. */
  initialGeometry?: PointerDragGeometry;
  /** Optional pointer ID filter to ignore unrelated concurrent pointers. */
  pointerId?: number;
  /** Called once listeners are attached and the drag session is active. */
  onStart?: () => void;
  /** Called on each animation frame (or on final `pointerup` flush) with the latest pointer coordinates and geometry. */
  onMove: (point: PointerDragPoint, geometry: PointerDragGeometry) => void;
  /** Called when the drag ends via `pointerup` or `pointercancel`. */
  onEnd?: (reason: 'pointerup' | 'pointercancel') => void;
  /** Called when the drag is canceled externally (via `stopPointerDrag`, unmount, or replacement). */
  onCancel?: () => void;
}

const POINTER_DRAG_KEY = Symbol.for('leve-ui.pointer-drag.v1');

function getActiveDrags(): WeakMap<HTMLElement, () => void> {
  const g = globalThis as Record<PropertyKey, unknown>;
  let map = g[POINTER_DRAG_KEY] as WeakMap<HTMLElement, () => void> | undefined;
  if (!map) {
    map = new WeakMap<HTMLElement, () => void>();
    g[POINTER_DRAG_KEY] = map;
  }
  return map;
}

function createZeroRect(): DOMRect {
  return {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    width: 0,
    height: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

/** Resolves the computed writing direction (`ltr` or `rtl`) for an element. */
export function getElementDirection(el: HTMLElement): PointerDragDirection {
  const view = el.ownerDocument?.defaultView;
  const getStyle =
    typeof view?.getComputedStyle === 'function'
      ? view.getComputedStyle.bind(view)
      : typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle.bind(window)
        : null;

  if (getStyle) {
    const dir = getStyle(el)?.direction;
    if (dir === 'rtl' || dir === 'ltr') {
      return dir;
    }
  }
  return el.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
}

/** Reads and returns the current bounding rect and direction for an element. */
export function readPointerDragGeometry(el: HTMLElement): PointerDragGeometry {
  const rect =
    typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : createZeroRect();
  return {
    rect,
    direction: getElementDirection(el),
  };
}

function getDragTarget(ownerEl: HTMLElement): EventTarget | null {
  const view = ownerEl.ownerDocument?.defaultView;
  // Qwik's Domino test defaultView stubs addEventListener as a noop without dispatchEvent;
  // only prefer defaultView when it is a real EventTarget, otherwise use window or ownerDocument.
  if (
    view &&
    typeof view.dispatchEvent === 'function' &&
    typeof view.addEventListener === 'function'
  ) {
    return view;
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    return window;
  }
  return ownerEl.ownerDocument ?? null;
}

interface AnimationFrameHost {
  requestAnimationFrame?: (cb: FrameRequestCallback) => number;
  cancelAnimationFrame?: (id: number) => void;
}

function getAnimationFrameHost(target: EventTarget): AnimationFrameHost {
  const targetHost = target as Partial<AnimationFrameHost>;
  if (
    typeof targetHost.requestAnimationFrame === 'function' &&
    typeof targetHost.cancelAnimationFrame === 'function'
  ) {
    return {
      requestAnimationFrame: targetHost.requestAnimationFrame.bind(target),
      cancelAnimationFrame: targetHost.cancelAnimationFrame.bind(target),
    };
  }
  const globalHost = globalThis as Partial<AnimationFrameHost>;
  if (
    typeof globalHost.requestAnimationFrame === 'function' &&
    typeof globalHost.cancelAnimationFrame === 'function'
  ) {
    return {
      requestAnimationFrame: globalHost.requestAnimationFrame.bind(globalThis),
      cancelAnimationFrame: globalHost.cancelAnimationFrame.bind(globalThis),
    };
  }
  return {};
}

/**
 * Cancels any active pointer drag associated with `ownerEl` without affecting other instances.
 */
export function stopPointerDrag(ownerEl: HTMLElement | null | undefined): void {
  if (!ownerEl) return;
  const activeDrags = getActiveDrags();
  const activeCancel = activeDrags.get(ownerEl);
  if (activeCancel) {
    activeCancel();
  }
}

/**
 * Starts a WeakMap-scoped window pointer drag session for `ownerEl` with cached geometry
 * and `requestAnimationFrame` coalescing.
 *
 * Returns an idempotent cancel/cleanup function.
 */
export function startPointerDrag(ownerEl: HTMLElement, options: PointerDragOptions): () => void {
  stopPointerDrag(ownerEl);

  const target = getDragTarget(ownerEl);
  if (!target) {
    return () => {};
  }

  const activeDrags = getActiveDrags();
  const measureEl = options.measureEl ?? ownerEl;
  const rafHost = getAnimationFrameHost(target);
  const startedConnected = ownerEl.isConnected === true;

  let geometry = options.initialGeometry ?? readPointerDragGeometry(measureEl);
  let geometryDirty = false;
  let finished = false;
  let pendingPoint: PointerDragPoint | null = null;
  let rafId: number | null = null;

  function isDisconnected(): boolean {
    return startedConnected && !ownerEl.isConnected;
  }

  function isMatchingPointer(event: Event): boolean {
    if (options.pointerId === undefined) return true;
    const pointerId = (event as Partial<PointerEvent>).pointerId;
    if (typeof pointerId !== 'number') return true;
    return pointerId === options.pointerId;
  }

  function cancelPendingFrame(): void {
    if (rafId !== null && rafHost.cancelAnimationFrame) {
      rafHost.cancelAnimationFrame(rafId);
    }
    rafId = null;
  }

  function handleGeometryChange(): void {
    // Lazily invalidate so resize/scroll bursts don't force layout until the next frame or flush.
    geometryDirty = true;
  }

  function flushPendingMove(): void {
    cancelPendingFrame();
    if (!pendingPoint) return;
    const point = pendingPoint;
    pendingPoint = null;
    if (geometryDirty) {
      geometry = readPointerDragGeometry(measureEl);
      geometryDirty = false;
    }
    options.onMove(point, geometry);
  }

  function handlePointerMove(event: Event): void {
    if (finished || !isMatchingPointer(event)) return;
    if (isDisconnected()) {
      cancel();
      return;
    }
    const pointerEvent = event as PointerEvent;
    pendingPoint = {
      clientX: pointerEvent.clientX ?? 0,
      clientY: pointerEvent.clientY ?? 0,
    };
    if (rafHost.requestAnimationFrame) {
      if (rafId === null) {
        rafId = rafHost.requestAnimationFrame(() => {
          rafId = null;
          if (finished) return;
          if (isDisconnected()) {
            cancel();
            return;
          }
          flushPendingMove();
        });
      }
    } else {
      flushPendingMove();
    }
  }

  function detach(): void {
    cancelPendingFrame();
    target?.removeEventListener('pointermove', handlePointerMove);
    target?.removeEventListener('pointerup', handlePointerUp);
    target?.removeEventListener('pointercancel', handlePointerCancel);
    target?.removeEventListener('resize', handleGeometryChange);
    // Capture-phase scroll catches scrollable ancestors as well; Domino compares capture arg with ===.
    target?.removeEventListener('scroll', handleGeometryChange, true);
    if (activeDrags.get(ownerEl) === cancel) {
      activeDrags.delete(ownerEl);
    }
  }

  function handlePointerUp(event: Event): void {
    if (finished || !isMatchingPointer(event)) return;
    if (isDisconnected()) {
      cancel();
      return;
    }
    finished = true;
    detach();
    flushPendingMove();
    options.onEnd?.('pointerup');
  }

  function handlePointerCancel(event: Event): void {
    if (finished || !isMatchingPointer(event)) return;
    if (isDisconnected()) {
      cancel();
      return;
    }
    finished = true;
    pendingPoint = null;
    detach();
    options.onEnd?.('pointercancel');
  }

  function cancel(): void {
    if (finished) return;
    finished = true;
    pendingPoint = null;
    detach();
    options.onCancel?.();
  }

  activeDrags.set(ownerEl, cancel);
  target.addEventListener('pointermove', handlePointerMove);
  target.addEventListener('pointerup', handlePointerUp);
  target.addEventListener('pointercancel', handlePointerCancel);
  target.addEventListener('resize', handleGeometryChange);
  target.addEventListener('scroll', handleGeometryChange, true);
  options.onStart?.();

  return cancel;
}
