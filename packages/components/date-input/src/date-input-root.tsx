import {
  $,
  component$,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  sync$,
  useComputed$,
  useContextProvider,
  useId,
  useSignal,
  useStore,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { useControllableState, useFieldContext, useFieldControl } from '@leve-ui/utils/qwik';
import { type DateInputIds, type DateInputState, dateInputContextId } from './date-input-context';
import {
  type DateInputSegmentsState,
  type DateInputSegmentType,
  getDaysInMonth,
  isDateOutOfRange,
  parseIsoToSegments,
  toIsoDate,
  validateIsoDateProp,
} from './date-utils';

export type DateInputRootProps = PropsOf<'div'> & {
  /** Overrides the element IDs of the parts. Inside a Field, the Field's IDs are used instead. */
  ids?: Partial<DateInputIds>;
  /**
   * The initial ISO 8601 date string (`"YYYY-MM-DD"`) or `null` (uncontrolled).
   * @default null
   */
  defaultValue?: string | null;
  /** A signal with the ISO 8601 date string (`"YYYY-MM-DD"`) or `null` (controlled). */
  'bind:value'?: Signal<string | null>;
  /** Called when the complete ISO 8601 date value changes (or becomes `null` when a segment is cleared). */
  onValueChange$?: QRL<(value: string | null) => void>;
  /** Minimum allowed ISO 8601 date string (`"YYYY-MM-DD"`). Dates before this mark the input as invalid. */
  min?: string;
  /** Maximum allowed ISO 8601 date string (`"YYYY-MM-DD"`). Dates after this mark the input as invalid. */
  max?: string;
  /**
   * BCP 47 locale tag used for segment labels, month value text, and paste parsing.
   * @default 'en-US'
   */
  locale?: string;
  /** ISO 8601 date string (`"YYYY-MM-DD"`) used to initialize an empty segment on ArrowUp or ArrowDown. */
  placeholderDate?: string;
  /**
   * Disables all date segments. Inside a Field or Fieldset, the inherited `disabled` also applies.
   * @default false
   */
  disabled?: boolean;
  /**
   * Marks all date segments as read-only. Inside a Field, the Field's `readOnly` also applies.
   * @default false
   */
  readOnly?: boolean;
  /**
   * Marks the date input as required. Inside a Field, the Field's `required` also applies.
   * @default false
   */
  required?: boolean;
  /**
   * Marks the date input as invalid. Inside a Field, the Field's `invalid` also applies.
   * @default false
   */
  invalid?: boolean;
};

const syncMouseDown$ = sync$((event: MouseEvent, target: HTMLElement) => {
  if (event.button !== 0 || target.hasAttribute('data-disabled')) return;
  const rawTarget = event.target as Node | null;
  if (!rawTarget) return;
  const eventTarget = rawTarget.nodeType === 1 ? (rawTarget as Element) : rawTarget.parentElement;
  if (!eventTarget) return;
  if (
    eventTarget.closest(
      '[data-leve-date-input-segment], [data-leve-date-input-label], button, a, input, select, textarea, label, [tabindex]:not([tabindex="-1"])',
    )
  ) {
    return;
  }

  const segments = Array.from(
    target.querySelectorAll<HTMLElement>('[data-leve-date-input-segment]'),
  ).filter(
    (el) => el.closest('[data-leve-date-input]') === target && !el.hasAttribute('data-disabled'),
  );
  if (segments.length === 0) return;

  let nearest = segments[0];
  let minDistance = Number.POSITIVE_INFINITY;
  for (const segment of segments) {
    if (typeof segment.getBoundingClientRect !== 'function') continue;
    const rect = segment.getBoundingClientRect();
    const distance =
      event.clientX < rect.left
        ? rect.left - event.clientX
        : event.clientX > rect.right
          ? event.clientX - rect.right
          : 0;
    if (distance < minDistance) {
      minDistance = distance;
      nearest = segment;
    }
  }

  event.preventDefault();
  nearest.focus();
});

/**
 * Root container for the DateInput component.
 *
 * Renders `<div role="group">` containing locale-ordered `role="spinbutton"` segments
 * following the WAI-ARIA Spinbutton pattern. Stores dates publicly as ISO 8601 strings
 * (`"YYYY-MM-DD"`) or `null` and computes calendar bounds via `@internationalized/date` (adr/0036).
 */
export const DateInputRoot = component$<DateInputRootProps>((props) => {
  const {
    ids: propIds,
    defaultValue = null,
    'bind:value': bindValue,
    onValueChange$,
    min: _min,
    max: _max,
    locale: _locale,
    placeholderDate: _placeholderDate,
    disabled: _disabled,
    readOnly: _readOnly,
    required: _required,
    invalid: _invalid,
    ...restProps
  } = props;

  const internalRef = useSignal<HTMLElement>();
  const rootRef = (props.ref as Signal<HTMLElement | undefined> | undefined) ?? internalRef;

  const validatedDefault = validateIsoDateProp(defaultValue, 'defaultValue');
  const initialIso = useSignal<string | null>(validatedDefault);
  const isControlled = bindValue !== undefined;

  const [rawValue, setControllableValue$, resetControllable$] = useControllableState<string | null>(
    {
      value: bindValue,
      defaultValue: validatedDefault,
      onChange$: onValueChange$,
    },
  );

  const normalizedValue = useComputed$(() =>
    validateIsoDateProp(rawValue.value, isControlled ? 'bind:value' : 'defaultValue'),
  );

  const initialSegments = parseIsoToSegments(normalizedValue.value);
  const segments = useStore<DateInputSegmentsState>({
    year: initialSegments.year,
    month: initialSegments.month,
    day: initialSegments.day,
  });

  // Track the last value committed by this component so external updates to `bind:value`
  // sync into `segments` without wiping partially entered segments while value stays `null`.
  const lastCommitted = useSignal<string | null>(normalizedValue.value);

  useTask$(({ track }) => {
    const nextIso = track(() => normalizedValue.value);
    if (nextIso === lastCommitted.value) return;
    lastCommitted.value = nextIso;
    const parsed = parseIsoToSegments(nextIso);
    segments.year = parsed.year;
    segments.month = parsed.month;
    segments.day = parsed.day;
  });

  const field = useFieldContext();
  const control = useFieldControl(props);
  const base = useId();
  const ids: DateInputIds = field
    ? { label: field.ids.label, root: field.ids.control }
    : {
        label: propIds?.label ?? `${base}-label`,
        root: props.id ?? propIds?.root ?? `${base}-root`,
      };

  const localeSignal = useComputed$(() => props.locale ?? 'en-US');
  const minSignal = useComputed$(() => validateIsoDateProp(props.min, 'min') ?? undefined);
  const maxSignal = useComputed$(() => validateIsoDateProp(props.max, 'max') ?? undefined);
  const placeholderDateSignal = useComputed$(
    () => validateIsoDateProp(props.placeholderDate, 'placeholderDate') ?? undefined,
  );

  const currentIso = useComputed$(() => toIsoDate(segments.year, segments.month, segments.day));

  const stateSignal = useComputed$<DateInputState>(() => {
    if (currentIso.value !== null) return 'filled';
    if (segments.year !== null || segments.month !== null || segments.day !== null) {
      return 'partial';
    }
    return 'empty';
  });

  const isOutOfRange = useComputed$(() =>
    isDateOutOfRange(currentIso.value, minSignal.value, maxSignal.value),
  );

  const disabledSignal = useComputed$(() => control.value.disabled);
  const readOnlySignal = useComputed$(() => control.value.readOnly);
  const requiredSignal = useComputed$(() => control.value.required);
  const invalidSignal = useComputed$(() => control.value.invalid || isOutOfRange.value);

  const setSegment$ = $(async (type: DateInputSegmentType, nextVal: number | null) => {
    if (disabledSignal.value || readOnlySignal.value) return;
    segments[type] = nextVal;

    if ((type === 'year' || type === 'month') && segments.day !== null) {
      const maxDays = getDaysInMonth(segments.year, segments.month);
      if (segments.day > maxDays) {
        segments.day = maxDays;
      }
    }

    const nextIso = toIsoDate(segments.year, segments.month, segments.day);
    lastCommitted.value = nextIso;
    await setControllableValue$(nextIso);
  });

  const setSegments$ = $(async (next: DateInputSegmentsState) => {
    if (disabledSignal.value || readOnlySignal.value) return;
    segments.year = next.year;
    segments.month = next.month;
    segments.day = next.day;

    if (segments.day !== null) {
      const maxDays = getDaysInMonth(segments.year, segments.month);
      if (segments.day > maxDays) {
        segments.day = maxDays;
      }
    }

    const nextIso = toIsoDate(segments.year, segments.month, segments.day);
    lastCommitted.value = nextIso;
    await setControllableValue$(nextIso);
  });

  const reset$ = $(async () => {
    if (isControlled) return;
    const target = initialIso.value;
    const parsed = parseIsoToSegments(target);
    segments.year = parsed.year;
    segments.month = parsed.month;
    segments.day = parsed.day;
    lastCommitted.value = target;
    await resetControllable$();
  });

  useContextProvider(dateInputContextId, {
    ids,
    rootRef,
    value: normalizedValue,
    segments,
    state: stateSignal,
    locale: localeSignal,
    min: minSignal,
    max: maxSignal,
    placeholderDate: placeholderDateSignal,
    disabled: disabledSignal,
    readOnly: readOnlySignal,
    required: requiredSignal,
    invalid: invalidSignal,
    setSegment$,
    setSegments$,
    reset$,
  });

  const ariaLabelledby = props['aria-labelledby'] ?? (props['aria-label'] ? undefined : ids.label);

  return (
    // biome-ignore lint/a11y/useSemanticElements: DateInput.Root uses <div role="group"> per specification rather than <fieldset>
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: DateInput.Root exposes aria-readonly on the group container alongside descendant spinbutton segments
    <div
      {...restProps}
      ref={rootRef}
      id={ids.root}
      role="group"
      aria-labelledby={ariaLabelledby}
      aria-describedby={control.value.describedBy}
      aria-disabled={disabledSignal.value ? 'true' : undefined}
      aria-readonly={readOnlySignal.value ? 'true' : undefined}
      aria-invalid={invalidSignal.value ? 'true' : undefined}
      onMouseDown$={[syncMouseDown$, restProps.onMouseDown$]}
      data-leve-date-input=""
      data-state={stateSignal.value}
      data-disabled={dataAttr(disabledSignal.value)}
      data-readonly={dataAttr(readOnlySignal.value)}
      data-invalid={dataAttr(invalidSignal.value)}
    >
      <Slot />
    </div>
  );
});
