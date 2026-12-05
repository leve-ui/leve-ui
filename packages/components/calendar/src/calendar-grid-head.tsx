import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type CalendarGridHeadProps = PropsOf<'thead'>;

/** Table header section (`<thead>`) containing the weekday header row. */
export const CalendarGridHead = component$<CalendarGridHeadProps>((props) => {
  return (
    <thead {...props} data-leve-calendar-grid-head="">
      <Slot />
    </thead>
  );
});
