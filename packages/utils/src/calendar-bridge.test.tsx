import { $, component$, Slot, useComputed$, useContextProvider, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import {
  type DateRange,
  type DateSelectionMode,
  datePickerCalendarContextId,
  useDatePickerCalendarContext,
  type Weekday,
} from './calendar-bridge';

const TestBridgeConsumer = component$(() => {
  const bridge = useDatePickerCalendarContext();
  if (!bridge) {
    return <div data-bridge="none" />;
  }
  return (
    <div
      data-bridge="connected"
      data-mode={bridge.selectionMode.value}
      data-value={bridge.value.value ?? ''}
      data-range-start={bridge.rangeValue.value.start ?? ''}
      data-range-end={bridge.rangeValue.value.end ?? ''}
      data-focused={bridge.focusedDate.value}
      data-locale={bridge.locale.value}
      data-week-starts-on={bridge.weekStartsOn.value ?? ''}
      data-disabled={String(bridge.disabled.value)}
      data-readonly={String(bridge.readOnly.value)}
    >
      <button
        type="button"
        data-select-single=""
        onClick$={$(async () => {
          await bridge.setValue$('2026-05-15');
          await bridge.onSelectionComplete$();
        })}
      >
        Select single
      </button>
      <button
        type="button"
        data-select-range=""
        onClick$={$(async () => {
          await bridge.setRangeValue$({ start: '2026-05-10', end: '2026-05-20' });
          await bridge.onSelectionComplete$();
        })}
      >
        Select range
      </button>
    </div>
  );
});

const TestBridgeProvider = component$<{ mode?: DateSelectionMode }>(({ mode = 'single' }) => {
  const selectionMode = useComputed$<DateSelectionMode>(() => mode);
  const value = useSignal<string | null>(null);
  const rangeValue = useSignal<DateRange>({ start: null, end: null });
  const focusedDate = useSignal('2026-05-01');
  const min = useComputed$<string | undefined>(() => '2026-01-01');
  const max = useComputed$<string | undefined>(() => '2026-12-31');
  const locale = useComputed$(() => 'ja-JP');
  const weekStartsOn = useComputed$<Weekday | undefined>(() => 1);
  const disabled = useComputed$(() => false);
  const readOnly = useComputed$(() => false);
  const completedCount = useSignal(0);

  useContextProvider(datePickerCalendarContextId, {
    selectionMode,
    value,
    setValue$: $((next: string | null) => {
      value.value = next;
    }),
    rangeValue,
    setRangeValue$: $((next: DateRange) => {
      rangeValue.value = next;
    }),
    focusedDate,
    setFocusedDate$: $((next: string) => {
      focusedDate.value = next;
    }),
    min,
    max,
    locale,
    weekStartsOn,
    disabled,
    readOnly,
    clear$: $(() => {
      value.value = null;
      rangeValue.value = { start: null, end: null };
    }),
    reset$: $(() => {
      value.value = null;
      rangeValue.value = { start: null, end: null };
    }),
    onSelectionComplete$: $(() => {
      completedCount.value += 1;
    }),
  });

  return (
    <div data-provider="" data-completed={String(completedCount.value)}>
      <Slot />
    </div>
  );
});

describe('calendar-bridge', () => {
  it('returns null when rendered outside a DatePicker provider', async () => {
    const { screen, render } = await createDOM();
    await render(<TestBridgeConsumer />);
    expect(screen.querySelector('[data-bridge="none"]')).not.toBeNull();
  });

  it('connects consumer to provider signals and callbacks', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <TestBridgeProvider mode="single">
        <TestBridgeConsumer />
      </TestBridgeProvider>,
    );

    const consumer = screen.querySelector('[data-bridge="connected"]');
    expect(consumer?.getAttribute('data-mode')).toBe('single');
    expect(consumer?.getAttribute('data-locale')).toBe('ja-JP');
    expect(consumer?.getAttribute('data-week-starts-on')).toBe('1');
    expect(consumer?.getAttribute('data-focused')).toBe('2026-05-01');

    await userEvent('[data-select-single]', 'click');
    expect(consumer?.getAttribute('data-value')).toBe('2026-05-15');
    expect(screen.querySelector('[data-provider]')?.getAttribute('data-completed')).toBe('1');
  });

  it('supports range selection updates through the bridge', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <TestBridgeProvider mode="range">
        <TestBridgeConsumer />
      </TestBridgeProvider>,
    );

    const consumer = screen.querySelector('[data-bridge="connected"]');
    expect(consumer?.getAttribute('data-mode')).toBe('range');

    await userEvent('[data-select-range]', 'click');
    expect(consumer?.getAttribute('data-range-start')).toBe('2026-05-10');
    expect(consumer?.getAttribute('data-range-end')).toBe('2026-05-20');
    expect(screen.querySelector('[data-provider]')?.getAttribute('data-completed')).toBe('1');
  });
});
