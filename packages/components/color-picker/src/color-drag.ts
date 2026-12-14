import type { QRL, Signal } from '@builder.io/qwik';
import { clamp } from '@leve-ui/utils';
import {
  type ColorChannel,
  type ColorSpace,
  getChannelRange,
  snapChannelValue,
} from './color-utils';

/** Resolves the computed writing direction (`ltr` or `rtl`) for pointer/keyboard symmetry. */
export function getDirection(el: HTMLElement): 'ltr' | 'rtl' {
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    return window.getComputedStyle(el).direction === 'rtl' ? 'rtl' : 'ltr';
  }
  return el.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
}

/** Converts pointer coordinates on a 1D track into a clamped `[0, 1]` ratio. */
export function getPointerPercent1D(
  clientX: number,
  clientY: number,
  trackEl: HTMLElement,
  orientation: 'horizontal' | 'vertical',
): number {
  const rect = trackEl.getBoundingClientRect();
  let percent = 0;
  if (orientation === 'vertical') {
    percent = rect.height > 0 ? (rect.bottom - clientY) / rect.height : 0;
  } else {
    const isRtl = getDirection(trackEl) === 'rtl';
    percent =
      rect.width > 0
        ? isRtl
          ? (rect.right - clientX) / rect.width
          : (clientX - rect.left) / rect.width
        : 0;
  }
  return clamp(percent, 0, 1);
}

/** Converts pointer coordinates on a 2D area into clamped `[0, 1]` X/Y ratios (Y=1 at top). */
export function getPointerPercent2D(
  clientX: number,
  clientY: number,
  areaEl: HTMLElement,
): { x: number; y: number } {
  const rect = areaEl.getBoundingClientRect();
  const isRtl = getDirection(areaEl) === 'rtl';
  const rawX =
    rect.width > 0
      ? isRtl
        ? (rect.right - clientX) / rect.width
        : (clientX - rect.left) / rect.width
      : 0;
  const rawY = rect.height > 0 ? (rect.bottom - clientY) / rect.height : 0;

  return {
    x: clamp(rawX, 0, 1),
    y: clamp(rawY, 0, 1),
  };
}

let activeDragCleanup: (() => void) | null = null;

/** Tears down any active window drag listeners (used on unmount or drag replacement). */
export function cleanupActiveColorDrag(): void {
  if (activeDragCleanup) {
    activeDragCleanup();
    activeDragCleanup = null;
  }
}

export interface StartChannelDragOptions {
  trackEl: HTMLElement;
  controlId: string;
  channel: ColorChannel;
  colorSpace: ColorSpace;
  orientation: 'horizontal' | 'vertical';
  step?: number;
  initialValue: number;
  activeControlSignal: Signal<string | null>;
  onUpdate$: QRL<(channel: ColorChannel, value: number, colorSpace: ColorSpace) => Promise<void>>;
  onCommit$: QRL<() => Promise<void>>;
}

/** Starts a 1D pointer drag session on a `ChannelSlider` track or thumb. */
export function startChannelDrag(options: StartChannelDragOptions): void {
  cleanupActiveColorDrag();

  const {
    trackEl,
    controlId,
    channel,
    colorSpace,
    orientation,
    step,
    activeControlSignal,
    onUpdate$,
    onCommit$,
  } = options;

  const range = getChannelRange(channel);
  const resolvedStep = step ?? range.step;
  let lastVal = options.initialValue;
  activeControlSignal.value = controlId;

  function handlePointerMove(event: PointerEvent) {
    const percent = getPointerPercent1D(event.clientX, event.clientY, trackEl, orientation);
    const raw = range.min + percent * (range.max - range.min);
    const nextVal = snapChannelValue(raw, range.min, range.max, resolvedStep);
    if (nextVal !== lastVal) {
      lastVal = nextVal;
      void onUpdate$(channel, nextVal, colorSpace);
    }
  }

  function finishDrag() {
    cleanup();
    activeControlSignal.value = null;
    void onCommit$();
  }

  function cleanup() {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', finishDrag);
    window.removeEventListener('pointercancel', finishDrag);
    if (activeDragCleanup === cleanup) {
      activeDragCleanup = null;
    }
  }

  activeDragCleanup = cleanup;
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
}

export interface StartAreaDragOptions {
  areaEl: HTMLElement;
  controlId: string;
  xChannel: ColorChannel;
  yChannel: ColorChannel;
  colorSpace: ColorSpace;
  xStep?: number;
  yStep?: number;
  initialX: number;
  initialY: number;
  activeControlSignal: Signal<string | null>;
  onUpdate$: QRL<
    (
      xChannel: ColorChannel,
      xValue: number,
      yChannel: ColorChannel,
      yValue: number,
      colorSpace: ColorSpace,
    ) => Promise<void>
  >;
  onCommit$: QRL<() => Promise<void>>;
}

/** Starts a 2D pointer drag session on `ColorPicker.Area` or `AreaThumb`. */
export function startAreaDrag(options: StartAreaDragOptions): void {
  cleanupActiveColorDrag();

  const {
    areaEl,
    controlId,
    xChannel,
    yChannel,
    colorSpace,
    xStep,
    yStep,
    activeControlSignal,
    onUpdate$,
    onCommit$,
  } = options;

  const xRange = getChannelRange(xChannel);
  const yRange = getChannelRange(yChannel);
  const resolvedXStep = xStep ?? xRange.step;
  const resolvedYStep = yStep ?? yRange.step;
  let lastX = options.initialX;
  let lastY = options.initialY;
  activeControlSignal.value = controlId;

  function handlePointerMove(event: PointerEvent) {
    const { x, y } = getPointerPercent2D(event.clientX, event.clientY, areaEl);
    const nextX = snapChannelValue(
      xRange.min + x * (xRange.max - xRange.min),
      xRange.min,
      xRange.max,
      resolvedXStep,
    );
    const nextY = snapChannelValue(
      yRange.min + y * (yRange.max - yRange.min),
      yRange.min,
      yRange.max,
      resolvedYStep,
    );
    if (nextX !== lastX || nextY !== lastY) {
      lastX = nextX;
      lastY = nextY;
      void onUpdate$(xChannel, nextX, yChannel, nextY, colorSpace);
    }
  }

  function finishDrag() {
    cleanup();
    activeControlSignal.value = null;
    void onCommit$();
  }

  function cleanup() {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', finishDrag);
    window.removeEventListener('pointercancel', finishDrag);
    if (activeDragCleanup === cleanup) {
      activeDragCleanup = null;
    }
  }

  activeDragCleanup = cleanup;
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
}
