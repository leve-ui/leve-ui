import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight, LuX } from '@qwikest/icons/lucide';
import styles from './controlled.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-controlled-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-controlled-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-controlled-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-controlled-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-controlled-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-controlled-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-controlled-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-controlled-cal-head-cell"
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
                  class="date-picker-controlled-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-controlled-cal-trigger">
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
    <div class="date-picker-controlled-wrap">
      <DatePicker.Root bind:value={value} class="date-picker-controlled">
        <DatePicker.Label class="date-picker-controlled-label">Event date</DatePicker.Label>
        <DatePicker.Control class="date-picker-controlled-control">
          <DatePicker.Input placeholder="MM/DD/YYYY" class="date-picker-controlled-input" />
          <DatePicker.ClearTrigger aria-label="Clear date" class="date-picker-controlled-clear">
            <LuX aria-hidden="true" class="date-picker-controlled-icon" />
          </DatePicker.ClearTrigger>
          <DatePicker.Trigger aria-label="Open calendar" class="date-picker-controlled-trigger">
            <LuCalendar aria-hidden="true" class="date-picker-controlled-icon" />
          </DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content class="date-picker-controlled-content">
          <Calendar.Root>
            <CalendarView />
          </Calendar.Root>
        </DatePicker.Content>
      </DatePicker.Root>
      <p class="date-picker-controlled-status">ISO value: {value.value ?? 'none'}</p>
    </div>
  );
});
