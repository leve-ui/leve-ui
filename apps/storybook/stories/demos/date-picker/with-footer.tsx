import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker, useDatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './with-footer.css?inline';

const CalendarView = component$(() => {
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
      <Calendar.Header class="date-picker-with-footer-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-with-footer-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-with-footer-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-with-footer-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-with-footer-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-with-footer-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-with-footer-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-with-footer-cal-head-cell"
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
                  class="date-picker-with-footer-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-with-footer-cal-trigger">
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

const PickerFooter = component$(() => {
  const picker = useDatePicker();

  return (
    <DatePicker.Footer class="date-picker-with-footer-footer">
      <span class="date-picker-with-footer-note">Selected: {picker.value.value ?? 'none'}</span>
      <div class="date-picker-with-footer-actions">
        <button
          type="button"
          class="date-picker-with-footer-button"
          onClick$={() => picker.reset$()}
        >
          Reset
        </button>
        <DatePicker.Close class="date-picker-with-footer-button date-picker-with-footer-button-primary">
          Apply
        </DatePicker.Close>
      </div>
    </DatePicker.Footer>
  );
});

export default component$(() => {
  useStyles$(styles);

  return (
    <DatePicker.Root
      defaultValue="2026-06-15"
      closeOnSelect={false}
      class="date-picker-with-footer"
    >
      <DatePicker.Label class="date-picker-with-footer-label">Booking date</DatePicker.Label>
      <DatePicker.Control class="date-picker-with-footer-control">
        <DatePicker.Input placeholder="MM/DD/YYYY" class="date-picker-with-footer-input" />
        <DatePicker.Trigger aria-label="Open calendar" class="date-picker-with-footer-trigger">
          <LuCalendar aria-hidden="true" class="date-picker-with-footer-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content class="date-picker-with-footer-content">
        <Calendar.Root>
          <CalendarView />
        </Calendar.Root>
        <PickerFooter />
      </DatePicker.Content>
    </DatePicker.Root>
  );
});
