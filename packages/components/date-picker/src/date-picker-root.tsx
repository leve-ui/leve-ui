import {
  $,
  component$,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  useComputed$,
  useContextProvider,
  useId,
  useSignal,
  useTask$,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import {
  type DateRange,
  type DateSelectionMode,
  datePickerCalendarContextId,
  useControllableState,
  useFieldContext,
  useInheritedDisabled,
  type Weekday,
} from '@leve-ui/utils/qwik';
import {
  clampDate,
  formatDisplayDate,
  getTodayIso,
  hasUnavailableDateInRange,
  isDateInBounds,
  parseDisplayDate,
  parseIsoDate,
} from './date-format';
import { type DatePickerIds, datePickerContextId } from './date-picker-context';

const DEFAULT_SSR_REFERENCE_DATE = '2026-01-01';

export type DatePickerRootProps = PropsOf<'div'> & {
  /** Overrides the generated IDs of the date picker parts. Inside a Field, the Field's ids apply. */
  ids?: Partial<DatePickerIds>;
  /**
   * Whether the date picker selects a single date or a start/end range.
   * @default 'single'
   */
  selectionMode?: DateSelectionMode;
  /**
   * Initial selected ISO date string (`"YYYY-MM-DD"`) in single mode (uncontrolled).
   * @default null
   */
  defaultValue?: string | null;
  /** Controlled selected ISO date string (`"YYYY-MM-DD"`) signal in single mode. */
  'bind:value'?: Signal<string | null>;
  /** Called when the selected date changes in single mode. */
  onValueChange$?: QRL<(value: string | null) => void>;
  /** Initial selected date range in range mode (uncontrolled). */
  defaultRangeValue?: DateRange;
  /** Controlled selected date range signal in range mode. */
  'bind:rangeValue'?: Signal<DateRange>;
  /** Called when the selected date range changes in range mode. */
  onRangeValueChange$?: QRL<(range: DateRange) => void>;
  /**
   * Whether the calendar dialog is open initially (uncontrolled).
   * @default false
   */
  defaultOpen?: boolean;
  /** Controlled open state signal of the calendar dialog. */
  'bind:open'?: Signal<boolean>;
  /** Called when the calendar dialog opens or closes. */
  onOpenChange$?: QRL<(open: boolean) => void>;
  /** Initial focused ISO date string (`"YYYY-MM-DD"`) inside the calendar (uncontrolled). */
  defaultFocusedDate?: string;
  /** Controlled focused ISO date string (`"YYYY-MM-DD"`) signal. */
  'bind:focusedDate'?: Signal<string>;
  /** Called when the focused date changes. */
  onFocusedDateChange$?: QRL<(date: string) => void>;
  /** Minimum selectable ISO date string (`"YYYY-MM-DD"`), inclusive. */
  min?: string;
  /** Maximum selectable ISO date string (`"YYYY-MM-DD"`), inclusive. */
  max?: string;
  /** Returns `true` when the given ISO date string cannot be selected. */
  isDateUnavailable$?: QRL<(date: string) => boolean | Promise<boolean>>;
  /**
   * BCP 47 locale tag used for formatting/parsing input text and calendar labels.
   * @default 'en-US'
   */
  locale?: string;
  /** Override the first day of the week (`0` = Sunday through `6` = Saturday). */
  weekStartsOn?: Weekday;
  /**
   * Whether completing a date or range selection automatically closes the calendar dialog.
   * @default true
   */
  closeOnSelect?: boolean;
  /**
   * Whether the date picker is disabled.
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the date picker is read-only.
   * @default false
   */
  readOnly?: boolean;
  /**
   * Whether a date is required in a form.
   * @default false
   */
  required?: boolean;
  /**
   * Whether the date picker is in an invalid state.
   * @default false
   */
  invalid?: boolean;
};

/**
 * Root container for the WAI-ARIA APG Date Picker Dialog (`adr/0029`, `adr/0030`, `adr/0036`).
 *
 * Coordinates text inputs, top-layer calendar dialog state, form reset, Field integration,
 * and bridges state automatically to any nested `Calendar.Root` inside `DatePicker.Content`.
 */
export const DatePickerRoot = component$<DatePickerRootProps>(
  ({
    ids: propIds,
    selectionMode: propSelectionMode,
    defaultValue,
    'bind:value': bindValue,
    onValueChange$,
    defaultRangeValue,
    'bind:rangeValue': bindRangeValue,
    onRangeValueChange$,
    defaultOpen,
    'bind:open': bindOpen,
    onOpenChange$,
    defaultFocusedDate,
    'bind:focusedDate': bindFocusedDate,
    onFocusedDateChange$,
    min: propMin,
    max: propMax,
    isDateUnavailable$,
    locale: propLocale,
    weekStartsOn: propWeekStartsOn,
    closeOnSelect: propCloseOnSelect,
    disabled: propDisabled,
    readOnly: propReadOnly,
    required: propRequired,
    invalid: propInvalid,
    ...props
  }) => {
    const field = useFieldContext();
    const inheritedDisabled = useInheritedDisabled();

    const selectionMode = useComputed$<DateSelectionMode>(() => propSelectionMode ?? 'single');
    const min = useComputed$<string | undefined>(() => propMin);
    const max = useComputed$<string | undefined>(() => propMax);
    const locale = useComputed$<string>(() => propLocale ?? 'en-US');
    const weekStartsOn = useComputed$<Weekday | undefined>(() => propWeekStartsOn);
    const closeOnSelect = useComputed$(() => propCloseOnSelect ?? true);
    const disabled = useComputed$(() => Boolean(propDisabled) || inheritedDisabled.value);
    const readOnly = useComputed$(
      () =>
        Boolean(propReadOnly) ||
        (typeof field?.readOnly === 'boolean' ? field.readOnly : Boolean(field?.readOnly.value)),
    );
    const required = useComputed$(() => Boolean(propRequired) || Boolean(field?.required.value));
    const invalid = useComputed$(() => Boolean(propInvalid) || Boolean(field?.invalid.value));

    const defaultSingleValue = parseIsoDate(defaultValue)?.toString() ?? null;
    const defaultRangeStart = parseIsoDate(defaultRangeValue?.start)?.toString() ?? null;
    const defaultRangeEnd = parseIsoDate(defaultRangeValue?.end)?.toString() ?? null;

    const [value, setValue$] = useControllableState<string | null>({
      value: bindValue,
      defaultValue: defaultSingleValue,
      onChange$: onValueChange$,
    });
    const [rangeValue, setRangeValue$] = useControllableState<DateRange>({
      value: bindRangeValue,
      defaultValue: { start: defaultRangeStart, end: defaultRangeEnd },
      onChange$: onRangeValueChange$,
    });
    const [open, setOpenState$] = useControllableState<boolean>({
      value: bindOpen,
      defaultValue: defaultOpen ?? false,
      onChange$: onOpenChange$,
    });

    const explicitInitialFocus =
      parseIsoDate(bindFocusedDate?.value)?.toString() ??
      parseIsoDate(defaultFocusedDate)?.toString() ??
      (selectionMode.value === 'range'
        ? (parseIsoDate(bindRangeValue?.value.start)?.toString() ?? defaultRangeStart)
        : (parseIsoDate(bindValue?.value)?.toString() ?? defaultSingleValue));

    const hasExplicitInitialFocus = Boolean(explicitInitialFocus);
    const initialFocusedDate = clampDate(
      explicitInitialFocus ?? DEFAULT_SSR_REFERENCE_DATE,
      propMin,
      propMax,
    );

    const [focusedDate, setFocusedDate$] = useControllableState<string>({
      value: bindFocusedDate,
      defaultValue: initialFocusedDate,
      onChange$: onFocusedDateChange$,
    });

    const initialStartValue =
      selectionMode.value === 'range' ? rangeValue.value.start : value.value;
    const initialEndValue = selectionMode.value === 'range' ? rangeValue.value.end : null;

    const startInputText = useSignal(formatDisplayDate(initialStartValue, locale.value));
    const endInputText = useSignal(formatDisplayDate(initialEndValue, locale.value));
    const inputSyncCounter = useSignal(0);
    const userInteracted = useSignal(false);

    // Sync formatted input strings whenever value, rangeValue, mode, or locale changes
    useTask$(({ track }) => {
      const mode = track(() => selectionMode.value);
      const singleVal = track(() => value.value);
      const rangeStart = track(() => rangeValue.value.start);
      const rangeEnd = track(() => rangeValue.value.end);
      const currentLocale = track(() => locale.value);

      if (mode === 'range') {
        startInputText.value = formatDisplayDate(rangeStart, currentLocale);
        endInputText.value = formatDisplayDate(rangeEnd, currentLocale);
      } else {
        startInputText.value = formatDisplayDate(singleVal, currentLocale);
        endInputText.value = '';
      }
      inputSyncCounter.value += 1;
    });

    // Default focusedDate to client's local "today" only when no explicit focus/value was provided (adr/0036)
    // biome-ignore lint/correctness/noQwikUseVisibleTask: local "today" depends on client clock/timezone (adr/0036)
    useVisibleTask$(
      () => {
        if (!hasExplicitInitialFocus && !userInteracted.value) {
          const target = clampDate(getTodayIso(), min.value, max.value);
          void setFocusedDate$(target);
        }
      },
      { strategy: 'document-ready' },
    );

    const setOpen$ = $(async (next: boolean) => {
      userInteracted.value = true;
      if (next && (disabled.value || readOnly.value)) return;
      if (next) {
        if (selectionMode.value === 'single' && value.value) {
          await setFocusedDate$(clampDate(value.value, min.value, max.value));
        } else if (selectionMode.value === 'range' && rangeValue.value.start) {
          await setFocusedDate$(clampDate(rangeValue.value.start, min.value, max.value));
        }
      }
      if (open.value !== next) {
        await setOpenState$(next);
      }
    });

    const isUnavailable$ = $(async (date: string): Promise<boolean> => {
      if (!isDateInBounds(date, min.value, max.value)) return true;
      if (!isDateUnavailable$) return false;
      return Boolean(await isDateUnavailable$(date));
    });

    const commitInput$ = $(async (index: 0 | 1, rawText: string) => {
      userInteracted.value = true;
      const currentLocale = locale.value;
      const revert = () => {
        if (selectionMode.value === 'range') {
          startInputText.value = formatDisplayDate(rangeValue.value.start, currentLocale);
          endInputText.value = formatDisplayDate(rangeValue.value.end, currentLocale);
        } else {
          startInputText.value = formatDisplayDate(value.value, currentLocale);
        }
        inputSyncCounter.value += 1;
      };

      if (disabled.value || readOnly.value) {
        revert();
        return;
      }

      const trimmed = rawText.trim();
      if (trimmed === '') {
        if (selectionMode.value === 'single') {
          await setValue$(null);
          startInputText.value = '';
        } else if (index === 0) {
          await setRangeValue$({ start: null, end: rangeValue.value.end });
          startInputText.value = '';
        } else {
          await setRangeValue$({ start: rangeValue.value.start, end: null });
          endInputText.value = '';
        }
        inputSyncCounter.value += 1;
        return;
      }

      const parsed = parseDisplayDate(trimmed, currentLocale);
      if (!parsed || (await isUnavailable$(parsed))) {
        revert();
        return;
      }

      if (selectionMode.value === 'single') {
        await setValue$(parsed);
        await setFocusedDate$(parsed);
        startInputText.value = formatDisplayDate(parsed, currentLocale);
        inputSyncCounter.value += 1;
        return;
      }

      let nextStart = index === 0 ? parsed : rangeValue.value.start;
      let nextEnd = index === 1 ? parsed : rangeValue.value.end;
      if (nextStart && nextEnd && nextStart > nextEnd) {
        [nextStart, nextEnd] = [nextEnd, nextStart];
      }
      if (nextStart && nextEnd && isDateUnavailable$) {
        if (
          !isDateInBounds(nextStart, min.value, max.value) ||
          !isDateInBounds(nextEnd, min.value, max.value) ||
          (await hasUnavailableDateInRange(nextStart, nextEnd, (d) => isDateUnavailable$(d)))
        ) {
          revert();
          return;
        }
      }

      await setRangeValue$({ start: nextStart, end: nextEnd });
      await setFocusedDate$(parsed);
      startInputText.value = formatDisplayDate(nextStart, currentLocale);
      endInputText.value = formatDisplayDate(nextEnd, currentLocale);
      inputSyncCounter.value += 1;
    });

    const clear$ = $(async () => {
      userInteracted.value = true;
      if (disabled.value || readOnly.value) return;
      if (selectionMode.value === 'single') {
        await setValue$(null);
      } else {
        await setRangeValue$({ start: null, end: null });
      }
      startInputText.value = '';
      endInputText.value = '';
      inputSyncCounter.value += 1;
    });

    const reset$ = $(async () => {
      if (selectionMode.value === 'single') {
        await setValue$(defaultSingleValue);
        startInputText.value = formatDisplayDate(defaultSingleValue, locale.value);
        const targetFocus = defaultSingleValue ?? explicitInitialFocus;
        if (targetFocus) {
          await setFocusedDate$(clampDate(targetFocus, min.value, max.value));
        }
      } else {
        await setRangeValue$({ start: defaultRangeStart, end: defaultRangeEnd });
        startInputText.value = formatDisplayDate(defaultRangeStart, locale.value);
        endInputText.value = formatDisplayDate(defaultRangeEnd, locale.value);
        const targetFocus = defaultRangeStart ?? explicitInitialFocus;
        if (targetFocus) {
          await setFocusedDate$(clampDate(targetFocus, min.value, max.value));
        }
      }
      inputSyncCounter.value += 1;
    });

    const onSelectionComplete$ = $(async () => {
      if (closeOnSelect.value) {
        await setOpen$(false);
      }
    });

    const base = useId();
    const ids: DatePickerIds = {
      label: field?.ids.label ?? propIds?.label ?? `${base}-label`,
      control: propIds?.control ?? `${base}-control`,
      input: field?.ids.control ?? propIds?.input ?? `${base}-input`,
      trigger: propIds?.trigger ?? `${base}-trigger`,
      content: propIds?.content ?? `${base}-content`,
    };

    useContextProvider(datePickerContextId, {
      ids,
      selectionMode,
      value,
      rangeValue,
      open,
      focusedDate,
      startInputText,
      endInputText,
      inputSyncCounter,
      locale,
      min,
      max,
      disabled,
      readOnly,
      required,
      invalid,
      setOpen$,
      setValue$,
      setRangeValue$,
      commitInput$,
      clear$,
      reset$,
    });

    useContextProvider(datePickerCalendarContextId, {
      selectionMode,
      value,
      setValue$,
      rangeValue,
      setRangeValue$,
      focusedDate,
      setFocusedDate$,
      min,
      max,
      isDateUnavailable$,
      locale,
      weekStartsOn,
      disabled,
      readOnly,
      open,
      clear$,
      reset$,
      onSelectionComplete$,
    });

    return (
      <div
        {...props}
        data-leve-date-picker=""
        data-state={open.value ? 'open' : 'closed'}
        data-selection-mode={selectionMode.value}
        data-disabled={dataAttr(disabled.value)}
        data-readonly={dataAttr(readOnly.value)}
        data-invalid={dataAttr(invalid.value)}
      >
        <Slot />
      </div>
    );
  },
);
