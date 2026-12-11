import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { datePickerContextId } from './date-picker-context';

export type DatePickerLabelProps = PropsOf<'label'>;

/** Label (`<label>`) associated with the primary `DatePicker.Input` and the calendar dialog. */
export const DatePickerLabel = component$<DatePickerLabelProps>((props) => {
  const context = useContext(datePickerContextId);

  return (
    <label
      {...props}
      id={props.id ?? context.ids.label}
      for={props.for ?? context.ids.input}
      data-leve-date-picker-label=""
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
    >
      <Slot />
    </label>
  );
});
