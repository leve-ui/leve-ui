import { component$, useStyles$ } from '@builder.io/qwik';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar } from '@qwikest/icons/lucide';
import styles from './disabled.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <DatePicker.Root defaultValue="2026-06-15" disabled class="date-picker-disabled">
      <DatePicker.Label class="date-picker-disabled-label">Locked date</DatePicker.Label>
      <DatePicker.Control class="date-picker-disabled-control">
        <DatePicker.Input class="date-picker-disabled-input" />
        <DatePicker.Trigger aria-label="Open calendar" class="date-picker-disabled-trigger">
          <LuCalendar aria-hidden="true" class="date-picker-disabled-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
    </DatePicker.Root>
  );
});
