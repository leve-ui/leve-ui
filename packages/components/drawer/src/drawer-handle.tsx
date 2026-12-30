import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type Signal,
  Slot,
  sync$,
  useComputed$,
  useContext,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr, readPointerDragGeometry, stopPointerDrag } from '@leve-ui/utils';
import { drawerContextId } from './drawer-context';
import {
  clearHandleDragBuffer,
  closeDrawerFromDrag,
  computeDrawerDrag,
  type DrawerHandleElement,
  getDragStartDistance,
  isInteractiveHandleChild,
  mergeHandleStyle,
  normalizeDragThreshold,
  startDrawerDrag,
} from './drawer-drag';

export type DrawerHandleProps = PropsOf<'div'> & {
  /**
   * Distance in px the handle must be dragged toward the closing edge to close the drawer.
   * Negative values are clamped to `0`; `Infinity` lets the drawer drag and always snap back.
   * @default 80
   */
  threshold?: number;
  /**
   * Disables dragging on the handle.
   * @default false
   */
  disabled?: boolean;
};

/**
 * Drag handle for closing a drawer by pulling it toward the edge specified by `side`.
 *
 * Only pointer drags that begin on this part move the drawer, avoiding conflicts with text
 * selection, scrolling, and controls inside `Drawer.Content`. Interactive descendants inside the
 * handle (such as `Drawer.Close` or links) keep their normal behavior.
 *
 * To comply with WCAG 2.5.7 (Dragging Movements), this part is a pointer drag surface and does
 * not replace single-pointer or keyboard dismissal via `Drawer.Close` and `Escape`. It is not in
 * the tab order so initial focus still lands on interactive controls inside the drawer.
 *
 * Sets `touch-action: none` inline while enabled so touch drags are not hijacked by scrolling
 * (functional inline style exception per `component-architecture.md`); consumers can override it.
 */
export const DrawerHandle = component$<DrawerHandleProps>((props) => {
  const {
    threshold: _threshold,
    disabled: _disabled,
    ref: propRef,
    style,
    onPointerDown$,
    ...rest
  } = props;
  const context = useContext(drawerContextId);
  const disabledSignal = useComputed$(() => Boolean(props.disabled));
  const thresholdSignal = useComputed$(() => props.threshold);
  const internalRef = useSignal<HTMLElement>();
  const isSignalRef = typeof propRef === 'object' && propRef !== null && 'value' in propRef;
  const handleRef = isSignalRef ? (propRef as Signal<HTMLElement | undefined>) : internalRef;

  useTask$(({ track, cleanup }) => {
    const owner = track(() => context.activeDragOwner.value);
    const isDisabled = track(() => disabledSignal.value);
    // Use runtime getPlatform().isServer (not build-time isServer) so SSR skips cleanup
    // while both browsers and Vitest createDOM() register unmount cleanup.
    if (getPlatform().isServer) return;
    const el = handleRef.value;
    if (!el || owner !== el) return;
    if (isDisabled) {
      clearHandleDragBuffer(el);
      stopPointerDrag(el);
      return;
    }
    cleanup(() => {
      clearHandleDragBuffer(el);
      if (context.activeDragOwner.value === el) {
        stopPointerDrag(el);
      }
    });
  });

  // Synchronous: buffer pointer movement immediately so fast drags are not missed while the
  // async pointerdown QRL loads, and prevent accidental text selection during drag.
  const syncPointerDown$ = sync$((event: PointerEvent, element: HTMLElement) => {
    const handleEl = element as DrawerHandleElement;
    const prev = handleEl.__leveDrawerDrag;
    if (prev) {
      handleEl.__leveDrawerDrag = null;
      prev.stopEarly?.();
    }

    if (element.hasAttribute('data-disabled')) return;
    if (element.getAttribute('data-state') !== 'open') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const rawTarget = event.target as {
      closest?: (selector: string) => Element | null;
      parentElement?: Element | null;
    } | null;
    const targetEl =
      rawTarget && typeof rawTarget.closest === 'function'
        ? rawTarget
        : (rawTarget?.parentElement ?? null);
    const interactive = targetEl?.closest?.(
      'button, a[href], input, select, textarea, [contenteditable]:not([contenteditable="false"])',
    );
    if (interactive && interactive !== element) return;

    event.preventDefault?.();

    const view = element.ownerDocument?.defaultView;
    const target =
      view &&
      typeof view.dispatchEvent === 'function' &&
      typeof view.addEventListener === 'function'
        ? view
        : typeof window !== 'undefined' && typeof window.addEventListener === 'function'
          ? window
          : element.ownerDocument;
    if (!target) return;

    const pointerId = typeof event.pointerId === 'number' ? event.pointerId : undefined;
    const buffer: {
      pointerId?: number;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      ended: 'pointerup' | 'pointercancel' | null;
      stopEarly?: () => void;
    } = {
      pointerId,
      startX: event.clientX ?? 0,
      startY: event.clientY ?? 0,
      lastX: event.clientX ?? 0,
      lastY: event.clientY ?? 0,
      ended: null,
    };

    const isMatch = (e: Event) => {
      if (pointerId === undefined) return true;
      const id = (e as Partial<PointerEvent>).pointerId;
      return typeof id !== 'number' || id === pointerId;
    };
    const stopEarly = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
    };
    const onMove = (e: Event) => {
      if (!isMatch(e)) return;
      if (!element.isConnected) {
        stopEarly();
        handleEl.__leveDrawerDrag = null;
        return;
      }
      const pe = e as PointerEvent;
      buffer.lastX = pe.clientX ?? 0;
      buffer.lastY = pe.clientY ?? 0;
    };
    const onUp = (e: Event) => {
      if (!isMatch(e)) return;
      const pe = e as PointerEvent;
      buffer.lastX = pe.clientX ?? 0;
      buffer.lastY = pe.clientY ?? 0;
      buffer.ended = 'pointerup';
      stopEarly();
    };
    const onCancel = (e: Event) => {
      if (!isMatch(e)) return;
      buffer.ended = 'pointercancel';
      stopEarly();
    };

    buffer.stopEarly = stopEarly;
    handleEl.__leveDrawerDrag = buffer;
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
  });

  const internalPointerDown$ = $((event: PointerEvent, element: HTMLElement) => {
    const buffer = clearHandleDragBuffer(element);
    if (!context.open.value || disabledSignal.value) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (isInteractiveHandleChild(event.target, element)) return;
    if (buffer?.ended === 'pointercancel') return;

    const side = context.side.value;
    const resolvedThreshold = normalizeDragThreshold(thresholdSignal.value);
    const contentEl =
      context.contentRef.value ?? element.closest<HTMLElement>('[data-leve-drawer-content]');
    const initialGeometry = readPointerDragGeometry(contentEl ?? element);
    const startX = buffer ? buffer.startX : (event.clientX ?? 0);
    const startY = buffer ? buffer.startY : (event.clientY ?? 0);
    const pointerId =
      buffer?.pointerId ?? (typeof event.pointerId === 'number' ? event.pointerId : undefined);

    if (buffer?.ended === 'pointerup') {
      const metrics = computeDrawerDrag(
        buffer.lastX,
        buffer.lastY,
        startX,
        startY,
        side,
        initialGeometry.rect,
        resolvedThreshold,
      );
      if (metrics.rawDelta < getDragStartDistance(resolvedThreshold)) return;
      if (metrics.distance >= resolvedThreshold) {
        context.drag.value = {
          state: 'end',
          x: metrics.x,
          y: metrics.y,
          progress: metrics.progress,
        };
        void closeDrawerFromDrag(context.open, context.setOpen$, context.drag);
      } else {
        context.drag.value = { state: 'cancel', x: 0, y: 0, progress: 0 };
      }
      return;
    }

    startDrawerDrag({
      handleEl: element,
      contentEl,
      initialGeometry,
      pointerId,
      startX,
      startY,
      initialPoint: buffer ? { clientX: buffer.lastX, clientY: buffer.lastY } : undefined,
      side,
      threshold: resolvedThreshold,
      open: context.open,
      setOpen$: context.setOpen$,
      drag: context.drag,
      activeDragOwner: context.activeDragOwner,
    });
  });

  const drag = context.drag.value;
  const isDragging = drag?.state === 'move';
  const disabled = disabledSignal.value;

  return (
    <div
      {...rest}
      ref={handleRef}
      // Functional inline style: prevent touch scrolling from hijacking handle drags while enabled.
      style={mergeHandleStyle(style, disabled)}
      onPointerDown$={[syncPointerDown$, internalPointerDown$, onPointerDown$]}
      data-leve-drawer-handle=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-side={context.side.value}
      data-drag={drag?.state}
      data-dragging={dataAttr(isDragging)}
      data-disabled={dataAttr(disabled)}
    >
      <Slot />
    </div>
  );
});
