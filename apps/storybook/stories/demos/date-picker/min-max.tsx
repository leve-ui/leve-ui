import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './min-max.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-min-max-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-min-max-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-min-max-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-min-max-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-min-max-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-min-max-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-min-max-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-min-max-cal-head-cell"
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
                  class="date-picker-min-max-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-min-max-cal-trigger">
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
    <DatePicker.Root
      defaultValue="2026-06-15"
      min="2026-06-10"
      max="2026-06-20"
      class="date-picker-min-max"
    >
      <DatePicker.Label class="date-picker-min-max-label">
        Booking window (June 10–20)
      </DatePicker.Label>
      <DatePicker.Control class="date-picker-min-max-control">
        <DatePicker.Input class="date-picker-min-max-input" />
        <DatePicker.Trigger aria-label="Open calendar" class="date-picker-min-max-trigger">
          <LuCalendar aria-hidden="true" class="date-picker-min-max-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content class="date-picker-min-max-content">
        <Calendar.Root>
          <CalendarView />
        </Calendar.Root>
      </DatePicker.Content>
    </DatePicker.Root>
  );
});
