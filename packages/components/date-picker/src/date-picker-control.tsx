import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { datePickerContextId } from './date-picker-context';

export type DatePickerControlProps = PropsOf<'div'>;

/**
 * Groups `DatePicker.Input`, `DatePicker.Trigger`, and `DatePicker.ClearTrigger`,
 * and serves as the Floating UI positioning anchor for `DatePicker.Content`.
 */
export const DatePickerControl = component$<DatePickerControlProps>((props) => {
  const context = useContext(datePickerContextId);

  return (
    <div
      {...props}
      id={props.id ?? context.ids.control}
      data-leve-date-picker-control=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
    >
      <Slot />
    </div>
  );
});
