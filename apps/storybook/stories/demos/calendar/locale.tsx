import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './locale.css?inline';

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
      <Calendar.Header class="calendar-locale-header">
        <Calendar.PrevTrigger aria-label="前の月" class="calendar-locale-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-locale-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-locale-heading" />
        <Calendar.NextTrigger aria-label="次の月" class="calendar-locale-nav">
          <LuChevronRight aria-hidden="true" class="calendar-locale-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-locale-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long} class="calendar-locale-head-cell">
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
                  class="calendar-locale-cell"
                >
                  <Calendar.CellTrigger class="calendar-locale-cell-trigger">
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
      locale="ja-JP"
      weekStartsOn={1}
      defaultValue="2026-06-15"
      class="calendar-locale"
    >
      <MonthView />
    </Calendar.Root>
  );
});
