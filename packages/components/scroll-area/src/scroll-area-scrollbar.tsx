import {
  $,
  component$,
  type PropsOf,
  Slot,
  sync$,
  useComputed$,
  useContext,
  useContextProvider,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr, withCssVars } from '@leve-ui/utils';
import {
  type ScrollAreaOrientation,
  scrollAreaContextId,
  scrollAreaScrollbarContextId,
} from './scroll-area-context';
import {
  computeTrackJumpScroll,
  getDirection,
  getScrollbarTrackMetrics,
  handleScrollbarPointerEnter,
  handleScrollbarPointerLeave,
  isScrollbarVisible,
  measureScrollArea,
  startScrollAreaDrag,
} from './scroll-area-utils';

export type ScrollAreaScrollbarProps = PropsOf<'div'> & {
  /**
   * Axis controlled by this scrollbar.
   * @default 'vertical'
   */
  orientation?: ScrollAreaOrientation;
};

/**
 * Custom scrollbar track for either the vertical or horizontal axis.
 *
 * Exposes `--leve-scroll-area-thumb-height` / `--leve-scroll-area-thumb-offset-y` (vertical)
 * or `--leve-scroll-area-thumb-width` / `--leve-scroll-area-thumb-offset-x` (horizontal),
 * and supports clicking anywhere on the track to jump and drag.
 */
export const ScrollAreaScrollbar = component$<ScrollAreaScrollbarProps>((props) => {
  const {
    orientation: _orientation,
    onPointerDown$,
    onPointerEnter$,
    onPointerLeave$,
    ...restProps
  } = props;

  const context = useContext(scrollAreaContextId);
  const orientationSignal = useComputed$<ScrollAreaOrientation>(
    () => props.orientation ?? 'vertical',
  );

  useContextProvider(scrollAreaScrollbarContextId, {
    orientation: orientationSignal,
  });

  const isHiddenSignal = useComputed$(() => {
    const axis = orientationSignal.value;
    const overflow = axis === 'vertical' ? context.hasOverflowY.value : context.hasOverflowX.value;
    return !overflow && context.type.value !== 'always';
  });

  const isVisibleSignal = useComputed$(() => {
    const axis = orientationSignal.value;
    const vertical = axis === 'vertical';
    return isScrollbarVisible({
      type: context.type.value,
      hasOverflow: vertical ? context.hasOverflowY.value : context.hasOverflowX.value,
      hoverVisible: context.hoverVisible.value,
      scrollVisible: vertical ? context.scrollVisibleY.value : context.scrollVisibleX.value,
      isDragging: context.draggingAxis.value === axis,
    });
  });

  const isVertical = orientationSignal.value === 'vertical';
  const isScrolling = isVertical ? context.scrollingY.value : context.scrollingX.value;

  // biome-ignore lint/correctness/noQwikUseVisibleTask: registering scrollbar presence requires tracking mounted DOM axes
  useVisibleTask$(
    ({ track, cleanup }) => {
      const axis = track(() => orientationSignal.value);
      if (axis === 'vertical') {
        context.hasVerticalScrollbar.value = true;
      } else {
        context.hasHorizontalScrollbar.value = true;
      }
      context.measureVersion.value++;
      cleanup(() => {
        if (axis === 'vertical') {
          context.hasVerticalScrollbar.value = false;
        } else {
          context.hasHorizontalScrollbar.value = false;
        }
        context.measureVersion.value++;
      });
    },
    { strategy: 'document-ready' },
  );

  // biome-ignore lint/correctness/noQwikUseVisibleTask: re-measuring after `hidden` or `data-state` changes requires reading live DOM box sizes
  useVisibleTask$(
    ({ track }) => {
      track(() => isHiddenSignal.value);
      track(() => isVisibleSignal.value);
      measureScrollArea(context);
    },
    { strategy: 'document-ready' },
  );

  const preventSelection = sync$((event: PointerEvent) => {
    if (event.button === 0 || event.pointerType !== 'mouse') {
      event.preventDefault();
    }
  });

  const internalPointerDown$ = $((event: PointerEvent, element: HTMLElement) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as Element | null)?.closest('[data-leve-scroll-area-thumb]')) {
      return;
    }

    const axis = orientationSignal.value;
    const vertical = axis === 'vertical';
    const rootEl = context.rootRef.value;
    const viewportEl = context.viewportRef.value;
    const axisOverflow = vertical ? context.hasOverflowY.value : context.hasOverflowX.value;
    if (!rootEl || !viewportEl || !axisOverflow) return;

    const thumbEl = vertical ? context.thumbYRef.value : context.thumbXRef.value;
    const track = getScrollbarTrackMetrics(element, thumbEl, axis);
    const rect = element.getBoundingClientRect();
    const isRtl = !vertical && getDirection(viewportEl) === 'rtl';
    const viewportSize = (vertical ? viewportEl.clientHeight : viewportEl.clientWidth) || 0;
    const contentSize = (vertical ? viewportEl.scrollHeight : viewportEl.scrollWidth) || 0;
    const maxScroll = Math.max(0, contentSize - viewportSize);
    const thumbSize = vertical ? context.thumbYSize.value : context.thumbXSize.value;

    const nextScroll = computeTrackJumpScroll({
      pointerClient: vertical ? event.clientY : event.clientX,
      trackRectStart: vertical ? rect.top : rect.left,
      trackRectEnd: vertical ? rect.bottom : rect.right,
      padStart: track.padStart,
      padEnd: track.padEnd,
      thumbSize,
      maxScroll,
      isRtl,
    });

    if (vertical) {
      viewportEl.scrollTop = nextScroll;
    } else {
      viewportEl.scrollLeft = nextScroll;
    }
    measureScrollArea(context, { notifyEdge: true });

    startScrollAreaDrag({
      rootEl,
      viewportEl,
      scrollbarEl: element,
      thumbEl,
      orientation: axis,
      startClient: vertical ? event.clientY : event.clientX,
      context,
    });
  });

  const internalPointerEnter$ = $((event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rootEl = context.rootRef.value;
    if (rootEl) {
      handleScrollbarPointerEnter(rootEl, orientationSignal.value, context);
    }
  });

  const internalPointerLeave$ = $((event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rootEl = context.rootRef.value;
    if (rootEl) {
      handleScrollbarPointerLeave(rootEl, orientationSignal.value, context);
    }
  });

  return (
    <div
      {...restProps}
      ref={isVertical ? context.scrollbarYRef : context.scrollbarXRef}
      hidden={isHiddenSignal.value}
      // Thumb dimensions and offsets exposed via CSS custom properties (exception per component-architecture.md)
      style={withCssVars(
        restProps.style,
        isVertical
          ? {
              '--leve-scroll-area-thumb-height': `${context.thumbYSize.value}px`,
              '--leve-scroll-area-thumb-offset-y': `${context.thumbYOffset.value}px`,
            }
          : {
              '--leve-scroll-area-thumb-width': `${context.thumbXSize.value}px`,
              '--leve-scroll-area-thumb-offset-x': `${context.thumbXOffset.value}px`,
            },
      )}
      onPointerDown$={[preventSelection, internalPointerDown$, onPointerDown$]}
      onPointerEnter$={[internalPointerEnter$, onPointerEnter$]}
      onPointerLeave$={[internalPointerLeave$, onPointerLeave$]}
      data-leve-scroll-area-scrollbar=""
      data-orientation={orientationSignal.value}
      data-state={isVisibleSignal.value ? 'visible' : 'hidden'}
      data-scrolling={dataAttr(isScrolling)}
    >
      <Slot />
    </div>
  );
});
