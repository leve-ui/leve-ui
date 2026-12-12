import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { DateInput } from '@leve-ui/date-input';
import styles from './controlled.css?inline';

export default component$(() => {
  useStyles$(styles);
  const value = useSignal<string | null>('2026-03-15');

  return (
    <div class="date-input-controlled-wrapper">
      <DateInput.Root bind:value={value} class="date-input-controlled">
        <DateInput.Label class="date-input-controlled-label">Release date</DateInput.Label>
        <div class="date-input-controlled-control">
          <DateInput.Segment type="month" class="date-input-controlled-segment" />
          <DateInput.Literal class="date-input-controlled-literal">/</DateInput.Literal>
          <DateInput.Segment type="day" class="date-input-controlled-segment" />
          <DateInput.Literal class="date-input-controlled-literal">/</DateInput.Literal>
          <DateInput.Segment type="year" class="date-input-controlled-segment" />
        </div>
      </DateInput.Root>
      <div class="date-input-controlled-meta">
        <span>Value: {value.value ?? 'empty'}</span>
        <button
          type="button"
          class="date-input-controlled-button"
          onClick$={() => {
            value.value = '2026-12-25';
          }}
        >
          Set 2026-12-25
        </button>
        <button
          type="button"
          class="date-input-controlled-button"
          onClick$={() => {
            value.value = null;
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
});
