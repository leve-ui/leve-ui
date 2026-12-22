import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addMonths,
  canNavigateNext,
  canNavigatePrev,
  clampDate,
  endOfWeekIso,
  formatCalendarHeading,
  formatFullDateLabel,
  getCalendarWeekdays,
  getCalendarWeeks,
  getDatesInRange,
  getMonthKey,
  getTodayIso,
  isDateInBounds,
  parseIsoDate,
  parseMonthKey,
  shiftDate,
  startOfWeekIso,
} from './calendar-math';

describe('calendar-math', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parseIsoDate parses valid dates including leap days and rejects invalid inputs', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(parseIsoDate('2026-06-15')?.toString()).toBe('2026-06-15');
    expect(parseIsoDate('2024-02-29')?.toString()).toBe('2024-02-29');

    expect(parseIsoDate(null)).toBeNull();
    expect(parseIsoDate(undefined)).toBeNull();
    expect(parseIsoDate('')).toBeNull();
    expect(parseIsoDate('2026/06/15')).toBeNull();
    expect(parseIsoDate('not-a-date')).toBeNull();
    expect(parseIsoDate('2025-02-29')).toBeNull();
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();

    expect(warnSpy).toHaveBeenCalled();
  });

  it('parseMonthKey parses YYYY-MM and YYYY-MM-DD into the first day of the month', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(parseMonthKey('2026-06')?.toString()).toBe('2026-06-01');
    expect(parseMonthKey('2026-06-21')?.toString()).toBe('2026-06-01');
    expect(parseMonthKey('bad')).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('getTodayIso returns a valid YYYY-MM-DD string', () => {
    const iso = getTodayIso();
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(parseIsoDate(iso)?.toString()).toBe(iso);
  });

  it('clampDate clamps valid dates to [min, max] and returns invalid inputs unchanged', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(clampDate('2026-06-15', '2026-06-01', '2026-06-30')).toBe('2026-06-15');
    expect(clampDate('2026-05-10', '2026-06-01', '2026-06-30')).toBe('2026-06-01');
    expect(clampDate('2026-07-10', '2026-06-01', '2026-06-30')).toBe('2026-06-30');
    expect(clampDate('2026-06-15')).toBe('2026-06-15');
    expect(clampDate('invalid', '2026-06-01', '2026-06-30')).toBe('invalid');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('isDateInBounds validates ISO date and inclusive bounds', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(isDateInBounds('2026-06-01', '2026-06-01', '2026-06-30')).toBe(true);
    expect(isDateInBounds('2026-06-30', '2026-06-01', '2026-06-30')).toBe(true);
    expect(isDateInBounds('2026-05-31', '2026-06-01', '2026-06-30')).toBe(false);
    expect(isDateInBounds('2026-07-01', '2026-06-01', '2026-06-30')).toBe(false);
    expect(isDateInBounds('2026-06-15')).toBe(true);
    expect(isDateInBounds('invalid', '2026-06-01', '2026-06-30')).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('getMonthKey and addMonths handle year rollover and invalid fallbacks', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(getMonthKey('2026-06-15')).toBe('2026-06');
    expect(getMonthKey('2026-06')).toBe('2026-06');
    expect(getMonthKey('invalid-str')).toBe('invalid');

    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2026-02', -3)).toBe('2025-11');
    expect(addMonths('2026-06-15', 1)).toBe('2026-07');
    expect(addMonths('invalid-str', 2)).toBe('invalid');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('shiftDate shifts days, weeks, months (with month-end clamping), and years (including leap day)', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(shiftDate('2026-06-15', { days: 5 })).toBe('2026-06-20');
    expect(shiftDate('2026-06-15', { weeks: -2 })).toBe('2026-06-01');
    expect(shiftDate('2026-01-31', { months: 1 })).toBe('2026-02-28');
    expect(shiftDate('2024-02-29', { years: 1 })).toBe('2025-02-28');
    expect(shiftDate('invalid', { days: 1 })).toBe('invalid');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('startOfWeekIso and endOfWeekIso respect locale and weekStartsOn', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // 2026-06-17 is a Wednesday
    expect(startOfWeekIso('2026-06-17', 'en-US')).toBe('2026-06-14');
    expect(endOfWeekIso('2026-06-17', 'en-US')).toBe('2026-06-20');
    expect(startOfWeekIso('2026-06-17', 'en-US', 1)).toBe('2026-06-15');
    expect(endOfWeekIso('2026-06-17', 'en-US', 1)).toBe('2026-06-21');
    expect(startOfWeekIso('invalid')).toBe('invalid');
    expect(endOfWeekIso('invalid')).toBe('invalid');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('getCalendarWeekdays returns 7 localized labels ordered by locale and weekStartsOn', () => {
    const enDefault = getCalendarWeekdays();
    expect(enDefault).toHaveLength(7);
    expect(enDefault[0]).toEqual({ short: 'Sun', long: 'Sunday', narrow: 'S' });
    expect(enDefault[6]).toEqual({ short: 'Sat', long: 'Saturday', narrow: 'S' });

    const jaMonday = getCalendarWeekdays({ locale: 'ja-JP', weekStartsOn: 1 });
    expect(jaMonday).toHaveLength(7);
    expect(jaMonday[0]?.long).toBe('月曜日');
    expect(jaMonday[6]?.long).toBe('日曜日');
  });

  it('getCalendarWeeks builds variable or fixedWeeks grids with outsideMonth flags', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // February 2026 starts on Sunday and has 28 days -> exactly 4 weeks in en-US
    const feb = getCalendarWeeks('2026-02', { locale: 'en-US' });
    expect(feb).toHaveLength(4);
    expect(feb[0]?.[0]).toEqual({ date: '2026-02-01', day: 1, outsideMonth: false });
    expect(feb[3]?.[6]).toEqual({ date: '2026-02-28', day: 28, outsideMonth: false });

    // fixedWeeks always returns 6 weeks (42 cells)
    const febFixed = getCalendarWeeks('2026-02', { locale: 'en-US', fixedWeeks: true });
    expect(febFixed).toHaveLength(6);
    expect(febFixed.flat()).toHaveLength(42);
    expect(febFixed[4]?.[0]?.outsideMonth).toBe(true);

    // May 2026 starts on Friday -> 6 weeks in en-US
    const may = getCalendarWeeks('2026-05', { locale: 'en-US' });
    expect(may).toHaveLength(6);
    expect(may[0]?.[0]).toEqual({ date: '2026-04-26', day: 26, outsideMonth: true });
    expect(may[0]?.[5]).toEqual({ date: '2026-05-01', day: 1, outsideMonth: false });

    // weekStartsOn=1 shifts Monday to column 0
    const juneMon = getCalendarWeeks('2026-06', { locale: 'en-US', weekStartsOn: 1 });
    expect(juneMon[0]?.[0]?.date).toBe('2026-06-01');

    expect(getCalendarWeeks('invalid')).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('formatCalendarHeading and formatFullDateLabel format valid inputs and fall back on invalid', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(formatCalendarHeading('2026-06', 'en-US')).toBe('June 2026');
    expect(formatCalendarHeading('2026-06-15', 'ja-JP')).toBe('2026年6月');
    expect(formatCalendarHeading('invalid')).toBe('invalid');

    expect(formatFullDateLabel('2026-06-15', 'en-US')).toBe('Monday, June 15, 2026');
    expect(formatFullDateLabel('invalid')).toBe('invalid');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('canNavigatePrev and canNavigateNext check month/year boundaries and multi-month offsets', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(canNavigatePrev('2026-06', 'month')).toBe(true);
    expect(canNavigatePrev('2026-06', 'month', '2026-05-31')).toBe(true);
    expect(canNavigatePrev('2026-06', 'month', '2026-06-01')).toBe(false);
    expect(canNavigatePrev('2026-06', 'year', '2025-06-30')).toBe(true);
    expect(canNavigatePrev('2026-06', 'year', '2025-07-01')).toBe(false);
    expect(canNavigatePrev('invalid', 'month', '2025-01-01')).toBe(false);

    expect(canNavigateNext('2026-06', 'month')).toBe(true);
    expect(canNavigateNext('2026-06', 'month', '2026-07-01')).toBe(true);
    expect(canNavigateNext('2026-06', 'month', '2026-06-30')).toBe(false);
    expect(canNavigateNext('2026-06', 'month', '2026-07-31', 2)).toBe(false);
    expect(canNavigateNext('2026-06', 'month', '2026-08-01', 2)).toBe(true);
    expect(canNavigateNext('2026-06', 'year', '2027-06-01')).toBe(true);
    expect(canNavigateNext('2026-06', 'year', '2027-05-31')).toBe(false);
    expect(canNavigateNext('invalid', 'month', '2027-01-01')).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('getDatesInRange enumerates forward, reversed, single-day, and cross-month ranges', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(getDatesInRange('2026-06-15', '2026-06-15')).toEqual(['2026-06-15']);
    expect(getDatesInRange('2026-06-10', '2026-06-13')).toEqual([
      '2026-06-10',
      '2026-06-11',
      '2026-06-12',
      '2026-06-13',
    ]);
    expect(getDatesInRange('2026-06-13', '2026-06-10')).toEqual([
      '2026-06-10',
      '2026-06-11',
      '2026-06-12',
      '2026-06-13',
    ]);
    expect(getDatesInRange('2026-06-29', '2026-07-02')).toEqual([
      '2026-06-29',
      '2026-06-30',
      '2026-07-01',
      '2026-07-02',
    ]);
    expect(getDatesInRange('invalid', '2026-06-10')).toEqual([]);
    expect(getDatesInRange('2026-06-10', 'invalid')).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });
});
