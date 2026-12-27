import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type QRL,
  type ReadonlySignal,
  type Signal,
  Slot,
  useComputed$,
  useConstant,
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
  useControllableState,
  useDatePickerCalendarContext,
  type Weekday,
} from '@leve-ui/utils/qwik';
import {
  type CalendarCommittedRange,
  type CalendarIds,
  type CalendarRangeBounds,
  type CalendarStep,
  calendarContextId,
} from './calendar-context';
import {
  addMonths,
  canNavigateNext,
  canNavigatePrev,
  clampDate,
  getCalendarWeeks,
  getMonthKey,
  getTodayIso,
  hasUnavailableDateInRange,
  isDateInBounds,
  parseIsoDate,
  shiftDate,
} from './calendar-math';

const DEFAULT_SSR_REFERENCE_DATE = '2026-01-01';

const CalendarTodaySync = component$<{
  todaySignal: Signal<string | null>;
  min: ReadonlySignal<string | undefined>;
  max: ReadonlySignal<string | undefined>;
  hasExplicitInitialFocus: boolean;
  userInteracted: Signal<boolean>;
  visibleMonth: Signal<string>;
  onFocusToday$: QRL<(target: string) => Promise<void>>;
}>(
  ({
    todaySignal,
    min,
    max,
    hasExplicitInitialFocus,
    userInteracted,
    visibleMonth,
    onFocusToday$,
  }) => {
    // Compute "today" on the client only so SSR output stays deterministic (adr/0036)
    // biome-ignore lint/correctness/noQwikUseVisibleTask: local "today" depends on the client clock/timezone (adr/0036)
    useVisibleTask$(
      () => {
        const clientToday = getTodayIso();
        todaySignal.value = clientToday;
        if (!hasExplicitInitialFocus && !userInteracted.value) {
          const target = clampDate(clientToday, min.value, max.value);
          void onFocusToday$(target);
          visibleMonth.value = getMonthKey(target);
        }
      },
      { strategy: 'document-ready' },
    );
    return null;
  },
);

export type CalendarRootProps = PropsOf<'div'> & {
  /** Overrides the generated IDs of the calendar heading and grid parts. */
  ids?: Partial<CalendarIds>;
  /**
   * Whether the calendar selects a single date or a start/end range.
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
  /** Initial focused ISO date string (`"YYYY-MM-DD"`) (uncontrolled). */
  defaultFocusedDate?: string;
  /** Controlled focused ISO date string (`"YYYY-MM-DD"`) signal. */
  'bind:focusedDate'?: Signal<string>;
  /** Called when the focused date changes. */
  onFocusedDateChange$?: QRL<(date: string) => void>;
  /** Minimum selectable ISO date string (`"YYYY-MM-DD"`), inclusive. */
  min?: string;
  /** Maximum selectable ISO date string (`"YYYY-MM-DD"`), inclusive. */
  max?: string;
  /** Returns `true` when the given ISO date string cannot be selected (still keyboard-focusable). */
  isDateUnavailable$?: QRL<(date: string) => boolean | Promise<boolean>>;
  /**
   * BCP 47 locale tag used for headings, weekday order, and accessible date labels.
   * @default 'en-US'
   */
  locale?: string;
  /** Override the first day of the week (`0` = Sunday through `6` = Saturday). */
  weekStartsOn?: Weekday;
  /**
   * Always render 6 weeks (42 cells) per month grid so the calendar height does not shift.
   * @default false
   */
  fixedWeeks?: boolean;
  /**
   * Number of consecutive months displayed side by side.
   * @default 1
   */
  numberOfMonths?: number;
  /**
   * Whether the entire calendar is disabled.
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the calendar is read-only (navigable, but dates cannot be selected).
   * @default false
   */
  readOnly?: boolean;
};

/**
 * Root container for the WAI-ARIA compliant Calendar grid (`adr/0036`).
 *
 * Manages selection (single or range), keyboard focus, visible month(s), bounds, and
 * unavailable dates. When rendered inside `DatePicker.Content`, automatically connects to
 * the enclosing `DatePicker.Root` via the `@leve-ui/utils` calendar bridge context.
 */
export const CalendarRoot = component$<CalendarRootProps>((allProps) => {
  const {
    ids: propIds,
    selectionMode: _selectionMode,
    defaultValue,
    'bind:value': bindValue,
    onValueChange$,
    defaultRangeValue,
    'bind:rangeValue': bindRangeValue,
    onRangeValueChange$,
    defaultFocusedDate,
    'bind:focusedDate': bindFocusedDate,
    onFocusedDateChange$,
    min: _min,
    max: _max,
    isDateUnavailable$: propIsDateUnavailable$,
    locale: _locale,
    weekStartsOn: _weekStartsOn,
    fixedWeeks: _fixedWeeks,
    numberOfMonths: _numberOfMonths,
    disabled: _disabled,
    readOnly: _readOnly,
    ...props
  } = allProps;
  const bridge = useDatePickerCalendarContext();
  const initialBridgeOpen = useConstant(() => Boolean(bridge?.open?.value));

  const selectionMode = useComputed$<DateSelectionMode>(
    () => bridge?.selectionMode.value ?? allProps.selectionMode ?? 'single',
  );
  const min = useComputed$<string | undefined>(() => bridge?.min.value ?? allProps.min);
  const max = useComputed$<string | undefined>(() => bridge?.max.value ?? allProps.max);
  const parsedMin = useComputed$<string | null>(
    () => parseIsoDate(bridge?.min.value ?? allProps.min)?.toString() ?? null,
  );
  const parsedMax = useComputed$<string | null>(
    () => parseIsoDate(bridge?.max.value ?? allProps.max)?.toString() ?? null,
  );
  const locale = useComputed$<string>(() => bridge?.locale.value ?? allProps.locale ?? 'en-US');
  const weekStartsOn = useComputed$<Weekday | undefined>(
    () => bridge?.weekStartsOn.value ?? allProps.weekStartsOn,
  );
  const fixedWeeks = useComputed$(() => Boolean(allProps.fixedWeeks));
  const numberOfMonths = useComputed$(() => Math.max(1, allProps.numberOfMonths ?? 1));
  const disabled = useComputed$(
    () => Boolean(allProps.disabled) || Boolean(bridge?.disabled.value),
  );
  const readOnly = useComputed$(
    () => Boolean(allProps.readOnly) || Boolean(bridge?.readOnly.value),
  );

  const validDefaultValue = parseIsoDate(defaultValue)?.toString() ?? null;
  const validDefaultRangeStart = parseIsoDate(defaultRangeValue?.start)?.toString() ?? null;
  const validDefaultRangeEnd = parseIsoDate(defaultRangeValue?.end)?.toString() ?? null;
  const validDefaultRange: DateRange = {
    start: validDefaultRangeStart,
    end: validDefaultRangeEnd,
  };

  const [ownValue, setOwnValue$] = useControllableState<string | null>({
    value: bindValue,
    defaultValue: validDefaultValue,
    onChange$: onValueChange$,
  });
  const [ownRangeValue, setOwnRangeValue$] = useControllableState<DateRange>({
    value: bindRangeValue,
    defaultValue: validDefaultRange,
    onChange$: onRangeValueChange$,
  });

  const value = bridge ? bridge.value : ownValue;
  const rangeValue = bridge ? bridge.rangeValue : ownRangeValue;

  const explicitInitialFocus =
    parseIsoDate(bindFocusedDate?.value)?.toString() ??
    parseIsoDate(defaultFocusedDate)?.toString() ??
    (selectionMode.value === 'range'
      ? (parseIsoDate(bindRangeValue?.value.start)?.toString() ?? validDefaultRange.start)
      : (parseIsoDate(bindValue?.value)?.toString() ?? validDefaultValue));

  const hasExplicitInitialFocus = Boolean(bridge || explicitInitialFocus);
  const initialFocusedDate = clampDate(
    explicitInitialFocus ?? DEFAULT_SSR_REFERENCE_DATE,
    allProps.min,
    allProps.max,
  );

  const [ownFocusedDate, setOwnFocusedDate$] = useControllableState<string>({
    value: bindFocusedDate,
    defaultValue: initialFocusedDate,
    onChange$: onFocusedDateChange$,
  });

  const focusedDate = bridge ? bridge.focusedDate : ownFocusedDate;

  const visibleMonth = useSignal<string>(getMonthKey(focusedDate.value));
  const todaySignal = useSignal<string | null>(null);
  const hoveredDate = useSignal<string | null>(null);
  const unavailableDates = useSignal<Set<string>>(new Set());
  const unavailableInitialized = useSignal(false);
  const focusRequestCounter = useSignal(0);
  const userInteracted = useSignal(false);

  const committedRange = useComputed$<CalendarCommittedRange>(() => {
    if (selectionMode.value !== 'range') {
      return { start: null, end: null };
    }
    const range = rangeValue.value;
    if (range.start !== null && range.end !== null) {
      return range.start <= range.end
        ? { start: range.start, end: range.end }
        : { start: range.end, end: range.start };
    }
    return { start: range.start, end: null };
  });

  const rangeBounds = useComputed$<CalendarRangeBounds>(() => {
    if (selectionMode.value !== 'range') {
      return { start: null, end: null, isPreview: false };
    }
    const range = rangeValue.value;
    if (range.start !== null && range.end !== null) {
      return range.start <= range.end
        ? { start: range.start, end: range.end, isPreview: false }
        : { start: range.end, end: range.start, isPreview: false };
    }
    if (range.start !== null) {
      const hovered = hoveredDate.value;
      if (hovered) {
        return range.start <= hovered
          ? { start: range.start, end: hovered, isPreview: true }
          : { start: hovered, end: range.start, isPreview: true };
      }
      return { start: range.start, end: null, isPreview: false };
    }
    return { start: null, end: null, isPreview: false };
  });

  // Keep visibleMonth synchronized whenever focusedDate moves outside the displayed months
  useTask$(({ track }) => {
    const focused = track(() => focusedDate.value);
    const months = track(() => numberOfMonths.value);
    const focusedMonth = getMonthKey(focused);
    const startMonth = visibleMonth.value;
    const endMonth = addMonths(startMonth, months - 1);
    if (focusedMonth < startMonth) {
      visibleMonth.value = focusedMonth;
    } else if (focusedMonth > endMonth) {
      visibleMonth.value = addMonths(focusedMonth, -(months - 1));
    }
  });

  // Evaluate async/sync isDateUnavailable$ for all rendered days across visible months
  useTask$(({ track, cleanup }) => {
    let cancelled = false;
    cleanup(() => {
      cancelled = true;
    });
    const startMonth = track(() => visibleMonth.value);
    const months = track(() => numberOfMonths.value);
    const currentLocale = track(() => locale.value);
    const currentWeekStartsOn = track(() => weekStartsOn.value);
    const currentFixedWeeks = track(() => fixedWeeks.value);
    const check$ = bridge?.isDateUnavailable$ ?? propIsDateUnavailable$;
    if (!check$) {
      unavailableInitialized.value = true;
      if (unavailableDates.value.size > 0) {
        unavailableDates.value = new Set();
      }
      return;
    }

    const uniqueDates = new Set<string>();
    for (let offset = 0; offset < months; offset++) {
      const monthKey = addMonths(startMonth, offset);
      const weeks = getCalendarWeeks(monthKey, {
        locale: currentLocale,
        weekStartsOn: currentWeekStartsOn,
        fixedWeeks: currentFixedWeeks,
      });
      for (const week of weeks) {
        for (const day of week) {
          uniqueDates.add(day.date);
        }
      }
    }

    const candidates = Array.from(uniqueDates);
    const pending = Promise.all(candidates.map((date) => check$(date))).then((results) => {
      if (cancelled) return;
      const next = new Set<string>();
      for (let index = 0; index < candidates.length; index++) {
        if (results[index]) {
          next.add(candidates[index]);
        }
      }
      unavailableDates.value = next;
    });

    // Await during SSR and initial render so initial unavailable dates are ready immediately,
    // but keep subsequent client month navigations non-blocking so rapid navigation cancels
    // stale in-flight fetches via cleanup().
    const shouldAwait = getPlatform().isServer || !unavailableInitialized.value;
    unavailableInitialized.value = true;
    if (shouldAwait) {
      return pending;
    }
  });

  // Skip eager document-ready when bridged inside a closed DatePicker; compute "today" once opened.
  useTask$(({ track }) => {
    const bridgeOpen = track(() => bridge?.open?.value);
    if (getPlatform().isServer || !bridge || !bridgeOpen || todaySignal.value !== null) return;
    todaySignal.value = getTodayIso();
  });

  const setValue$ = $(async (next: string | null) => {
    if (bridge) {
      await bridge.setValue$(next);
    } else {
      await setOwnValue$(next);
    }
  });

  const setRangeValue$ = $(async (next: DateRange) => {
    if (bridge) {
      await bridge.setRangeValue$(next);
    } else {
      await setOwnRangeValue$(next);
    }
  });

  const setFocusedDate$ = $(async (next: string) => {
    if (bridge) {
      await bridge.setFocusedDate$(next);
    } else {
      await setOwnFocusedDate$(next);
    }
  });

  const focusDate$ = $(async (date: string, moveDomFocus = false) => {
    userInteracted.value = true;
    const clamped = clampDate(date, min.value, max.value);
    await setFocusedDate$(clamped);
    const targetMonth = getMonthKey(clamped);
    const startMonth = visibleMonth.value;
    const endMonth = addMonths(startMonth, numberOfMonths.value - 1);
    if (targetMonth < startMonth) {
      visibleMonth.value = targetMonth;
    } else if (targetMonth > endMonth) {
      visibleMonth.value = addMonths(targetMonth, -(numberOfMonths.value - 1));
    }
    if (moveDomFocus) {
      focusRequestCounter.value += 1;
    }
  });

  const isUnavailableDate$ = $(async (date: string): Promise<boolean> => {
    if (!isDateInBounds(date, min.value, max.value)) return true;
    const check$ = bridge?.isDateUnavailable$ ?? propIsDateUnavailable$;
    if (!check$) return false;
    return Boolean(await check$(date));
  });

  const selectDate$ = $(async (date: string) => {
    userInteracted.value = true;
    if (disabled.value || readOnly.value) return;
    if (await isUnavailableDate$(date)) return;

    await setFocusedDate$(date);

    if (selectionMode.value === 'single') {
      await setValue$(date);
      await bridge?.onSelectionComplete$();
      return;
    }

    const current = rangeValue.value;
    // Start a new range when empty or when a complete range is already selected
    if (current.start === null || current.end !== null) {
      await setRangeValue$({ start: date, end: null });
      return;
    }

    // Complete the range in chronological order
    const [start, end] = current.start <= date ? [current.start, date] : [date, current.start];
    if (
      !isDateInBounds(start, min.value, max.value) ||
      !isDateInBounds(end, min.value, max.value)
    ) {
      await setRangeValue$({ start: date, end: null });
      return;
    }
    const check$ = bridge?.isDateUnavailable$ ?? propIsDateUnavailable$;
    if (check$ && (await hasUnavailableDateInRange(start, end, (item) => check$(item)))) {
      // Cannot span an unavailable gap: restart the range from the activated date
      await setRangeValue$({ start: date, end: null });
      return;
    }

    hoveredDate.value = null;
    await setRangeValue$({ start, end });
    await bridge?.onSelectionComplete$();
  });

  const navigate$ = $(async (direction: -1 | 1, step: CalendarStep) => {
    userInteracted.value = true;
    if (disabled.value) return;
    if (direction === -1 && !canNavigatePrev(visibleMonth.value, step, min.value)) return;
    if (
      direction === 1 &&
      !canNavigateNext(visibleMonth.value, step, max.value, numberOfMonths.value)
    ) {
      return;
    }
    const deltaMonths = step === 'year' ? direction * 12 : direction;
    const nextMonth = addMonths(visibleMonth.value, deltaMonths);

    const shiftedFocus = shiftDate(
      focusedDate.value,
      step === 'year' ? { years: direction } : { months: direction },
    );
    const clampedFocus = clampDate(shiftedFocus, min.value, max.value);
    visibleMonth.value = nextMonth;
    await setFocusedDate$(clampedFocus);
  });

  const cancelRangeSelection$ = $(async () => {
    if (selectionMode.value !== 'range') return;
    const current = rangeValue.value;
    if (current.start !== null && current.end === null) {
      hoveredDate.value = null;
      await setRangeValue$({ start: null, end: null });
    }
  });

  const clear$ = $(async () => {
    userInteracted.value = true;
    if (disabled.value || readOnly.value) return;
    hoveredDate.value = null;
    if (bridge) {
      await bridge.clear$();
      return;
    }
    if (selectionMode.value === 'single') {
      await setOwnValue$(null);
    } else {
      await setOwnRangeValue$({ start: null, end: null });
    }
  });

  const reset$ = $(async () => {
    userInteracted.value = true;
    if (disabled.value || readOnly.value) return;
    hoveredDate.value = null;
    if (bridge) {
      await bridge.reset$();
      return;
    }
    if (selectionMode.value === 'single') {
      await setOwnValue$(validDefaultValue);
      const nextFocus = clampDate(
        validDefaultValue ??
          explicitInitialFocus ??
          todaySignal.value ??
          DEFAULT_SSR_REFERENCE_DATE,
        min.value,
        max.value,
      );
      await setOwnFocusedDate$(nextFocus);
      visibleMonth.value = getMonthKey(nextFocus);
    } else {
      await setOwnRangeValue$({ start: validDefaultRangeStart, end: validDefaultRangeEnd });
      const nextFocus = clampDate(
        validDefaultRangeStart ??
          explicitInitialFocus ??
          todaySignal.value ??
          DEFAULT_SSR_REFERENCE_DATE,
        min.value,
        max.value,
      );
      await setOwnFocusedDate$(nextFocus);
      visibleMonth.value = getMonthKey(nextFocus);
    }
  });

  const base = useId();
  const ids: CalendarIds = {
    heading: propIds?.heading ?? `${base}-heading`,
    grid: propIds?.grid ?? `${base}-grid`,
  };

  useContextProvider(calendarContextId, {
    ids,
    selectionMode,
    value,
    rangeValue,
    focusedDate,
    visibleMonth,
    today: todaySignal,
    hoveredDate,
    unavailableDates,
    min,
    max,
    parsedMin,
    parsedMax,
    rangeBounds,
    committedRange,
    locale,
    weekStartsOn,
    fixedWeeks,
    numberOfMonths,
    disabled,
    readOnly,
    focusRequestCounter,
    selectDate$,
    setValue$,
    setRangeValue$,
    clear$,
    reset$,
    focusDate$,
    navigate$,
    cancelRangeSelection$,
  });

  return (
    <div
      {...props}
      data-leve-calendar=""
      data-selection-mode={selectionMode.value}
      data-disabled={dataAttr(disabled.value)}
      data-readonly={dataAttr(readOnly.value)}
    >
      <Slot />
      {(!bridge || bridge.open === undefined || initialBridgeOpen) && (
        <CalendarTodaySync
          todaySignal={todaySignal}
          min={min}
          max={max}
          hasExplicitInitialFocus={hasExplicitInitialFocus}
          userInteracted={userInteracted}
          visibleMonth={visibleMonth}
          onFocusToday$={setOwnFocusedDate$}
        />
      )}
    </div>
  );
});
