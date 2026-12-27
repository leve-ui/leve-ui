import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  sync$,
  useContext,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { useFieldControl } from '@leve-ui/utils/qwik';
import { datePickerContextId } from './date-picker-context';

export type DatePickerInputProps = Omit<PropsOf<'input'>, 'value' | 'type'> & {
  /**
   * Input index for range selection (`0` = start or single date, `1` = end date).
   * @default 0
   */
  index?: 0 | 1;
};

/**
 * Editable text input (`<input type="text">`) that displays the locale-formatted date and
 * parses typed dates (locale format or ISO `"YYYY-MM-DD"`) on `blur` or `Enter`.
 *
 * Pressing `ArrowDown` or `Alt+ArrowDown` opens the calendar dialog; `Escape` closes it.
 */
export const DatePickerInput = component$<DatePickerInputProps>(
  ({ index, onBlur$, onKeyDown$, ...props }) => {
    const context = useContext(datePickerContextId);
    const ref = useSignal<HTMLInputElement>();
    const resolvedIndex = index ?? 0;

    const control = useFieldControl(props);
    const isDisabled = context.disabled.value || control.value.disabled;
    const isReadOnly = context.readOnly.value || control.value.readOnly;
    const isRequired = context.required.value || control.value.required;
    const isInvalid =
      context.invalid.value || control.value.invalid || props['aria-invalid'] === 'true';

    const textSignal = resolvedIndex === 0 ? context.startInputText : context.endInputText;

    // Sync the DOM input value on programmatic updates, clears, resets, and invalid-input reverts
    useTask$(({ track, cleanup }) => {
      const text = track(() => textSignal.value);
      track(() => context.inputSyncCounter.value);
      if (getPlatform().isServer) return;
      let cancelled = false;
      let raf: number | undefined;
      function syncValue() {
        if (cancelled) return;
        const element = ref.value;
        if (element && element.value !== text) {
          element.value = text;
        }
      }
      if (ref.value) {
        syncValue();
      } else if (typeof requestAnimationFrame === 'function') {
        raf = requestAnimationFrame(syncValue);
      } else {
        queueMicrotask(syncValue);
      }
      cleanup(() => {
        cancelled = true;
        if (raf !== undefined && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(raf);
        }
      });
    });

    const preventDefault$ = sync$((event: KeyboardEvent) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault();
      }
    });

    const handleKeyDown$ = $(async (event: KeyboardEvent, element: HTMLInputElement) => {
      if (event.isComposing) return;
      if (event.key === 'Enter') {
        await context.commitInput$(index ?? 0, element.value);
        return;
      }
      if (event.key === 'ArrowDown') {
        await context.setOpen$(true);
        return;
      }
      if (event.key === 'Escape' && context.open.value) {
        await context.setOpen$(false);
      }
    });

    const handleBlur$ = $(async (_event: FocusEvent, element: HTMLInputElement) => {
      await context.commitInput$(index ?? 0, element.value);
    });

    const resolvedId =
      resolvedIndex === 0
        ? control.value.labelId
          ? control.value.id
          : (props.id ?? context.ids.input)
        : (props.id ?? `${context.ids.input}-end`);
    const textValue = textSignal.value;
    const isFilled = textValue !== '';

    return (
      <input
        {...props}
        ref={ref}
        type="text"
        id={resolvedId}
        value={textValue}
        autoComplete="off"
        disabled={isDisabled}
        readOnly={isReadOnly}
        required={isRequired}
        aria-describedby={control.value.describedBy}
        aria-invalid={isInvalid ? 'true' : undefined}
        onBlur$={[handleBlur$, onBlur$]}
        onKeyDown$={[preventDefault$, handleKeyDown$, onKeyDown$]}
        data-leve-date-picker-input=""
        data-index={String(resolvedIndex)}
        data-state={isFilled ? 'filled' : 'empty'}
        data-disabled={dataAttr(isDisabled)}
        data-readonly={dataAttr(isReadOnly)}
        data-invalid={dataAttr(isInvalid)}
      />
    );
  },
);
