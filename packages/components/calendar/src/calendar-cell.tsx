import {
  component$,
  type PropsOf,
  Slot,
  useContext,
  useContextProvider,
  useStore,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import {
  type CalendarCellContext,
  calendarCellContextId,
  calendarContextId,
} from './calendar-context';
import { parseIsoDate } from './calendar-math';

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
export const CalendarCell = component$<CalendarCellProps>((props) => {
  const { date: _date, outsideMonth: _outsideMonth, ...restProps } = props;
  const context = useContext(calendarContextId);

  const state = useStore<CalendarCellContext>({
    date: props.date,
    outsideMonth: Boolean(props.outsideMonth),
    selected: false,
    today: false,
    disabled: false,
    unavailable: false,
    inRange: false,
    rangeStart: false,
    rangeEnd: false,
    focused: false,
  });

  const dateCheck = useStore({ date: '', valid: false });

  useTask$(({ track }) => {
    const date = track(() => props.date);
    const outsideMonth = track(() => Boolean(props.outsideMonth));
    const rootDisabled = track(() => context.disabled.value);
    const minIso = track(() => context.parsedMin.value);
    const maxIso = track(() => context.parsedMax.value);
    const unavailableSet = track(() => context.unavailableDates.value);
    const mode = track(() => context.selectionMode.value);
    const today = track(() => context.today.value);
    const focusedDate = track(() => context.focusedDate.value);

    if (dateCheck.date !== date) {
      dateCheck.date = date;
      dateCheck.valid = Boolean(parseIsoDate(date));
    }

    const outOfBounds =
      !dateCheck.valid || (minIso !== null && date < minIso) || (maxIso !== null && date > maxIso);
    const nextUnavailable = unavailableSet.has(date);
    const nextDisabled = rootDisabled || outOfBounds;

    let nextSelected = false;
    let nextRangeStart = false;
    let nextRangeEnd = false;
    let nextInRange = false;

    if (mode === 'single') {
      const selectedDate = track(() => context.value.value);
      nextSelected = selectedDate === date;
    } else {
      const committed = track(() => context.committedRange.value);
      if (committed.start !== null && committed.end !== null) {
        nextSelected = date >= committed.start && date <= committed.end;
      } else {
        nextSelected = committed.start !== null && date === committed.start;
      }

      const bounds = track(() => context.rangeBounds.value);
      nextRangeStart = bounds.start !== null && date === bounds.start;
      nextRangeEnd = bounds.end !== null && date === bounds.end;
      if (bounds.start !== null) {
        nextInRange =
          bounds.end === null ? date === bounds.start : date >= bounds.start && date <= bounds.end;
      }
    }

    const nextToday = today !== null && today === date;
    const nextFocused = !outsideMonth && focusedDate === date;

    if (state.date !== date) state.date = date;
    if (state.outsideMonth !== outsideMonth) state.outsideMonth = outsideMonth;
    if (state.selected !== nextSelected) state.selected = nextSelected;
    if (state.today !== nextToday) state.today = nextToday;
    if (state.disabled !== nextDisabled) state.disabled = nextDisabled;
    if (state.unavailable !== nextUnavailable) state.unavailable = nextUnavailable;
    if (state.inRange !== nextInRange) state.inRange = nextInRange;
    if (state.rangeStart !== nextRangeStart) state.rangeStart = nextRangeStart;
    if (state.rangeEnd !== nextRangeEnd) state.rangeEnd = nextRangeEnd;
    if (state.focused !== nextFocused) state.focused = nextFocused;
  });

  useContextProvider(calendarCellContextId, state);

  const isAriaDisabled = state.disabled || state.unavailable;

  return (
    // biome-ignore lint/a11y/useFocusableInteractive: WAI-ARIA APG Date Picker Dialog puts focus on the child button (Calendar.CellTrigger) inside the gridcell
    <td
      {...restProps}
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: WAI-ARIA APG Date Picker Dialog uses <td role="gridcell"> inside <table role="grid">
      role="gridcell"
      aria-selected={state.selected ? 'true' : undefined}
      aria-disabled={isAriaDisabled ? 'true' : undefined}
      data-leve-calendar-cell=""
      data-date={state.date}
      data-state={state.selected ? 'selected' : 'unselected'}
      data-selected={dataAttr(state.selected)}
      data-today={dataAttr(state.today)}
      data-outside-month={dataAttr(state.outsideMonth)}
      data-disabled={dataAttr(state.disabled)}
      data-unavailable={dataAttr(state.unavailable)}
      data-in-range={dataAttr(state.inRange)}
      data-range-start={dataAttr(state.rangeStart)}
      data-range-end={dataAttr(state.rangeEnd)}
      data-focused={dataAttr(state.focused)}
    >
      <Slot />
    </td>
  );
});
