import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type CalendarHeadCellProps = PropsOf<'th'>;

/** Weekday column header cell (`<th scope="col">`). */
export const CalendarHeadCell = component$<CalendarHeadCellProps>((props) => {
  return (
    <th {...props} scope="col" data-leve-calendar-head-cell="">
      <Slot />
    </th>
  );
});
