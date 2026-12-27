import type { ScrollAreaContext, ScrollAreaOrientation } from './scroll-area-context';
import {
  computeAxisMetrics,
  computeDragScroll,
  computeEdgeState,
  computeTrackJumpScroll,
  type EdgeState,
  getEnteredEdges,
  MIN_THUMB_SIZE,
  OVERFLOW_EPSILON,
  SCROLL_IDLE_MS,
  type ScrollbarTrackMetrics,
} from './scroll-area-math';

interface AxisRuntime {
  pointerOnScrollbar: boolean;
  scrollIdleTimer: ReturnType<typeof setTimeout> | null;
  scrollHideTimer: ReturnType<typeof setTimeout> | null;
  trackCache: ScrollbarTrackMetrics;
  cachedScrollbarEl: HTMLElement | undefined;
  cachedThumbEl: HTMLElement | undefined;
  cachedSizeVar: string;
  cachedOffsetVar: string;
  cachedCrossSize: number;
  lastMaxScroll: number;
  lastDragScrollPos: number | null;
}

interface AxisConfig {
  sizeVar: string;
  offsetVar: string;
  getScrollbarEl: (ctx: ScrollAreaContext) => HTMLElement | undefined;
  getThumbEl: (ctx: ScrollAreaContext) => HTMLElement | undefined;
  getScrollPos: (el: HTMLElement) => number;
  setScrollPos: (el: HTMLElement, value: number) => void;
  getViewportSize: (el: HTMLElement) => number;
  getContentSize: (el: HTMLElement) => number;
  getClientPos: (event: PointerEvent) => number;
  getRectBounds: (rect: DOMRect) => { start: number; end: number };
  getPadStart: (style: CSSStyleDeclaration | null) => string | undefined;
  getPadEnd: (style: CSSStyleDeclaration | null) => string | undefined;
  getMinThumbSize: (style: CSSStyleDeclaration | null) => string | undefined;
  getScrollbarClientSize: (el: HTMLElement) => number;
  getScrollbarCrossSize: (el: HTMLElement) => number;
  getHasOverflow: (ctx: ScrollAreaContext) => { value: boolean };
  getOverflowStart: (ctx: ScrollAreaContext) => { value: boolean };
  getOverflowEnd: (ctx: ScrollAreaContext) => { value: boolean };
  getThumbSize: (ctx: ScrollAreaContext) => { value: number };
  getThumbOffset: (ctx: ScrollAreaContext) => { value: number };
  getScrolling: (ctx: ScrollAreaContext) => { value: boolean };
  getScrollVisible: (ctx: ScrollAreaContext) => { value: boolean };
}

const AXIS_CONFIG: Record<ScrollAreaOrientation, AxisConfig> = {
  vertical: {
    sizeVar: '--leve-scroll-area-thumb-height',
    offsetVar: '--leve-scroll-area-thumb-offset-y',
    getScrollbarEl: (ctx) => ctx.scrollbarYRef.value,
    getThumbEl: (ctx) => ctx.thumbYRef.value,
    getScrollPos: (el) => el.scrollTop || 0,
    setScrollPos: (el, value) => {
      el.scrollTop = value;
    },
    getViewportSize: (el) => el.clientHeight || 0,
    getContentSize: (el) => el.scrollHeight || 0,
    getClientPos: (event) => event.clientY,
    getRectBounds: (rect) => ({ start: rect.top, end: rect.bottom }),
    getPadStart: (style) => style?.paddingTop,
    getPadEnd: (style) => style?.paddingBottom,
    getMinThumbSize: (style) => style?.minHeight,
    getScrollbarClientSize: (el) => el.clientHeight || 0,
    getScrollbarCrossSize: (el) => el.offsetWidth || 0,
    getHasOverflow: (ctx) => ctx.hasOverflowY,
    getOverflowStart: (ctx) => ctx.overflowYStart,
    getOverflowEnd: (ctx) => ctx.overflowYEnd,
    getThumbSize: (ctx) => ctx.thumbYSize,
    getThumbOffset: (ctx) => ctx.thumbYOffset,
    getScrolling: (ctx) => ctx.scrollingY,
    getScrollVisible: (ctx) => ctx.scrollVisibleY,
  },
  horizontal: {
    sizeVar: '--leve-scroll-area-thumb-width',
    offsetVar: '--leve-scroll-area-thumb-offset-x',
    getScrollbarEl: (ctx) => ctx.scrollbarXRef.value,
    getThumbEl: (ctx) => ctx.thumbXRef.value,
    getScrollPos: (el) => el.scrollLeft || 0,
    setScrollPos: (el, value) => {
      el.scrollLeft = value;
    },
    getViewportSize: (el) => el.clientWidth || 0,
    getContentSize: (el) => el.scrollWidth || 0,
    getClientPos: (event) => event.clientX,
    getRectBounds: (rect) => ({ start: rect.left, end: rect.right }),
    getPadStart: (style) => style?.paddingLeft,
    getPadEnd: (style) => style?.paddingRight,
    getMinThumbSize: (style) => style?.minWidth,
    getScrollbarClientSize: (el) => el.clientWidth || 0,
    getScrollbarCrossSize: (el) => el.offsetHeight || 0,
    getHasOverflow: (ctx) => ctx.hasOverflowX,
    getOverflowStart: (ctx) => ctx.overflowXStart,
    getOverflowEnd: (ctx) => ctx.overflowXEnd,
    getThumbSize: (ctx) => ctx.thumbXSize,
    getThumbOffset: (ctx) => ctx.thumbXOffset,
    getScrolling: (ctx) => ctx.scrollingX,
    getScrollVisible: (ctx) => ctx.scrollVisibleX,
  },
};

const EMPTY_TRACK_METRICS: ScrollbarTrackMetrics = {
  trackSize: 0,
  padStart: 0,
  padEnd: 0,
  minThumbSize: MIN_THUMB_SIZE,
};

interface ScrollAreaRuntime {
  pointerInsideRoot: boolean;
  hoverTimer: ReturnType<typeof setTimeout> | null;
  axes: Record<ScrollAreaOrientation, AxisRuntime>;
  direction: 'ltr' | 'rtl';
  directionCached: boolean;
  dragCleanup: (() => void) | null;
  edgeState: EdgeState | null;
  scrollRafId: number | null;
  pendingScrollNotifyEdge: boolean;
  resizeObserver: ResizeObserver | null;
  observedElements: Set<Element>;
  scrollListenerTarget: HTMLElement | null;
  scrollListener: ((event: Event) => void) | null;
}

const runtimes = new WeakMap<HTMLElement, ScrollAreaRuntime>();

function createAxisRuntime(): AxisRuntime {
  return {
    pointerOnScrollbar: false,
    scrollIdleTimer: null,
    scrollHideTimer: null,
    trackCache: { ...EMPTY_TRACK_METRICS },
    cachedScrollbarEl: undefined,
    cachedThumbEl: undefined,
    cachedSizeVar: '',
    cachedOffsetVar: '',
    cachedCrossSize: 0,
    lastMaxScroll: 0,
    lastDragScrollPos: null,
  };
}

function getRuntime(rootEl: HTMLElement): ScrollAreaRuntime {
  let runtime = runtimes.get(rootEl);
  if (!runtime) {
    runtime = {
      pointerInsideRoot: false,
      hoverTimer: null,
      axes: {
        vertical: createAxisRuntime(),
        horizontal: createAxisRuntime(),
      },
      direction: 'ltr',
      directionCached: false,
      dragCleanup: null,
      edgeState: null,
      scrollRafId: null,
      pendingScrollNotifyEdge: false,
      resizeObserver: null,
      observedElements: new Set(),
      scrollListenerTarget: null,
      scrollListener: null,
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

function scheduleFrame(callback: () => void): number | null {
  if (typeof requestAnimationFrame === 'function') {
    return requestAnimationFrame(callback);
  }
  callback();
  return null;
}

function cancelFrame(id: number | null): null {
  if (id !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(id);
  }
  return null;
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

export function getScrollbarTrackMetrics(
  scrollbarEl: HTMLElement | undefined,
  thumbEl: HTMLElement | undefined,
  orientation: ScrollAreaOrientation,
): ScrollbarTrackMetrics {
  if (!scrollbarEl) {
    return { ...EMPTY_TRACK_METRICS };
  }

  const config = AXIS_CONFIG[orientation];
  const win =
    scrollbarEl.ownerDocument.defaultView ?? (typeof window !== 'undefined' ? window : null);
  const canGetStyle = Boolean(win && typeof win.getComputedStyle === 'function');

  const scrollbarStyle = canGetStyle && win ? win.getComputedStyle(scrollbarEl) : null;
  const padStart = Number.parseFloat(config.getPadStart(scrollbarStyle) || '0') || 0;
  const padEnd = Number.parseFloat(config.getPadEnd(scrollbarStyle) || '0') || 0;
  const clientSize = config.getScrollbarClientSize(scrollbarEl);
  const trackSize = Math.max(0, clientSize - padStart - padEnd);

  const thumbStyle = thumbEl && canGetStyle && win ? win.getComputedStyle(thumbEl) : null;
  const cssMinSize = Number.parseFloat(config.getMinThumbSize(thumbStyle) || '0') || 0;
  const minThumbSize = Math.max(MIN_THUMB_SIZE, cssMinSize);

  return { trackSize, padStart, padEnd, minThumbSize };
}

function getCachedDirection(runtime: ScrollAreaRuntime | null, viewportEl: HTMLElement): boolean {
  if (!runtime) {
    return getDirection(viewportEl) === 'rtl';
  }
  if (!runtime.directionCached) {
    runtime.direction = getDirection(viewportEl);
    runtime.directionCached = true;
  }
  return runtime.direction === 'rtl';
}

function getCachedTrackMetrics(
  runtime: ScrollAreaRuntime | null,
  axis: ScrollAreaOrientation,
  scrollbarEl: HTMLElement | undefined,
  thumbEl: HTMLElement | undefined,
  forceRefresh: boolean,
): ScrollbarTrackMetrics {
  if (!scrollbarEl) {
    return EMPTY_TRACK_METRICS;
  }
  if (!runtime) {
    return getScrollbarTrackMetrics(scrollbarEl, thumbEl, axis);
  }
  const axisRuntime = runtime.axes[axis];
  if (
    forceRefresh ||
    axisRuntime.cachedScrollbarEl !== scrollbarEl ||
    axisRuntime.cachedThumbEl !== thumbEl
  ) {
    axisRuntime.trackCache = getScrollbarTrackMetrics(scrollbarEl, thumbEl, axis);
    axisRuntime.cachedCrossSize = AXIS_CONFIG[axis].getScrollbarCrossSize(scrollbarEl);
    axisRuntime.cachedScrollbarEl = scrollbarEl;
    axisRuntime.cachedThumbEl = thumbEl;
  }
  return axisRuntime.trackCache;
}

function detachViewportObserver(runtime: ScrollAreaRuntime): void {
  if (runtime.scrollListenerTarget && runtime.scrollListener) {
    runtime.scrollListenerTarget.removeEventListener('scroll', runtime.scrollListener);
  }
  runtime.scrollListenerTarget = null;
  runtime.scrollListener = null;
  runtime.scrollRafId = cancelFrame(runtime.scrollRafId);
  runtime.pendingScrollNotifyEdge = false;
  runtime.resizeObserver?.disconnect();
  runtime.resizeObserver = null;
  runtime.observedElements.clear();
}

export function cleanupScrollAreaRuntime(rootEl: HTMLElement | undefined): void {
  if (!rootEl) return;
  const runtime = runtimes.get(rootEl);
  if (!runtime) return;

  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  for (const axis of ['vertical', 'horizontal'] as const) {
    const axisRuntime = runtime.axes[axis];
    axisRuntime.scrollIdleTimer = clearTimer(axisRuntime.scrollIdleTimer);
    axisRuntime.scrollHideTimer = clearTimer(axisRuntime.scrollHideTimer);
    axisRuntime.lastDragScrollPos = null;
  }
  runtime.dragCleanup?.();
  runtime.dragCleanup = null;
  detachViewportObserver(runtime);
  runtime.edgeState = null;
  runtime.directionCached = false;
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
  const axisRuntime = runtime.axes[axis];
  if (axisRuntime.pointerOnScrollbar || context.draggingAxis.value === axis) return;

  axisRuntime.scrollHideTimer = clearTimer(axisRuntime.scrollHideTimer);

  const delay = Math.max(0, context.scrollHideDelay.value);
  const config = AXIS_CONFIG[axis];
  axisRuntime.scrollHideTimer = setTimeout(() => {
    axisRuntime.scrollHideTimer = null;
    if (!axisRuntime.pointerOnScrollbar && context.draggingAxis.value !== axis) {
      config.getScrollVisible(context).value = false;
    }
  }, delay);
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
  const config = AXIS_CONFIG[axis];
  if (!config.getScrollVisible(context).value) return;

  const axisRuntime = runtime.axes[axis];
  axisRuntime.pointerOnScrollbar = true;
  axisRuntime.scrollHideTimer = clearTimer(axisRuntime.scrollHideTimer);
}

export function handleScrollbarPointerLeave(
  rootEl: HTMLElement,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  const runtime = getRuntime(rootEl);
  const axisRuntime = runtime.axes[axis];
  axisRuntime.pointerOnScrollbar = false;
  if (AXIS_CONFIG[axis].getScrollVisible(context).value) {
    scheduleScrollHide(runtime, axis, context);
  }
}

export function handleAxisScrollActivity(
  rootEl: HTMLElement,
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
): void {
  if (context.draggingAxis.value === axis) return;

  const runtime = getRuntime(rootEl);
  const axisRuntime = runtime.axes[axis];
  const config = AXIS_CONFIG[axis];
  const delay = Math.max(0, context.scrollHideDelay.value);
  const idleDelay = delay > 0 ? Math.min(SCROLL_IDLE_MS, delay) : 0;

  setSignalIfChanged(config.getScrolling(context), true);
  setSignalIfChanged(config.getScrollVisible(context), true);
  axisRuntime.scrollIdleTimer = clearTimer(axisRuntime.scrollIdleTimer);
  axisRuntime.scrollIdleTimer = setTimeout(() => {
    axisRuntime.scrollIdleTimer = null;
    if (context.draggingAxis.value !== axis) {
      config.getScrolling(context).value = false;
    }
  }, idleDelay);
  scheduleScrollHide(runtime, axis, context);
}

export interface MeasureScrollAreaOptions {
  notifyEdge?: boolean;
  refreshCache?: boolean;
  overrideScrollPos?: Partial<Record<ScrollAreaOrientation, number>>;
}

function applyAxisMetrics(
  axis: ScrollAreaOrientation,
  context: ScrollAreaContext,
  runtime: ScrollAreaRuntime | null,
  viewportEl: HTMLElement,
  isRtl: boolean,
  options?: MeasureScrollAreaOptions,
) {
  const config = AXIS_CONFIG[axis];
  const scrollbarEl = config.getScrollbarEl(context);
  const thumbEl = config.getThumbEl(context);
  const track = getCachedTrackMetrics(
    runtime,
    axis,
    scrollbarEl,
    thumbEl,
    Boolean(options?.refreshCache),
  );
  const scrollPos = options?.overrideScrollPos?.[axis] ?? config.getScrollPos(viewportEl);
  const metrics = computeAxisMetrics({
    viewportSize: config.getViewportSize(viewportEl),
    contentSize: config.getContentSize(viewportEl),
    scrollPos,
    trackSize: track.trackSize,
    minThumbSize: track.minThumbSize,
    isRtl,
  });

  if (runtime) {
    runtime.axes[axis].lastMaxScroll = metrics.maxScroll;
  }

  return { axis, config, scrollbarEl, metrics };
}

export function measureScrollArea(
  context: ScrollAreaContext,
  options?: MeasureScrollAreaOptions,
): void {
  const viewportEl = context.viewportRef.value;
  if (!viewportEl) return;

  const rootEl = context.rootRef.value;
  const runtime = rootEl ? getRuntime(rootEl) : null;
  if (runtime && options?.refreshCache) {
    runtime.direction = getDirection(viewportEl);
    runtime.directionCached = true;
  }
  const isRtl = getCachedDirection(runtime, viewportEl);

  // Batch all DOM reads before any signal/style writes
  const vertical = applyAxisMetrics('vertical', context, runtime, viewportEl, false, options);
  const horizontal = applyAxisMetrics('horizontal', context, runtime, viewportEl, isRtl, options);

  const bothEnabled =
    context.hasVerticalScrollbar.value &&
    context.hasHorizontalScrollbar.value &&
    (context.type.value === 'always' ||
      (horizontal.metrics.hasOverflow && vertical.metrics.hasOverflow));
  const nextCornerWidth = bothEnabled
    ? runtime
      ? runtime.axes.vertical.cachedCrossSize
      : vertical.scrollbarEl?.offsetWidth || 0
    : 0;
  const nextCornerHeight = bothEnabled
    ? runtime
      ? runtime.axes.horizontal.cachedCrossSize
      : horizontal.scrollbarEl?.offsetHeight || 0
    : 0;

  for (const { axis, config, scrollbarEl, metrics } of [vertical, horizontal]) {
    setSignalIfChanged(config.getHasOverflow(context), metrics.hasOverflow);
    setSignalIfChanged(config.getOverflowStart(context), metrics.overflowStart);
    setSignalIfChanged(config.getOverflowEnd(context), metrics.overflowEnd);
    setSignalIfChanged(config.getThumbSize(context), metrics.thumbSize);
    setSignalIfChanged(config.getThumbOffset(context), metrics.signedThumbOffset);

    const sizeValue = `${metrics.thumbSize}px`;
    const offsetValue = `${metrics.signedThumbOffset}px`;
    const axisRuntime = runtime?.axes[axis];
    if (!axisRuntime || axisRuntime.cachedSizeVar !== sizeValue) {
      setCssVar(scrollbarEl, config.sizeVar, sizeValue);
      if (axisRuntime) axisRuntime.cachedSizeVar = sizeValue;
    }
    if (!axisRuntime || axisRuntime.cachedOffsetVar !== offsetValue) {
      setCssVar(scrollbarEl, config.offsetVar, offsetValue);
      if (axisRuntime) axisRuntime.cachedOffsetVar = offsetValue;
    }
  }

  setSignalIfChanged(context.cornerWidth, nextCornerWidth);
  setSignalIfChanged(context.cornerHeight, nextCornerHeight);

  if (runtime) {
    const nextEdges = computeEdgeState({
      metricsY: vertical.metrics,
      metricsX: horizontal.metrics,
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

  const config = AXIS_CONFIG[orientation];
  const axisRuntime = runtime.axes[orientation];

  // Refresh caches once at drag start so pointermove avoids getComputedStyle/layout reads
  runtime.direction = getDirection(viewportEl);
  runtime.directionCached = true;
  const initialTrack = getCachedTrackMetrics(runtime, orientation, scrollbarEl, thumbEl, true);
  const startScrollPos = config.getScrollPos(viewportEl);
  const initialMaxScroll = Math.max(
    0,
    config.getContentSize(viewportEl) - config.getViewportSize(viewportEl),
  );
  axisRuntime.lastMaxScroll = initialMaxScroll;

  context.draggingAxis.value = orientation;
  runtime.hoverTimer = clearTimer(runtime.hoverTimer);
  context.hoverVisible.value = true;

  axisRuntime.scrollIdleTimer = clearTimer(axisRuntime.scrollIdleTimer);
  axisRuntime.scrollHideTimer = clearTimer(axisRuntime.scrollHideTimer);
  config.getScrolling(context).value = true;
  config.getScrollVisible(context).value = true;

  let dragRafId: number | null = null;
  let pendingClient: number | null = null;

  function flushDragMove() {
    dragRafId = null;
    if (pendingClient === null) return;
    const currentClient = pendingClient;
    pendingClient = null;

    const isRtl = orientation === 'horizontal' && runtime.direction === 'rtl';
    const trackSize =
      axisRuntime.cachedScrollbarEl === scrollbarEl
        ? axisRuntime.trackCache.trackSize
        : initialTrack.trackSize;
    const nextScroll = computeDragScroll({
      startClient,
      currentClient,
      startScrollPos,
      trackSize,
      thumbSize: config.getThumbSize(context).value,
      maxScroll: axisRuntime.lastMaxScroll,
      isRtl,
    });

    config.setScrollPos(viewportEl, nextScroll);
    axisRuntime.lastDragScrollPos = nextScroll;
    measureScrollArea(context, {
      notifyEdge: true,
      overrideScrollPos: { [orientation]: nextScroll },
    });
  }

  function handlePointerMove(event: PointerEvent) {
    pendingClient = config.getClientPos(event);
    if (dragRafId !== null) return;
    dragRafId = scheduleFrame(flushDragMove);
  }

  function finishDrag() {
    if (dragRafId !== null) {
      dragRafId = cancelFrame(dragRafId);
      flushDragMove();
    }
    cleanup();
    axisRuntime.lastDragScrollPos = null;
    context.draggingAxis.value = null;
    config.getScrolling(context).value = false;
    scheduleScrollHide(runtime, orientation, context);
    scheduleHoverHide(runtime, context);
  }

  const dragTarget: EventTarget = typeof window !== 'undefined' ? window : rootEl.ownerDocument;

  function cleanup() {
    dragRafId = cancelFrame(dragRafId);
    pendingClient = null;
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

export function handleScrollbarTrackPointerDown(params: {
  event: PointerEvent;
  scrollbarEl: HTMLElement;
  orientation: ScrollAreaOrientation;
  context: ScrollAreaContext;
}): void {
  const { event, scrollbarEl, orientation, context } = params;
  const rootEl = context.rootRef.value;
  const viewportEl = context.viewportRef.value;
  const config = AXIS_CONFIG[orientation];
  if (!rootEl || !viewportEl || !config.getHasOverflow(context).value) return;

  const runtime = getRuntime(rootEl);
  const thumbEl = config.getThumbEl(context);
  runtime.direction = getDirection(viewportEl);
  runtime.directionCached = true;
  const track = getCachedTrackMetrics(runtime, orientation, scrollbarEl, thumbEl, true);
  const rect = scrollbarEl.getBoundingClientRect();
  const bounds = config.getRectBounds(rect);
  const isRtl = orientation === 'horizontal' && runtime.direction === 'rtl';
  const maxScroll = Math.max(
    0,
    config.getContentSize(viewportEl) - config.getViewportSize(viewportEl),
  );
  const pointerClient = config.getClientPos(event);

  const nextScroll = computeTrackJumpScroll({
    pointerClient,
    trackRectStart: bounds.start,
    trackRectEnd: bounds.end,
    padStart: track.padStart,
    padEnd: track.padEnd,
    thumbSize: config.getThumbSize(context).value,
    maxScroll,
    isRtl,
  });

  config.setScrollPos(viewportEl, nextScroll);
  runtime.axes[orientation].lastDragScrollPos = nextScroll;
  measureScrollArea(context, {
    notifyEdge: true,
    overrideScrollPos: { [orientation]: nextScroll },
  });

  startScrollAreaDrag({
    rootEl,
    viewportEl,
    scrollbarEl,
    thumbEl,
    orientation,
    startClient: pointerClient,
    context,
  });
}

function syncResizeObserver(
  runtime: ScrollAreaRuntime,
  targets: (Element | undefined)[],
  context: ScrollAreaContext,
): void {
  if (typeof ResizeObserver === 'undefined') return;

  if (!runtime.resizeObserver) {
    runtime.resizeObserver = new ResizeObserver(() => {
      measureScrollArea(context, { refreshCache: true });
    });
  }

  const nextSet = new Set<Element>();
  for (const target of targets) {
    if (target) nextSet.add(target);
  }

  for (const existing of runtime.observedElements) {
    if (!nextSet.has(existing)) {
      runtime.resizeObserver.unobserve(existing);
      runtime.observedElements.delete(existing);
    }
  }

  for (const next of nextSet) {
    if (!runtime.observedElements.has(next)) {
      runtime.resizeObserver.observe(next);
      runtime.observedElements.add(next);
    }
  }
}

/**
 * Incrementally synchronizes the passive scroll listener, `ResizeObserver` targets,
 * scrollbar presence flags, and cached overflow/thumb metrics for a `ScrollArea`.
 */
export function observeScrollArea(
  rootEl: HTMLElement,
  viewportEl: HTMLElement,
  context: ScrollAreaContext,
): void {
  const runtime = getRuntime(rootEl);
  const contentEl = context.contentRef.value;
  const scrollbarYEl = context.scrollbarYRef.value;
  const scrollbarXEl = context.scrollbarXRef.value;

  setSignalIfChanged(context.hasVerticalScrollbar, Boolean(scrollbarYEl));
  setSignalIfChanged(context.hasHorizontalScrollbar, Boolean(scrollbarXEl));

  if (runtime.scrollListenerTarget !== viewportEl) {
    if (runtime.scrollListenerTarget && runtime.scrollListener) {
      runtime.scrollListenerTarget.removeEventListener('scroll', runtime.scrollListener);
    }
    runtime.scrollRafId = cancelFrame(runtime.scrollRafId);

    let prevScrollTop = viewportEl.scrollTop || 0;
    let prevScrollLeft = viewportEl.scrollLeft || 0;

    function handleScroll(event: Event) {
      if (event.target !== viewportEl) return;
      runtime.pendingScrollNotifyEdge = true;
      if (runtime.scrollRafId !== null) return;

      runtime.scrollRafId = scheduleFrame(() => {
        runtime.scrollRafId = null;
        const notifyEdge = runtime.pendingScrollNotifyEdge;
        runtime.pendingScrollNotifyEdge = false;

        const currentTop = viewportEl.scrollTop || 0;
        const currentLeft = viewportEl.scrollLeft || 0;
        const changedY = currentTop !== prevScrollTop;
        const changedX = currentLeft !== prevScrollLeft;
        prevScrollTop = currentTop;
        prevScrollLeft = currentLeft;

        const skipY =
          !changedY ||
          (context.draggingAxis.value === 'vertical' &&
            runtime.axes.vertical.lastDragScrollPos !== null &&
            Math.abs(currentTop - runtime.axes.vertical.lastDragScrollPos) <= OVERFLOW_EPSILON);
        const skipX =
          !changedX ||
          (context.draggingAxis.value === 'horizontal' &&
            runtime.axes.horizontal.lastDragScrollPos !== null &&
            Math.abs(currentLeft - runtime.axes.horizontal.lastDragScrollPos) <= OVERFLOW_EPSILON);

        if (!skipY || !skipX || (!changedY && !changedX)) {
          measureScrollArea(context, { notifyEdge });
        }

        if (changedY || (!changedX && context.hasOverflowY.value)) {
          handleAxisScrollActivity(rootEl, 'vertical', context);
        }
        if (changedX || (!changedY && context.hasOverflowX.value)) {
          handleAxisScrollActivity(rootEl, 'horizontal', context);
        }
      });
    }

    runtime.scrollListenerTarget = viewportEl;
    runtime.scrollListener = handleScroll;
    viewportEl.addEventListener('scroll', handleScroll, { passive: true });
  }

  syncResizeObserver(runtime, [viewportEl, contentEl, scrollbarYEl, scrollbarXEl], context);
  measureScrollArea(context, { refreshCache: true });
}
