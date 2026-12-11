import {
  createContextId,
  type QRL,
  type ReadonlySignal,
  type Signal,
  useContext,
} from '@builder.io/qwik';
import type { DateRange, DateSelectionMode } from '@leve-ui/utils/qwik';

/** Custom element IDs for `DatePicker` parts. */
export interface DatePickerIds {
  /** ID of `DatePicker.Label` (inside a Field, the Field's label ID is used). */
  label: string;
  /** ID of `DatePicker.Control` (used as the Floating UI anchor). */
  control: string;
  /** ID of the primary `DatePicker.Input` (inside a Field, the Field's control ID is used). */
  input: string;
  /** ID of `DatePicker.Trigger`. */
  trigger: string;
  /** ID of `DatePicker.Content` (referenced by `aria-controls` on Trigger). */
  content: string;
}

/** Internal context shared across `DatePicker` parts. */
export interface DatePickerContext {
  ids: DatePickerIds;
  selectionMode: ReadonlySignal<DateSelectionMode>;
  value: ReadonlySignal<string | null>;
  rangeValue: ReadonlySignal<DateRange>;
  open: ReadonlySignal<boolean>;
  focusedDate: ReadonlySignal<string>;
  startInputText: Signal<string>;
  endInputText: Signal<string>;
  inputSyncCounter: Signal<number>;
  locale: ReadonlySignal<string>;
  min: ReadonlySignal<string | undefined>;
  max: ReadonlySignal<string | undefined>;
  disabled: ReadonlySignal<boolean>;
  readOnly: ReadonlySignal<boolean>;
  required: ReadonlySignal<boolean>;
  invalid: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  setValue$: QRL<(value: string | null) => Promise<void>>;
  setRangeValue$: QRL<(range: DateRange) => Promise<void>>;
  commitInput$: QRL<(index: 0 | 1, rawText: string) => Promise<void>>;
  clear$: QRL<() => Promise<void>>;
  reset$: QRL<() => Promise<void>>;
}

/** Public state and actions returned by `useDatePicker()` / `DatePicker.useDatePicker()`. */
export interface UseDatePickerReturn {
  /** Active selection mode (`'single'` or `'range'`). */
  selectionMode: ReadonlySignal<DateSelectionMode>;
  /** Selected ISO date string in single mode, or `null`. */
  value: ReadonlySignal<string | null>;
  /** Selected ISO date range in range mode. */
  rangeValue: ReadonlySignal<DateRange>;
  /** Whether the calendar dialog is currently open. */
  open: ReadonlySignal<boolean>;
  /** Currently focused ISO date string (`"YYYY-MM-DD"`) inside the calendar. */
  focusedDate: ReadonlySignal<string>;
  /** Active BCP 47 locale tag. */
  locale: ReadonlySignal<string>;
  /** Minimum selectable ISO date string (`"YYYY-MM-DD"`), or `undefined`. */
  min: ReadonlySignal<string | undefined>;
  /** Maximum selectable ISO date string (`"YYYY-MM-DD"`), or `undefined`. */
  max: ReadonlySignal<string | undefined>;
  /** Whether the date picker is disabled. */
  disabled: ReadonlySignal<boolean>;
  /** Whether the date picker is read-only. */
  readOnly: ReadonlySignal<boolean>;
  /** Whether a value is required. */
  required: ReadonlySignal<boolean>;
  /** Whether the date picker is invalid. */
  invalid: ReadonlySignal<boolean>;
  /** Opens or closes the calendar dialog. */
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  /** Programmatically updates the selected ISO date in single mode. */
  setValue$: QRL<(value: string | null) => Promise<void>>;
  /** Programmatically updates the selected date range in range mode. */
  setRangeValue$: QRL<(range: DateRange) => Promise<void>>;
  /** Clears the selected date (or range) and input text. */
  clear$: QRL<() => Promise<void>>;
  /** Resets the selection back to its initial `defaultValue` or `defaultRangeValue`. */
  reset$: QRL<() => Promise<void>>;
}

/** Context ID for `DatePicker.Root`. */
export const datePickerContextId = createContextId<DatePickerContext>('leve-ui.date-picker');

/**
 * Reads the enclosing `DatePicker.Root` state and actions so custom controls (such as buttons
 * and status readouts inside `DatePicker.Footer`) can inspect or update the date picker.
 */
export const useDatePicker = (): UseDatePickerReturn => {
  const context = useContext(datePickerContextId);
  return {
    selectionMode: context.selectionMode,
    value: context.value,
    rangeValue: context.rangeValue,
    open: context.open,
    focusedDate: context.focusedDate,
    locale: context.locale,
    min: context.min,
    max: context.max,
    disabled: context.disabled,
    readOnly: context.readOnly,
    required: context.required,
    invalid: context.invalid,
    setOpen$: context.setOpen$,
    setValue$: context.setValue$,
    setRangeValue$: context.setRangeValue$,
    clear$: context.clear$,
    reset$: context.reset$,
  };
};
