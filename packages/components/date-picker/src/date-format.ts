import { type CalendarDate, getLocalTimeZone, parseDate, today } from '@internationalized/date';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NUMERIC_DATE_RE = /^(\d{1,4})\s*[/.\-年]\s*(\d{1,2})\s*[/.\-月]\s*(\d{1,4})\s*日?$/;

/** Maximum number of days checked inclusively when validating a date range for unavailable dates. */
export const MAX_DATE_RANGE_DAYS = 3660;

type DatePartKey = 'year' | 'month' | 'day';

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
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
        `[@leve-ui/date-picker] Invalid ISO date string "${value}". Expected "YYYY-MM-DD".`,
      );
    }
    return null;
  }
  try {
    const parsed = parseDate(value);
    if (parsed.toString() !== value) {
      if (import.meta.env?.DEV) {
        console.warn(`[@leve-ui/date-picker] Invalid calendar date "${value}".`);
      }
      return null;
    }
    return parsed;
  } catch {
    if (import.meta.env?.DEV) {
      console.warn(
        `[@leve-ui/date-picker] Invalid ISO date string "${value}". Expected "YYYY-MM-DD".`,
      );
    }
    return null;
  }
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

/**
 * Formats an ISO 8601 date string (`"YYYY-MM-DD"`) for display in `DatePicker.Input`
 * using `Intl.DateTimeFormat` with `UTC` time zone so the date never shifts across time zones.
 */
export function formatDisplayDate(iso: string | null, locale = 'en-US'): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(parsed.toDate('UTC'));
}

function getLocalePartOrder(locale: string): DatePartKey[] {
  const formatter = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });
  const parts = formatter.formatToParts(new Date(Date.UTC(2026, 10, 22)));
  const order: DatePartKey[] = [];
  for (const part of parts) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day') {
      if (!order.includes(part.type)) {
        order.push(part.type);
      }
    }
  }
  return order.length === 3 ? order : ['month', 'day', 'year'];
}

function validateCalendarParts(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const iso = `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
  try {
    const parsed = parseDate(iso);
    if (parsed.year !== year || parsed.month !== month || parsed.day !== day) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Parses user-typed text into an ISO 8601 date string (`"YYYY-MM-DD"`), or `null` when invalid.
 *
 * Accepts canonical ISO strings (`"YYYY-MM-DD"`) as well as locale-ordered numeric dates
 * (`M/D/YYYY`, `YYYY/M/D`, `D.M.YYYY`, `YYYY年M月D日`, etc.) derived from `Intl.DateTimeFormat.formatToParts`.
 */
export function parseDisplayDate(text: string, locale = 'en-US'): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Canonical ISO 8601 format is always accepted regardless of locale
  if (ISO_DATE_RE.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    return validateCalendarParts(y, m, d);
  }

  const match = NUMERIC_DATE_RE.exec(trimmed);
  if (!match) return null;

  const rawParts = [match[1], match[2], match[3]];
  const nums = rawParts.map((part) => Number.parseInt(part, 10));

  // Unambiguous 4-digit leading year (e.g. "2026/6/15" or "2026.06.15")
  if (rawParts[0].length === 4) {
    return validateCalendarParts(nums[0], nums[1], nums[2]);
  }

  const order = getLocalePartOrder(locale);
  const values: Record<DatePartKey, number> = {
    year: 0,
    month: 0,
    day: 0,
  };
  for (let i = 0; i < 3; i++) {
    const key = order[i];
    if (key === 'year' && rawParts[i].length !== 4) {
      return null;
    }
    values[key] = nums[i];
  }

  return validateCalendarParts(values.year, values.month, values.day);
}
