import {
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
} from '@builder.io/qwik';
import { colorPickerContextId, colorPickerViewContextId } from './color-picker-context';
import type { ColorFormat } from './color-utils';

export type ColorPickerViewProps = PropsOf<'div'> & {
  /** Color format for which this view's channel inputs are shown. */
  format: ColorFormat;
};

/**
 * Conditionally visible container that renders channel controls for a specific `ColorFormat`.
 *
 * Sets `hidden` when the active format does not match `format` and informs nested
 * `ChannelInput` / `ChannelSlider` parts which color space (`hsl` vs `hsb`) to use.
 */
export const ColorPickerView = component$<ColorPickerViewProps>(({ format, ...props }) => {
  const context = useContext(colorPickerContextId);
  const viewFormat = useComputed$(() => format);
  useContextProvider(colorPickerViewContextId, viewFormat);

  const isActive = context.format.value === format;

  return (
    <div
      {...props}
      hidden={!isActive}
      data-leve-color-picker-view=""
      data-format={format}
      data-state={isActive ? 'active' : 'inactive'}
    >
      <Slot />
    </div>
  );
});
