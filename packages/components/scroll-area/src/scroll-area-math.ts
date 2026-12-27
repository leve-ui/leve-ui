import type { CSSProperties } from '@builder.io/qwik';
import { clamp } from '@leve-ui/utils';
import type { ScrollAreaEdge, ScrollAreaType } from './scroll-area-context';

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

function roundMetric(value: number): number {
  return Math.round(value * 100) / 100;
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
