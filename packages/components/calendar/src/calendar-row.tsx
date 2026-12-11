import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type CalendarRowProps = PropsOf<'tr'>;

/** Table row (`<tr>`) for weekday headers or a single week of calendar days. */
export const CalendarRow = component$<CalendarRowProps>((props) => {
  return (
    <tr {...props} data-leve-calendar-row="">
      <Slot />
    </tr>
  );
});
