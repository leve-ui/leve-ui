import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './min-max.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <div class="date-input-min-max-wrapper">
      <DateInput.Root
        defaultValue="2026-06-15"
        min="2026-06-01"
        max="2026-06-30"
        class="date-input-min-max"
      >
        <DateInput.Label class="date-input-min-max-label">June 2026 booking</DateInput.Label>
        <div class="date-input-min-max-control">
          <DateInput.Segment type="month" class="date-input-min-max-segment" />
          <DateInput.Literal class="date-input-min-max-literal">/</DateInput.Literal>
          <DateInput.Segment type="day" class="date-input-min-max-segment" />
          <DateInput.Literal class="date-input-min-max-literal">/</DateInput.Literal>
          <DateInput.Segment type="year" class="date-input-min-max-segment" />
        </div>
      </DateInput.Root>
      <p class="date-input-min-max-hint">Allowed range: 2026-06-01 to 2026-06-30</p>
    </div>
  );
});
