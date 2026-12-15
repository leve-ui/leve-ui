import {
  createContextId,
  type QRL,
  type ReadonlySignal,
  type Signal,
  useContext,
} from '@builder.io/qwik';
import type { ColorChannel, ColorFormat, ColorSpace, InternalColor } from './color-utils';

/** Custom element IDs for `ColorPicker` parts. */
export interface ColorPickerIds {
  /** ID of `ColorPicker.Label` (inside a Field, the Field's label ID is used). */
  label: string;
  /** ID of `ColorPicker.Control` (used as the Floating UI anchor). */
  control: string;
  /** ID of the primary `ColorPicker.ChannelInput` inside `Control` (inside a Field, the Field's control ID is used). */
  input: string;
  /** ID of `ColorPicker.Trigger`. */
  trigger: string;
  /** ID of `ColorPicker.Content` (referenced by `aria-controls` on Trigger). */
  content: string;
}

/** Internal context shared across all `ColorPicker` parts. */
export interface ColorPickerContext {
  ids: ColorPickerIds;
  value: ReadonlySignal<string>;
  formattedValue: ReadonlySignal<string>;
  cssValue: ReadonlySignal<string>;
  internalColor: ReadonlySignal<InternalColor>;
  format: ReadonlySignal<ColorFormat>;
  open: ReadonlySignal<boolean>;
  closeOnSelect: ReadonlySignal<boolean>;
  disabled: ReadonlySignal<boolean>;
  readOnly: ReadonlySignal<boolean>;
  required: ReadonlySignal<boolean>;
  invalid: ReadonlySignal<boolean>;
  activeControl: Signal<string | null>;
  activeDragOwner: Signal<HTMLElement | undefined>;
  rootRef: Signal<HTMLElement | undefined>;
  inputSyncCounter: Signal<number>;
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  setFormat$: QRL<(format: ColorFormat) => Promise<void>>;
  setColorFromString$: QRL<(raw: string, commit?: boolean) => Promise<boolean>>;
  setChannel$: QRL<
    (channel: ColorChannel, value: number, colorSpace?: ColorSpace) => Promise<void>
  >;
  setAreaChannels$: QRL<
    (
      xChannel: ColorChannel,
      xValue: number,
      yChannel: ColorChannel,
      yValue: number,
      colorSpace?: ColorSpace,
    ) => Promise<void>
  >;
  commitChannelInput$: QRL<
    (channel: ColorChannel | 'hex' | 'value', raw: string, colorSpace?: ColorSpace) => Promise<void>
  >;
  commit$: QRL<() => Promise<void>>;
  reset$: QRL<() => Promise<void>>;
}

/** Context provided by `ColorPicker.Area` to `AreaBackground` and `AreaThumb`. */
export interface ColorPickerAreaContext {
  xChannel: ReadonlySignal<ColorChannel>;
  yChannel: ReadonlySignal<ColorChannel>;
  colorSpace: ReadonlySignal<ColorSpace>;
  xStep: ReadonlySignal<number>;
  yStep: ReadonlySignal<number>;
  xLargeStep: ReadonlySignal<number>;
  yLargeStep: ReadonlySignal<number>;
  areaRef: Signal<HTMLElement | undefined>;
  areaId: string;
}

/** Context provided by `ColorPicker.ChannelSlider` to `ChannelSliderTrack` and `ChannelSliderThumb`. */
export interface ColorPickerChannelSliderContext {
  channel: ReadonlySignal<ColorChannel>;
  colorSpace: ReadonlySignal<ColorSpace>;
  orientation: ReadonlySignal<'horizontal' | 'vertical'>;
  step: ReadonlySignal<number>;
  largeStep: ReadonlySignal<number>;
  trackRef: Signal<HTMLElement | undefined>;
  sliderId: string;
}

/** Public state and actions returned by `useColorPicker()` / `ColorPicker.useColorPicker()`. */
export interface UseColorPickerReturn {
  /** Current color string value (synchronized with `bind:value`). */
  value: ReadonlySignal<string>;
  /** Canonical color string formatted in the active `format`. */
  formattedValue: ReadonlySignal<string>;
  /** CSS-valid `rgb(...)` or `rgba(...)` representation of the current color. */
  cssValue: ReadonlySignal<string>;
  /** Active display/output format (`'hex' | 'rgb' | 'hsl' | 'hsb'`). */
  format: ReadonlySignal<ColorFormat>;
  /** Whether the color picker popover is currently open. */
  open: ReadonlySignal<boolean>;
  /** Synchronized internal color channel values (`h`, `sb`, `b`, `sl`, `l`, `r`, `g`, `bl`, `a`). */
  channels: ReadonlySignal<InternalColor>;
  /** Whether the color picker is disabled. */
  disabled: ReadonlySignal<boolean>;
  /** Whether the color picker is read-only. */
  readOnly: ReadonlySignal<boolean>;
  /** Whether a value is required in a form. */
  required: ReadonlySignal<boolean>;
  /** Whether the color picker is invalid. */
  invalid: ReadonlySignal<boolean>;
  /** Programmatically updates the color from a valid color string. */
  setValue$: QRL<(value: string) => Promise<boolean>>;
  /** Changes the active color format. */
  setFormat$: QRL<(format: ColorFormat) => Promise<void>>;
  /** Opens or closes the color picker popover. */
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  /** Resets the color and format back to their initial `defaultValue` and `defaultFormat`. */
  reset$: QRL<() => Promise<void>>;
}

/** Context ID for `ColorPicker.Root`. */
export const colorPickerContextId = createContextId<ColorPickerContext>('leve-ui.color-picker');

/** Context ID marking descendants inside `ColorPicker.Control`. */
export const colorPickerControlContextId = createContextId<boolean>('leve-ui.color-picker.control');

/** Context ID for `ColorPicker.Area`. */
export const colorPickerAreaContextId = createContextId<ColorPickerAreaContext>(
  'leve-ui.color-picker.area',
);

/** Context ID for `ColorPicker.ChannelSlider`. */
export const colorPickerChannelSliderContextId = createContextId<ColorPickerChannelSliderContext>(
  'leve-ui.color-picker.channel-slider',
);

/** Context ID for `ColorPicker.View`. */
export const colorPickerViewContextId = createContextId<ReadonlySignal<ColorFormat>>(
  'leve-ui.color-picker.view',
);

/** Context ID for `ColorPicker.SwatchTrigger` to pass its color to nested `Swatch`. */
export const colorPickerSwatchContextId = createContextId<ReadonlySignal<string>>(
  'leve-ui.color-picker.swatch',
);

/**
 * Reads the enclosing `ColorPicker.Root` state and actions so custom controls inside
 * `ColorPicker.Content` or around the picker can inspect or update the color picker.
 */
export const useColorPicker = (): UseColorPickerReturn => {
  const context = useContext(colorPickerContextId);
  return {
    value: context.value,
    formattedValue: context.formattedValue,
    cssValue: context.cssValue,
    format: context.format,
    open: context.open,
    channels: context.internalColor,
    disabled: context.disabled,
    readOnly: context.readOnly,
    required: context.required,
    invalid: context.invalid,
    setValue$: context.setColorFromString$,
    setFormat$: context.setFormat$,
    setOpen$: context.setOpen$,
    reset$: context.reset$,
  };
};
