import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './with-form.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-with-form-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-with-form-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-with-form-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-with-form-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-with-form-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-with-form-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-with-form-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-with-form-cal-head-cell"
              >
                {day.short}
              </Calendar.HeadCell>
            ))}
          </Calendar.Row>
        </Calendar.GridHead>
        <Calendar.GridBody>
          {weeks.map((week, rowIndex) => (
            <Calendar.Row key={`${calendar.visibleMonth.value}-${rowIndex}`}>
              {week.map((day) => (
                <Calendar.Cell
                  key={day.date}
                  date={day.date}
                  outsideMonth={day.outsideMonth}
                  class="date-picker-with-form-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-with-form-cal-trigger">
                    {day.day}
                  </Calendar.CellTrigger>
                </Calendar.Cell>
              ))}
            </Calendar.Row>
          ))}
        </Calendar.GridBody>
      </Calendar.Grid>
    </>
  );
});

export default component$(() => {
  useStyles$(styles);
  const submitted = useSignal<string | null>(null);

  return (
    <form
      preventdefault:submit
      onSubmit$={(_event, form) => {
        const data = new FormData(form);
        submitted.value = String(data.get('appointment') ?? '');
      }}
      class="date-picker-with-form"
    >
      <DatePicker.Root defaultValue="2026-06-15" required class="date-picker-with-form-root">
        <DatePicker.Label class="date-picker-with-form-label">Appointment</DatePicker.Label>
        <DatePicker.Control class="date-picker-with-form-control">
          <DatePicker.Input class="date-picker-with-form-input" />
          <DatePicker.Trigger aria-label="Open calendar" class="date-picker-with-form-trigger">
            <LuCalendar aria-hidden="true" class="date-picker-with-form-icon" />
          </DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content class="date-picker-with-form-content">
          <Calendar.Root>
            <CalendarView />
          </Calendar.Root>
        </DatePicker.Content>
        <DatePicker.HiddenInput name="appointment" />
      </DatePicker.Root>
      <div class="date-picker-with-form-actions">
        <button type="submit" class="date-picker-with-form-submit">
          Submit
        </button>
        <button type="reset" class="date-picker-with-form-reset">
          Reset
        </button>
      </div>
      {submitted.value !== null && (
        <p class="date-picker-with-form-result">Submitted: {submitted.value}</p>
      )}
    </form>
  );
});
