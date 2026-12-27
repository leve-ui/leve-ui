import { createContextId, type QRL, type ReadonlySignal, useContext } from '@builder.io/qwik';

/** An inclusive range of ISO 8601 calendar date strings (`"YYYY-MM-DD"`), or `null` when unset. */
export type DateRange = { start: string | null; end: string | null };

/** Whether a calendar or date picker selects a single date or a date range. */
export type DateSelectionMode = 'single' | 'range';

/** Day of the week (`0` = Sunday through `6` = Saturday). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Shared context provided by `DatePicker.Root` so a nested `Calendar.Root` automatically
 * connects to the date picker's selection, focus, bounds, locale, and dismissal without
 * introducing a runtime dependency between component packages.
 */
export interface DatePickerCalendarContext {
  selectionMode: ReadonlySignal<DateSelectionMode>;
  value: ReadonlySignal<string | null>;
  setValue$: QRL<(value: string | null) => void>;
  rangeValue: ReadonlySignal<DateRange>;
  setRangeValue$: QRL<(range: DateRange) => void>;
  focusedDate: ReadonlySignal<string>;
  setFocusedDate$: QRL<(date: string) => void>;
  min: ReadonlySignal<string | undefined>;
  max: ReadonlySignal<string | undefined>;
  isDateUnavailable$?: QRL<(date: string) => boolean | Promise<boolean>>;
  locale: ReadonlySignal<string>;
  weekStartsOn: ReadonlySignal<Weekday | undefined>;
  disabled: ReadonlySignal<boolean>;
  readOnly: ReadonlySignal<boolean>;
  /** Whether the enclosing DatePicker dialog is currently open (optional for standalone mocks). */
  open?: ReadonlySignal<boolean>;
  clear$: QRL<() => void>;
  reset$: QRL<() => void>;
  onSelectionComplete$: QRL<() => void>;
}

/** Context ID used to bridge `DatePicker.Root` and `Calendar.Root`. */
export const datePickerCalendarContextId = createContextId<DatePickerCalendarContext>(
  'leve-ui.date-picker-calendar',
);

/**
 * Reads the enclosing `DatePicker.Root` calendar bridge context, or returns `null` when rendered
 * outside a DatePicker.
 */
export const useDatePickerCalendarContext = (): DatePickerCalendarContext | null => {
  return useContext(datePickerCalendarContextId, null);
};
