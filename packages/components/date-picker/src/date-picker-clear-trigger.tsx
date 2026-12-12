import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { datePickerContextId } from './date-picker-context';

export type DatePickerClearTriggerProps = PropsOf<'button'>;

/**
 * Button that clears the selected date (or range) and input text.
 * Hidden automatically when no date is selected.
 */
export const DatePickerClearTrigger = component$<DatePickerClearTriggerProps>(
  ({ onClick$, ...props }) => {
    const context = useContext(datePickerContextId);
    const hasValue =
      context.selectionMode.value === 'range'
        ? context.rangeValue.value.start !== null || context.rangeValue.value.end !== null
        : context.value.value !== null;
    const isDisabled = context.disabled.value || context.readOnly.value || Boolean(props.disabled);

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      await context.clear$();
    });

    return (
      <button
        {...props}
        type="button"
        hidden={!hasValue}
        disabled={isDisabled}
        onClick$={[handleClick$, onClick$]}
        data-leve-date-picker-clear-trigger=""
        data-state={hasValue ? 'filled' : 'empty'}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </button>
    );
  },
);
