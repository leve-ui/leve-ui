import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type DatePickerArrowProps = PropsOf<'span'>;

/**
 * Arrow element placed inside `DatePicker.Content` pointing toward the anchor (`adr/0030`).
 * Decorative (`aria-hidden="true"`); the library writes only its inline offset and `data-side`.
 */
export const DatePickerArrow = component$<DatePickerArrowProps>((props) => {
  return (
    <span {...props} aria-hidden="true" data-leve-date-picker-arrow="">
      <Slot />
    </span>
  );
});
