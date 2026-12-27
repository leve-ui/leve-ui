import {
  CalendarDate,
  DateFormatter,
  type DayOfWeek,
  endOfMonth,
  endOfWeek,
  getLocalTimeZone,
  getWeeksInMonth,
  parseDate,
  startOfMonth,
  startOfWeek,
  today,
} from '@internationalized/date';
import type { Weekday } from '@leve-ui/utils/qwik';

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH_RE = /^\d{4}-\d{2}$/;

/** Maximum number of days checked inclusively when validating a date range for unavailable dates. */
export const MAX_DATE_RANGE_DAYS = 3660;

const DAY_OF_WEEK_MAP: readonly DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** A single day cell returned by `getCalendarWeeks`. */
export type CalendarDay = {
  /** ISO 8601 calendar date string (`"YYYY-MM-DD"`). */
  date: string;
  /** Day of the month (`1`–`31`). */
  day: number;
  /** Whether this day belongs to the previous or next month rather than the displayed month. */
  outsideMonth: boolean;
};

/** Localized weekday column labels returned by `getCalendarWeekdays`. */
export type CalendarWeekday = {
  /** Short weekday name (e.g. `"Sun"`, `"Mon"`). */
  short: string;
  /** Full weekday name (e.g. `"Sunday"`, `"Monday"`). */
  long: string;
  /** Narrow weekday name (e.g. `"S"`, `"M"`). */
  narrow: string;
};

/** Options for `getCalendarWeekdays`. */
export type GetCalendarWeekdaysOptions = {
  /**
   * BCP 47 locale tag used to format weekday names and determine the default first day of the week.
   * @default 'en-US'
   */
  locale?: string;
  /** Override the first day of the week (`0` = Sunday through `6` = Saturday). */
  weekStartsOn?: Weekday;
};

/** Options for `getCalendarWeeks`. */
export type GetCalendarWeeksOptions = {
  /**
   * BCP 47 locale tag used to determine the default first day of the week.
   * @default 'en-US'
   */
  locale?: string;
  /** Override the first day of the week (`0` = Sunday through `6` = Saturday). */
  weekStartsOn?: Weekday;
  /**
   * Always return 6 weeks (42 days) so the grid height stays constant across months.
   * @default false
   */
  fixedWeeks?: boolean;
};

function toDayOfWeek(weekStartsOn?: Weekday): DayOfWeek | undefined {
  return weekStartsOn === undefined ? undefined : DAY_OF_WEEK_MAP[weekStartsOn];
}

/**
 * Safely parses an ISO 8601 date string (`"YYYY-MM-DD"`) into a `CalendarDate`.
 * Invalid strings return `null` and warn in development (`adr/0036`).
 */
export function parseIsoDate(value: string | null | undefined): CalendarDate | null {
  if (!value) return null;
  if (!ISO_DATE_RE.test(value)) {
    if (import.meta.env?.DEV) {
      console.warn(
        `[@leve-ui/calendar] Invalid ISO date string "${value}". Expected "YYYY-MM-DD".`,
      );
    }
    return null;
  }
  try {
    const parsed = parseDate(value);
    if (parsed.toString() !== value) {
      if (import.meta.env?.DEV) {
        console.warn(`[@leve-ui/calendar] Invalid calendar date "${value}".`);
      }
      return null;
    }
    return parsed;
  } catch {
    if (import.meta.env?.DEV) {
      console.warn(
        `[@leve-ui/calendar] Invalid ISO date string "${value}". Expected "YYYY-MM-DD".`,
      );
    }
    return null;
  }
}

/** Parses `"YYYY-MM"` or `"YYYY-MM-DD"` into the first day of that month. */
export function parseMonthKey(month: string): CalendarDate | null {
  if (ISO_MONTH_RE.test(month)) {
    return parseIsoDate(`${month}-01`);
  }
  const parsed = parseIsoDate(month);
  return parsed ? startOfMonth(parsed) : null;
}

/** Returns today's local date as an ISO 8601 string (`"YYYY-MM-DD"`). Call on the client only. */
export function getTodayIso(): string {
  return today(getLocalTimeZone()).toString();
}

/** Clamps an ISO date string to `[min, max]`. */
export function clampDate(iso: string, min?: string, max?: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  const minDate = parseIsoDate(min);
  const maxDate = parseIsoDate(max);
  if (minDate && date.compare(minDate) < 0) return minDate.toString();
  if (maxDate && date.compare(maxDate) > 0) return maxDate.toString();
  return date.toString();
}

/** Returns whether an ISO date string is valid and within `[min, max]`. */
export function isDateInBounds(iso: string, min?: string, max?: string): boolean {
  const date = parseIsoDate(iso);
  if (!date) return false;
  const minDate = parseIsoDate(min);
  const maxDate = parseIsoDate(max);
  if (minDate && date.compare(minDate) < 0) return false;
  if (maxDate && date.compare(maxDate) > 0) return false;
  return true;
}

/** Extracts `"YYYY-MM"` from an ISO date or month string. */
export function getMonthKey(iso: string): string {
  const month = parseMonthKey(iso);
  if (!month) return iso.slice(0, 7);
  return month.toString().slice(0, 7);
}

/** Adds `delta` months to a `"YYYY-MM"` (or `"YYYY-MM-DD"`) string and returns `"YYYY-MM"`. */
export function addMonths(month: string, delta: number): string {
  const parsed = parseMonthKey(month);
  if (!parsed) return month.slice(0, 7);
  return parsed.add({ months: delta }).toString().slice(0, 7);
}

/** Shifts an ISO date by days, weeks, months, or years. */
export function shiftDate(
  iso: string,
  delta: { days?: number; weeks?: number; months?: number; years?: number },
): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  return parsed.add(delta).toString();
}

/** Returns the ISO date of the first day of the week containing `iso`. */
export function startOfWeekIso(iso: string, locale = 'en-US', weekStartsOn?: Weekday): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  return startOfWeek(parsed, locale, toDayOfWeek(weekStartsOn)).toString();
}

/** Returns the ISO date of the last day of the week containing `iso`. */
export function endOfWeekIso(iso: string, locale = 'en-US', weekStartsOn?: Weekday): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  return endOfWeek(parsed, locale, toDayOfWeek(weekStartsOn)).toString();
}

/**
 * Returns the 7 localized weekday labels ordered according to `locale` and `weekStartsOn`.
 */
export function getCalendarWeekdays(options: GetCalendarWeekdaysOptions = {}): CalendarWeekday[] {
  const { locale = 'en-US', weekStartsOn } = options;
  // 2026-01-04 is a Sunday; startOfWeek shifts it to the locale/configured first day of the week
  const start = startOfWeek(new CalendarDate(2026, 1, 4), locale, toDayOfWeek(weekStartsOn));
  const shortFmt = new DateFormatter(locale, { weekday: 'short', timeZone: 'UTC' });
  const longFmt = new DateFormatter(locale, { weekday: 'long', timeZone: 'UTC' });
  const narrowFmt = new DateFormatter(locale, { weekday: 'narrow', timeZone: 'UTC' });

  const result: CalendarWeekday[] = [];
  for (let i = 0; i < 7; i++) {
    const jsDate = start.add({ days: i }).toDate('UTC');
    result.push({
      short: shortFmt.format(jsDate),
      long: longFmt.format(jsDate),
      narrow: narrowFmt.format(jsDate),
    });
  }
  return result;
}

/**
 * Builds the 2D array of weeks (`CalendarDay[][]`) for the given `"YYYY-MM"` (or `"YYYY-MM-DD"`) month.
 */
export function getCalendarWeeks(
  month: string,
  options: GetCalendarWeeksOptions = {},
): CalendarDay[][] {
  const { locale = 'en-US', weekStartsOn, fixedWeeks = false } = options;
  const firstOfMonth = parseMonthKey(month);
  if (!firstOfMonth) return [];

  const firstDay = toDayOfWeek(weekStartsOn);
  const gridStart = startOfWeek(firstOfMonth, locale, firstDay);
  const weekCount = fixedWeeks ? 6 : getWeeksInMonth(firstOfMonth, locale, firstDay);

  const weeks: CalendarDay[][] = [];
  let cursor = gridStart;
  for (let w = 0; w < weekCount; w++) {
    const row: CalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      row.push({
        date: cursor.toString(),
        day: cursor.day,
        outsideMonth: cursor.month !== firstOfMonth.month || cursor.year !== firstOfMonth.year,
      });
      cursor = cursor.add({ days: 1 });
    }
    weeks.push(row);
  }
  return weeks;
}

/** Formats a `"YYYY-MM"` (or `"YYYY-MM-DD"`) month as a localized heading (e.g. `"June 2026"`). */
export function formatCalendarHeading(month: string, locale = 'en-US'): string {
  const firstOfMonth = parseMonthKey(month);
  if (!firstOfMonth) return month;
  const formatter = new DateFormatter(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return formatter.format(firstOfMonth.toDate('UTC'));
}

/** Formats an ISO date string as a full localized accessible label (weekday, month, day, year). */
export function formatFullDateLabel(iso: string, locale = 'en-US'): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  const formatter = new DateFormatter(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return formatter.format(parsed.toDate('UTC'));
}

/** Returns whether navigating backward by `step` from `visibleMonth` stays within `min`. */
export function canNavigatePrev(
  visibleMonth: string,
  step: 'month' | 'year',
  min?: string,
): boolean {
  const minDate = parseIsoDate(min);
  if (!minDate) return true;
  const target = parseMonthKey(addMonths(visibleMonth, step === 'year' ? -12 : -1));
  if (!target) return false;
  return endOfMonth(target).compare(minDate) >= 0;
}

/** Returns whether navigating forward by `step` from `visibleMonth` stays within `max`. */
export function canNavigateNext(
  visibleMonth: string,
  step: 'month' | 'year',
  max?: string,
  numberOfMonths = 1,
): boolean {
  const maxDate = parseIsoDate(max);
  if (!maxDate) return true;
  const delta = step === 'year' ? 12 : Math.max(1, numberOfMonths);
  const target = parseMonthKey(addMonths(visibleMonth, delta));
  if (!target) return false;
  return startOfMonth(target).compare(maxDate) <= 0;
}

/** Enumerates every ISO date string inclusively between `start` and `end` (capped at `maxDays`). */
export function getDatesInRange(
  start: string,
  end: string,
  maxDays = MAX_DATE_RANGE_DAYS,
): string[] {
  const a = parseIsoDate(start);
  const b = parseIsoDate(end);
  if (!a || !b) return [];
  const [from, to] = a.compare(b) <= 0 ? [a, b] : [b, a];
  const inclusiveDays = to.calendar.toJulianDay(to) - from.calendar.toJulianDay(from) + 1;
  if (inclusiveDays > maxDays) return [];
  const dates: string[] = [];
  let cursor = from;
  for (let i = 0; i < inclusiveDays; i++) {
    dates.push(cursor.toString());
    if (i + 1 < inclusiveDays) {
      cursor = cursor.add({ days: 1 });
    }
  }
  return dates;
}

/**
 * Checks inclusively between `start` and `end` whether any date is unavailable,
 * iterating sequentially with early exit and failing closed when the span exceeds `maxDays`.
 */
export async function hasUnavailableDateInRange(
  start: string,
  end: string,
  isUnavailable: (date: string) => boolean | Promise<boolean>,
  maxDays = MAX_DATE_RANGE_DAYS,
): Promise<boolean> {
  const a = parseIsoDate(start);
  const b = parseIsoDate(end);
  if (!a || !b) return true;
  const [from, to] = a.compare(b) <= 0 ? [a, b] : [b, a];
  const inclusiveDays = to.calendar.toJulianDay(to) - from.calendar.toJulianDay(from) + 1;
  if (inclusiveDays > maxDays) return true;

  let cursor = from;
  for (let i = 0; i < inclusiveDays; i++) {
    if (await isUnavailable(cursor.toString())) {
      return true;
    }
    if (i + 1 < inclusiveDays) {
      cursor = cursor.add({ days: 1 });
    }
  }
  return false;
}
