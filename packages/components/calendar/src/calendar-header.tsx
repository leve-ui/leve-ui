import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type CalendarHeaderProps = PropsOf<'div'>;

/** Container for the calendar heading and previous/next navigation triggers. */
export const CalendarHeader = component$<CalendarHeaderProps>((props) => {
  return (
    <div {...props} data-leve-calendar-header="">
      <Slot />
    </div>
  );
});
