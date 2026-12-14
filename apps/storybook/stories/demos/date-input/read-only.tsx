import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './read-only.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <DateInput.Root defaultValue="2026-03-15" readOnly class="date-input-read-only">
      <DateInput.Label class="date-input-read-only-label">Created date</DateInput.Label>
      <div class="date-input-read-only-control">
        <DateInput.Segment type="month" class="date-input-read-only-segment" />
        <DateInput.Literal class="date-input-read-only-literal">/</DateInput.Literal>
        <DateInput.Segment type="day" class="date-input-read-only-segment" />
        <DateInput.Literal class="date-input-read-only-literal">/</DateInput.Literal>
        <DateInput.Segment type="year" class="date-input-read-only-segment" />
      </div>
    </DateInput.Root>
  );
});
