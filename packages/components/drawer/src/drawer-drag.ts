import type { CSSProperties, QRL, ReadonlySignal, Signal } from '@builder.io/qwik';
import {
  clamp,
  type PointerDragGeometry,
  type PointerDragPoint,
  roundToDecimals,
  startPointerDrag,
  stopPointerDrag,
} from '@leve-ui/utils';
import type { DrawerDrag, DrawerSide } from './drawer-context';

/** Default distance in px a drawer handle must be dragged toward the closing edge to close. */
export const DEFAULT_DRAG_THRESHOLD = 80;

/** Minimum pointer movement in px toward the closing edge before a drag session activates. */
export const DRAG_START_DISTANCE = 2;

const INTERACTIVE_HANDLE_CHILD_SELECTOR =
  'button, a[href], input, select, textarea, [contenteditable]:not([contenteditable="false"])';

export interface HandleDragBuffer {
  pointerId?: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  ended: 'pointerup' | 'pointercancel' | null;
  stopEarly?: () => void;
}

export type DrawerHandleElement = HTMLElement & {
  __leveDrawerDrag?: HandleDragBuffer | null;
};

export interface DrawerDragMetrics {
  rawDelta: number;
  distance: number;
  x: number;
  y: number;
  progress: number;
}

export interface StartDrawerDragOptions {
  handleEl: HTMLElement;
  contentEl: HTMLElement | null;
  initialGeometry: PointerDragGeometry;
  pointerId?: number;
  startX: number;
  startY: number;
  initialPoint?: PointerDragPoint;
  side: DrawerSide;
  threshold: number;
  open: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  drag: Signal<DrawerDrag | null>;
  activeDragOwner: Signal<HTMLElement | undefined>;
}

/** Normalizes a drag threshold prop (`undefined`/`NaN` -> default, negative -> `0`). */
export function normalizeDragThreshold(threshold: number | undefined): number {
  if (threshold === undefined || Number.isNaN(threshold)) {
    return DEFAULT_DRAG_THRESHOLD;
  }
  return Math.max(0, threshold);
}

/** Returns the deadzone distance before activating a drag session for the given threshold. */
export function getDragStartDistance(threshold: number): number {
  return threshold > 0 ? Math.min(DRAG_START_DISTANCE, threshold) : DRAG_START_DISTANCE;
}

/**
 * Computes signed drag offsets and normalized `[0, 1]` progress toward the closing edge.
 * Movement in the opposite direction clamps distance to `0` without producing `-0`.
 */
export function computeDrawerDrag(
  clientX: number,
  clientY: number,
  startX: number,
  startY: number,
  side: DrawerSide,
  rect: Pick<DOMRect, 'width' | 'height'>,
  threshold: number,
): DrawerDragMetrics {
  const horizontal = side === 'left' || side === 'right';
  const sign = side === 'right' || side === 'bottom' ? 1 : -1;
  const rawDelta = (horizontal ? clientX - startX : clientY - startY) * sign;
  const distance = Math.max(0, rawDelta);
  const offset = distance === 0 ? 0 : distance * sign;
  const panelSize = horizontal ? rect.width : rect.height;
  const referenceSize =
    panelSize > 0 ? panelSize : Number.isFinite(threshold) && threshold > 0 ? threshold : 0;
  const progress =
    referenceSize > 0
      ? roundToDecimals(clamp(distance / referenceSize, 0, 1), 4)
      : distance > 0
        ? 1
        : 0;

  return {
    rawDelta,
    distance,
    x: horizontal ? offset : 0,
    y: horizontal ? 0 : offset,
    progress,
  };
}

/** Returns true when `target` is inside an interactive descendant of `handleEl`. */
export function isInteractiveHandleChild(
  target: EventTarget | null,
  handleEl: HTMLElement,
): boolean {
  const raw = target as {
    closest?: (selector: string) => Element | null;
    parentElement?: Element | null;
  } | null;
  const el = raw && typeof raw.closest === 'function' ? raw : (raw?.parentElement ?? null);
  const interactive = el?.closest?.(INTERACTIVE_HANDLE_CHILD_SELECTOR) ?? null;
  return Boolean(interactive && interactive !== handleEl);
}

/**
 * Merges functional `touch-action: none` before consumer styles so touch drags are not hijacked
 * by browser scrolling while still allowing consumers to override it. Omitted when disabled.
 */
export function mergeHandleStyle(
  style: CSSProperties | string | undefined,
  disabled: boolean,
): CSSProperties | string | undefined {
  if (disabled) return style;
  if (typeof style === 'string') {
    const base = style.trim();
    return base ? `touch-action: none; ${base}` : 'touch-action: none';
  }
  return { touchAction: 'none', ...style };
}

/** Drains and disposes any buffered early pointer listener created by `syncPointerDown$`. */
export function clearHandleDragBuffer(el: HTMLElement | null | undefined): HandleDragBuffer | null {
  if (!el) return null;
  const handleEl = el as DrawerHandleElement;
  const buffer = handleEl.__leveDrawerDrag ?? null;
  handleEl.__leveDrawerDrag = null;
  buffer?.stopEarly?.();
  return buffer;
}

/**
 * Closes the drawer after a qualifying drag. If a controlled consumer vetoes closing by keeping
 * `open.value` true, transitions the drag state to `'cancel'` so the drawer snaps back cleanly.
 */
export async function closeDrawerFromDrag(
  open: ReadonlySignal<boolean>,
  setOpen$: QRL<(open: boolean) => Promise<void>>,
  drag: Signal<DrawerDrag | null>,
): Promise<void> {
  try {
    await setOpen$(false);
  } catch {
    // Keep drag state consistent if a consumer onOpenChange$ handler throws.
  }
  if (open.value && drag.value?.state === 'end') {
    drag.value = { state: 'cancel', x: 0, y: 0, progress: 0 };
  }
}

/** Starts a WeakMap-scoped pointer drag session for `Drawer.Handle`. */
export function startDrawerDrag(options: StartDrawerDragOptions): () => void {
  const {
    handleEl,
    contentEl,
    initialGeometry,
    pointerId,
    startX,
    startY,
    initialPoint,
    side,
    threshold,
    open,
    setOpen$,
    drag,
    activeDragOwner,
  } = options;

  if (activeDragOwner.value && activeDragOwner.value !== handleEl) {
    stopPointerDrag(activeDragOwner.value);
  }

  const dragStart = getDragStartDistance(threshold);
  let hasStartedDrag = false;
  let capturedPointerId: number | null = null;
  let lastMetrics: DrawerDragMetrics = {
    rawDelta: 0,
    distance: 0,
    x: 0,
    y: 0,
    progress: 0,
  };

  function releaseCapture(): void {
    if (capturedPointerId === null) return;
    const id = capturedPointerId;
    capturedPointerId = null;
    try {
      if (handleEl.hasPointerCapture?.(id)) {
        handleEl.releasePointerCapture?.(id);
      }
    } catch {
      // Ignore synthetic/non-captured pointer errors across engines.
    }
  }

  function applyPoint(point: PointerDragPoint, geometry: PointerDragGeometry): void {
    const metrics = computeDrawerDrag(
      point.clientX,
      point.clientY,
      startX,
      startY,
      side,
      geometry.rect,
      threshold,
    );
    if (!hasStartedDrag && metrics.rawDelta < dragStart) return;
    if (!hasStartedDrag) {
      hasStartedDrag = true;
      if (typeof pointerId === 'number') {
        try {
          handleEl.setPointerCapture?.(pointerId);
          capturedPointerId = pointerId;
        } catch {
          // Pointer may not be active/capturable in synthetic tests or certain touch states.
        }
      }
    }
    lastMetrics = metrics;
    drag.value = {
      state: 'move',
      x: metrics.x,
      y: metrics.y,
      progress: metrics.progress,
    };
  }

  const stop = startPointerDrag(handleEl, {
    measureEl: contentEl ?? handleEl,
    initialGeometry,
    pointerId,
    onStart() {
      activeDragOwner.value = handleEl;
    },
    onMove(point, geometry) {
      applyPoint(point, geometry);
    },
    onEnd(reason) {
      releaseCapture();
      if (activeDragOwner.value === handleEl) {
        activeDragOwner.value = undefined;
      }
      if (!hasStartedDrag) return;
      if (reason === 'pointerup' && lastMetrics.distance >= threshold) {
        drag.value = {
          state: 'end',
          x: lastMetrics.x,
          y: lastMetrics.y,
          progress: lastMetrics.progress,
        };
        void closeDrawerFromDrag(open, setOpen$, drag);
      } else {
        drag.value = { state: 'cancel', x: 0, y: 0, progress: 0 };
      }
    },
    onCancel() {
      releaseCapture();
      if (activeDragOwner.value === handleEl) {
        activeDragOwner.value = undefined;
      }
      if (hasStartedDrag) {
        drag.value = open.value ? { state: 'cancel', x: 0, y: 0, progress: 0 } : null;
      }
    },
  });

  if (initialPoint && (initialPoint.clientX !== startX || initialPoint.clientY !== startY)) {
    applyPoint(initialPoint, initialGeometry);
  }

  return stop;
}
