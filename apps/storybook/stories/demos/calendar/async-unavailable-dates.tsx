import { $, component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './async-unavailable-dates.css?inline';

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-async-unavailable-dates-header">
        <Calendar.PrevTrigger
          aria-label="Previous month"
          class="calendar-async-unavailable-dates-nav"
        >
          <LuChevronLeft aria-hidden="true" class="calendar-async-unavailable-dates-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-async-unavailable-dates-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-async-unavailable-dates-nav">
          <LuChevronRight aria-hidden="true" class="calendar-async-unavailable-dates-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-async-unavailable-dates-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="calendar-async-unavailable-dates-head-cell"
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
                  class="calendar-async-unavailable-dates-cell"
                >
                  <Calendar.CellTrigger class="calendar-async-unavailable-dates-cell-trigger">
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
  // Delay only a mid-July date so August outside-month days (Jul 26-31) resolve immediately
  const isDateUnavailable$ = $(async (date: string) => {
    if (date === '2026-07-15') {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return true;
    }
    return date === '2026-06-16' || date === '2026-07-10' || date === '2026-08-20';
  });

  return (
    <Calendar.Root
      defaultFocusedDate="2026-06-15"
      isDateUnavailable$={isDateUnavailable$}
      class="calendar-async-unavailable-dates"
    >
      <MonthView />
    </Calendar.Root>
  );
});
