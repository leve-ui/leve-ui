import type { CSSProperties } from '@builder.io/qwik';
import { clamp } from '@leve-ui/utils';
import type {
  ScrollAreaContext,
  ScrollAreaEdge,
  ScrollAreaOrientation,
  ScrollAreaType,
} from './scroll-area-context';

export const MIN_THUMB_SIZE = 18;
export const OVERFLOW_EPSILON = 1;
export const SCROLL_IDLE_MS = 150;

export interface ScrollbarTrackMetrics {
  trackSize: number;
  padStart: number;
  padEnd: number;
  minThumbSize: number;
}

export interface AxisMetrics {
  hasOverflow: boolean;
  overflowStart: boolean;
  overflowEnd: boolean;
  maxScroll: number;
  logicalScroll: number;
  thumbSize: number;
  thumbOffset: number;
  signedThumbOffset: number;
}

export interface EdgeState {
  top: boolean;
  bottom: boolean;
  start: boolean;
  end: boolean;
}

const EDGE_ORDER: readonly ScrollAreaEdge[] = ['top', 'bottom', 'start', 'end'];

interface ScrollAreaRuntime {
  pointerInsideRoot: boolean;
  pointerOnScrollbarX: boolean;
  pointerOnScrollbarY: boolean;
  hoverTimer: ReturnType<typeof setTimeout> | null;
  scrollIdleTimerX: ReturnType<typeof setTimeout> | null;
  scrollIdleTimerY: ReturnType<typeof setTimeout> | null;
  scrollHideTimerX: ReturnType<typeof setTimeout> | null;
  scrollHideTimerY: ReturnType<typeof setTimeout> | null;
  dragCleanup: (() => void) | null;
  edgeState: EdgeState | null;
}

const runtimes = new WeakMap<HTMLElement, ScrollAreaRuntime>();

function getRuntime(rootEl: HTMLElement): ScrollAreaRuntime {
  let runtime = runtimes.get(rootEl);
  if (!runtime) {
    runtime = {
      pointerInsideRoot: false,
      pointerOnScrollbarX: false,
      pointerOnScrollbarY: false,
      hoverTimer: null,
      scrollIdleTimerX: null,
      scrollIdleTimerY: null,
      scrollHideTimerX: null,
      scrollHideTimerY: null,
      dragCleanup: null,
      edgeState: null,
    };
    runtimes.set(rootEl, runtime);
  }
  return runtime;
}

function clearTimer(timer: ReturnType<typeof setTimeout> | null): null {
  if (timer !== null) {
    clearTimeout(timer);
  }
  return null;
}

function roundMetric(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getDirection(el: HTMLElement): 'ltr' | 'rtl' {
  const win = el.ownerDocument.defaultView ?? (typeof window !== 'undefined' ? window : null);
  if (win && typeof win.getComputedStyle === 'function') {
    const computedDir = win.getComputedStyle(el).direction;
    if (computedDir === 'rtl' || computedDir === 'ltr') {
      return computedDir;
    }
  }
  return el.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
}

/**
 * Merges the functional `scrollbar-width: none` inline style with the consumer's `style` prop.
 */
export function mergeViewportStyle(
  style: CSSProperties | string | undefined,
): CSSProperties | string {
  if (style === undefined) {
    return { scrollbarWidth: 'none' };
  }
  if (typeof style === 'string') {
    const base = style.trim();
    return base ? `${base.replace(/;$/, '')}; scrollbar-width: none` : 'scrollbar-width: none';
  }
  return { ...style, scrollbarWidth: 'none' };
}

export function getScrollbarTrackMetrics(
  scrollbarEl: HTMLElement | undefined,
  thumbEl: HTMLElement | undefined,
  orientation: ScrollAreaOrientation,
): ScrollbarTrackMetrics {
  const isVertical = orientation === 'vertical';
  if (!scrollbarEl) {
    return { trackSize: 0, padStart: 0, padEnd: 0, minThumbSize: MIN_THUMB_SIZE };
  }

  const win =
    scrollbarEl.ownerDocument.defaultView ?? (typeof window !== 'undefined' ? window : null);
  const canGetStyle = Boolean(win && typeof win.getComputedStyle === 'function');

  const scrollbarStyle = canGetStyle && win ? win.getComputedStyle(scrollbarEl) : null;
  const padStart =
    Number.parseFloat(
      (isVertical ? scrollbarStyle?.paddingTop : scrollbarStyle?.paddingLeft) || '0',
    ) || 0;
  const padEnd =
    Number.parseFloat(
      (isVertical ? scrollbarStyle?.paddingBottom : scrollbarStyle?.paddingRight) || '0',
    ) || 0;

  const clientSize = (isVertical ? scrollbarEl.clientHeight : scrollbarEl.clientWidth) || 0;
  const trackSize = Math.max(0, clientSize - padStart - padEnd);

  const thumbStyle = thumbEl && canGetStyle && win ? win.getComputedStyle(thumbEl) : null;
  const cssMinSize =
    Number.parseFloat((isVertical ? thumbStyle?.minHeight : thumbStyle?.minWidth) || '0') || 0;
  const minThumbSize = Math.max(MIN_THUMB_SIZE, cssMinSize);

  return { trackSize, padStart, padEnd, minThumbSize };
}

export function computeAxisMetrics(params: {
  viewportSize: number;
  contentSize: number;
  scrollPos: number;
  trackSize: number;
  minThumbSize?: number;
  isRtl?: boolean;
}): AxisMetrics {
  const { viewportSize, contentSize, scrollPos, trackSize, minThumbSize, isRtl = false } = params;
  const maxScroll = Math.max(0, contentSize - viewportSize);
  const hasOverflow = maxScroll > OVERFLOW_EPSILON;
  const logicalScroll = hasOverflow ? clamp(isRtl ? -scrollPos : scrollPos, 0, maxScroll) : 0;
  const overflowStart = hasOverflow && logicalScroll > OVERFLOW_EPSILON;
  const overflowEnd = hasOverflow && logicalScroll < maxScroll - OVERFLOW_EPSILON;
  const progress = hasOverflow && maxScroll > 0 ? logicalScroll / maxScroll : 0;
  const minSize = minThumbSize ?? MIN_THUMB_SIZE;

  const thumbSize =
    hasOverflow && trackSize > 0 && contentSize > 0
      ? roundMetric(clamp((viewportSize / contentSize) * trackSize, minSize, trackSize))
      : 0;
  const maxThumbOffset = Math.max(0, trackSize - thumbSize);
  const thumbOffset = hasOverflow ? roundMetric(progress * maxThumbOffset) : 0;
  const signedThumbOffset = isRtl && thumbOffset !== 0 ? -thumbOffset : thumbOffset;

  return {
    hasOverflow,
    overflowStart,
    overflowEnd,
    maxScroll,
    logicalScroll,
    thumbSize,
    thumbOffset,
    signedThumbOffset,
  };
}

export function computeTrackJumpScroll(params: {
  pointerClient: number;
  trackRectStart: number;
  trackRectEnd: number;
  padStart: number;
  padEnd: number;
  thumbSize: number;
  maxScroll: number;
  isRtl?: boolean;
}): number {
  const {
    pointerClient,
    trackRectStart,
    trackRectEnd,
    padStart,
    padEnd,
    thumbSize,
    maxScroll,
    isRtl = false,
  } = params;
  const innerStart = trackRectStart + padStart;
  const innerEnd = trackRectEnd - padEnd;
  const trackSize = Math.max(0, innerEnd - innerStart);
  const maxThumbOffset = Math.max(0, trackSize - thumbSize);
  if (maxThumbOffset <= 0 || maxScroll <= 0) return 0;

  const pointerOffset = isRtl ? innerEnd - pointerClient : pointerClient - innerStart;
  const targetThumbOffset = clamp(pointerOffset - thumbSize / 2, 0, maxThumbOffset);
  const targetLogicalScroll = (targetThumbOffset / maxThumbOffset) * maxScroll;
  return isRtl && targetLogicalScroll !== 0 ? -targetLogicalScroll : targetLogicalScroll;
}

export function computeDragScroll(params: {
  startClient: number;
  currentClient: number;
  startScrollPos: number;
  trackSize: number;
  thumbSize: number;
  maxScroll: number;
  isRtl?: boolean;
}): number {
  const {
    startClient,
    currentClient,
    startScrollPos,
    trackSize,
    thumbSize,
    maxScroll,
    isRtl = false,
  } = params;
  const maxThumbOffset = Math.max(0, trackSize - thumbSize);
  if (maxThumbOffset <= 0 || maxScroll <= 0) return startScrollPos;

  const startLogical = clamp(isRtl ? -startScrollPos : startScrollPos, 0, maxScroll);
  const deltaLogical = isRtl ? -(currentClient - startClient) : currentClient - startClient;
  const nextLogical = clamp(
    startLogical + (deltaLogical / maxThumbOffset) * maxScroll,
    0,
    maxScroll,
  );
  return isRtl && nextLogical !== 0 ? -nextLogical : nextLogical;
}

export function computeEdgeState(params: {
  metricsY: AxisMetrics;
  metricsX: AxisMetrics;
  edgeThreshold: number;
}): EdgeState {
  const { metricsY, metricsX, edgeThreshold } = params;
  const safeThreshold = Number.isFinite(edgeThreshold) ? Math.max(0, edgeThreshold) : 0;
  const tolerance = Math.max(OVERFLOW_EPSILON, safeThreshold);

  return {
    top: metricsY.hasOverflow && metricsY.logicalScroll <= tolerance,
    bottom: metricsY.hasOverflow && metricsY.logicalScroll >= metricsY.maxScroll - tolerance,
    start: metricsX.hasOverflow && metricsX.logicalScroll <= tolerance,
    end: metricsX.hasOverflow && metricsX.logicalScroll >= metricsX.maxScroll - tolerance,
  };
}

export function getEnteredEdges(prev: EdgeState, next: EdgeState): ScrollAreaEdge[] {
  const entered: ScrollAreaEdge[] = [];
  for (const edge of EDGE_ORDER) {
    if (!prev[edge] && next[edge]) {
      entered.push(edge);
    }
  }
  return entered;
}

export function isScrollbarVisible(params: {
  type: ScrollAreaType;
  hasOverflow: boolean;
  hoverVisible: boolean;
  scrollVisible: boolean;
  isDragging: boolean;
}): boolean {
  const { type, hasOverflow, hoverVisible, scrollVisible, isDragging } = params;
  if (type === 'always') return true;
  if (!hasOverflow) return false;
  if (type === 'auto') return true;
  if (type === 'scroll') return scrollVisible || isDragging;
  return hoverVisible || scrollVisible || isDragging;
}

export function cleanupScrollAreaRuntime(rootEl: HTMLElement | undefined): void {
  if (!rootEl) return;
  const runtime = runtimes.get(rootEl);
  if (!runtime) return;

  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  runtime.scrollIdleTimerX = clearTimer(runtime.scrollIdleTimerX);
  runtime.scrollIdleTimerY = clearTimer(runtime.scrollIdleTimerY);
  runtime.scrollHideTimerX = clearTimer(runtime.scrollHideTimerX);
  runtime.scrollHideTimerY = clearTimer(runtime.scrollHideTimerY);
  runtime.dragCleanup?.();
  runtime.dragCleanup = null;
  runtime.edgeState = null;
}

function scheduleHoverHide(runtime: ScrollAreaRuntime, context: ScrollAreaContext): void {
  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  if (runtime.pointerInsideRoot || context.draggingAxis.value !== null) return;

  const delay = Math.max(0, context.scrollHideDelay.value);
  if (delay === 0) {
    context.hoverVisible.value = false;
    return;
  }
  runtime.hoverTimer = setTimeout(() => {
    runtime.hoverTimer = null;
    if (!runtime.pointerInsideRoot && context.draggingAxis.value === null) {
      context.hoverVisible.value = false;
    }
  }, delay);
}

function scheduleScrollHide(
  runtime: ScrollAreaRuntime,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  const isVertical = axis === 'vertical';
  const pointerOnScrollbar = isVertical ? runtime.pointerOnScrollbarY : runtime.pointerOnScrollbarX;
  if (pointerOnScrollbar || context.draggingAxis.value === axis) return;

  if (isVertical) {
    runtime.scrollHideTimerY = clearTimer(runtime.scrollHideTimerY);
  } else {
    runtime.scrollHideTimerX = clearTimer(runtime.scrollHideTimerX);
  }

  const delay = Math.max(0, context.scrollHideDelay.value);
  const timer = setTimeout(() => {
    if (isVertical) {
      runtime.scrollHideTimerY = null;
      if (!runtime.pointerOnScrollbarY && context.draggingAxis.value !== 'vertical') {
        context.scrollVisibleY.value = false;
      }
    } else {
      runtime.scrollHideTimerX = null;
      if (!runtime.pointerOnScrollbarX && context.draggingAxis.value !== 'horizontal') {
        context.scrollVisibleX.value = false;
      }
    }
  }, delay);

  if (isVertical) {
    runtime.scrollHideTimerY = timer;
  } else {
    runtime.scrollHideTimerX = timer;
  }
}

export function handleRootPointerEnter(rootEl: HTMLElement, context: ScrollAreaContext): void {
  const runtime = getRuntime(rootEl);
  runtime.pointerInsideRoot = true;
  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  context.hoverVisible.value = true;
}

export function handleRootPointerLeave(rootEl: HTMLElement, context: ScrollAreaContext): void {
  const runtime = getRuntime(rootEl);
  runtime.pointerInsideRoot = false;
  scheduleHoverHide(runtime, context);
}

export function handleScrollbarPointerEnter(
  rootEl: HTMLElement,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  const runtime = getRuntime(rootEl);
  const isVertical = axis === 'vertical';
  const visible = isVertical ? context.scrollVisibleY.value : context.scrollVisibleX.value;
  if (!visible) return;

  if (isVertical) {
    runtime.pointerOnScrollbarY = true;
    runtime.scrollHideTimerY = clearTimer(runtime.scrollHideTimerY);
  } else {
    runtime.pointerOnScrollbarX = true;
    runtime.scrollHideTimerX = clearTimer(runtime.scrollHideTimerX);
  }
}

export function handleScrollbarPointerLeave(
  rootEl: HTMLElement,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  const runtime = getRuntime(rootEl);
  const isVertical = axis === 'vertical';
  if (isVertical) {
    runtime.pointerOnScrollbarY = false;
    if (context.scrollVisibleY.value) {
      scheduleScrollHide(runtime, 'vertical', context);
    }
  } else {
    runtime.pointerOnScrollbarX = false;
    if (context.scrollVisibleX.value) {
      scheduleScrollHide(runtime, 'horizontal', context);
    }
  }
}

export function handleAxisScrollActivity(
  rootEl: HTMLElement,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  const runtime = getRuntime(rootEl);
  const isVertical = axis === 'vertical';
  const delay = Math.max(0, context.scrollHideDelay.value);
  const idleDelay = delay > 0 ? Math.min(SCROLL_IDLE_MS, delay) : 0;

  if (isVertical) {
    context.scrollingY.value = true;
    context.scrollVisibleY.value = true;
    runtime.scrollIdleTimerY = clearTimer(runtime.scrollIdleTimerY);
    runtime.scrollIdleTimerY = setTimeout(() => {
      runtime.scrollIdleTimerY = null;
      if (context.draggingAxis.value !== 'vertical') {
        context.scrollingY.value = false;
      }
    }, idleDelay);
    scheduleScrollHide(runtime, 'vertical', context);
  } else {
    context.scrollingX.value = true;
    context.scrollVisibleX.value = true;
    runtime.scrollIdleTimerX = clearTimer(runtime.scrollIdleTimerX);
    runtime.scrollIdleTimerX = setTimeout(() => {
      runtime.scrollIdleTimerX = null;
      if (context.draggingAxis.value !== 'horizontal') {
        context.scrollingX.value = false;
      }
    }, idleDelay);
    scheduleScrollHide(runtime, 'horizontal', context);
  }
}

function setSignalIfChanged<T>(signal: { value: T }, nextValue: T): void {
  if (signal.value !== nextValue) {
    signal.value = nextValue;
  }
}

function setCssVar(el: HTMLElement | undefined, name: string, value: string): void {
  if (!el) return;
  try {
    el.style.setProperty(name, value);
  } catch {
    // Qwik's test DOM (domino) throws when parsing CSS custom properties in element.style;
    // Qwik's JSX style binding still updates the attribute from signals.
  }
}

export function measureScrollArea(
  context: ScrollAreaContext,
  options?: { notifyEdge?: boolean },
): void {
  const viewportEl = context.viewportRef.value;
  if (!viewportEl) return;

  const isRtl = getDirection(viewportEl) === 'rtl';
  const scrollbarYEl = context.scrollbarYRef.value;
  const scrollbarXEl = context.scrollbarXRef.value;

  const viewportHeight = viewportEl.clientHeight || 0;
  const contentHeight = viewportEl.scrollHeight || 0;
  const scrollTop = viewportEl.scrollTop || 0;
  const trackY = getScrollbarTrackMetrics(scrollbarYEl, context.thumbYRef.value, 'vertical');
  const metricsY = computeAxisMetrics({
    viewportSize: viewportHeight,
    contentSize: contentHeight,
    scrollPos: scrollTop,
    trackSize: trackY.trackSize,
    minThumbSize: trackY.minThumbSize,
    isRtl: false,
  });

  const viewportWidth = viewportEl.clientWidth || 0;
  const contentWidth = viewportEl.scrollWidth || 0;
  const scrollLeft = viewportEl.scrollLeft || 0;
  const trackX = getScrollbarTrackMetrics(scrollbarXEl, context.thumbXRef.value, 'horizontal');
  const metricsX = computeAxisMetrics({
    viewportSize: viewportWidth,
    contentSize: contentWidth,
    scrollPos: scrollLeft,
    trackSize: trackX.trackSize,
    minThumbSize: trackX.minThumbSize,
    isRtl,
  });

  setSignalIfChanged(context.hasOverflowY, metricsY.hasOverflow);
  setSignalIfChanged(context.overflowYStart, metricsY.overflowStart);
  setSignalIfChanged(context.overflowYEnd, metricsY.overflowEnd);
  setSignalIfChanged(context.thumbYSize, metricsY.thumbSize);
  setSignalIfChanged(context.thumbYOffset, metricsY.signedThumbOffset);

  setSignalIfChanged(context.hasOverflowX, metricsX.hasOverflow);
  setSignalIfChanged(context.overflowXStart, metricsX.overflowStart);
  setSignalIfChanged(context.overflowXEnd, metricsX.overflowEnd);
  setSignalIfChanged(context.thumbXSize, metricsX.thumbSize);
  setSignalIfChanged(context.thumbXOffset, metricsX.signedThumbOffset);

  const bothEnabled =
    context.hasVerticalScrollbar.value &&
    context.hasHorizontalScrollbar.value &&
    (context.type.value === 'always' || (metricsX.hasOverflow && metricsY.hasOverflow));
  const nextCornerWidth = bothEnabled ? scrollbarYEl?.offsetWidth || 0 : 0;
  const nextCornerHeight = bothEnabled ? scrollbarXEl?.offsetHeight || 0 : 0;

  setSignalIfChanged(context.cornerWidth, nextCornerWidth);
  setSignalIfChanged(context.cornerHeight, nextCornerHeight);

  setCssVar(scrollbarYEl, '--leve-scroll-area-thumb-height', `${metricsY.thumbSize}px`);
  setCssVar(scrollbarYEl, '--leve-scroll-area-thumb-offset-y', `${metricsY.signedThumbOffset}px`);
  setCssVar(scrollbarXEl, '--leve-scroll-area-thumb-width', `${metricsX.thumbSize}px`);
  setCssVar(scrollbarXEl, '--leve-scroll-area-thumb-offset-x', `${metricsX.signedThumbOffset}px`);

  const rootEl = context.rootRef.value;
  if (rootEl) {
    const runtime = getRuntime(rootEl);
    const nextEdges = computeEdgeState({
      metricsY,
      metricsX,
      edgeThreshold: context.edgeThreshold.value,
    });
    const prevEdges = runtime.edgeState;
    runtime.edgeState = nextEdges;

    if (options?.notifyEdge && prevEdges && context.hasReachEdgeHandler.value) {
      for (const edge of getEnteredEdges(prevEdges, nextEdges)) {
        void context.notifyReachEdge$(edge);
      }
    }
  }
}

export interface StartScrollAreaDragOptions {
  rootEl: HTMLElement;
  viewportEl: HTMLElement;
  scrollbarEl: HTMLElement;
  thumbEl: HTMLElement | undefined;
  orientation: ScrollAreaOrientation;
  startClient: number;
  context: ScrollAreaContext;
}

export function startScrollAreaDrag(options: StartScrollAreaDragOptions): () => void {
  const { rootEl, viewportEl, scrollbarEl, thumbEl, orientation, startClient, context } = options;
  const runtime = getRuntime(rootEl);
  runtime.dragCleanup?.();

  const isVertical = orientation === 'vertical';
  const startScrollPos = (isVertical ? viewportEl.scrollTop : viewportEl.scrollLeft) || 0;

  context.draggingAxis.value = orientation;
  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  context.hoverVisible.value = true;

  if (isVertical) {
    runtime.scrollIdleTimerY = clearTimer(runtime.scrollIdleTimerY);
    runtime.scrollHideTimerY = clearTimer(runtime.scrollHideTimerY);
    context.scrollingY.value = true;
    context.scrollVisibleY.value = true;
  } else {
    runtime.scrollIdleTimerX = clearTimer(runtime.scrollIdleTimerX);
    runtime.scrollHideTimerX = clearTimer(runtime.scrollHideTimerX);
    context.scrollingX.value = true;
    context.scrollVisibleX.value = true;
  }

  function handlePointerMove(event: PointerEvent) {
    const isRtl = !isVertical && getDirection(viewportEl) === 'rtl';
    const track = getScrollbarTrackMetrics(scrollbarEl, thumbEl, orientation);
    const viewportSize = (isVertical ? viewportEl.clientHeight : viewportEl.clientWidth) || 0;
    const contentSize = (isVertical ? viewportEl.scrollHeight : viewportEl.scrollWidth) || 0;
    const maxScroll = Math.max(0, contentSize - viewportSize);
    const currentThumbSize = isVertical ? context.thumbYSize.value : context.thumbXSize.value;

    const nextScroll = computeDragScroll({
      startClient,
      currentClient: isVertical ? event.clientY : event.clientX,
      startScrollPos,
      trackSize: track.trackSize,
      thumbSize: currentThumbSize,
      maxScroll,
      isRtl,
    });

    if (isVertical) {
      viewportEl.scrollTop = nextScroll;
    } else {
      viewportEl.scrollLeft = nextScroll;
    }
    measureScrollArea(context, { notifyEdge: true });
  }

  function finishDrag() {
    cleanup();
    context.draggingAxis.value = null;
    if (isVertical) {
      context.scrollingY.value = false;
      scheduleScrollHide(runtime, 'vertical', context);
    } else {
      context.scrollingX.value = false;
      scheduleScrollHide(runtime, 'horizontal', context);
    }
    scheduleHoverHide(runtime, context);
  }

  const dragTarget: EventTarget = typeof window !== 'undefined' ? window : rootEl.ownerDocument;

  function cleanup() {
    dragTarget.removeEventListener('pointermove', handlePointerMove as EventListener);
    dragTarget.removeEventListener('pointerup', finishDrag);
    dragTarget.removeEventListener('pointercancel', finishDrag);
    if (runtime.dragCleanup === cleanup) {
      runtime.dragCleanup = null;
    }
  }

  runtime.dragCleanup = cleanup;
  dragTarget.addEventListener('pointermove', handlePointerMove as EventListener);
  dragTarget.addEventListener('pointerup', finishDrag);
  dragTarget.addEventListener('pointercancel', finishDrag);

  return cleanup;
}

/**
 * Performs initial overflow/thumb measurement and binds the passive scroll listener
 * plus `ResizeObserver` watchers for the viewport, content wrapper, and scrollbars.
 */
export function observeScrollAreaViewport(
  viewportEl: HTMLElement,
  contentEl: HTMLElement | undefined,
  context: ScrollAreaContext,
): () => void {
  measureScrollArea(context);

  let prevScrollTop = viewportEl.scrollTop || 0;
  let prevScrollLeft = viewportEl.scrollLeft || 0;

  function handleScroll(event: Event) {
    if (event.target !== viewportEl) return;
    const currentTop = viewportEl.scrollTop || 0;
    const currentLeft = viewportEl.scrollLeft || 0;
    const changedY = currentTop !== prevScrollTop;
    const changedX = currentLeft !== prevScrollLeft;
    prevScrollTop = currentTop;
    prevScrollLeft = currentLeft;

    measureScrollArea(context, { notifyEdge: true });

    const rootEl = context.rootRef.value;
    if (!rootEl) return;
    if (changedY || (!changedX && context.hasOverflowY.value)) {
      handleAxisScrollActivity(rootEl, 'vertical', context);
    }
    if (changedX || (!changedY && context.hasOverflowX.value)) {
      handleAxisScrollActivity(rootEl, 'horizontal', context);
    }
  }

  viewportEl.addEventListener('scroll', handleScroll, { passive: true });

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      measureScrollArea(context);
    });
    observer.observe(viewportEl);
    if (contentEl) observer.observe(contentEl);
    if (context.scrollbarYRef.value) observer.observe(context.scrollbarYRef.value);
    if (context.scrollbarXRef.value) observer.observe(context.scrollbarXRef.value);
  }

  return () => {
    viewportEl.removeEventListener('scroll', handleScroll);
    observer?.disconnect();
  };
}
