import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './default.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <DateInput.Root class="date-input-default">
      <DateInput.Label class="date-input-default-label">Date</DateInput.Label>
      <div class="date-input-default-control">
        <DateInput.Segment type="month" class="date-input-default-segment" />
        <DateInput.Literal class="date-input-default-literal">/</DateInput.Literal>
        <DateInput.Segment type="day" class="date-input-default-segment" />
        <DateInput.Literal class="date-input-default-literal">/</DateInput.Literal>
        <DateInput.Segment type="year" class="date-input-default-segment" />
      </div>
    </DateInput.Root>
  );
});
