import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { Field } from '@leve-ui/field';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './with-field.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-with-field-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-with-field-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-with-field-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-with-field-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-with-field-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-with-field-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-with-field-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-with-field-cal-head-cell"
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
                  class="date-picker-with-field-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-with-field-cal-trigger">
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
  const value = useSignal<string | null>(null);

  return (
    <Field.Root
      invalid={value.value === null}
      required
      hasDescription
      class="date-picker-with-field"
    >
      <Field.Label class="date-picker-with-field-label">
        Departure date
        <Field.RequiredIndicator class="date-picker-with-field-required">*</Field.RequiredIndicator>
      </Field.Label>
      <DatePicker.Root bind:value={value} defaultFocusedDate="2026-06-15">
        <DatePicker.Control class="date-picker-with-field-control">
          <DatePicker.Input placeholder="MM/DD/YYYY" class="date-picker-with-field-input" />
          <DatePicker.Trigger aria-label="Open calendar" class="date-picker-with-field-trigger">
            <LuCalendar aria-hidden="true" class="date-picker-with-field-icon" />
          </DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content class="date-picker-with-field-content">
          <Calendar.Root>
            <CalendarView />
          </Calendar.Root>
        </DatePicker.Content>
      </DatePicker.Root>
      <Field.Description class="date-picker-with-field-description">
        Format: MM/DD/YYYY
      </Field.Description>
      <Field.ErrorMessage class="date-picker-with-field-error">
        Please choose a departure date.
      </Field.ErrorMessage>
    </Field.Root>
  );
});
