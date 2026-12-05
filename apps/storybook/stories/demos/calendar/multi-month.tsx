import { component$, useStyles$ } from '@builder.io/qwik';
import {
  addMonths,
  Calendar,
  getCalendarWeekdays,
  getCalendarWeeks,
  useCalendar,
} from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './multi-month.css?inline';

const MultiMonthView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const offsets = [0, 1];

  return (
    <>
      <Calendar.Header class="calendar-multi-month-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-multi-month-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-multi-month-icon" />
        </Calendar.PrevTrigger>
        <div class="calendar-multi-month-headings">
          {offsets.map((offset) => (
            <Calendar.Heading key={offset} offset={offset} class="calendar-multi-month-heading" />
          ))}
        </div>
        <Calendar.NextTrigger aria-label="Next month" class="calendar-multi-month-nav">
          <LuChevronRight aria-hidden="true" class="calendar-multi-month-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <div class="calendar-multi-month-grids">
        {offsets.map((offset) => {
          const month = addMonths(calendar.visibleMonth.value, offset);
          const weeks = getCalendarWeeks(month, {
            locale: calendar.locale.value,
            fixedWeeks: calendar.fixedWeeks.value,
          });
          return (
            <Calendar.Grid key={offset} offset={offset} class="calendar-multi-month-grid">
              <Calendar.GridHead>
                <Calendar.Row>
                  {weekdays.map((day) => (
                    <Calendar.HeadCell
                      key={day.long}
                      abbr={day.long}
                      class="calendar-multi-month-head-cell"
                    >
                      {day.short}
                    </Calendar.HeadCell>
                  ))}
                </Calendar.Row>
              </Calendar.GridHead>
              <Calendar.GridBody>
                {weeks.map((week, rowIndex) => (
                  <Calendar.Row key={`${month}-${rowIndex}`}>
                    {week.map((day) => (
                      <Calendar.Cell
                        key={day.date}
                        date={day.date}
                        outsideMonth={day.outsideMonth}
                        class="calendar-multi-month-cell"
                      >
                        <Calendar.CellTrigger class="calendar-multi-month-cell-trigger">
                          {day.day}
                        </Calendar.CellTrigger>
                      </Calendar.Cell>
                    ))}
                  </Calendar.Row>
                ))}
              </Calendar.GridBody>
            </Calendar.Grid>
          );
        })}
      </div>
    </>
  );
});

export default component$(() => {
  useStyles$(styles);

  return (
    <Calendar.Root
      selectionMode="range"
      numberOfMonths={2}
      fixedWeeks
      defaultFocusedDate="2026-06-15"
      defaultRangeValue={{ start: '2026-06-24', end: '2026-07-04' }}
      class="calendar-multi-month"
    >
      <MultiMonthView />
    </Calendar.Root>
  );
});
