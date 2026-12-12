import { $, component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './unavailable-dates.css?inline';

const UNAVAILABLE = new Set(['2026-06-16', '2026-06-17', '2026-06-21']);

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-unavailable-dates-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-unavailable-dates-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-unavailable-dates-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-unavailable-dates-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-unavailable-dates-nav">
          <LuChevronRight aria-hidden="true" class="calendar-unavailable-dates-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-unavailable-dates-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="calendar-unavailable-dates-head-cell"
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
                  class="calendar-unavailable-dates-cell"
                >
                  <Calendar.CellTrigger class="calendar-unavailable-dates-cell-trigger">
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
    <Calendar.Root
      defaultValue="2026-06-15"
      isDateUnavailable$={isDateUnavailable$}
      class="calendar-unavailable-dates"
    >
      <MonthView />
    </Calendar.Root>
  );
});
