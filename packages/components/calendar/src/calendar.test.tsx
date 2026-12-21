import { $, component$, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { getDatesInRange, hasUnavailableDateInRange } from './calendar-math';
import {
  addMonths,
  Calendar,
  type DateRange,
  formatCalendarHeading,
  getCalendarWeekdays,
  getCalendarWeeks,
  useCalendar,
} from './index';

const MonthGrid = component$<{ offset?: number }>(({ offset = 0 }) => {
  const calendar = useCalendar();
  const month = addMonths(calendar.visibleMonth.value, offset);
  const weekdays = getCalendarWeekdays({
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
  });
  const weeks = getCalendarWeeks(month, {
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
    fixedWeeks: calendar.fixedWeeks.value,
  });

  return (
    <div>
      <Calendar.Heading offset={offset} />
      <Calendar.Grid offset={offset}>
        <Calendar.GridHead>
          <Calendar.Row>
            {weekdays.map((day) => (
              <Calendar.HeadCell key={day.long} abbr={day.long}>
                {day.short}
              </Calendar.HeadCell>
            ))}
          </Calendar.Row>
        </Calendar.GridHead>
        <Calendar.GridBody>
          {weeks.map((week, rowIndex) => (
            <Calendar.Row key={`${month}-w-${rowIndex}`}>
              {week.map((day) => (
                <Calendar.Cell key={day.date} date={day.date} outsideMonth={day.outsideMonth}>
                  <Calendar.CellTrigger>{day.day}</Calendar.CellTrigger>
                </Calendar.Cell>
              ))}
            </Calendar.Row>
          ))}
        </Calendar.GridBody>
      </Calendar.Grid>
    </div>
  );
});

const TestCalendar = component$<{
  defaultValue?: string | null;
  defaultFocusedDate?: string;
  selectionMode?: 'single' | 'range';
  defaultRangeValue?: DateRange;
  min?: string;
  max?: string;
  locale?: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  fixedWeeks?: boolean;
  numberOfMonths?: number;
  disabled?: boolean;
  readOnly?: boolean;
  unavailableDates?: string[];
}>((props) => {
  const unavailable = props.unavailableDates;
  const isDateUnavailable$ = unavailable
    ? $((date: string) => unavailable.includes(date))
    : undefined;
  const months = Array.from({ length: props.numberOfMonths ?? 1 }, (_, i) => i);

  return (
    <Calendar.Root
      selectionMode={props.selectionMode}
      defaultValue={props.defaultValue}
      defaultRangeValue={props.defaultRangeValue}
      defaultFocusedDate={props.defaultFocusedDate}
      min={props.min}
      max={props.max}
      locale={props.locale}
      weekStartsOn={props.weekStartsOn}
      fixedWeeks={props.fixedWeeks}
      numberOfMonths={props.numberOfMonths}
      disabled={props.disabled}
      readOnly={props.readOnly}
      isDateUnavailable$={isDateUnavailable$}
    >
      <Calendar.Header>
        <Calendar.PrevTrigger step="year" aria-label="Previous year">
          «
        </Calendar.PrevTrigger>
        <Calendar.PrevTrigger aria-label="Previous month">‹</Calendar.PrevTrigger>
        <Calendar.NextTrigger aria-label="Next month">›</Calendar.NextTrigger>
        <Calendar.NextTrigger step="year" aria-label="Next year">
          »
        </Calendar.NextTrigger>
      </Calendar.Header>
      {months.map((offset) => (
        <MonthGrid key={offset} offset={offset} />
      ))}
    </Calendar.Root>
  );
});

const pendingJulyResolvers: ((unavailable: boolean) => void)[] = [];

let wideRangeCheckCount = 0;

const WideRangeCalendar = component$(() => {
  const range = useSignal({ start: '0001-01-01' as string | null, end: null as string | null });
  const isDateUnavailable$ = $((_date: string) => {
    wideRangeCheckCount += 1;
    return false;
  });
  return (
    <div>
      <span data-start="">{range.value.start ?? ''}</span>
      <span data-end="">{range.value.end ?? ''}</span>
      <Calendar.Root
        selectionMode="range"
        bind:rangeValue={range}
        defaultFocusedDate="2026-06-15"
        isDateUnavailable$={isDateUnavailable$}
      >
        <MonthGrid />
      </Calendar.Root>
    </div>
  );
});

describe('Calendar', () => {
  it('renders all parts with data-leve-* attributes and APG roles/aria', async () => {
    const { screen, render } = await createDOM();
    await render(<TestCalendar defaultValue="2026-06-15" />);

    expect(screen.querySelector('[data-leve-calendar]')).not.toBeNull();
    expect(screen.querySelector('[data-leve-calendar-header]')).not.toBeNull();

    const heading = screen.querySelector('[data-leve-calendar-heading]');
    expect(heading?.getAttribute('role')).toBe('heading');
    expect(heading?.getAttribute('aria-live')).toBe('polite');
    expect(heading?.textContent).toBe('June 2026');

    const grid = screen.querySelector('[data-leve-calendar-grid]');
    expect(grid?.getAttribute('role')).toBe('grid');
    expect(grid?.getAttribute('aria-labelledby')).toBe(heading?.getAttribute('id'));
    expect(grid?.getAttribute('aria-multiselectable')).toBeNull();

    expect(screen.querySelector('[data-leve-calendar-grid-head]')).not.toBeNull();
    expect(screen.querySelector('[data-leve-calendar-grid-body]')).not.toBeNull();
    expect(screen.querySelectorAll('[data-leve-calendar-head-cell]').length).toBe(7);

    const selectedCell = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-15"]');
    expect(selectedCell?.getAttribute('role')).toBe('gridcell');
    expect(selectedCell?.getAttribute('aria-selected')).toBe('true');
    expect(selectedCell?.getAttribute('data-state')).toBe('selected');
    expect(selectedCell?.hasAttribute('data-selected')).toBe(true);

    const selectedTrigger = screen.querySelector(
      '[data-leve-calendar-cell-trigger][data-date="2026-06-15"]',
    );
    expect(selectedTrigger?.getAttribute('tabindex')).toBe('0');
    expect(selectedTrigger?.getAttribute('aria-label')).toContain('June 15, 2026');
  });

  it('selects a date on click and supports controlled bind:value', async () => {
    const Controlled = component$(() => {
      const value = useSignal<string | null>('2026-06-10');
      const changed = useSignal<string | null>(null);
      return (
        <div>
          <span data-out="">{value.value ?? ''}</span>
          <span data-changed="">{changed.value ?? ''}</span>
          <Calendar.Root
            bind:value={value}
            onValueChange$={$((next: string | null) => {
              changed.value = next;
            })}
          >
            <MonthGrid />
          </Calendar.Root>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    expect(screen.querySelector('[data-out]')?.textContent).toBe('2026-06-10');
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]', 'click');
    expect(screen.querySelector('[data-out]')?.textContent).toBe('2026-06-22');
    expect(screen.querySelector('[data-changed]')?.textContent).toBe('2026-06-22');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-22"]')
        ?.getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('navigates months and years via PrevTrigger and NextTrigger and respects min/max', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <TestCalendar defaultFocusedDate="2026-06-15" min="2026-05-10" max="2026-07-20" />,
    );

    const prevMonth = screen.querySelector(
      '[data-leve-calendar-prev-trigger][data-step="month"]',
    ) as HTMLButtonElement;
    const prevYear = screen.querySelector(
      '[data-leve-calendar-prev-trigger][data-step="year"]',
    ) as HTMLButtonElement;
    const nextMonth = screen.querySelector(
      '[data-leve-calendar-next-trigger][data-step="month"]',
    ) as HTMLButtonElement;

    expect(prevMonth.disabled).toBe(false);
    expect(prevYear.disabled).toBe(true);
    expect(nextMonth.disabled).toBe(false);

    // Out-of-bounds date is marked disabled + aria-disabled
    await userEvent('[data-leve-calendar-prev-trigger][data-step="month"]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('May 2026');
    expect(prevMonth.disabled).toBe(true);

    const beforeMin = screen.querySelector(
      '[data-leve-calendar-cell-trigger][data-date="2026-05-09"]',
    );
    expect(beforeMin?.getAttribute('aria-disabled')).toBe('true');
    expect(beforeMin?.hasAttribute('data-disabled')).toBe(true);
    // Out-of-bounds cell is not natively disabled so keyboard navigation can still announce it
    expect(beforeMin?.hasAttribute('disabled')).toBe(false);
  });

  it('marks isDateUnavailable$ dates with aria-disabled and blocks selection', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <TestCalendar defaultValue="2026-06-15" unavailableDates={['2026-06-16', '2026-06-17']} />,
    );

    const unavail = screen.querySelector(
      '[data-leve-calendar-cell-trigger][data-date="2026-06-16"]',
    );
    expect(unavail?.getAttribute('aria-disabled')).toBe('true');
    expect(unavail?.hasAttribute('data-unavailable')).toBe(true);
    expect(unavail?.hasAttribute('disabled')).toBe(false);

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]', 'click');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-15"]')
        ?.getAttribute('aria-selected'),
    ).toBe('true');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-16"]')
        ?.getAttribute('aria-selected'),
    ).toBeNull();
  });

  it('supports range selection, reverse order normalization, and unavailable gap protection', async () => {
    const ControlledRange = component$(() => {
      const range = useSignal<DateRange>({ start: null, end: null });
      const isDateUnavailable$ = $((date: string) => date === '2026-06-18');
      return (
        <div>
          <span data-start="">{range.value.start ?? ''}</span>
          <span data-end="">{range.value.end ?? ''}</span>
          <Calendar.Root
            selectionMode="range"
            bind:rangeValue={range}
            defaultFocusedDate="2026-06-10"
            isDateUnavailable$={isDateUnavailable$}
          >
            <MonthGrid />
          </Calendar.Root>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledRange />);

    const grid = screen.querySelector('[data-leve-calendar-grid]');
    expect(grid?.getAttribute('aria-multiselectable')).toBe('true');

    // Pick start then earlier end -> normalizes chronologically
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]', 'click');
    expect(screen.querySelector('[data-start]')?.textContent).toBe('2026-06-15');
    expect(screen.querySelector('[data-end]')?.textContent).toBe('');

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]', 'click');
    expect(screen.querySelector('[data-start]')?.textContent).toBe('2026-06-10');
    expect(screen.querySelector('[data-end]')?.textContent).toBe('2026-06-15');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-12"]')
        ?.hasAttribute('data-in-range'),
    ).toBe(true);
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-10"]')
        ?.hasAttribute('data-range-start'),
    ).toBe(true);
    expect(
      screen
        .querySelector('[data-leve-calendar-cell][data-date="2026-06-15"]')
        ?.hasAttribute('data-range-end'),
    ).toBe(true);

    // Attempting to span an unavailable gap (2026-06-18) restarts start at the second clicked date
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]', 'click');
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]', 'click');
    expect(screen.querySelector('[data-start]')?.textContent).toBe('2026-06-20');
    expect(screen.querySelector('[data-end]')?.textContent).toBe('');
  });

  it('supports locale, weekStartsOn, fixedWeeks, and numberOfMonths', async () => {
    const { screen, render } = await createDOM();
    await render(
      <TestCalendar
        defaultFocusedDate="2026-06-15"
        locale="ja-JP"
        weekStartsOn={1}
        fixedWeeks
        numberOfMonths={2}
      />,
    );

    const headings = Array.from(screen.querySelectorAll('[data-leve-calendar-heading]'));
    expect(headings.length).toBe(2);
    expect(headings[0].textContent).toBe(formatCalendarHeading('2026-06', 'ja-JP'));
    expect(headings[1].textContent).toBe(formatCalendarHeading('2026-07', 'ja-JP'));

    const grids = Array.from(screen.querySelectorAll('[data-leve-calendar-grid]'));
    expect(grids.length).toBe(2);
    expect(grids[0].getAttribute('aria-labelledby')).toBe(headings[0].getAttribute('id'));
    expect(grids[1].getAttribute('aria-labelledby')).toBe(headings[1].getAttribute('id'));

    // fixedWeeks renders 6 rows (42 day cells) per month
    expect(grids[0].querySelectorAll('[data-leve-calendar-cell]').length).toBe(42);
    expect(grids[1].querySelectorAll('[data-leve-calendar-cell]').length).toBe(42);

    // First column is Monday when weekStartsOn=1
    const firstHead = grids[0].querySelector('[data-leve-calendar-head-cell]');
    expect(firstHead?.getAttribute('abbr')).toBe('月曜日');
  });

  it('exposes useCalendar() state and disables all buttons when disabled is true', async () => {
    const { screen, render } = await createDOM();
    await render(<TestCalendar defaultValue="2026-06-15" disabled />);

    expect(screen.querySelector('[data-leve-calendar]')?.hasAttribute('data-disabled')).toBe(true);
    const triggers = Array.from(
      screen.querySelectorAll<HTMLButtonElement>('[data-leve-calendar-cell-trigger]'),
    );
    expect(triggers.length).toBeGreaterThan(0);
    expect(triggers.every((t) => t.disabled)).toBe(true);
    expect(triggers.every((t) => t.getAttribute('tabindex') === '-1')).toBe(true);
  });

  it('renders custom Calendar.Footer content and supports clear$, reset$, and focusDate$', async () => {
    const FooterActions = component$(() => {
      const calendar = useCalendar();
      return (
        <Calendar.Footer data-testid="footer">
          <span data-footer-text="">Selected: {calendar.value.value ?? 'none'}</span>
          <button
            type="button"
            data-clear=""
            onClick$={$(async () => {
              await calendar.clear$();
            })}
          >
            Clear
          </button>
          <button
            type="button"
            data-reset=""
            onClick$={$(async () => {
              await calendar.reset$();
            })}
          >
            Reset
          </button>
          <button
            type="button"
            data-jump=""
            onClick$={$(async () => {
              await calendar.focusDate$('2026-07-04', false);
            })}
          >
            Jump
          </button>
        </Calendar.Footer>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(
      <Calendar.Root defaultValue="2026-06-15">
        <MonthGrid />
        <FooterActions />
      </Calendar.Root>,
    );

    const footer = screen.querySelector('[data-leve-calendar-footer]');
    expect(footer).not.toBeNull();
    expect(screen.querySelector('[data-footer-text]')?.textContent).toBe('Selected: 2026-06-15');

    // Change selection, then clear it
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]', 'click');
    expect(screen.querySelector('[data-footer-text]')?.textContent).toBe('Selected: 2026-06-20');

    await userEvent('[data-clear]', 'click');
    expect(screen.querySelector('[data-footer-text]')?.textContent).toBe('Selected: none');

    // Navigate to another month via focusDate$, then reset back to defaultValue (2026-06-15)
    await userEvent('[data-jump]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('July 2026');

    await userEvent('[data-reset]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-footer-text]')?.textContent).toBe('Selected: 2026-06-15');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('June 2026');
  });

  it('ignores stale async isDateUnavailable$ results when navigating months rapidly', async () => {
    pendingJulyResolvers.length = 0;

    const AsyncRaceCalendar = component$(() => {
      const isDateUnavailable$ = $((date: string) => {
        if (date === '2026-06-16') return true;
        if (date === '2026-07-10') return true;
        if (date === '2026-07-15') {
          return new Promise<boolean>((resolve) => {
            pendingJulyResolvers.push(resolve);
          });
        }
        if (date === '2026-08-20') return true;
        return false;
      });

      return (
        <Calendar.Root defaultFocusedDate="2026-06-15" isDateUnavailable$={isDateUnavailable$}>
          <Calendar.Header>
            <Calendar.NextTrigger aria-label="Next month">›</Calendar.NextTrigger>
          </Calendar.Header>
          <MonthGrid />
        </Calendar.Root>
      );
    });

    try {
      const { screen, render, userEvent } = await createDOM();
      await render(<AsyncRaceCalendar />);

      expect(
        screen
          .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]')
          ?.getAttribute('aria-disabled'),
      ).toBe('true');

      // Move June -> July (2026-07-15 fetch stays pending), then immediately July -> August
      await userEvent('[data-leve-calendar-next-trigger]', 'click');
      await userEvent('[data-leve-calendar-next-trigger]', 'click');
      await new Promise((resolve) => setTimeout(resolve, 0));
      await userEvent(screen, 'noop');

      expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('August 2026');
      expect(
        screen
          .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-08-20"]')
          ?.getAttribute('aria-disabled'),
      ).toBe('true');
      expect(
        screen
          .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-08-20"]')
          ?.hasAttribute('data-unavailable'),
      ).toBe(true);

      // Resolve stale July promise after August has already settled
      expect(pendingJulyResolvers).toHaveLength(1);
      pendingJulyResolvers[0]?.(true);
      await new Promise((resolve) => setTimeout(resolve, 0));
      await userEvent(screen, 'noop');

      // Stale July response must NOT overwrite August unavailable state
      expect(
        screen
          .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-08-20"]')
          ?.getAttribute('aria-disabled'),
      ).toBe('true');
      expect(
        screen
          .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-08-20"]')
          ?.hasAttribute('data-unavailable'),
      ).toBe(true);
    } finally {
      pendingJulyResolvers.length = 0;
    }
  });

  it('previews hovered range endpoints without setting aria-selected and clears on pointerleave', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<TestCalendar selectionMode="range" defaultFocusedDate="2026-06-10" />);

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]', 'click');
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-13"]', 'pointerenter');

    const cell10 = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-10"]');
    const cell12 = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-12"]');
    const cell13 = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-13"]');
    const trigger12 = screen.querySelector(
      '[data-leve-calendar-cell-trigger][data-date="2026-06-12"]',
    );

    expect(cell10?.hasAttribute('data-range-start')).toBe(true);
    expect(cell12?.hasAttribute('data-in-range')).toBe(true);
    expect(cell13?.hasAttribute('data-range-end')).toBe(true);
    expect(trigger12?.hasAttribute('data-in-range')).toBe(true);
    expect(cell12?.getAttribute('aria-selected')).toBeNull();
    expect(cell13?.getAttribute('aria-selected')).toBeNull();

    await userEvent('[data-leve-calendar-grid]', 'pointerleave');
    expect(cell12?.hasAttribute('data-in-range')).toBe(false);
    expect(cell13?.hasAttribute('data-range-end')).toBe(false);
    expect(cell10?.hasAttribute('data-range-start')).toBe(true);
  });

  it('updates out-of-bounds disabled state when min/max change dynamically and marks invalid dates disabled', async () => {
    const DynamicBounds = component$(() => {
      const min = useSignal('2026-06-05');
      const max = useSignal('2026-06-25');
      return (
        <div>
          <button
            type="button"
            data-narrow=""
            onClick$={() => {
              min.value = '2026-06-12';
              max.value = '2026-06-18';
            }}
          >
            Narrow
          </button>
          <Calendar.Root defaultFocusedDate="2026-06-15" min={min.value} max={max.value}>
            <MonthGrid />
            <table>
              <tbody>
                <tr>
                  <Calendar.Cell date="invalid-date">
                    <Calendar.CellTrigger>Bad</Calendar.CellTrigger>
                  </Calendar.Cell>
                </tr>
              </tbody>
            </table>
          </Calendar.Root>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<DynamicBounds />);

    const cell10 = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-10"]');
    const cell20 = screen.querySelector('[data-leve-calendar-cell][data-date="2026-06-20"]');
    const badCell = screen.querySelector('[data-leve-calendar-cell][data-date="invalid-date"]');

    expect(cell10?.hasAttribute('data-disabled')).toBe(false);
    expect(cell20?.hasAttribute('data-disabled')).toBe(false);
    expect(badCell?.hasAttribute('data-disabled')).toBe(true);
    expect(badCell?.getAttribute('aria-disabled')).toBe('true');

    await userEvent('[data-narrow]', 'click');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(cell10?.hasAttribute('data-disabled')).toBe(true);
    expect(cell10?.getAttribute('aria-disabled')).toBe('true');
    expect(cell20?.hasAttribute('data-disabled')).toBe(true);
    expect(cell20?.getAttribute('aria-disabled')).toBe('true');
  });

  it('guards wide date ranges and exits early on the first unavailable date', async () => {
    const calls: string[] = [];
    const hitEarly = await hasUnavailableDateInRange('2026-06-01', '2026-06-10', (date) => {
      calls.push(date);
      return date === '2026-06-03';
    });
    expect(hitEarly).toBe(true);
    expect(calls).toEqual(['2026-06-01', '2026-06-02', '2026-06-03']);

    const wideCalls: string[] = [];
    const wideBlocked = await hasUnavailableDateInRange('0001-01-01', '9999-12-31', (date) => {
      wideCalls.push(date);
      return false;
    });
    expect(wideBlocked).toBe(true);
    expect(wideCalls).toHaveLength(0);
    expect(getDatesInRange('0001-01-01', '9999-12-31')).toEqual([]);
  });

  it('rejects oversized range selection in Calendar.Root without iterating across centuries', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<WideRangeCalendar />);
    wideRangeCheckCount = 0;

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]', 'click');
    // Only the clicked endpoint should be checked; range check fails closed in O(1)
    expect(wideRangeCheckCount).toBeLessThanOrEqual(1);
    expect(screen.querySelector('[data-start]')?.textContent).toBe('2026-06-20');
    expect(screen.querySelector('[data-end]')?.textContent).toBe('');
  });

  it('ignores malformed data-date attributes during grid keyboard navigation', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<TestCalendar defaultFocusedDate="2026-06-15" />);

    const cellTrigger = screen.querySelector(
      '[data-leve-calendar-cell-trigger][data-date="2026-06-15"]',
    );
    cellTrigger?.setAttribute('data-date', '2026-06-15"][data-evil="1');

    await expect(
      userEvent('[data-leve-calendar-cell-trigger]', 'keydown', { key: 'ArrowRight' }),
    ).resolves.not.toThrow();
  });

  it('supports uncontrolled defaultFocusedDate and fires onFocusedDateChange$', async () => {
    const UncontrolledFocus = component$(() => {
      const log = useSignal<string[]>([]);
      return (
        <div>
          <Calendar.Root
            defaultFocusedDate="2026-06-15"
            onFocusedDateChange$={$((date: string) => {
              log.value = [...log.value, date];
            })}
          >
            <Calendar.Header>
              <Calendar.PrevTrigger aria-label="Previous month">‹</Calendar.PrevTrigger>
              <Calendar.NextTrigger aria-label="Next month">›</Calendar.NextTrigger>
            </Calendar.Header>
            <MonthGrid />
          </Calendar.Root>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<UncontrolledFocus />);

    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('June 2026');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]')
        ?.getAttribute('tabindex'),
    ).toBe('0');

    await userEvent('[data-leve-calendar-next-trigger]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('July 2026');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-07-15"]')
        ?.getAttribute('tabindex'),
    ).toBe('0');
    expect(screen.querySelector('.log')?.textContent).toBe('["2026-07-15"]');

    await userEvent('[data-leve-calendar-prev-trigger]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('June 2026');
    expect(screen.querySelector('.log')?.textContent).toBe('["2026-07-15","2026-06-15"]');
  });

  it('supports controlled bind:focusedDate without firing onFocusedDateChange$ on external updates', async () => {
    const ControlledFocus = component$(() => {
      const focusedDate = useSignal('2026-06-15');
      const log = useSignal<string[]>([]);
      return (
        <div>
          <Calendar.Root
            bind:focusedDate={focusedDate}
            onFocusedDateChange$={$((date: string) => {
              log.value = [...log.value, date];
            })}
          >
            <Calendar.Header>
              <Calendar.NextTrigger aria-label="Next month">›</Calendar.NextTrigger>
            </Calendar.Header>
            <MonthGrid />
          </Calendar.Root>
          <button
            type="button"
            class="jump-sept"
            onClick$={() => {
              focusedDate.value = '2026-09-10';
            }}
          >
            Jump September
          </button>
          <output class="focused">{focusedDate.value}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledFocus />);

    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe('June 2026');
    expect(
      screen
        .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]')
        ?.getAttribute('tabindex'),
    ).toBe('0');

    await userEvent('[data-leve-calendar-next-trigger]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('.focused')?.textContent).toBe('2026-07-15');
    expect(screen.querySelector('.log')?.textContent).toBe('["2026-07-15"]');

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-07-20"]', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('.focused')?.textContent).toBe('2026-07-20');
    expect(screen.querySelector('.log')?.textContent).toBe('["2026-07-15","2026-07-20"]');

    // External signal mutation moves visible month & tabindex without invoking onFocusedDateChange$
    await userEvent('.jump-sept', 'click');
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-calendar-heading]')?.textContent).toBe(
      'September 2026',
    );
    expect(
      screen
        .querySelector('[data-leve-calendar-cell-trigger][data-date="2026-09-10"]')
        ?.getAttribute('tabindex'),
    ).toBe('0');
    expect(screen.querySelector('.log')?.textContent).toBe('["2026-07-15","2026-07-20"]');
  });
});
