import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './disabled.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <DateInput.Root defaultValue="2026-03-15" disabled class="date-input-disabled">
      <DateInput.Label class="date-input-disabled-label">Start date</DateInput.Label>
      <div class="date-input-disabled-control">
        <DateInput.Segment type="month" class="date-input-disabled-segment" />
        <DateInput.Literal class="date-input-disabled-literal">/</DateInput.Literal>
        <DateInput.Segment type="day" class="date-input-disabled-segment" />
        <DateInput.Literal class="date-input-disabled-literal">/</DateInput.Literal>
        <DateInput.Segment type="year" class="date-input-disabled-segment" />
      </div>
    </DateInput.Root>
  );
});
