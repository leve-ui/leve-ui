import { $, component$, type PropsOf, type Signal, useContext, useSignal } from '@builder.io/qwik';
import { useFormReset } from '@leve-ui/utils/qwik';
import { datePickerContextId } from './date-picker-context';

export type DatePickerHiddenInputProps = PropsOf<'input'> & {
  /** The `id` of the `<form>` element to associate this hidden input with. */
  form?: string;
  /**
   * In range mode, submit only the start date (`0`) or end date (`1`).
   * When omitted in range mode, submits `"YYYY-MM-DD/YYYY-MM-DD"` (or the start date if incomplete).
   */
  index?: 0 | 1;
};

/**
 * Visually hidden native `<input>` for submitting ISO 8601 date values in a `<form>` (`adr/0026`, `adr/0036`).
 *
 * Submits `"YYYY-MM-DD"` in single mode, or `"start/end"` (or individual `start`/`end` with `index`)
 * in range mode, and restores initial values when the owning form resets.
 */
export const DatePickerHiddenInput = component$<DatePickerHiddenInputProps>(
  ({ index, ...props }) => {
    const context = useContext(datePickerContextId);
    const internalRef = useSignal<HTMLInputElement>();
    const inputRef = (props.ref as Signal<HTMLInputElement | undefined> | undefined) ?? internalRef;

    const formattedValue =
      context.selectionMode.value === 'single'
        ? (context.value.value ?? '')
        : index === 0
          ? (context.rangeValue.value.start ?? '')
          : index === 1
            ? (context.rangeValue.value.end ?? '')
            : context.rangeValue.value.start && context.rangeValue.value.end
              ? `${context.rangeValue.value.start}/${context.rangeValue.value.end}`
              : (context.rangeValue.value.start ?? '');

    const onDocumentReset$ = useFormReset(
      inputRef,
      $(async () => {
        await context.reset$();
        if (inputRef.value) {
          if (context.selectionMode.value === 'single') {
            inputRef.value.value = context.value.value ?? '';
          } else {
            const { start, end } = context.rangeValue.value;
            inputRef.value.value =
              index === 0
                ? (start ?? '')
                : index === 1
                  ? (end ?? '')
                  : start && end
                    ? `${start}/${end}`
                    : (start ?? '');
          }
        }
      }),
    );

    return (
      <input
        {...props}
        ref={inputRef}
        type="text"
        value={formattedValue}
        required={context.required.value}
        disabled={context.disabled.value}
        aria-hidden="true"
        tabIndex={-1}
        // functional inline style per adr/0026, keeps native required validation working, unlike hidden
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', margin: 0, width: 0 }}
        data-leve-date-picker-hidden-input=""
        document:onReset$={[onDocumentReset$, props['document:onReset$']]}
      />
    );
  },
);
