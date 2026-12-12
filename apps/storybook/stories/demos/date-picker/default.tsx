import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight, LuX } from '@qwikest/icons/lucide';
import styles from './default.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
  });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, {
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
  });

  return (
    <>
      <Calendar.Header class="date-picker-default-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-default-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-default-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-default-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-default-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-default-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-default-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-default-cal-head-cell"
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
                  class="date-picker-default-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-default-cal-trigger">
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

  return (
    <DatePicker.Root defaultFocusedDate="2026-06-15" class="date-picker-default">
      <DatePicker.Label class="date-picker-default-label">Date</DatePicker.Label>
      <DatePicker.Control class="date-picker-default-control">
        <DatePicker.Input placeholder="MM/DD/YYYY" class="date-picker-default-input" />
        <DatePicker.ClearTrigger aria-label="Clear date" class="date-picker-default-clear">
          <LuX aria-hidden="true" class="date-picker-default-icon" />
        </DatePicker.ClearTrigger>
        <DatePicker.Trigger aria-label="Open calendar" class="date-picker-default-trigger">
          <LuCalendar aria-hidden="true" class="date-picker-default-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content class="date-picker-default-content">
        <Calendar.Root>
          <CalendarView />
        </Calendar.Root>
      </DatePicker.Content>
    </DatePicker.Root>
  );
});
