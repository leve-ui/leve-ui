import { $, component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './with-form.css?inline';

export default component$(() => {
  useStyles$(styles);
  const submittedData = useSignal('');

  const handleSubmit$ = $((_event: unknown, form: HTMLFormElement) => {
    const formData = new FormData(form);
    submittedData.value = JSON.stringify(Object.fromEntries(formData));
  });

  return (
    <div class="date-input-with-form-wrapper">
      <form class="date-input-with-form-form" preventdefault:submit onSubmit$={handleSubmit$}>
        <DateInput.Root defaultValue="2026-03-15" required class="date-input-with-form">
          <DateInput.Label class="date-input-with-form-label">Event date</DateInput.Label>
          <div class="date-input-with-form-control">
            <DateInput.Segment type="month" class="date-input-with-form-segment" />
            <DateInput.Literal class="date-input-with-form-literal">/</DateInput.Literal>
            <DateInput.Segment type="day" class="date-input-with-form-segment" />
            <DateInput.Literal class="date-input-with-form-literal">/</DateInput.Literal>
            <DateInput.Segment type="year" class="date-input-with-form-segment" />
          </div>
          <DateInput.HiddenInput name="eventDate" />
        </DateInput.Root>
        <div class="date-input-with-form-actions">
          <button type="submit" class="date-input-with-form-submit">
            Submit
          </button>
          <button type="reset" class="date-input-with-form-reset">
            Reset
          </button>
        </div>
      </form>
      <output class="date-input-with-form-output">{submittedData.value}</output>
    </div>
  );
});
