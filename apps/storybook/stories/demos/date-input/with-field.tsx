import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import { Field } from '@leve-ui/field';
import styles from './with-field.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <Field.Root hasDescription required class="date-input-with-field-field">
      {/* DateInput.Label names the group; a native <label> cannot label role="group" */}
      <DateInput.Root class="date-input-with-field">
        <DateInput.Label class="date-input-with-field-label">Appointment date</DateInput.Label>
        <div class="date-input-with-field-control">
          <DateInput.Segment type="month" class="date-input-with-field-segment" />
          <DateInput.Literal class="date-input-with-field-literal">/</DateInput.Literal>
          <DateInput.Segment type="day" class="date-input-with-field-segment" />
          <DateInput.Literal class="date-input-with-field-literal">/</DateInput.Literal>
          <DateInput.Segment type="year" class="date-input-with-field-segment" />
        </div>
      </DateInput.Root>
      <Field.Description class="date-input-with-field-description">
        Choose a weekday for your appointment.
      </Field.Description>
    </Field.Root>
  );
});
