import {
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
  useId,
  useSignal,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import {
  colorPickerChannelSliderContextId,
  colorPickerContextId,
  colorPickerViewContextId,
} from './color-picker-context';
import { type ColorChannel, type ColorSpace, getChannelRange } from './color-utils';

export type ColorPickerChannelSliderProps = PropsOf<'div'> & {
  /** Color channel controlled by this 1D slider. */
  channel: ColorChannel;
  /**
   * Orientation of the slider track.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /** Color space used when `channel` is `'saturation'`. Inherits `'hsl'` inside an HSL `View`, otherwise defaults to `'hsb'`. */
  colorSpace?: ColorSpace;
  /** Stepping interval for Arrow keys. Defaults to the channel's step. */
  step?: number;
  /** Stepping interval for `Shift+Arrow` and `PageUp`/`PageDown`. Defaults to the channel's largeStep. */
  largeStep?: number;
};

/**
 * Container for a single-channel 1D color slider (`ColorPicker.ChannelSliderTrack` and `ChannelSliderThumb`).
 */
export const ColorPickerChannelSlider = component$<ColorPickerChannelSliderProps>(
  ({
    channel: propChannel,
    orientation: propOrientation,
    colorSpace: propColorSpace,
    step: propStep,
    largeStep: propLargeStep,
    ...props
  }) => {
    const context = useContext(colorPickerContextId);
    const viewFormat = useContext(colorPickerViewContextId, null);
    const trackRef = useSignal<HTMLElement>();
    const sliderId = useId();

    const channel = useComputed$<ColorChannel>(() => propChannel);
    const orientation = useComputed$<'horizontal' | 'vertical'>(
      () => propOrientation ?? 'horizontal',
    );
    const colorSpace = useComputed$<ColorSpace>(() => {
      if (propColorSpace) return propColorSpace;
      if (propChannel === 'lightness') return 'hsl';
      if (propChannel === 'saturation') {
        const activeFormat = viewFormat?.value ?? context.format.value;
        return activeFormat === 'hsl' ? 'hsl' : 'hsb';
      }
      return 'hsb';
    });
    const step = useComputed$(() => propStep ?? getChannelRange(channel.value).step);
    const largeStep = useComputed$(
      () =>
        propLargeStep ??
        (propStep !== undefined ? propStep * 10 : getChannelRange(channel.value).largeStep),
    );

    useContextProvider(colorPickerChannelSliderContextId, {
      channel,
      colorSpace,
      orientation,
      step,
      largeStep,
      trackRef,
      sliderId,
    });

    const isDragging = context.activeControl.value === sliderId;

    return (
      <div
        {...props}
        data-leve-color-picker-channel-slider=""
        data-channel={channel.value}
        data-orientation={orientation.value}
        data-state={isDragging ? 'dragging' : 'idle'}
        data-disabled={dataAttr(context.disabled.value)}
        data-readonly={dataAttr(context.readOnly.value)}
      >
        <Slot />
      </div>
    );
  },
);
