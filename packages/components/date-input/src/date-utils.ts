import { CalendarDate, getLocalTimeZone, parseDate, today } from '@internationalized/date';

export type DateInputSegmentType = 'year' | 'month' | 'day';

export type DateInputSegmentTemplate =
  | { type: DateInputSegmentType }
  | { type: 'literal'; text: string };

export interface DateInputSegmentsState {
  year: number | null;
  month: number | null;
  day: number | null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const REFERENCE_DATE = new Date(Date.UTC(2026, 0, 15));
const DEFAULT_FALLBACK_SEGMENTS: { year: number; month: number; day: number } = {
  year: 2026,
  month: 1,
  day: 1,
};

const FALLBACK_LABELS: Record<DateInputSegmentType, string> = {
  year: 'Year',
  month: 'Month',
  day: 'Day',
};

/**
 * Parses an ISO 8601 calendar date string (`"YYYY-MM-DD"`) into a `@internationalized/date`
 * `CalendarDate`. Returns `null` if the string is empty, malformed, or not a valid calendar date.
 *
 * The returned `CalendarDate` must only be used inside pure helpers and never stored in Qwik
 * signals, stores, context, or props (adr/0036).
 */
export function parseIsoDate(value: string | null | undefined): CalendarDate | null {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return null;
  try {
    const date = parseDate(value);
    if (date.year < 1 || date.year > 9999) return null;
    return date.toString() === value ? date : null;
  } catch {
    return null;
  }
}

/**
 * Validates an ISO 8601 date prop string. Returns the string if valid, or `null` otherwise.
 * Logs a development warning when a non-empty invalid string is provided.
 */
export function validateIsoDateProp(
  value: string | null | undefined,
  propName: string,
): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (parseIsoDate(value)) return value;
  if (import.meta.env?.DEV) {
    console.warn(
      `[@leve-ui/date-input] Invalid ISO date string "${value}" passed to "${propName}". Expected "YYYY-MM-DD".`,
    );
  }
  return null;
}

/**
 * Splits a valid ISO 8601 calendar date string into primitive segment values.
 */
export function parseIsoToSegments(value: string | null | undefined): DateInputSegmentsState {
  const parsed = parseIsoDate(value);
  if (!parsed) {
    return { year: null, month: null, day: null };
  }
  return { year: parsed.year, month: parsed.month, day: parsed.day };
}

/**
 * Returns the number of days in the given year and month using `@internationalized/date`.
 * When `year` is `null`, defaults to a leap year (`2024`) so February allows day `29`
 * during partial entry.
 */
export function getDaysInMonth(year: number | null, month: number | null): number {
  if (month === null || !Number.isInteger(month) || month < 1 || month > 12) return 31;
  const resolvedYear =
    year !== null && Number.isInteger(year) && year >= 1 && year <= 9999 ? year : 2024;
  const date = new CalendarDate(resolvedYear, month, 1);
  return date.calendar.getDaysInMonth(date);
}

/**
 * Formats primitive `year`, `month`, and `day` values as an ISO 8601 calendar date string
 * (`"YYYY-MM-DD"`), or returns `null` if incomplete or invalid.
 */
export function toIsoDate(
  year: number | null,
  month: number | null,
  day: number | null,
): string | null {
  if (year === null || month === null || day === null) return null;
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1
  ) {
    return null;
  }
  if (day > getDaysInMonth(year, month)) return null;
  try {
    return new CalendarDate(year, month, day).toString();
  } catch {
    return null;
  }
}

/**
 * Returns the locale-ordered sequence of date segments (`year`, `month`, `day`) and literal
 * separators for a given BCP 47 locale tag.
 *
 * Uses `Intl.DateTimeFormat` with UTC so SSR and client output always match deterministically.
 */
export function getDateInputSegments(locale = 'en-US'): DateInputSegmentTemplate[] {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    });
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    });
  }

  const parts = formatter.formatToParts(REFERENCE_DATE);
  const result: DateInputSegmentTemplate[] = [];
  for (const part of parts) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day') {
      result.push({ type: part.type });
    } else if (part.type === 'literal' && part.value.length > 0) {
      result.push({ type: 'literal', text: part.value });
    }
  }
  return result;
}

/**
 * Returns a localized accessible label for a date segment (`"Year"`, `"Month"`, `"Day"` in `en-US`;
 * `"年"`, `"月"`, `"日"` in `ja-JP`).
 */
export function getSegmentLabel(type: DateInputSegmentType, locale = 'en-US'): string {
  try {
    const displayNames = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
    const label = displayNames.of(type);
    if (label && label.length > 0) {
      if (/^[a-z]/.test(label)) {
        return label.charAt(0).toUpperCase() + label.slice(1);
      }
      return label;
    }
  } catch {
    // Fall back to English labels if locale is invalid or DisplayNames fails
  }
  return FALLBACK_LABELS[type];
}

/**
 * Formats a numeric segment value with leading zeros (`yyyy`, `mm`, `dd`).
 */
export function formatSegmentValue(type: DateInputSegmentType, value: number): string {
  const width = type === 'year' ? 4 : 2;
  return String(value).padStart(width, '0');
}

/**
 * Formats a month number with its localized long month name for `aria-valuetext`
 * (for example, `"12 - December"`).
 */
export function formatMonthValueText(month: number, locale = 'en-US'): string {
  if (!Number.isInteger(month) || month < 1 || month > 12) return String(month);
  try {
    const monthName = new Intl.DateTimeFormat(locale, {
      month: 'long',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, month - 1, 15)));
    return `${month} - ${monthName}`;
  } catch {
    const monthName = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, month - 1, 15)));
    return `${month} - ${monthName}`;
  }
}

function mapOrderedNumbers(
  nums: number[],
  order: DateInputSegmentType[],
): { year: number; month: number; day: number } | null {
  if (order.length !== 3) return null;
  const mapped: Record<DateInputSegmentType, number> = { year: 0, month: 0, day: 0 };
  for (let i = 0; i < 3; i++) {
    mapped[order[i]] = nums[i];
  }
  if (toIsoDate(mapped.year, mapped.month, mapped.day) === null) return null;
  return mapped;
}

/**
 * Parses a pasted date string in ISO (`YYYY-MM-DD`) or locale-ordered numeric format
 * (`M/D/YYYY`, `YYYY/M/D`, `D.M.YYYY`, etc.), strictly validating day bounds against the month.
 */
export function parsePastedDate(
  text: string,
  locale = 'en-US',
): { year: number; month: number; day: number } | null {
  const trimmed = text
    .trim()
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/／/g, '/')
    .replace(/－/g, '-')
    .replace(/．/g, '.');
  if (!trimmed) return null;

  // 1. Try strict ISO 8601 date first (YYYY-MM-DD)
  const iso = parseIsoDate(trimmed);
  if (iso) {
    return { year: iso.year, month: iso.month, day: iso.day };
  }

  // 2. Try 3-part numeric date with common separators (/, ., -, or CJK year/month/day)
  const match = trimmed.match(
    /^(\d{1,4})\s*(?:[./-]|年)\s*(\d{1,2})\s*(?:[./-]|月)\s*(\d{1,4})\s*日?$/,
  );
  if (!match) return null;

  const rawParts = [match[1], match[2], match[3]];
  const nums = rawParts.map((part) => Number(part));
  if (nums.some((n) => !Number.isInteger(n) || n < 1)) return null;

  const segmentOrder = getDateInputSegments(locale)
    .filter((item): item is { type: DateInputSegmentType } => item.type !== 'literal')
    .map((item) => item.type);

  const byLocale = mapOrderedNumbers(nums, segmentOrder);
  if (byLocale) return byLocale;

  // Fallback for YYYY/M/D or YYYY-M-D pasted into a non-YMD locale
  if (rawParts[0].length === 4) {
    return mapOrderedNumbers(nums, ['year', 'month', 'day']);
  }

  return null;
}

/**
 * Checks whether a valid ISO date falls outside the optional `[min, max]` bounds.
 */
export function isDateOutOfRange(
  iso: string | null | undefined,
  min?: string,
  max?: string,
): boolean {
  const date = parseIsoDate(iso);
  if (!date) return false;
  const minDate = parseIsoDate(min);
  if (minDate && date.compare(minDate) < 0) return true;
  const maxDate = parseIsoDate(max);
  if (maxDate && date.compare(maxDate) > 0) return true;
  return false;
}

/**
 * Returns the initial segment values used when pressing ArrowUp / ArrowDown on an empty segment.
 * Prefers `placeholderDate`, falling back to the client's local today or `2026-01-01`.
 */
export function getPlaceholderSegments(placeholderDate?: string): {
  year: number;
  month: number;
  day: number;
} {
  const parsed = parseIsoDate(placeholderDate);
  if (parsed) {
    return { year: parsed.year, month: parsed.month, day: parsed.day };
  }
  if (typeof document !== 'undefined') {
    try {
      const current = today(getLocalTimeZone());
      return { year: current.year, month: current.month, day: current.day };
    } catch {
      return DEFAULT_FALLBACK_SEGMENTS;
    }
  }
  return DEFAULT_FALLBACK_SEGMENTS;
}
