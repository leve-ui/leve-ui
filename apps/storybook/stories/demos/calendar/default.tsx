import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './default.css?inline';

const MonthView = component$(() => {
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
      <Calendar.Header class="calendar-default-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-default-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-default-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-default-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-default-nav">
          <LuChevronRight aria-hidden="true" class="calendar-default-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-default-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long} class="calendar-default-head-cell">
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
                  class="calendar-default-cell"
                >
                  <Calendar.CellTrigger class="calendar-default-cell-trigger">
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
    <Calendar.Root defaultFocusedDate="2026-06-15" class="calendar-default">
      <MonthView />
    </Calendar.Root>
  );
});
