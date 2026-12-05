import { $, component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './unavailable-dates.css?inline';

const UNAVAILABLE = new Set(['2026-06-16', '2026-06-17', '2026-06-21']);

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-unavailable-dates-cal-header">
        <Calendar.PrevTrigger
          aria-label="Previous month"
          class="date-picker-unavailable-dates-cal-nav"
        >
          <LuChevronLeft aria-hidden="true" class="date-picker-unavailable-dates-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-unavailable-dates-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-unavailable-dates-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-unavailable-dates-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-unavailable-dates-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-unavailable-dates-cal-head-cell"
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
                  class="date-picker-unavailable-dates-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-unavailable-dates-cal-trigger">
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
  const isDateUnavailable$ = $((date: string) => UNAVAILABLE.has(date));

  return (
    <DatePicker.Root
      defaultValue="2026-06-15"
      isDateUnavailable$={isDateUnavailable$}
      class="date-picker-unavailable-dates"
    >
      <DatePicker.Label class="date-picker-unavailable-dates-label">Delivery date</DatePicker.Label>
      <DatePicker.Control class="date-picker-unavailable-dates-control">
        <DatePicker.Input class="date-picker-unavailable-dates-input" />
        <DatePicker.Trigger
          aria-label="Open calendar"
          class="date-picker-unavailable-dates-trigger"
        >
          <LuCalendar aria-hidden="true" class="date-picker-unavailable-dates-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content class="date-picker-unavailable-dates-content">
        <Calendar.Root>
          <CalendarView />
        </Calendar.Root>
      </DatePicker.Content>
    </DatePicker.Root>
  );
});
