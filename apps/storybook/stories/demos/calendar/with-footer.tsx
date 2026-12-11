import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './with-footer.css?inline';

const CalendarContent = component$(() => {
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
      <Calendar.Header class="calendar-with-footer-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="calendar-with-footer-nav">
          <LuChevronLeft aria-hidden="true" class="calendar-with-footer-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="calendar-with-footer-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="calendar-with-footer-nav">
          <LuChevronRight aria-hidden="true" class="calendar-with-footer-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="calendar-with-footer-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="calendar-with-footer-head-cell"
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
                  class="calendar-with-footer-cell"
                >
                  <Calendar.CellTrigger class="calendar-with-footer-cell-trigger">
                    {day.day}
                  </Calendar.CellTrigger>
                </Calendar.Cell>
              ))}
            </Calendar.Row>
          ))}
        </Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.Footer class="calendar-with-footer-footer">
        <span class="calendar-with-footer-note">Selected: {calendar.value.value ?? 'none'}</span>
        <div class="calendar-with-footer-actions">
          <button
            type="button"
            class="calendar-with-footer-button"
            onClick$={() => calendar.clear$()}
          >
            Clear
          </button>
          <button
            type="button"
            class="calendar-with-footer-button calendar-with-footer-button-primary"
            onClick$={() => calendar.reset$()}
          >
            Reset
          </button>
        </div>
      </Calendar.Footer>
    </>
  );
});

export default component$(() => {
  useStyles$(styles);

  return (
    <Calendar.Root defaultValue="2026-06-15" class="calendar-with-footer">
      <CalendarContent />
    </Calendar.Root>
  );
});
