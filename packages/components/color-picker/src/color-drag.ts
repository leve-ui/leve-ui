import type { QRL, Signal } from '@builder.io/qwik';
import {
  clamp,
  type PointerDragGeometry,
  readPointerDragGeometry,
  startPointerDrag,
  stopPointerDrag,
} from '@leve-ui/utils';
import {
  type ColorChannel,
  type ColorSpace,
  getChannelRange,
  snapChannelValue,
} from './color-utils';

/** Converts pointer coordinates and cached 1D track geometry into a clamped `[0, 1]` ratio. */
export function getPointerPercent1DFromGeometry(
  clientX: number,
  clientY: number,
  geometry: PointerDragGeometry,
  orientation: 'horizontal' | 'vertical',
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
  return clamp(percent, 0, 1);
}

/** Converts pointer coordinates on a 1D track into a clamped `[0, 1]` ratio. */
export function getPointerPercent1D(
  clientX: number,
  clientY: number,
  trackEl: HTMLElement,
  orientation: 'horizontal' | 'vertical',
): number {
  return getPointerPercent1DFromGeometry(
    clientX,
    clientY,
    readPointerDragGeometry(trackEl),
    orientation,
  );
}

/** Converts pointer coordinates and cached 2D area geometry into clamped `[0, 1]` X/Y ratios (Y=1 at top). */
export function getPointerPercent2DFromGeometry(
  clientX: number,
  clientY: number,
  geometry: PointerDragGeometry,
): { x: number; y: number } {
  const { rect, direction } = geometry;
  const isRtl = direction === 'rtl';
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

/** Converts pointer coordinates on a 2D area into clamped `[0, 1]` X/Y ratios (Y=1 at top). */
export function getPointerPercent2D(
  clientX: number,
  clientY: number,
  areaEl: HTMLElement,
): { x: number; y: number } {
  return getPointerPercent2DFromGeometry(clientX, clientY, readPointerDragGeometry(areaEl));
}

export interface StartChannelDragOptions {
  ownerEl: HTMLElement;
  trackEl: HTMLElement;
  initialGeometry?: PointerDragGeometry;
  pointerId?: number;
  controlId: string;
  channel: ColorChannel;
  colorSpace: ColorSpace;
  orientation: 'horizontal' | 'vertical';
  step?: number;
  initialValue: number;
  activeControlSignal: Signal<string | null>;
  activeDragOwnerSignal?: Signal<HTMLElement | undefined>;
  initialUpdate?: Promise<void> | null;
  onUpdate$: QRL<(channel: ColorChannel, value: number, colorSpace: ColorSpace) => Promise<void>>;
  onCommit$: QRL<() => Promise<void>>;
}

/** Starts a 1D pointer drag session on a `ChannelSlider` track or thumb. */
export function startChannelDrag(options: StartChannelDragOptions): () => void {
  const {
    ownerEl,
    trackEl,
    initialGeometry,
    pointerId,
    controlId,
    channel,
    colorSpace,
    orientation,
    step,
    activeControlSignal,
    activeDragOwnerSignal,
    initialUpdate,
    onUpdate$,
    onCommit$,
  } = options;

  if (activeDragOwnerSignal?.value && activeDragOwnerSignal.value !== ownerEl) {
    stopPointerDrag(activeDragOwnerSignal.value);
  }

  const range = getChannelRange(channel);
  const resolvedStep = step ?? range.step;
  let lastVal = options.initialValue;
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
      activeControlSignal.value = controlId;
    },
    onMove(point, geometry) {
      const percent = getPointerPercent1DFromGeometry(
        point.clientX,
        point.clientY,
        geometry,
        orientation,
      );
      const raw = range.min + percent * (range.max - range.min);
      const nextVal = snapChannelValue(raw, range.min, range.max, resolvedStep);
      if (nextVal !== lastVal) {
        lastVal = nextVal;
        const nextPromise = Promise.resolve(onUpdate$(channel, nextVal, colorSpace)).then(
          () => undefined,
          () => undefined,
        );
        pendingUpdate = pendingUpdate
          ? Promise.all([pendingUpdate, nextPromise]).then(() => undefined)
          : nextPromise;
      }
    },
    onEnd(reason) {
      activeControlSignal.value = null;
      if (activeDragOwnerSignal) {
        activeDragOwnerSignal.value = undefined;
      }
      if (reason !== 'pointerup') return;
      void (async () => {
        if (pendingUpdate) {
          await pendingUpdate;
        }
        try {
          await onCommit$();
        } catch {
          // Ignore consumer callback errors to prevent unhandled rejections in window listeners.
        }
      })();
    },
    onCancel() {
      if (activeDragOwnerSignal && activeDragOwnerSignal.value === ownerEl) {
        activeDragOwnerSignal.value = undefined;
      }
      if (activeControlSignal.value !== null) {
        activeControlSignal.value = null;
      }
    },
  });

  return stop;
}

export interface StartAreaDragOptions {
  ownerEl: HTMLElement;
  areaEl: HTMLElement;
  initialGeometry?: PointerDragGeometry;
  pointerId?: number;
  controlId: string;
  xChannel: ColorChannel;
  yChannel: ColorChannel;
  colorSpace: ColorSpace;
  xStep?: number;
  yStep?: number;
  initialX: number;
  initialY: number;
  activeControlSignal: Signal<string | null>;
  activeDragOwnerSignal?: Signal<HTMLElement | undefined>;
  initialUpdate?: Promise<void> | null;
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
export function startAreaDrag(options: StartAreaDragOptions): () => void {
  const {
    ownerEl,
    areaEl,
    initialGeometry,
    pointerId,
    controlId,
    xChannel,
    yChannel,
    colorSpace,
    xStep,
    yStep,
    activeControlSignal,
    activeDragOwnerSignal,
    initialUpdate,
    onUpdate$,
    onCommit$,
  } = options;

  if (activeDragOwnerSignal?.value && activeDragOwnerSignal.value !== ownerEl) {
    stopPointerDrag(activeDragOwnerSignal.value);
  }

  const xRange = getChannelRange(xChannel);
  const yRange = getChannelRange(yChannel);
  const resolvedXStep = xStep ?? xRange.step;
  const resolvedYStep = yStep ?? yRange.step;
  let lastX = options.initialX;
  let lastY = options.initialY;
  let pendingUpdate: Promise<void> | null = initialUpdate
    ? Promise.resolve(initialUpdate).then(
        () => undefined,
        () => undefined,
      )
    : null;

  const stop = startPointerDrag(ownerEl, {
    measureEl: areaEl,
    initialGeometry,
    pointerId,
    onStart() {
      if (activeDragOwnerSignal) {
        activeDragOwnerSignal.value = ownerEl;
      }
      activeControlSignal.value = controlId;
    },
    onMove(point, geometry) {
      const { x, y } = getPointerPercent2DFromGeometry(point.clientX, point.clientY, geometry);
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
        const nextPromise = Promise.resolve(
          onUpdate$(xChannel, nextX, yChannel, nextY, colorSpace),
        ).then(
          () => undefined,
          () => undefined,
        );
        pendingUpdate = pendingUpdate
          ? Promise.all([pendingUpdate, nextPromise]).then(() => undefined)
          : nextPromise;
      }
    },
    onEnd(reason) {
      activeControlSignal.value = null;
      if (activeDragOwnerSignal) {
        activeDragOwnerSignal.value = undefined;
      }
      if (reason !== 'pointerup') return;
      void (async () => {
        if (pendingUpdate) {
          await pendingUpdate;
        }
        try {
          await onCommit$();
        } catch {
          // Ignore consumer callback errors to prevent unhandled rejections in window listeners.
        }
      })();
    },
    onCancel() {
      if (activeDragOwnerSignal && activeDragOwnerSignal.value === ownerEl) {
        activeDragOwnerSignal.value = undefined;
      }
      if (activeControlSignal.value !== null) {
        activeControlSignal.value = null;
      }
    },
  });

  return stop;
}
