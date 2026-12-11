import {
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { calendarCellContextId, calendarContextId } from './calendar-context';
import { isDateInBounds } from './calendar-math';

export type CalendarCellProps = PropsOf<'td'> & {
  /** ISO 8601 date string (`"YYYY-MM-DD"`) represented by this cell. */
  date: string;
  /**
   * Whether this cell belongs to an adjacent month outside the displayed month.
   * @default false
   */
  outsideMonth?: boolean;
};

/**
 * Grid cell (`<td role="gridcell">`) for a single calendar date.
 * Computes selection, range, today, disabled, and unavailable state and shares it with
 * its child `Calendar.CellTrigger`.
 */
export const CalendarCell = component$<CalendarCellProps>(
  ({ date, outsideMonth = false, ...props }) => {
    const context = useContext(calendarContextId);

    const dateSignal = useComputed$(() => date);
    const outsideMonthSignal = useComputed$(() => Boolean(outsideMonth));

    const outOfBounds = useComputed$(
      () => !isDateInBounds(dateSignal.value, context.min.value, context.max.value),
    );
    const unavailable = useComputed$(() =>
      context.unavailableDates.value.includes(dateSignal.value),
    );
    const disabled = useComputed$(() => context.disabled.value || outOfBounds.value);

    const rangeBounds = useComputed$(() => {
      if (context.selectionMode.value !== 'range') {
        return { start: null as string | null, end: null as string | null, isPreview: false };
      }
      const range = context.rangeValue.value;
      if (range.start !== null && range.end !== null) {
        return range.start <= range.end
          ? { start: range.start, end: range.end, isPreview: false }
          : { start: range.end, end: range.start, isPreview: false };
      }
      if (range.start !== null) {
        const hovered = context.hoveredDate.value;
        if (hovered) {
          return range.start <= hovered
            ? { start: range.start, end: hovered, isPreview: true }
            : { start: hovered, end: range.start, isPreview: true };
        }
        return { start: range.start, end: null as string | null, isPreview: false };
      }
      return { start: null as string | null, end: null as string | null, isPreview: false };
    });

    const rangeStart = useComputed$(
      () => rangeBounds.value.start !== null && dateSignal.value === rangeBounds.value.start,
    );
    const rangeEnd = useComputed$(
      () => rangeBounds.value.end !== null && dateSignal.value === rangeBounds.value.end,
    );
    const inRange = useComputed$(() => {
      const { start, end } = rangeBounds.value;
      if (start === null) return false;
      if (end === null) return dateSignal.value === start;
      return dateSignal.value >= start && dateSignal.value <= end;
    });

    const selected = useComputed$(() => {
      if (context.selectionMode.value === 'single') {
        return context.value.value === dateSignal.value;
      }
      const range = context.rangeValue.value;
      if (range.start !== null && range.end !== null) {
        const [start, end] =
          range.start <= range.end ? [range.start, range.end] : [range.end, range.start];
        return dateSignal.value >= start && dateSignal.value <= end;
      }
      return range.start !== null && dateSignal.value === range.start;
    });

    const isToday = useComputed$(
      () => context.today.value !== null && context.today.value === dateSignal.value,
    );
    const isFocused = useComputed$(
      () => !outsideMonthSignal.value && context.focusedDate.value === dateSignal.value,
    );

    useContextProvider(calendarCellContextId, {
      date: dateSignal,
      outsideMonth: outsideMonthSignal,
      selected,
      today: isToday,
      disabled,
      unavailable,
      inRange,
      rangeStart,
      rangeEnd,
      focused: isFocused,
    });

    const isAriaDisabled = disabled.value || unavailable.value;

    return (
      // biome-ignore lint/a11y/useFocusableInteractive: WAI-ARIA APG Date Picker Dialog puts focus on the child button (Calendar.CellTrigger) inside the gridcell
      <td
        {...props}
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: WAI-ARIA APG Date Picker Dialog uses <td role="gridcell"> inside <table role="grid">
        role="gridcell"
        aria-selected={selected.value ? 'true' : undefined}
        aria-disabled={isAriaDisabled ? 'true' : undefined}
        data-leve-calendar-cell=""
        data-date={dateSignal.value}
        data-state={selected.value ? 'selected' : 'unselected'}
        data-selected={dataAttr(selected.value)}
        data-today={dataAttr(isToday.value)}
        data-outside-month={dataAttr(outsideMonthSignal.value)}
        data-disabled={dataAttr(disabled.value)}
        data-unavailable={dataAttr(unavailable.value)}
        data-in-range={dataAttr(inRange.value)}
        data-range-start={dataAttr(rangeStart.value)}
        data-range-end={dataAttr(rangeEnd.value)}
        data-focused={dataAttr(isFocused.value)}
      >
        <Slot />
      </td>
    );
  },
);
