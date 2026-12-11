import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './min-max.css?inline';

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-min-max-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-min-max-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-min-max-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-min-max-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-min-max-nav">
          <LuChevronRight aria-hidden="true" class="calendar-min-max-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-min-max-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long} class="calendar-min-max-head-cell">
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
                  class="calendar-min-max-cell"
                >
                  <Calendar.CellTrigger class="calendar-min-max-cell-trigger">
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
    <Calendar.Root
      defaultValue="2026-06-15"
      min="2026-06-10"
      max="2026-06-20"
      class="calendar-min-max"
    >
      <MonthView />
    </Calendar.Root>
  );
});
