import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type CalendarGridBodyProps = PropsOf<'tbody'>;

/** Table body section (`<tbody>`) containing the week rows of day cells. */
export const CalendarGridBody = component$<CalendarGridBodyProps>((props) => {
  return (
    <tbody {...props} data-leve-calendar-grid-body="">
      <Slot />
    </tbody>
  );
});
