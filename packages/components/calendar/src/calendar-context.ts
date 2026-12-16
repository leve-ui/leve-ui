import {
  createContextId,
  type QRL,
  type ReadonlySignal,
  type Signal,
  useContext,
} from '@builder.io/qwik';
import type { DateRange, DateSelectionMode, Weekday } from '@leve-ui/utils/qwik';

/** Step unit for `Calendar.PrevTrigger` and `Calendar.NextTrigger`. */
export type CalendarStep = 'month' | 'year';

/** Custom element IDs for `Calendar` parts. */
export interface CalendarIds {
  /** Base ID of `Calendar.Heading` (additional months use `${heading}-${offset}`). */
  heading: string;
  /** Base ID of `Calendar.Grid` (additional months use `${grid}-${offset}`). */
  grid: string;
}

/** Resolved range highlight bounds shared across `Calendar.Cell` instances. */
export interface CalendarRangeBounds {
  start: string | null;
  end: string | null;
  isPreview: boolean;
}

/** Normalized committed range endpoints in range selection mode. */
export interface CalendarCommittedRange {
  start: string | null;
  end: string | null;
}

/** Internal context shared across `Calendar` parts. */
export interface CalendarContext {
  ids: CalendarIds;
  selectionMode: ReadonlySignal<DateSelectionMode>;
  value: ReadonlySignal<string | null>;
  rangeValue: ReadonlySignal<DateRange>;
  focusedDate: ReadonlySignal<string>;
  visibleMonth: ReadonlySignal<string>;
  today: ReadonlySignal<string | null>;
  hoveredDate: Signal<string | null>;
  unavailableDates: ReadonlySignal<Set<string>>;
  min: ReadonlySignal<string | undefined>;
  max: ReadonlySignal<string | undefined>;
  parsedMin: ReadonlySignal<string | null>;
  parsedMax: ReadonlySignal<string | null>;
  rangeBounds: ReadonlySignal<CalendarRangeBounds>;
  committedRange: ReadonlySignal<CalendarCommittedRange>;
  locale: ReadonlySignal<string>;
  weekStartsOn: ReadonlySignal<Weekday | undefined>;
  fixedWeeks: ReadonlySignal<boolean>;
  numberOfMonths: ReadonlySignal<number>;
  disabled: ReadonlySignal<boolean>;
  readOnly: ReadonlySignal<boolean>;
  focusRequestCounter: Signal<number>;
  selectDate$: QRL<(date: string) => Promise<void>>;
  setValue$: QRL<(value: string | null) => Promise<void>>;
  setRangeValue$: QRL<(range: DateRange) => Promise<void>>;
  clear$: QRL<() => Promise<void>>;
  reset$: QRL<() => Promise<void>>;
  focusDate$: QRL<(date: string, moveDomFocus?: boolean) => Promise<void>>;
  navigate$: QRL<(direction: -1 | 1, step: CalendarStep) => Promise<void>>;
  cancelRangeSelection$: QRL<() => Promise<void>>;
}

/** Context ID for `Calendar.Root`. */
export const calendarContextId = createContextId<CalendarContext>('leve-ui.calendar');

/** State shared between `Calendar.Cell` and its child `Calendar.CellTrigger`. */
export interface CalendarCellContext {
  date: string;
  outsideMonth: boolean;
  selected: boolean;
  today: boolean;
  disabled: boolean;
  unavailable: boolean;
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  focused: boolean;
}

/** Context ID for `Calendar.Cell`. */
export const calendarCellContextId = createContextId<CalendarCellContext>('leve-ui.calendar-cell');

/** Public state returned by `Calendar.useCalendar()`. */
export interface UseCalendarReturn {
  /** Currently displayed first month in `"YYYY-MM"` format. */
  visibleMonth: ReadonlySignal<string>;
  /** Currently focused ISO date string (`"YYYY-MM-DD"`). */
  focusedDate: ReadonlySignal<string>;
  /** Selected date in single mode, or `null`. */
  value: ReadonlySignal<string | null>;
  /** Selected date range in range mode. */
  rangeValue: ReadonlySignal<DateRange>;
  /** Active selection mode (`'single'` or `'range'`). */
  selectionMode: ReadonlySignal<DateSelectionMode>;
  /** Active BCP 47 locale tag. */
  locale: ReadonlySignal<string>;
  /** Configured first day of the week, or `undefined` to use the locale default. */
  weekStartsOn: ReadonlySignal<Weekday | undefined>;
  /** Whether each month grid always displays 6 weeks. */
  fixedWeeks: ReadonlySignal<boolean>;
  /** Number of consecutive months displayed. */
  numberOfMonths: ReadonlySignal<number>;
  /** Whether the calendar is disabled. */
  disabled: ReadonlySignal<boolean>;
  /** Whether the calendar is read-only. */
  readOnly: ReadonlySignal<boolean>;
  /** Programmatically updates the selected ISO date in single mode. */
  setValue$: QRL<(value: string | null) => Promise<void>>;
  /** Programmatically updates the selected date range in range mode. */
  setRangeValue$: QRL<(range: DateRange) => Promise<void>>;
  /** Clears the current selection (`null` in single mode, `{ start: null, end: null }` in range mode). */
  clear$: QRL<() => Promise<void>>;
  /** Resets the selection back to the initial `defaultValue` or `defaultRangeValue`. */
  reset$: QRL<() => Promise<void>>;
  /** Moves keyboard focus (and optionally DOM focus) to the given ISO date string. */
  focusDate$: QRL<(date: string, moveDomFocus?: boolean) => Promise<void>>;
}

/** Returns the heading element ID for a month grid at `offset`. */
export function getHeadingId(ids: CalendarIds, offset: number): string {
  return offset === 0 ? ids.heading : `${ids.heading}-${offset}`;
}

/** Returns the grid element ID for a month grid at `offset`. */
export function getGridId(ids: CalendarIds, offset: number): string {
  return offset === 0 ? ids.grid : `${ids.grid}-${offset}`;
}

/**
 * Reads the enclosing `Calendar.Root` state so consumers can render month headings, weekdays,
 * and day cells declaratively without render props (`adr/0037`).
 */
export const useCalendar = (): UseCalendarReturn => {
  const context = useContext(calendarContextId);
  return {
    visibleMonth: context.visibleMonth,
    focusedDate: context.focusedDate,
    value: context.value,
    rangeValue: context.rangeValue,
    selectionMode: context.selectionMode,
    locale: context.locale,
    weekStartsOn: context.weekStartsOn,
    fixedWeeks: context.fixedWeeks,
    numberOfMonths: context.numberOfMonths,
    disabled: context.disabled,
    readOnly: context.readOnly,
    setValue$: context.setValue$,
    setRangeValue$: context.setRangeValue$,
    clear$: context.clear$,
    reset$: context.reset$,
    focusDate$: context.focusDate$,
  };
};
