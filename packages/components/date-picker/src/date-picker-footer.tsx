import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { datePickerContextId } from './date-picker-context';

export type DatePickerFooterProps = PropsOf<'div'>;

/**
 * Custom footer container inside `DatePicker.Content` rendered below the calendar.
 * Accepts arbitrary text, status readouts, and action buttons such as `DatePicker.Close`
 * or custom controls using `useDatePicker()`.
 */
export const DatePickerFooter = component$<DatePickerFooterProps>((props) => {
  const context = useContext(datePickerContextId);

  return (
    <div
      {...props}
      data-leve-date-picker-footer=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
    >
      <Slot />
    </div>
  );
});
