import { component$, useStyles$ } from '@builder.io/qwik';
import { Calendar, getCalendarWeekdays, getCalendarWeeks, useCalendar } from '@leve-ui/calendar';
import { DatePicker } from '@leve-ui/date-picker';
import { LuCalendar, LuChevronLeft, LuChevronRight } from '@qwikest/icons/lucide';
import styles from './locale.css?inline';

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
      <Calendar.Header class="date-picker-locale-cal-header">
        <Calendar.PrevTrigger aria-label="前の月" class="date-picker-locale-cal-nav">
          <LuChevronLeft aria-hidden="true" class="date-picker-locale-icon" />
        </Calendar.PrevTrigger>
        <Calendar.Heading class="date-picker-locale-cal-heading" />
        <Calendar.NextTrigger aria-label="次の月" class="date-picker-locale-cal-nav">
          <LuChevronRight aria-hidden="true" class="date-picker-locale-icon" />
        </Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid class="date-picker-locale-cal-grid">
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell
                key={day.long}
                abbr={day.long}
                class="date-picker-locale-cal-head-cell"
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
                  class="date-picker-locale-cal-cell"
                >
                  <Calendar.CellTrigger class="date-picker-locale-cal-trigger">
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
    <DatePicker.Root
      locale="ja-JP"
      weekStartsOn={1}
      defaultValue="2026-06-15"
      class="date-picker-locale"
    >
      <DatePicker.Label class="date-picker-locale-label">日付</DatePicker.Label>
      <DatePicker.Control class="date-picker-locale-control">
        <DatePicker.Input placeholder="YYYY/MM/DD" class="date-picker-locale-input" />
        <DatePicker.Trigger aria-label="カレンダーを開く" class="date-picker-locale-trigger">
          <LuCalendar aria-hidden="true" class="date-picker-locale-icon" />
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content class="date-picker-locale-content">
        <Calendar.Root>
          <CalendarView />
        </Calendar.Root>
      </DatePicker.Content>
    </DatePicker.Root>
  );
});
