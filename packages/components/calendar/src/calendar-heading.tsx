import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { calendarContextId, getHeadingId } from './calendar-context';
import { addMonths, formatCalendarHeading } from './calendar-math';

export type CalendarHeadingProps = PropsOf<'div'> & {
  /**
   * Month offset from `visibleMonth` for multi-month calendars.
   * @default 0
   */
  offset?: number;
};

/**
 * Displays the localized month and year heading (`role="heading"`, `aria-live="polite"`)
 * and labels the matching `Calendar.Grid` via `id`.
 */
export const CalendarHeading = component$<CalendarHeadingProps>(({ offset = 0, ...props }) => {
  const context = useContext(calendarContextId);
  const headingId = props.id ?? getHeadingId(context.ids, offset);
  const monthKey = addMonths(context.visibleMonth.value, offset);
  const headingText = formatCalendarHeading(monthKey, context.locale.value);

  return (
    // biome-ignore lint/a11y/useSemanticElements: Calendar.Heading uses role="heading" with configurable aria-level so it fits any document outline
    <div
      aria-level={2}
      {...props}
      id={headingId}
      role="heading"
      aria-live="polite"
      data-leve-calendar-heading=""
    >
      {headingText}
      <Slot />
    </div>
  );
});
