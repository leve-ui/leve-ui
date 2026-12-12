import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker, type DateRange } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight, LuX } from '@qwikest/icons/lucide';
import styles from './range.css?inline';

const CalendarView = component$(() => {
  const calendar = useCalendar();
  const weekdays = getCalendarWeekdays({ locale: calendar.locale.value });
  const weeks = getCalendarWeeks(calendar.visibleMonth.value, { locale: calendar.locale.value });

  return (
    <>
      <Calendar.Header class="date-picker-range-cal-header">
        <Calendar.PrevTrigger aria-label="Previous month" class="date-picker-range-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-range-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-range-cal-heading" />
        <Calendar.NextTrigger aria-label="Next month" class="date-picker-range-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-range-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-range-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-range-cal-head-cell"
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
                  class="date-picker-range-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-range-cal-trigger">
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
    <div class="date-picker-range-wrap">
      <DatePicker.Root
        selectionMode="range"
        bind:rangeValue={range}
        defaultFocusedDate="2026-06-15"
        class="date-picker-range"
      >
        <DatePicker.Label class="date-picker-range-label">Trip dates</DatePicker.Label>
        <DatePicker.Control class="date-picker-range-control">
          <DatePicker.Input
            index={0}
            aria-label="Start date"
            placeholder="Start"
            class="date-picker-range-input"
          />
          <span aria-hidden="true" class="date-picker-range-sep">
            –
          </span>
          <DatePicker.Input
            index={1}
            aria-label="End date"
            placeholder="End"
            class="date-picker-range-input"
          />
          <DatePicker.ClearTrigger aria-label="Clear range" class="date-picker-range-clear">
            <LuX aria-hidden="true" class="date-picker-range-icon" />
          </DatePicker.ClearTrigger>
          <DatePicker.Trigger aria-label="Open calendar" class="date-picker-range-trigger">
            <LuCalendar aria-hidden="true" class="date-picker-range-icon" />
          </DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content class="date-picker-range-content">
          <Calendar.Root>
            <CalendarView />
          </Calendar.Root>
        </DatePicker.Content>
      </DatePicker.Root>
      <p class="date-picker-range-status">
        Range: {range.value.start ?? 'none'} – {range.value.end ?? 'none'}
      </p>
    </div>
  );
});
