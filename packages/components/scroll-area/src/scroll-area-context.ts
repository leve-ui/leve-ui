import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';

/** Controls when scrollbars are displayed. */
export type ScrollAreaType = 'hover' | 'scroll' | 'auto' | 'always';

/** Scrollbar axis orientation. */
export type ScrollAreaOrientation = 'vertical' | 'horizontal';

/** Logical scroll edge reached by the viewport. */
export type ScrollAreaEdge = 'top' | 'bottom' | 'start' | 'end';

export interface ScrollAreaContext {
  type: ReadonlySignal<ScrollAreaType>;
  scrollHideDelay: ReadonlySignal<number>;
  edgeThreshold: ReadonlySignal<number>;
  hasReachEdgeHandler: ReadonlySignal<boolean>;
  notifyReachEdge$: QRL<(edge: ScrollAreaEdge) => Promise<void>>;
  rootRef: Signal<HTMLElement | undefined>;
  viewportRef: Signal<HTMLElement | undefined>;
  contentRef: Signal<HTMLElement | undefined>;
  scrollbarYRef: Signal<HTMLElement | undefined>;
  scrollbarXRef: Signal<HTMLElement | undefined>;
  thumbYRef: Signal<HTMLElement | undefined>;
  thumbXRef: Signal<HTMLElement | undefined>;
  hasVerticalScrollbar: Signal<boolean>;
  hasHorizontalScrollbar: Signal<boolean>;
  hasOverflowX: Signal<boolean>;
  hasOverflowY: Signal<boolean>;
  overflowXStart: Signal<boolean>;
  overflowXEnd: Signal<boolean>;
  overflowYStart: Signal<boolean>;
  overflowYEnd: Signal<boolean>;
  scrollingX: Signal<boolean>;
  scrollingY: Signal<boolean>;
  hoverVisible: Signal<boolean>;
  scrollVisibleX: Signal<boolean>;
  scrollVisibleY: Signal<boolean>;
  draggingAxis: Signal<ScrollAreaOrientation | null>;
  cornerWidth: Signal<number>;
  cornerHeight: Signal<number>;
  thumbYSize: Signal<number>;
  thumbYOffset: Signal<number>;
  thumbXSize: Signal<number>;
  thumbXOffset: Signal<number>;
  measureVersion: Signal<number>;
}

export const scrollAreaContextId = createContextId<ScrollAreaContext>('leve-ui.scroll-area');

export interface ScrollAreaScrollbarContext {
  orientation: ReadonlySignal<ScrollAreaOrientation>;
}

export const scrollAreaScrollbarContextId = createContextId<ScrollAreaScrollbarContext>(
  'leve-ui.scroll-area.scrollbar',
);
