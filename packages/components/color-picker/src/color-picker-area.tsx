import {
  $,
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
  useId,
  useSignal,
} from '@builder.io/qwik';
import { dataAttr, readPointerDragGeometry, valueToPercent, withCssVars } from '@leve-ui/utils';
import { getPointerPercent2DFromGeometry, startAreaDrag } from './color-drag';
import { colorPickerAreaContextId, colorPickerContextId } from './color-picker-context';
import {
  type ColorChannel,
  type ColorSpace,
  getChannelRange,
  getChannelValue,
  snapChannelValue,
} from './color-utils';

export type ColorPickerAreaProps = PropsOf<'div'> & {
  /**
   * Color channel controlled by the horizontal axis.
   * @default 'saturation'
   */
  xChannel?: ColorChannel;
  /**
   * Color channel controlled by the vertical axis.
   * @default 'brightness'
   */
  yChannel?: ColorChannel;
  /** Color space used for channel interpretation (`'hsb'` or `'hsl'`). Defaults to `'hsl'` when a channel is `'lightness'`, otherwise `'hsb'`. */
  colorSpace?: ColorSpace;
  /** Stepping interval for Arrow keys. Defaults to each channel's step (`1` for 0–100/255/360, `0.01` for alpha). */
  step?: number;
  /** Stepping interval for `Shift+Arrow` and `PageUp`/`PageDown`. Defaults to each channel's largeStep. */
  largeStep?: number;
};

/**
 * Interactive 2D color area container (`ColorPicker.AreaBackground` and `ColorPicker.AreaThumb`).
 *
 * Exposes `--leve-color-picker-area-x` and `--leve-color-picker-area-y` (top-down CSS percentage)
 * and updates both channels when clicking or dragging on the surface.
 */
export const ColorPickerArea = component$<ColorPickerAreaProps>(
  ({
    xChannel: propXChannel,
    yChannel: propYChannel,
    colorSpace: propColorSpace,
    step: propStep,
    largeStep: propLargeStep,
    onPointerDown$,
    ...props
  }) => {
    const context = useContext(colorPickerContextId);
    const areaRef = useSignal<HTMLElement>();
    const areaId = useId();

    const xChannel = useComputed$<ColorChannel>(() => propXChannel ?? 'saturation');
    const yChannel = useComputed$<ColorChannel>(() => propYChannel ?? 'brightness');
    const colorSpace = useComputed$<ColorSpace>(() => {
      if (propColorSpace) return propColorSpace;
      return xChannel.value === 'lightness' || yChannel.value === 'lightness' ? 'hsl' : 'hsb';
    });

    const xStep = useComputed$(() => propStep ?? getChannelRange(xChannel.value).step);
    const yStep = useComputed$(() => propStep ?? getChannelRange(yChannel.value).step);
    const xLargeStep = useComputed$(
      () =>
        propLargeStep ??
        (propStep !== undefined ? propStep * 10 : getChannelRange(xChannel.value).largeStep),
    );
    const yLargeStep = useComputed$(
      () =>
        propLargeStep ??
        (propStep !== undefined ? propStep * 10 : getChannelRange(yChannel.value).largeStep),
    );

    useContextProvider(colorPickerAreaContextId, {
      xChannel,
      yChannel,
      colorSpace,
      xStep,
      yStep,
      xLargeStep,
      yLargeStep,
      areaRef,
      areaId,
    });

    const xRange = getChannelRange(xChannel.value);
    const yRange = getChannelRange(yChannel.value);
    const xVal = getChannelValue(context.internalColor.value, xChannel.value, colorSpace.value);
    const yVal = getChannelValue(context.internalColor.value, yChannel.value, colorSpace.value);
    const xPercent = valueToPercent(xVal, xRange.min, xRange.max);
    const yPercent = valueToPercent(yVal, yRange.min, yRange.max);

    const internalPointerDown$ = $(async (event: PointerEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if ((event.target as HTMLElement | null)?.closest('[data-leve-color-picker-area-thumb]')) {
        return;
      }

      const curX = xChannel.value;
      const curY = yChannel.value;
      const curSpace = colorSpace.value;
      const curXRange = getChannelRange(curX);
      const curYRange = getChannelRange(curY);
      const geometry = readPointerDragGeometry(element);
      const { x, y } = getPointerPercent2DFromGeometry(event.clientX, event.clientY, geometry);

      const nextX = snapChannelValue(
        curXRange.min + x * (curXRange.max - curXRange.min),
        curXRange.min,
        curXRange.max,
        xStep.value,
      );
      const nextY = snapChannelValue(
        curYRange.min + y * (curYRange.max - curYRange.min),
        curYRange.min,
        curYRange.max,
        yStep.value,
      );

      const initialUpdate = Promise.resolve(
        context.setAreaChannels$(curX, nextX, curY, nextY, curSpace),
      );

      const thumbEl = element.querySelector<HTMLElement>('[data-leve-color-picker-area-thumb]');
      thumbEl?.focus();

      const ownerEl =
        context.rootRef.value ??
        element.closest<HTMLElement>('[data-leve-color-picker]') ??
        element;

      startAreaDrag({
        ownerEl,
        areaEl: element,
        initialGeometry: geometry,
        pointerId: typeof event.pointerId === 'number' ? event.pointerId : undefined,
        controlId: areaId,
        xChannel: curX,
        yChannel: curY,
        colorSpace: curSpace,
        xStep: xStep.value,
        yStep: yStep.value,
        initialX: nextX,
        initialY: nextY,
        activeControlSignal: context.activeControl,
        activeDragOwnerSignal: context.activeDragOwner,
        initialUpdate,
        onUpdate$: context.setAreaChannels$,
        onCommit$: context.commit$,
      });

      await initialUpdate;
    });

    const isDragging = context.activeControl.value === areaId;

    return (
      <div
        {...props}
        ref={areaRef}
        // Expose 2D thumb coordinates via CSS custom properties (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-area-x': `${xPercent}%`,
          '--leve-color-picker-area-y': `${100 - yPercent}%`,
        })}
        onPointerDown$={[internalPointerDown$, onPointerDown$]}
        data-leve-color-picker-area=""
        data-state={isDragging ? 'dragging' : 'idle'}
        data-disabled={dataAttr(context.disabled.value)}
        data-readonly={dataAttr(context.readOnly.value)}
        data-invalid={dataAttr(context.invalid.value)}
      >
        <Slot />
      </div>
    );
  },
);
