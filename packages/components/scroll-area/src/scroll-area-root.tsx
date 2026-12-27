import {
  $,
  component$,
  type PropsOf,
  type QRL,
  Slot,
  useComputed$,
  useContextProvider,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr, withCssVars } from '@leve-ui/utils';
import {
  type ScrollAreaContext,
  type ScrollAreaEdge,
  type ScrollAreaOrientation,
  type ScrollAreaType,
  scrollAreaContextId,
} from './scroll-area-context';
import {
  cleanupScrollAreaRuntime,
  handleRootPointerEnter,
  handleRootPointerLeave,
  observeScrollArea,
} from './scroll-area-runtime';

export type ScrollAreaRootProps = PropsOf<'div'> & {
  /**
   * Controls when the custom scrollbars are visible.
   * - `'hover'`: visible while the pointer is over the root or scrolling
   * - `'scroll'`: visible while scrolling and until `scrollHideDelay` elapses
   * - `'auto'`: visible whenever the viewport overflows
   * - `'always'`: always visible regardless of overflow
   * @default 'hover'
   */
  type?: ScrollAreaType;
  /**
   * Delay in milliseconds before hiding scrollbars after scrolling or pointer leave in `'hover'` and `'scroll'` modes.
   * @default 600
   */
  scrollHideDelay?: number;
  /**
   * Called when scrolling enters one of the viewport's edges (`'top'`, `'bottom'`, `'start'`, or `'end'`).
   * Fires only on transition into an edge while that axis overflows.
   */
  onReachEdge$?: QRL<(edge: ScrollAreaEdge) => void>;
  /**
   * Distance in pixels from an edge at which `onReachEdge$` fires.
   * @default 0
   */
  edgeThreshold?: number;
};

/**
 * Root container for a custom-styled scroll area.
 *
 * Uses a native scrollable `Viewport` (no WAI-ARIA APG pattern applies) and exposes
 * `--leve-scroll-area-corner-width` / `--leve-scroll-area-corner-height` along with
 * `data-scrolling`, `data-overflow-x`, and `data-overflow-y` for styling.
 */
export const ScrollAreaRoot = component$<ScrollAreaRootProps>((props) => {
  const {
    type: _type,
    scrollHideDelay: _scrollHideDelay,
    edgeThreshold: _edgeThreshold,
    onReachEdge$: _onReachEdge$,
    onPointerEnter$,
    onPointerLeave$,
    ...restProps
  } = props;

  const typeSignal = useComputed$<ScrollAreaType>(() => props.type ?? 'hover');
  const scrollHideDelaySignal = useComputed$(() => props.scrollHideDelay ?? 600);
  const edgeThresholdSignal = useComputed$(() => {
    const raw = props.edgeThreshold ?? 0;
    return Number.isFinite(raw) ? Math.max(0, raw) : 0;
  });
  const hasReachEdgeHandler = useComputed$(() => Boolean(props.onReachEdge$));
  const notifyReachEdge$ = $(async (edge: ScrollAreaEdge) => {
    await props.onReachEdge$?.(edge);
  });

  const rootRef = useSignal<HTMLElement>();
  const viewportRef = useSignal<HTMLElement>();
  const contentRef = useSignal<HTMLElement>();
  const scrollbarYRef = useSignal<HTMLElement>();
  const scrollbarXRef = useSignal<HTMLElement>();
  const thumbYRef = useSignal<HTMLElement>();
  const thumbXRef = useSignal<HTMLElement>();

  const hasVerticalScrollbar = useSignal(false);
  const hasHorizontalScrollbar = useSignal(false);
  const hasOverflowX = useSignal(false);
  const hasOverflowY = useSignal(false);
  const overflowXStart = useSignal(false);
  const overflowXEnd = useSignal(false);
  const overflowYStart = useSignal(false);
  const overflowYEnd = useSignal(false);
  const scrollingX = useSignal(false);
  const scrollingY = useSignal(false);
  const hoverVisible = useSignal(false);
  const scrollVisibleX = useSignal(false);
  const scrollVisibleY = useSignal(false);
  const draggingAxis = useSignal<ScrollAreaOrientation | null>(null);
  const cornerWidth = useSignal(0);
  const cornerHeight = useSignal(0);
  const thumbYSize = useSignal(0);
  const thumbYOffset = useSignal(0);
  const thumbXSize = useSignal(0);
  const thumbXOffset = useSignal(0);

  const context: ScrollAreaContext = {
    type: typeSignal,
    scrollHideDelay: scrollHideDelaySignal,
    edgeThreshold: edgeThresholdSignal,
    hasReachEdgeHandler,
    notifyReachEdge$,
    rootRef,
    viewportRef,
    contentRef,
    scrollbarYRef,
    scrollbarXRef,
    thumbYRef,
    thumbXRef,
    hasVerticalScrollbar,
    hasHorizontalScrollbar,
    hasOverflowX,
    hasOverflowY,
    overflowXStart,
    overflowXEnd,
    overflowYStart,
    overflowYEnd,
    scrollingX,
    scrollingY,
    hoverVisible,
    scrollVisibleX,
    scrollVisibleY,
    draggingAxis,
    cornerWidth,
    cornerHeight,
    thumbYSize,
    thumbYOffset,
    thumbXSize,
    thumbXOffset,
  };

  useContextProvider(scrollAreaContextId, context);

  // biome-ignore lint/correctness/noQwikUseVisibleTask: consolidate DOM overflow measurement, ResizeObserver observation, passive scroll listening, and timer/drag cleanup into a single task
  useVisibleTask$(
    ({ track, cleanup }) => {
      const rootEl = track(() => rootRef.value);
      const viewportEl = track(() => viewportRef.value);
      track(() => contentRef.value);
      track(() => scrollbarYRef.value);
      track(() => scrollbarXRef.value);
      track(() => thumbYRef.value);
      track(() => thumbXRef.value);
      if (!rootEl || !viewportEl) return;

      observeScrollArea(rootEl, viewportEl, context);
      cleanup(() => {
        cleanupScrollAreaRuntime(rootEl);
      });
    },
    { strategy: 'intersection-observer' },
  );

  const internalPointerEnter$ = $((event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rootEl = rootRef.value;
    if (rootEl) {
      handleRootPointerEnter(rootEl, context);
    }
  });

  const internalPointerLeave$ = $((event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rootEl = rootRef.value;
    if (rootEl) {
      handleRootPointerLeave(rootEl, context);
    }
  });

  return (
    <div
      {...restProps}
      ref={rootRef}
      // Corner dimensions exposed via CSS custom properties (exception per component-architecture.md)
      style={withCssVars(restProps.style, {
        '--leve-scroll-area-corner-width': `${cornerWidth.value}px`,
        '--leve-scroll-area-corner-height': `${cornerHeight.value}px`,
      })}
      onPointerEnter$={[internalPointerEnter$, onPointerEnter$]}
      onPointerLeave$={[internalPointerLeave$, onPointerLeave$]}
      data-leve-scroll-area=""
      data-scrolling={dataAttr(scrollingX.value || scrollingY.value)}
      data-overflow-x={dataAttr(hasOverflowX.value)}
      data-overflow-y={dataAttr(hasOverflowY.value)}
    >
      <Slot />
    </div>
  );
});
