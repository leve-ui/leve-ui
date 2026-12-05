import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import {
  Calendar,
  type DateRange,
  getCalendarWeekdays,
  getCalendarWeeks,
  useCalendar,
} from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './range.css?inline';

const MonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="calendar-range-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-range-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-range-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-range-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-range-nav">
          <LuChevronRight aria-hidden="true" class="calendar-range-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-range-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long} class="calendar-range-head-cell">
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
                  class="calendar-range-cell"
                >
                  <Calendar.CellTrigger class="calendar-range-cell-trigger">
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
  const range = useSignal<DateRange>({ start: null, end: null });

  return (
    <div class="calendar-range-wrap">
      <Calendar.Root
        selectionMode="range"
        bind:rangeValue={range}
        defaultFocusedDate="2026-06-15"
        class="calendar-range"
      >
        <MonthView />
      </Calendar.Root>
      <p class="calendar-range-status">
        Range: {range.value.start ?? 'none'} – {range.value.end ?? 'none'}
      </p>
    </div>
  );
});
