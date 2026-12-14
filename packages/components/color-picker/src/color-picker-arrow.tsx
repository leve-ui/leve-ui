import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type ColorPickerArrowProps = PropsOf<'span'>;

/**
 * Arrow element placed inside `ColorPicker.Content` pointing toward the anchor (`adr/0030`).
 * Decorative (`aria-hidden="true"`); the library writes only its inline offset and `data-side`.
 */
export const ColorPickerArrow = component$<ColorPickerArrowProps>((props) => {
  return (
    <span {...props} aria-hidden="true" data-leve-color-picker-arrow="">
      <Slot />
    </span>
  );
});
