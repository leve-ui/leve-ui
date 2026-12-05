import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';
import type { DateRange, DateSelectionMode } from '@leve-ui/utils';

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
  commitInput$: QRL<(index: 0 | 1, rawText: string) => Promise<void>>;
  clear$: QRL<() => Promise<void>>;
  reset$: QRL<() => Promise<void>>;
}

/** Context ID for `DatePicker.Root`. */
export const datePickerContextId = createContextId<DatePickerContext>('leve-ui.date-picker');
