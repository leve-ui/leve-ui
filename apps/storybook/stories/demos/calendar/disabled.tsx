import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './disabled.css?inline';

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-disabled-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-disabled-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-disabled-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-disabled-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-disabled-nav">
          <LuChevronRight aria-hidden="true" class="calendar-disabled-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-disabled-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long} class="calendar-disabled-head-cell">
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
                  class="calendar-disabled-cell"
                >
                  <Calendar.CellTrigger class="calendar-disabled-cell-trigger">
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
    <Calendar.Root defaultValue="2026-06-15" disabled class="calendar-disabled">
      <MonthView />
    </Calendar.Root>
  );
});
