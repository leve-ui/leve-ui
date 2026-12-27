import { $, component$, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { Field } from '@leve-ui/field';
import { Fieldset } from '@leve-ui/fieldset';
import { describe, expect, it, vi } from 'vitest';
import {
  formatMonthValueText,
  formatSegmentValue,
  getDaysInMonth,
  isDateOutOfRange,
  parseIsoDate,
  parsePastedDate,
  toIsoDate,
} from './date-utils';
import { DateInput, getDateInputSegments, useDateInput } from './index';

describe('date-utils', () => {
  it('returns locale-ordered segments from getDateInputSegments', () => {
    expect(getDateInputSegments('en-US')).toEqual([
      { type: 'month' },
      { type: 'literal', text: '/' },
      { type: 'day' },
      { type: 'literal', text: '/' },
      { type: 'year' },
    ]);

    expect(getDateInputSegments('ja-JP')).toEqual([
      { type: 'year' },
      { type: 'literal', text: '/' },
      { type: 'month' },
      { type: 'literal', text: '/' },
      { type: 'day' },
    ]);

    expect(getDateInputSegments('de-DE')).toEqual([
      { type: 'day' },
      { type: 'literal', text: '.' },
      { type: 'month' },
      { type: 'literal', text: '.' },
      { type: 'year' },
    ]);
  });

  it('parses and formats ISO dates strictly', () => {
    expect(parseIsoDate('2024-02-29')?.toString()).toBe('2024-02-29');
    expect(parseIsoDate('2025-02-29')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('not-a-date')).toBeNull();
    expect(parseIsoDate(null)).toBeNull();

    expect(toIsoDate(2026, 3, 5)).toBe('2026-03-05');
    expect(toIsoDate(2024, 2, 29)).toBe('2024-02-29');
    expect(toIsoDate(2025, 2, 29)).toBeNull();
    expect(toIsoDate(2026, null, 5)).toBeNull();
  });

  it('computes days in month including leap years and null year fallback', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2025, 2)).toBe(28);
    expect(getDaysInMonth(null, 2)).toBe(29);
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, null)).toBe(31);
  });

  it('formats segment values and localized month value text', () => {
    expect(formatSegmentValue('year', 2026)).toBe('2026');
    expect(formatSegmentValue('year', 5)).toBe('0005');
    expect(formatSegmentValue('month', 3)).toBe('03');
    expect(formatSegmentValue('day', 9)).toBe('09');
    expect(formatMonthValueText(12, 'en-US')).toBe('12 - December');
  });

  it('parses pasted ISO and locale-ordered dates strictly', () => {
    expect(parsePastedDate('2026-03-15', 'en-US')).toEqual({ year: 2026, month: 3, day: 15 });
    expect(parsePastedDate('3/15/2026', 'en-US')).toEqual({ year: 2026, month: 3, day: 15 });
    expect(parsePastedDate('2026/3/15', 'ja-JP')).toEqual({ year: 2026, month: 3, day: 15 });
    expect(parsePastedDate('15.03.2026', 'de-DE')).toEqual({ year: 2026, month: 3, day: 15 });
    expect(parsePastedDate('02/29/2025', 'en-US')).toBeNull();
    expect(parsePastedDate('2025-02-29', 'en-US')).toBeNull();
    expect(parsePastedDate('hello', 'en-US')).toBeNull();
    expect(parsePastedDate('２０２６／０３／１５', 'ja-JP')).toEqual({
      year: 2026,
      month: 3,
      day: 15,
    });
    expect(parsePastedDate('２０２６－０３－１５', 'en-US')).toEqual({
      year: 2026,
      month: 3,
      day: 15,
    });
    expect(parsePastedDate('１５．０３．２０２６', 'de-DE')).toEqual({
      year: 2026,
      month: 3,
      day: 15,
    });
  });

  it('evaluates min/max range bounds accurately', () => {
    expect(isDateOutOfRange('2026-03-15', '2026-03-01', '2026-03-31')).toBe(false);
    expect(isDateOutOfRange('2026-02-28', '2026-03-01', '2026-03-31')).toBe(true);
    expect(isDateOutOfRange('2026-04-01', '2026-03-01', '2026-03-31')).toBe(true);
    expect(isDateOutOfRange(null, '2026-03-01', '2026-03-31')).toBe(false);
  });
});

describe('DateInput', () => {
  it('renders all parts with expected roles, ARIA attributes, and data attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <DateInput.Root>
        <DateInput.Label>Birth date</DateInput.Label>
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
        <DateInput.HiddenInput name="birthDate" />
      </DateInput.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    const label = screen.querySelector('[data-leve-date-input-label]');
    const segments = Array.from(screen.querySelectorAll('[data-leve-date-input-segment]'));
    const literals = Array.from(screen.querySelectorAll('[data-leve-date-input-literal]'));
    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]');

    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.getAttribute('data-state')).toBe('empty');
    expect(label?.id).toBeTruthy();
    expect(root?.getAttribute('aria-labelledby')).toBe(label?.id);

    expect(segments).toHaveLength(3);
    expect(segments[0].getAttribute('role')).toBe('spinbutton');
    expect(segments[0].getAttribute('tabindex')).toBe('0');
    expect(segments[0].getAttribute('contenteditable')).toBe('true');
    expect(segments[0].getAttribute('inputmode')).toBe('numeric');
    expect(segments[0].getAttribute('aria-label')).toBe('Month');
    expect(segments[0].getAttribute('aria-valuemin')).toBe('1');
    expect(segments[0].getAttribute('aria-valuemax')).toBe('12');
    expect(segments[0].getAttribute('aria-valuenow')).toBeNull();
    expect(segments[0].getAttribute('aria-valuetext')).toBe('Empty');
    expect(segments[0].getAttribute('data-type')).toBe('month');
    expect(segments[0].getAttribute('data-placeholder')).toBe('');
    expect(segments[0].getAttribute('data-state')).toBe('empty');
    expect(segments[0].textContent).toBe('mm');

    expect(segments[1].getAttribute('aria-label')).toBe('Day');
    expect(segments[1].getAttribute('aria-valuemax')).toBe('31');
    expect(segments[1].textContent).toBe('dd');

    expect(segments[2].getAttribute('aria-label')).toBe('Year');
    expect(segments[2].getAttribute('aria-valuemax')).toBe('9999');
    expect(segments[2].textContent).toBe('yyyy');

    expect(literals).toHaveLength(2);
    expect(literals[0].getAttribute('aria-hidden')).toBe('true');
    expect(literals[0].textContent).toBe('/');

    expect(hidden?.getAttribute('aria-hidden')).toBe('true');
    expect(hidden?.getAttribute('tabindex')).toBe('-1');
    expect(hidden?.getAttribute('name')).toBe('birthDate');
    expect(hidden?.value).toBe('');
    expect(hidden?.style.position).toBe('absolute');
    expect(hidden?.style.opacity).toBe('0');
  });

  it('uses localized aria-label and aria-valuetext for ja-JP and filled values', async () => {
    const { screen, render } = await createDOM();
    await render(
      <DateInput.Root locale="ja-JP" defaultValue="2026-12-05">
        <DateInput.Label>日付</DateInput.Label>
        <DateInput.Segment type="year" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
      </DateInput.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    expect(root?.getAttribute('data-state')).toBe('filled');

    const year = screen.querySelector('[data-type="year"]');
    const month = screen.querySelector('[data-type="month"]');
    const day = screen.querySelector('[data-type="day"]');

    expect(year?.getAttribute('aria-label')).toBe('年');
    expect(year?.getAttribute('aria-valuenow')).toBe('2026');
    expect(year?.getAttribute('aria-valuetext')).toBe('2026');
    expect(year?.textContent).toBe('2026');
    expect(year?.getAttribute('data-placeholder')).toBeNull();
    expect(year?.getAttribute('data-state')).toBe('filled');

    expect(month?.getAttribute('aria-label')).toBe('月');
    expect(month?.getAttribute('aria-valuenow')).toBe('12');
    expect(month?.getAttribute('aria-valuetext')).toContain('12 -');
    expect(month?.textContent).toBe('12');

    expect(day?.getAttribute('aria-label')).toBe('日');
    expect(day?.getAttribute('aria-valuenow')).toBe('5');
    expect(day?.getAttribute('aria-valuetext')).toBe('05');
    expect(day?.textContent).toBe('05');
  });

  it('forwards arbitrary props and protects mandatory ARIA/data attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <DateInput.Root
        class="custom-root"
        data-testid="date-root"
        role="region"
        aria-label="Event date"
      >
        <DateInput.Segment type="month" class="custom-seg" role="textbox" placeholder="MM" />
        <DateInput.Literal class="custom-lit">/</DateInput.Literal>
      </DateInput.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    expect(root?.getAttribute('class')).toBe('custom-root');
    expect(root?.getAttribute('data-testid')).toBe('date-root');
    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.getAttribute('aria-label')).toBe('Event date');
    expect(root?.getAttribute('aria-labelledby')).toBeNull();

    const seg = screen.querySelector('[data-leve-date-input-segment]');
    expect(seg?.getAttribute('class')).toBe('custom-seg');
    expect(seg?.getAttribute('role')).toBe('spinbutton');
    expect(seg?.textContent).toBe('MM');

    const lit = screen.querySelector('[data-leve-date-input-literal]');
    expect(lit?.getAttribute('class')).toBe('custom-lit');
  });

  it('keeps partially entered segments when typing in uncontrolled mode', async () => {
    const changes: Array<string | null> = [];
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root
        aria-label="Date"
        onValueChange$={$((val: string | null) => {
          changes.push(val);
        })}
      >
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    const month = screen.querySelector('[data-type="month"]');
    const day = screen.querySelector('[data-type="day"]');
    const year = screen.querySelector('[data-type="year"]');

    await userEvent('[data-type="month"]', 'keydown', { key: '5' });
    expect(month?.textContent).toBe('05');
    expect(root?.getAttribute('data-state')).toBe('partial');
    expect(changes).toEqual([]);

    await userEvent('[data-type="day"]', 'keydown', { key: '9' });
    expect(month?.textContent).toBe('05');
    expect(day?.textContent).toBe('09');
    expect(root?.getAttribute('data-state')).toBe('partial');

    for (const d of ['2', '0', '2', '6']) {
      await userEvent('[data-type="year"]', 'keydown', { key: d });
    }
    expect(year?.textContent).toBe('2026');
    expect(root?.getAttribute('data-state')).toBe('filled');
    expect(changes[changes.length - 1]).toBe('2026-05-09');
  });

  it('supports controlled mode with bind:value and preserves partial edits', async () => {
    const Controlled = component$(() => {
      const value = useSignal<string | null>('2026-03-15');
      return (
        <div>
          <DateInput.Root bind:value={value} aria-label="Controlled date">
            <DateInput.Segment type="month" />
            <DateInput.Literal>/</DateInput.Literal>
            <DateInput.Segment type="day" />
            <DateInput.Literal>/</DateInput.Literal>
            <DateInput.Segment type="year" />
          </DateInput.Root>
          <button type="button" id="set-btn" onClick$={() => (value.value = '2027-08-20')}>
            Set
          </button>
          <button type="button" id="clear-btn" onClick$={() => (value.value = null)}>
            Clear
          </button>
          <output id="val">{value.value ?? 'null'}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2026');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('03');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('15');

    // External update syncs into segments
    await userEvent('#set-btn', 'click');
    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2027');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('08');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('20');

    // Clearing one segment commits null while preserving the remaining segments
    await userEvent('[data-type="day"]', 'keydown', { key: 'Backspace' });
    expect(screen.querySelector('#val')?.textContent).toBe('null');
    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2027');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('08');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('dd');
    expect(screen.querySelector('[data-leve-date-input]')?.getAttribute('data-state')).toBe(
      'partial',
    );

    // Re-set then externally clear to null wipes all segments
    await userEvent('#set-btn', 'click');
    await userEvent('#clear-btn', 'click');
    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('yyyy');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('mm');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('dd');
    expect(screen.querySelector('[data-leve-date-input]')?.getAttribute('data-state')).toBe(
      'empty',
    );
  });

  it('clamps day when changing year or month on leap-day and month-end dates', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root defaultValue="2024-02-29" aria-label="Leap date">
        <DateInput.Segment type="year" />
        <DateInput.Literal>-</DateInput.Literal>
        <DateInput.Segment type="month" />
        <DateInput.Literal>-</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.HiddenInput name="date" />
      </DateInput.Root>,
    );

    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]');
    expect(hidden?.value).toBe('2024-02-29');

    // 2024-02-29 -> ArrowUp on year -> 2025-02-28
    await userEvent('[data-type="year"]', 'keydown', { key: 'ArrowUp' });
    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2025');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('28');
    expect(screen.querySelector('[data-type="day"]')?.getAttribute('aria-valuemax')).toBe('28');
    expect(hidden?.value).toBe('2025-02-28');
  });

  it('marks out-of-range dates invalid via min/max without blocking edits', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root
        defaultValue="2026-06-15"
        min="2026-06-01"
        max="2026-06-30"
        aria-label="Bounded date"
      >
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    const month = screen.querySelector('[data-type="month"]');
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(root?.getAttribute('data-invalid')).toBeNull();

    // Move month to July (2026-07-15 > max 2026-06-30)
    await userEvent('[data-type="month"]', 'keydown', { key: 'ArrowUp' });
    expect(month?.textContent).toBe('07');
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(root?.getAttribute('data-invalid')).toBe('');
    expect(month?.getAttribute('aria-invalid')).toBe('true');
    expect(month?.getAttribute('data-invalid')).toBe('');

    // Move back to June -> valid again
    await userEvent('[data-type="month"]', 'keydown', { key: 'ArrowDown' });
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(root?.getAttribute('data-invalid')).toBeNull();
    expect(month?.getAttribute('aria-invalid')).toBeNull();
  });

  it('warns in dev and treats invalid ISO date props as null / undefined', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { screen, render } = await createDOM();
      await render(
        <DateInput.Root defaultValue="2025-02-29" min="bad-min" max="bad-max" aria-label="Date">
          <DateInput.Segment type="year" />
          <DateInput.Segment type="month" />
          <DateInput.Segment type="day" />
        </DateInput.Root>,
      );

      const root = screen.querySelector('[data-leve-date-input]');
      expect(root?.getAttribute('data-state')).toBe('empty');
      expect(root?.getAttribute('data-invalid')).toBeNull();
      expect(warnSpy).toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('applies disabled, readOnly, and required states and integrates with Field and Fieldset', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Fieldset.Root disabled>
        <Fieldset.Legend>Disabled fieldset</Fieldset.Legend>
        <Field.Root hasDescription invalid required readOnly>
          <DateInput.Root defaultValue="2026-03-15">
            <DateInput.Label>Start date</DateInput.Label>
            <DateInput.Segment type="month" />
            <DateInput.Literal>/</DateInput.Literal>
            <DateInput.Segment type="day" />
            <DateInput.Literal>/</DateInput.Literal>
            <DateInput.Segment type="year" />
            <DateInput.HiddenInput name="start" />
          </DateInput.Root>
          <Field.Description>Enter the start date.</Field.Description>
          <Field.ErrorMessage>Start date is invalid.</Field.ErrorMessage>
        </Field.Root>
      </Fieldset.Root>,
    );

    const root = screen.querySelector('[data-leve-date-input]');
    const label = screen.querySelector('[data-leve-date-input-label]');
    const desc = screen.querySelector('[data-leve-field-description]');
    const error = screen.querySelector('[data-leve-field-error-message]');
    const month = screen.querySelector('[data-type="month"]');
    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]');

    expect(root?.getAttribute('aria-labelledby')).toBe(label?.id);
    expect(root?.getAttribute('aria-describedby')).toContain(desc?.id);
    expect(root?.getAttribute('aria-describedby')).toContain(error?.id);
    expect(root?.getAttribute('aria-disabled')).toBe('true');
    expect(root?.getAttribute('aria-readonly')).toBeNull();
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(root?.getAttribute('data-disabled')).toBe('');
    expect(root?.getAttribute('data-readonly')).toBe('');
    expect(root?.getAttribute('data-invalid')).toBe('');

    expect(month?.getAttribute('tabindex')).toBe('-1');
    expect(month?.getAttribute('contenteditable')).toBeNull();
    expect(month?.getAttribute('aria-disabled')).toBe('true');
    expect(month?.getAttribute('aria-readonly')).toBe('true');
    expect(month?.getAttribute('aria-required')).toBe('true');
    expect(month?.getAttribute('aria-invalid')).toBe('true');

    expect(hidden?.disabled).toBe(true);
    expect(hidden?.required).toBe(true);

    // Disabled segments ignore key events
    await userEvent('[data-type="month"]', 'keydown', { key: 'ArrowUp' });
    expect(month?.textContent).toBe('03');
  });

  it('exposes context via useDateInput()', async () => {
    const Inspector = component$(() => {
      const ctx = useDateInput();
      return (
        <output id="ctx-out">
          {ctx.value.value ?? 'empty'}|{ctx.state.value}|{ctx.locale.value}
        </output>
      );
    });

    const { screen, render } = await createDOM();
    await render(
      <DateInput.Root defaultValue="2026-04-10" locale="ja-JP" aria-label="Date">
        <DateInput.Segment type="year" />
        <DateInput.Segment type="month" />
        <DateInput.Segment type="day" />
        <Inspector />
      </DateInput.Root>,
    );

    expect(screen.querySelector('#ctx-out')?.textContent).toBe('2026-04-10|filled|ja-JP');
  });

  it('handles 0 + 0 digit entry gracefully without committing 0', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root aria-label="Date">
        <DateInput.Segment type="month" />
        <DateInput.Segment type="day" />
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const month = screen.querySelector('[data-type="month"]');
    await userEvent('[data-type="month"]', 'keydown', { key: '0' });
    await userEvent('[data-type="month"]', 'keydown', { key: '0' });
    expect(month?.textContent).toBe('mm');
    expect(month?.getAttribute('aria-valuenow')).toBeNull();

    // Typing '5' afterwards commits '05'
    await userEvent('[data-type="month"]', 'keydown', { key: '5' });
    expect(month?.textContent).toBe('05');
    expect(month?.getAttribute('aria-valuenow')).toBe('5');
  });

  it('resets segments and HiddenInput on native form reset', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <form>
        <DateInput.Root defaultValue="2026-03-15" aria-label="Date">
          <DateInput.Segment type="month" />
          <DateInput.Literal>/</DateInput.Literal>
          <DateInput.Segment type="day" />
          <DateInput.Literal>/</DateInput.Literal>
          <DateInput.Segment type="year" />
          <DateInput.HiddenInput name="date" />
        </DateInput.Root>
      </form>,
    );

    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]');
    expect(hidden?.value).toBe('2026-03-15');

    await userEvent('[data-type="month"]', 'keydown', { key: 'ArrowUp' });
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('04');
    expect(hidden?.value).toBe('2026-04-15');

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
    await new Promise((r) => setTimeout(r, 25));
    await userEvent(screen, 'noop');

    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('03');
    expect(hidden?.value).toBe('2026-03-15');
  });

  it('reads synchronously captured __levePastedText on paste', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root aria-label="Date">
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
        <DateInput.HiddenInput name="date" />
      </DateInput.Root>,
    );

    await userEvent('[data-type="month"]', 'paste', {
      __levePastedText: '2026-11-24',
      clipboardData: {
        getData: () => '',
      },
    });

    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2026');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('11');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('24');
    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]');
    expect(hidden?.value).toBe('2026-11-24');
  });

  it('supports full-width digits and IME Process key fallbacks', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root aria-label="Date">
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const month = screen.querySelector('[data-type="month"]');
    const day = screen.querySelector('[data-type="day"]');

    // Full-width digits '５' -> month 05, '１' + '８' -> day 18
    await userEvent('[data-type="month"]', 'keydown', { key: '５' });
    expect(month?.textContent).toBe('05');

    await userEvent('[data-type="day"]', 'keydown', { key: '１' });
    await userEvent('[data-type="day"]', 'keydown', { key: '８' });
    expect(day?.textContent).toBe('18');

    // IME Process with shiftKey: true is ignored
    await userEvent('[data-type="month"]', 'keydown', {
      key: 'Process',
      code: 'Digit3',
      shiftKey: true,
    });
    expect(month?.textContent).toBe('05');

    // IME Process with Digit/Numpad and ArrowUp
    await userEvent('[data-type="month"]', 'keydown', {
      key: 'Process',
      code: 'Digit4',
      shiftKey: false,
    });
    expect(month?.textContent).toBe('04');

    await userEvent('[data-type="day"]', 'keydown', {
      key: 'Process',
      code: 'Numpad2',
      shiftKey: false,
    });
    expect(day?.textContent).toBe('02');

    await userEvent('[data-type="month"]', 'keydown', {
      key: 'Process',
      code: 'ArrowUp',
      shiftKey: false,
    });
    expect(month?.textContent).toBe('05');
  });

  it('supports pasting full-width dates', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root locale="ja-JP" aria-label="Date">
        <DateInput.Segment type="year" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.HiddenInput name="date" />
      </DateInput.Root>,
    );

    await userEvent('[data-type="year"]', 'paste', {
      __levePastedText: '２０２６／０３／１５',
      clipboardData: {
        getData: () => '',
      },
    });

    expect(screen.querySelector('[data-type="year"]')?.textContent).toBe('2026');
    expect(screen.querySelector('[data-type="month"]')?.textContent).toBe('03');
    expect(screen.querySelector('[data-type="day"]')?.textContent).toBe('15');
    expect(
      screen.querySelector<HTMLInputElement>('[data-leve-date-input-hidden-input]')?.value,
    ).toBe('2026-03-15');
  });

  it('focuses an enabled segment on mousedown on Literal or wrapper without hijacking nested buttons', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root aria-label="Date">
        <div class="control-wrapper">
          <DateInput.Segment type="month" />
          <DateInput.Literal>/</DateInput.Literal>
          <DateInput.Segment type="day" />
          <DateInput.Literal>/</DateInput.Literal>
          <DateInput.Segment type="year" />
          <button type="button" id="clear-btn">
            Clear
          </button>
        </div>
      </DateInput.Root>,
    );

    const month = screen.querySelector<HTMLElement>('[data-type="month"]');
    const literal = screen.querySelector<HTMLElement>('[data-leve-date-input-literal]');
    const wrapper = screen.querySelector<HTMLElement>('.control-wrapper');
    const clearBtn = screen.querySelector<HTMLElement>('#clear-btn');

    expect(month).not.toBeNull();
    expect(clearBtn).not.toBeNull();
    if (!month || !clearBtn) return;

    const focusSpy = vi.spyOn(month, 'focus');
    const buttonFocusSpy = vi.spyOn(clearBtn, 'focus');

    await userEvent(literal, 'mousedown', { button: 0, clientX: 0, target: literal });
    expect(focusSpy).toHaveBeenCalledTimes(1);

    await userEvent(wrapper, 'mousedown', { button: 0, clientX: 0, target: wrapper });
    expect(focusSpy).toHaveBeenCalledTimes(2);

    await userEvent(clearBtn, 'mousedown', { button: 0, clientX: 0, target: clearBtn });
    expect(focusSpy).toHaveBeenCalledTimes(2);
    expect(buttonFocusSpy).not.toHaveBeenCalled();
  });

  it('omits contenteditable when readOnly', async () => {
    const { screen, render } = await createDOM();
    await render(
      <DateInput.Root readOnly aria-label="Read-only date">
        <DateInput.Segment type="month" />
        <DateInput.Segment type="day" />
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const month = screen.querySelector('[data-type="month"]');
    expect(month?.getAttribute('tabindex')).toBe('0');
    expect(month?.getAttribute('aria-readonly')).toBe('true');
    expect(month?.getAttribute('contenteditable')).toBeNull();
  });

  it('handles beforeinput and input events for mobile keyboards and restores invalid DOM mutations', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <DateInput.Root aria-label="Date">
        <DateInput.Segment type="month" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="day" />
        <DateInput.Literal>/</DateInput.Literal>
        <DateInput.Segment type="year" />
      </DateInput.Root>,
    );

    const month = screen.querySelector<HTMLElement>('[data-type="month"]');
    const day = screen.querySelector<HTMLElement>('[data-type="day"]');
    expect(month).not.toBeNull();
    expect(day).not.toBeNull();
    if (!month || !day) return;

    // Android-style beforeinput insertText & deleteContentBackward
    await userEvent(month, 'beforeinput', { inputType: 'insertText', data: '５' });
    expect(month.textContent).toBe('05');

    await userEvent(month, 'beforeinput', { inputType: 'deleteContentBackward', data: null });
    expect(month.textContent).toBe('mm');

    // Non-cancelable composition input mutates DOM first; input handler extracts digit and restores DOM cleanly
    if (day.firstChild) {
      (day.firstChild as Text).data = 'dd1';
    }
    await userEvent(day, 'input', {
      inputType: 'insertCompositionText',
      data: '1',
    });
    expect(day.textContent).toBe('01');

    // Invalid letter mutation is reverted cleanly without breaking Qwik text updates
    if (day.firstChild) {
      (day.firstChild as Text).data = '01a';
    }
    await userEvent(day, 'input', {
      inputType: 'insertCompositionText',
      data: 'a',
    });
    expect(day.textContent).toBe('01');

    // IME Process + Digit5 keydown followed by input('５') does not double-type '5'
    await userEvent(month, 'keydown', { key: 'Process', code: 'Digit5', shiftKey: false });
    await userEvent(month, 'input', { inputType: 'insertCompositionText', data: '５' });
    expect(month.textContent).toBe('05');
  });
});
