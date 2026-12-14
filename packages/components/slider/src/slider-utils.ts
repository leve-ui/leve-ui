import type { QRL, Signal } from '@builder.io/qwik';
import {
  clamp,
  type PointerDragGeometry,
  readPointerDragGeometry,
  roundToPrecision,
  snapToStep,
  startPointerDrag,
} from '@leve-ui/utils';

export function getThumbBounds(
  values: number[],
  index: number,
  min: number,
  max: number,
  step: number,
  minStepsBetweenThumbs: number,
): { min: number; max: number } {
  const minGap = Math.max(0, minStepsBetweenThumbs) * (step > 0 ? step : 1);
  const prev = index > 0 ? values[index - 1] : undefined;
  const next = index < values.length - 1 ? values[index + 1] : undefined;
  const lower = prev !== undefined ? Math.max(min, roundToPrecision(prev + minGap, step)) : min;
  const upper = next !== undefined ? Math.min(max, roundToPrecision(next - minGap, step)) : max;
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
    onUpdate$,
    onCommit$,
  } = options;

  let latestValues = valuesSignal.value;
  let pendingUpdate: Promise<void> | null = null;

  const stop = startPointerDrag(ownerEl, {
    measureEl: trackEl,
    initialGeometry,
    pointerId,
    onMove(point, geometry) {
      const raw = getValueFromGeometry(
        point.clientX,
        point.clientY,
        geometry,
        orientation,
        min,
        max,
      );
      const current = latestValues;
      const nextVal = clampThumbValue(
        raw,
        current,
        thumbIndex,
        min,
        max,
        step,
        minStepsBetweenThumbs,
      );
      if (nextVal !== current[thumbIndex]) {
        const nextValues = [...current];
        nextValues[thumbIndex] = nextVal;
        latestValues = nextValues;
        pendingUpdate = Promise.resolve(onUpdate$(nextValues));
      }
    },
    onEnd() {
      activeThumbSignal.value = null;
      void (async () => {
        if (pendingUpdate) {
          await pendingUpdate;
        }
        await onCommit$(valuesSignal.value);
      })();
    },
    onCancel() {
      if (activeThumbSignal.value !== null) {
        activeThumbSignal.value = null;
      }
    },
  });

  // Set activeThumb after startPointerDrag so canceling a previous drag on the same owner doesn't reset it.
  activeThumbSignal.value = thumbIndex;
  return stop;
}
