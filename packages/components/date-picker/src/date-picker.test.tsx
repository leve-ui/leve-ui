import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import {
  addMonths,
  Calendar,
  getCalendarWeekdays,
  getCalendarWeeks,
  useCalendar,
} from '@leve-ui/calendar';
import { Field } from '@leve-ui/field';
import { Fieldset } from '@leve-ui/fieldset';
import { describe, expect, it } from 'vitest';
import {
  formatDisplayDate,
  getDatesInRange,
  hasUnavailableDateInRange,
  parseDisplayDate,
} from './date-format';
import { DatePicker, type DateRange, useDatePicker } from './index';

const EmbeddedCalendarGrid = component$(() => {
  const calendar = useCalendar();
  const month = addMonths(calendar.visibleMonth.value, 0);
  const weekdays = getCalendarWeekdays({
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
  });
  const weeks = getCalendarWeeks(month, {
    locale: calendar.locale.value,
    weekStartsOn: calendar.weekStartsOn.value,
  });

  return (
    <>
      <Calendar.Header>
        <Calendar.PrevTrigger aria-label="Previous month">‹</Calendar.PrevTrigger>
        <Calendar.Heading />
        <Calendar.NextTrigger aria-label="Next month">›</Calendar.NextTrigger>
      </Calendar.Header>
      <Calendar.Grid>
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
    </>
  );
});

const CustomTriggerButton = component$<PropsOf<'button'>>((props) => {
  return (
    <button {...props} data-custom-trigger="">
      <Slot />
    </button>
  );
});

let wideRangeUnavailableCalls = 0;

const WideRangePicker = component$(() => {
  const range = useSignal({ start: '0001-01-01' as string | null, end: null as string | null });
  const isDateUnavailable$ = $((_date: string) => {
    wideRangeUnavailableCalls += 1;
    return false;
  });
  return (
    <div>
      <span data-start="">{range.value.start ?? ''}</span>
      <span data-end="">{range.value.end ?? ''}</span>
      <DatePicker.Root
        selectionMode="range"
        bind:rangeValue={range}
        isDateUnavailable$={isDateUnavailable$}
      >
        <DatePicker.Control>
          <DatePicker.Input index={0} aria-label="Start date" />
          <DatePicker.Input index={1} aria-label="End date" />
        </DatePicker.Control>
      </DatePicker.Root>
    </div>
  );
});

describe('date-format', () => {
  it('formats and parses en-US, ja-JP, de-DE, and ISO dates accurately', () => {
    expect(formatDisplayDate('2026-06-15', 'en-US')).toBe('06/15/2026');
    expect(formatDisplayDate('2026-06-15', 'ja-JP')).toBe('2026/06/15');
    expect(formatDisplayDate('2026-06-15', 'de-DE')).toBe('15.06.2026');
    expect(formatDisplayDate(null, 'en-US')).toBe('');

    expect(parseDisplayDate('06/15/2026', 'en-US')).toBe('2026-06-15');
    expect(parseDisplayDate('6/5/2026', 'en-US')).toBe('2026-06-05');
    expect(parseDisplayDate('2026/06/15', 'ja-JP')).toBe('2026-06-15');
    expect(parseDisplayDate('15.06.2026', 'de-DE')).toBe('2026-06-15');
    expect(parseDisplayDate('2026-06-15', 'en-US')).toBe('2026-06-15');

    // Rejects invalid calendar dates
    expect(parseDisplayDate('02/30/2026', 'en-US')).toBeNull();
    expect(parseDisplayDate('2025-02-29', 'en-US')).toBeNull();
    expect(parseDisplayDate('2024-02-29', 'en-US')).toBe('2024-02-29');
    expect(parseDisplayDate('not-a-date', 'en-US')).toBeNull();
  });
});

describe('DatePicker', () => {
  it('renders all parts with data-leve-* attributes and APG dialog ARIA attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <DatePicker.Root defaultValue="2026-06-15">
        <DatePicker.Label>Appointment</DatePicker.Label>
        <DatePicker.Control>
          <DatePicker.Input />
          <DatePicker.ClearTrigger aria-label="Clear date">×</DatePicker.ClearTrigger>
          <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content>
          <DatePicker.Arrow />
          <Calendar.Root>
            <EmbeddedCalendarGrid />
          </Calendar.Root>
        </DatePicker.Content>
        <DatePicker.HiddenInput name="appointment" />
      </DatePicker.Root>,
    );

    expect(screen.querySelector('[data-leve-date-picker]')).not.toBeNull();
    expect(screen.querySelector('[data-leve-date-picker-label]')).not.toBeNull();
    expect(screen.querySelector('[data-leve-date-picker-control]')).not.toBeNull();
    expect(screen.querySelector('[data-leve-date-picker-arrow]')).not.toBeNull();

    const input = screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement;
    expect(input.value).toBe('06/15/2026');
    expect(input.getAttribute('data-state')).toBe('filled');

    const label = screen.querySelector('[data-leve-date-picker-label]');
    expect(label?.getAttribute('for')).toBe(input.getAttribute('id'));

    const trigger = screen.querySelector('[data-leve-date-picker-trigger]');
    const content = screen.querySelector('[data-leve-date-picker-content]');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.getAttribute('id'));

    expect(content?.getAttribute('role')).toBe('dialog');
    expect(content?.getAttribute('aria-modal')).toBe('true');
    expect(content?.getAttribute('popover')).toBe('manual');
    expect(content?.getAttribute('aria-labelledby')).toBe(label?.getAttribute('id'));

    const hidden = screen.querySelector('[data-leve-date-picker-hidden-input]') as HTMLInputElement;
    expect(hidden.value).toBe('2026-06-15');
  });

  it('connects nested Calendar.Root automatically in single mode and closes on select', async () => {
    const Controlled = component$(() => {
      const value = useSignal<string | null>(null);
      return (
        <div>
          <span data-iso="">{value.value ?? ''}</span>
          <DatePicker.Root bind:value={value} defaultFocusedDate="2026-06-15">
            <DatePicker.Label>Date</DatePicker.Label>
            <DatePicker.Control>
              <DatePicker.Input />
              <DatePicker.ClearTrigger aria-label="Clear">×</DatePicker.ClearTrigger>
              <DatePicker.Trigger aria-label="Open">📅</DatePicker.Trigger>
            </DatePicker.Control>
            <DatePicker.Content>
              <Calendar.Root>
                <EmbeddedCalendarGrid />
              </Calendar.Root>
            </DatePicker.Content>
          </DatePicker.Root>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    // ClearTrigger hidden when empty
    expect(
      (screen.querySelector('[data-leve-date-picker-clear-trigger]') as HTMLButtonElement).hidden,
    ).toBe(true);

    // Open calendar via trigger
    await userEvent('[data-leve-date-picker-trigger]', 'click');
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    // Pick date in bridged Calendar -> updates DatePicker value, input text, and closes dialog
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]', 'click');
    expect(screen.querySelector('[data-iso]')?.textContent).toBe('2026-06-20');
    expect((screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement).value).toBe(
      '06/20/2026',
    );
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('false');

    // ClearTrigger visible and clears value
    const clearBtn = screen.querySelector(
      '[data-leve-date-picker-clear-trigger]',
    ) as HTMLButtonElement;
    expect(clearBtn.hidden).toBe(false);
    await userEvent('[data-leve-date-picker-clear-trigger]', 'click');
    expect(screen.querySelector('[data-iso]')?.textContent).toBe('');
    expect(clearBtn.hidden).toBe(true);
  });

  it('commits valid typed dates and reverts invalid or unavailable dates on blur', async () => {
    const TestTyped = component$(() => {
      const value = useSignal<string | null>('2026-06-15');
      const isDateUnavailable$ = $((date: string) => date === '2026-06-18');
      return (
        <div>
          <span data-iso="">{value.value ?? ''}</span>
          <DatePicker.Root
            bind:value={value}
            locale="ja-JP"
            min="2026-06-01"
            max="2026-06-30"
            isDateUnavailable$={isDateUnavailable$}
          >
            <DatePicker.Control>
              <DatePicker.Input />
            </DatePicker.Control>
          </DatePicker.Root>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<TestTyped />);

    const input = screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement;
    expect(input.value).toBe('2026/06/15');

    // Valid ja-JP date commits
    input.value = '2026/6/25';
    await userEvent(input, 'blur');
    expect(screen.querySelector('[data-iso]')?.textContent).toBe('2026-06-25');
    expect(input.value).toBe('2026/06/25');

    // Unavailable date reverts
    input.value = '2026/06/18';
    await userEvent(input, 'blur');
    expect(screen.querySelector('[data-iso]')?.textContent).toBe('2026-06-25');
    expect(input.value).toBe('2026/06/25');

    // Invalid string reverts
    input.value = 'bogus';
    await userEvent(input, 'blur');
    expect(screen.querySelector('[data-iso]')?.textContent).toBe('2026-06-25');
    expect(input.value).toBe('2026/06/25');
  });

  it('supports range mode with two inputs, bridged Calendar, and HiddenInput', async () => {
    const TestRange = component$(() => {
      const range = useSignal<DateRange>({ start: null, end: null });
      return (
        <DatePicker.Root
          selectionMode="range"
          bind:rangeValue={range}
          defaultFocusedDate="2026-06-10"
        >
          <DatePicker.Control>
            <DatePicker.Input index={0} aria-label="Start date" />
            <DatePicker.Input index={1} aria-label="End date" />
            <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
          </DatePicker.Control>
          <DatePicker.Content>
            <Calendar.Root>
              <EmbeddedCalendarGrid />
            </Calendar.Root>
          </DatePicker.Content>
          <DatePicker.HiddenInput name="range" />
          <DatePicker.HiddenInput name="start" index={0} />
          <DatePicker.HiddenInput name="end" index={1} />
        </DatePicker.Root>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<TestRange />);

    await userEvent('[data-leve-date-picker-trigger]', 'click');
    // First click keeps dialog open
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]', 'click');
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    // Second click completes range and closes dialog
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-14"]', 'click');
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('false');

    const startInput = screen.querySelector(
      '[data-leve-date-picker-input][data-index="0"]',
    ) as HTMLInputElement;
    const endInput = screen.querySelector(
      '[data-leve-date-picker-input][data-index="1"]',
    ) as HTMLInputElement;
    expect(startInput.value).toBe('06/10/2026');
    expect(endInput.value).toBe('06/14/2026');

    const hiddens = Array.from(
      screen.querySelectorAll<HTMLInputElement>('[data-leve-date-picker-hidden-input]'),
    );
    expect(hiddens[0].value).toBe('2026-06-10/2026-06-14');
    expect(hiddens[1].value).toBe('2026-06-10');
    expect(hiddens[2].value).toBe('2026-06-14');
  });

  it('integrates with Field, Fieldset, form reset, and Trigger as prop', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <form id="booking-form">
        <Fieldset.Root disabled={false}>
          <Field.Root invalid required hasDescription>
            <Field.Label>Start date</Field.Label>
            <DatePicker.Root defaultValue="2026-06-15">
              <DatePicker.Control>
                <DatePicker.Input />
                <DatePicker.Trigger as={CustomTriggerButton} aria-label="Pick date">
                  Pick
                </DatePicker.Trigger>
              </DatePicker.Control>
              <DatePicker.HiddenInput name="start" />
            </DatePicker.Root>
            <Field.Description>Choose a departure date</Field.Description>
            <Field.ErrorMessage>Required field</Field.ErrorMessage>
          </Field.Root>
        </Fieldset.Root>
      </form>,
    );

    const fieldLabel = screen.querySelector('[data-leve-field-label]');
    const fieldDesc = screen.querySelector('[data-leve-field-description]');
    const fieldErr = screen.querySelector('[data-leve-field-error-message]');
    const input = screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement;
    const trigger = screen.querySelector('[data-leve-date-picker-trigger]');

    expect(fieldLabel?.getAttribute('for')).toBe(input.getAttribute('id'));
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.required).toBe(true);
    expect(input.getAttribute('aria-describedby')).toContain(fieldDesc?.getAttribute('id') ?? '');
    expect(input.getAttribute('aria-describedby')).toContain(fieldErr?.getAttribute('id') ?? '');
    expect(trigger?.hasAttribute('data-custom-trigger')).toBe(true);
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');

    // Change value via input then reset form
    input.value = '06/22/2026';
    await userEvent(input, 'blur');
    const hidden = screen.querySelector('[data-leve-date-picker-hidden-input]') as HTMLInputElement;
    expect(hidden.value).toBe('2026-06-22');

    const form = screen.querySelector('form') as HTMLFormElement;
    const resetEvent = form.ownerDocument.createEvent('Event');
    resetEvent.initEvent('reset', true, true);
    const doc = form.ownerDocument;
    function listener(ev: Event) {
      for (const el of Array.from(screen.querySelectorAll('[on-document\\:reset]'))) {
        const li = (
          el as Element & {
            _qc_?: {
              li?: Array<
                [
                  string,
                  {
                    getFn: (
                      args: unknown[],
                      isConnected: () => boolean,
                    ) => (e: Event, node: Element) => unknown;
                  },
                ]
              >;
            };
          }
        )._qc_?.li;
        for (const [name, qrl] of li ?? []) {
          if (name === 'on-document:reset') {
            void qrl.getFn([el, ev], () => el.isConnected)(ev, el);
          }
        }
      }
    }
    doc.addEventListener('reset', listener, true);
    try {
      form.dispatchEvent(resetEvent);
    } finally {
      doc.removeEventListener('reset', listener, true);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
    await userEvent(screen, 'noop');

    expect(hidden.value).toBe('2026-06-15');
    expect(input.value).toBe('06/15/2026');
  });

  it('supports custom DatePicker.Footer, DatePicker.Close, and useDatePicker() actions', async () => {
    const CustomFooter = component$(() => {
      const picker = useDatePicker();
      return (
        <DatePicker.Footer>
          <span data-footer-status="">Selected: {picker.value.value ?? 'none'}</span>
          <button
            type="button"
            data-footer-reset=""
            onClick$={$(async () => {
              await picker.reset$();
            })}
          >
            Reset
          </button>
          <DatePicker.Close data-footer-apply="">Apply</DatePicker.Close>
        </DatePicker.Footer>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(
      <DatePicker.Root defaultValue="2026-06-15" closeOnSelect={false}>
        <DatePicker.Label>Booking</DatePicker.Label>
        <DatePicker.Control>
          <DatePicker.Input />
          <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content>
          <Calendar.Root>
            <EmbeddedCalendarGrid />
          </Calendar.Root>
          <CustomFooter />
        </DatePicker.Content>
      </DatePicker.Root>,
    );

    const footer = screen.querySelector('[data-leve-date-picker-footer]');
    const closeBtn = screen.querySelector('[data-leve-date-picker-close]');
    expect(footer?.getAttribute('data-state')).toBe('closed');
    expect(closeBtn?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('[data-footer-status]')?.textContent).toBe('Selected: 2026-06-15');

    // Open dialog, pick June 22 -> stays open because closeOnSelect={false}
    await userEvent('[data-leve-date-picker-trigger]', 'click');
    expect(footer?.getAttribute('data-state')).toBe('open');
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]', 'click');
    expect(screen.querySelector('[data-footer-status]')?.textContent).toBe('Selected: 2026-06-22');
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    // Reset reverts to defaultValue (2026-06-15) while staying open
    await userEvent('[data-footer-reset]', 'click');
    expect(screen.querySelector('[data-footer-status]')?.textContent).toBe('Selected: 2026-06-15');
    expect((screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement).value).toBe(
      '06/15/2026',
    );

    // Pick June 24, then click Apply (DatePicker.Close) to confirm and close
    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-24"]', 'click');
    await userEvent('[data-footer-apply]', 'click');
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('false');
    expect((screen.querySelector('[data-leve-date-picker-input]') as HTMLInputElement).value).toBe(
      '06/24/2026',
    );
  });

  it('guards wide typed date ranges and exits early on the first unavailable date', async () => {
    const calls: string[] = [];
    const hitEarly = await hasUnavailableDateInRange('2026-06-01', '2026-06-10', (date) => {
      calls.push(date);
      return date === '2026-06-02';
    });
    expect(hitEarly).toBe(true);
    expect(calls).toEqual(['2026-06-01', '2026-06-02']);
    expect(getDatesInRange('0001-01-01', '9999-12-31')).toEqual([]);

    wideRangeUnavailableCalls = 0;
    const { screen, render, userEvent } = await createDOM();
    await render(<WideRangePicker />);
    const endInput = screen.querySelector(
      '[data-leve-date-picker-input][data-index="1"]',
    ) as HTMLInputElement;
    endInput.value = '9999-12-31';
    await userEvent(endInput, 'blur');

    expect(wideRangeUnavailableCalls).toBeLessThanOrEqual(1);
    expect(screen.querySelector('[data-start]')?.textContent).toBe('0001-01-01');
    expect(screen.querySelector('[data-end]')?.textContent).toBe('');
  });

  it('supports uncontrolled defaultOpen and fires onOpenChange$', async () => {
    const UncontrolledOpen = component$(() => {
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <DatePicker.Root
            defaultOpen
            defaultFocusedDate="2026-06-15"
            onOpenChange$={$((open: boolean) => {
              log.value = [...log.value, open];
            })}
          >
            <DatePicker.Control>
              <DatePicker.Input />
              <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
            </DatePicker.Control>
            <DatePicker.Content>
              <Calendar.Root>
                <EmbeddedCalendarGrid />
              </Calendar.Root>
            </DatePicker.Content>
          </DatePicker.Root>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<UncontrolledOpen />);

    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'open',
    );
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]', 'click');
    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'closed',
    );
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');
  });

  it('supports controlled bind:open without firing onOpenChange$ on external updates', async () => {
    const ControlledOpen = component$(() => {
      const open = useSignal(true);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <DatePicker.Root
            bind:open={open}
            defaultFocusedDate="2026-06-15"
            onOpenChange$={$((next: boolean) => {
              log.value = [...log.value, next];
            })}
          >
            <DatePicker.Control>
              <DatePicker.Input />
              <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
            </DatePicker.Control>
            <DatePicker.Content>
              <Calendar.Root>
                <EmbeddedCalendarGrid />
              </Calendar.Root>
            </DatePicker.Content>
          </DatePicker.Root>
          <button
            type="button"
            class="external-toggle"
            onClick$={() => {
              open.value = !open.value;
            }}
          >
            Toggle
          </button>
          <output class="state">{String(open.value)}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledOpen />);

    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'open',
    );
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    await userEvent('[data-leve-date-picker-trigger]', 'click');
    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'closed',
    );
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-toggle', 'click');
    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'open',
    );
    expect(
      screen.querySelector('[data-leve-date-picker-trigger]')?.getAttribute('aria-expanded'),
    ).toBe('true');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]', 'click');
    expect(screen.querySelector('[data-leve-date-picker]')?.getAttribute('data-state')).toBe(
      'closed',
    );
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false,false]');
  });

  it('supports controlled bind:focusedDate bridged to nested Calendar.Root', async () => {
    const ControlledFocus = component$(() => {
      const focusedDate = useSignal('2026-06-15');
      const log = useSignal<string[]>([]);
      return (
        <div>
          <DatePicker.Root
            defaultOpen
            bind:focusedDate={focusedDate}
            onFocusedDateChange$={$((date: string) => {
              log.value = [...log.value, date];
            })}
          >
            <DatePicker.Control>
              <DatePicker.Input />
              <DatePicker.Trigger aria-label="Open calendar">📅</DatePicker.Trigger>
            </DatePicker.Control>
            <DatePicker.Content>
              <Calendar.Root>
                <EmbeddedCalendarGrid />
              </Calendar.Root>
            </DatePicker.Content>
          </DatePicker.Root>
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
