import type { QRL, Signal } from '@builder.io/qwik';
import {
  clamp,
  getDecimalPlaces,
  type PointerDragGeometry,
  readPointerDragGeometry,
  roundToDecimals,
  snapToStep,
  startPointerDrag,
  stopPointerDrag,
} from '@leve-ui/utils';

export function getThumbBounds(
  values: number[],
  index: number,
  min: number,
  max: number,
  step: number,
  minStepsBetweenThumbs: number,
): { min: number; max: number } {
  const safeStep = step > 0 && Number.isFinite(step) ? step : 1;
  const minGap = Math.max(0, minStepsBetweenThumbs) * safeStep;
  const prev = index > 0 ? values[index - 1] : undefined;
  const next = index < values.length - 1 ? values[index + 1] : undefined;
  const decimals = Math.max(
    getDecimalPlaces(safeStep),
    getDecimalPlaces(min),
    prev !== undefined ? getDecimalPlaces(prev) : 0,
    next !== undefined ? getDecimalPlaces(next) : 0,
  );
  const lower = prev !== undefined ? Math.max(min, roundToDecimals(prev + minGap, decimals)) : min;
  const upper = next !== undefined ? Math.min(max, roundToDecimals(next - minGap, decimals)) : max;
  return { min: lower, max: Math.max(lower, upper) };
}

export function clampThumbValue(
  raw: number,
  values: number[],
  index: number,
  min: number,
  max: number,
  step: number,
  minStepsBetweenThumbs: number,
): number {
  const snapped = snapToStep(raw, min, max, step);
  const bounds = getThumbBounds(values, index, min, max, step, minStepsBetweenThumbs);
  return clamp(snapped, bounds.min, bounds.max);
}

/** Converts pointer coordinates and cached track geometry into a raw `[min, max]` slider value. */
export function getValueFromGeometry(
  clientX: number,
  clientY: number,
  geometry: PointerDragGeometry,
  orientation: 'horizontal' | 'vertical',
  min: number,
  max: number,
): number {
  const { rect, direction } = geometry;
  let percent = 0;
  if (orientation === 'vertical') {
    percent = rect.height > 0 ? (rect.bottom - clientY) / rect.height : 0;
  } else {
    const isRtl = direction === 'rtl';
    percent =
      rect.width > 0
        ? isRtl
          ? (rect.right - clientX) / rect.width
          : (clientX - rect.left) / rect.width
        : 0;
  }
  const clampedPercent = clamp(percent, 0, 1);
  return min + clampedPercent * (max - min);
}

export function getValueFromPointer(
  clientX: number,
  clientY: number,
  trackEl: HTMLElement,
  orientation: 'horizontal' | 'vertical',
  min: number,
  max: number,
): number {
  return getValueFromGeometry(
    clientX,
    clientY,
    readPointerDragGeometry(trackEl),
    orientation,
    min,
    max,
  );
}

export function findNearestThumbIndex(values: number[], targetValue: number): number {
  if (values.length <= 1) return 0;
  let nearestIndex = 0;
  let minDistance = Math.abs(values[0] - targetValue);

  for (let i = 1; i < values.length; i++) {
    const dist = Math.abs(values[i] - targetValue);
    if (dist < minDistance) {
      minDistance = dist;
      nearestIndex = i;
    } else if (dist === minDistance && targetValue > values[i]) {
      // Break ties in the direction of movement when thumbs overlap
      nearestIndex = i;
    }
  }
  return nearestIndex;
}

export interface StartSliderDragOptions {
  ownerEl: HTMLElement;
  trackEl: HTMLElement;
  initialGeometry?: PointerDragGeometry;
  pointerId?: number;
  thumbIndex: number;
  orientation: 'horizontal' | 'vertical';
  min: number;
  max: number;
  step: number;
  minStepsBetweenThumbs: number;
  valuesSignal: Signal<number[]>;
  activeThumbSignal: Signal<number | null>;
  activeDragOwnerSignal?: Signal<HTMLElement | undefined>;
  initialThumbValue?: number;
  initialUpdate?: Promise<void> | null;
  onUpdate$: QRL<(nextValues: number[]) => void>;
  onCommit$: QRL<(finalValues: number[]) => void>;
}

export function startSliderDrag(options: StartSliderDragOptions): () => void {
  const {
    ownerEl,
    trackEl,
    initialGeometry,
    pointerId,
    thumbIndex,
    orientation,
    min,
    max,
    step,
    minStepsBetweenThumbs,
    valuesSignal,
    activeThumbSignal,
    activeDragOwnerSignal,
    initialThumbValue,
    initialUpdate,
    onUpdate$,
    onCommit$,
  } = options;

  if (activeDragOwnerSignal?.value && activeDragOwnerSignal.value !== ownerEl) {
    stopPointerDrag(activeDragOwnerSignal.value);
  }

  let lastThumbValue = initialThumbValue ?? valuesSignal.value[thumbIndex];
  let pendingUpdate: Promise<void> | null = initialUpdate
    ? Promise.resolve(initialUpdate).then(
        () => undefined,
        () => undefined,
      )
    : null;

  const stop = startPointerDrag(ownerEl, {
    measureEl: trackEl,
    initialGeometry,
    pointerId,
    onStart() {
      if (activeDragOwnerSignal) {
        activeDragOwnerSignal.value = ownerEl;
      }
      activeThumbSignal.value = thumbIndex;
    },
    onMove(point, geometry) {
      const raw = getValueFromGeometry(
        point.clientX,
        point.clientY,
        geometry,
        orientation,
        min,
        max,
      );
      const current = [...valuesSignal.value];
      if (lastThumbValue !== undefined && thumbIndex < current.length) {
        current[thumbIndex] = lastThumbValue;
      }
      const nextVal = clampThumbValue(
        raw,
        current,
        thumbIndex,
        min,
        max,
        step,
        minStepsBetweenThumbs,
      );
      if (nextVal !== lastThumbValue) {
        const nextValues = [...valuesSignal.value];
        nextValues[thumbIndex] = nextVal;
        lastThumbValue = nextVal;
        const nextPromise = Promise.resolve(onUpdate$(nextValues)).then(
          () => undefined,
          () => undefined,
        );
        pendingUpdate = pendingUpdate
          ? Promise.all([pendingUpdate, nextPromise]).then(() => undefined)
          : nextPromise;
      }
    },
    onEnd(reason) {
      activeThumbSignal.value = null;
      if (activeDragOwnerSignal) {
        activeDragOwnerSignal.value = undefined;
      }
      if (reason !== 'pointerup') return;
      void (async () => {
        if (pendingUpdate) {
          await pendingUpdate;
        }
        try {
          await onCommit$(valuesSignal.value);
        } catch {
          // Ignore consumer callback errors to prevent unhandled rejections in window listeners.
        }
      })();
    },
    onCancel() {
      if (activeDragOwnerSignal && activeDragOwnerSignal.value === ownerEl) {
        activeDragOwnerSignal.value = undefined;
      }
      if (activeThumbSignal.value !== null) {
        activeThumbSignal.value = null;
      }
    },
  });

  return stop;
}
