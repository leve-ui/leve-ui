import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './controlled.css?inline';

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-controlled-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-controlled-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-controlled-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-controlled-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-controlled-nav">
          <LuChevronRight aria-hidden="true" class="calendar-controlled-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-controlled-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="calendar-controlled-head-cell"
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
                  class="calendar-controlled-cell"
                >
                  <Calendar.CellTrigger class="calendar-controlled-cell-trigger">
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
  const value = useSignal<string | null>('2026-06-15');

  return (
    <div class="calendar-controlled-wrap">
      <Calendar.Root bind:value={value} class="calendar-controlled">
        <MonthView />
      </Calendar.Root>
      <p class="calendar-controlled-status">Selected: {value.value ?? 'none'}</p>
    </div>
  );
});
