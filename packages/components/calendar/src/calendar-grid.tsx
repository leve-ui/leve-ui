import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  Slot,
  sync$,
  useContext,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr, escapeCssAttrValue } from '@leve-ui/utils';
import { calendarContextId, getGridId, getHeadingId } from './calendar-context';
import { clampDate, endOfWeekIso, ISO_DATE_RE, shiftDate, startOfWeekIso } from './calendar-math';

export type CalendarGridProps = PropsOf<'table'> & {
  /**
   * Month offset from `visibleMonth` for multi-month calendars.
   * @default 0
   */
  offset?: number;
};

/**
 * Date grid (`<table role="grid">`) implementing the WAI-ARIA APG Date Picker Dialog
 * keyboard interactions and roving focus across days and month boundaries.
 */
export const CalendarGrid = component$<CalendarGridProps>(
  ({ offset = 0, onKeyDown$, onPointerLeave$, ...props }) => {
    const context = useContext(calendarContextId);
    const ref = useSignal<HTMLElement>();
    const gridId = props.id ?? getGridId(context.ids, offset);
    const headingId = getHeadingId(context.ids, offset);

    // Move DOM focus to the newly focused cell trigger after cross-month keyboard navigation
    useTask$(({ track, cleanup }) => {
      const request = track(() => context.focusRequestCounter.value);
      if (getPlatform().isServer || request === 0) return;
      let cancelled = false;
      let raf: number | undefined;
      function focusTarget() {
        if (cancelled) return;
        const targetDate = context.focusedDate.value;
        const table = ref.value;
        if (!table || !ISO_DATE_RE.test(targetDate)) return;
        const trigger = table.querySelector<HTMLElement>(
          `[data-leve-calendar-cell-trigger][data-date="${escapeCssAttrValue(targetDate)}"]:not([data-outside-month])`,
        );
        trigger?.focus();
      }
      if (typeof requestAnimationFrame === 'function') {
        raf = requestAnimationFrame(focusTarget);
      } else {
        queueMicrotask(focusTarget);
      }
      cleanup(() => {
        cancelled = true;
        if (raf !== undefined && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(raf);
        }
      });
    });

    const preventDefault$ = sync$((event: KeyboardEvent, element: HTMLElement) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[data-leve-calendar-cell-trigger]')) return;
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown':
        case 'Home':
        case 'End':
        case 'PageUp':
        case 'PageDown':
          event.preventDefault();
          // Synchronously invalidate any queued async cell focus handler from before this keydown
          (element as HTMLElement & { __leveFocusDate?: string | null }).__leveFocusDate = null;
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          break;
      }
    });

    const handleKeyDown$ = $(async (event: KeyboardEvent, element: HTMLElement) => {
      if (context.disabled.value) return;
      const target = event.target as HTMLElement | null;
      const cellTrigger = target?.closest?.('[data-leve-calendar-cell-trigger]');
      if (!cellTrigger) return;

      const current = cellTrigger.getAttribute('data-date') ?? context.focusedDate.value;
      const isRtl =
        typeof getComputedStyle === 'function' && getComputedStyle(element).direction === 'rtl';

      let nextDate: string | null = null;
      switch (event.key) {
        case 'ArrowLeft':
          nextDate = shiftDate(current, { days: isRtl ? 1 : -1 });
          break;
        case 'ArrowRight':
          nextDate = shiftDate(current, { days: isRtl ? -1 : 1 });
          break;
        case 'ArrowUp':
          nextDate = shiftDate(current, { weeks: -1 });
          break;
        case 'ArrowDown':
          nextDate = shiftDate(current, { weeks: 1 });
          break;
        case 'Home':
          nextDate = startOfWeekIso(current, context.locale.value, context.weekStartsOn.value);
          break;
        case 'End':
          nextDate = endOfWeekIso(current, context.locale.value, context.weekStartsOn.value);
          break;
        case 'PageUp':
          nextDate = shiftDate(current, event.shiftKey ? { years: -1 } : { months: -1 });
          break;
        case 'PageDown':
          nextDate = shiftDate(current, event.shiftKey ? { years: 1 } : { months: 1 });
          break;
        case 'Enter':
        case ' ':
          await context.selectDate$(current);
          return;
        case 'Escape':
          await context.cancelRangeSelection$();
          return;
      }

      if (nextDate) {
        const clamped = clampDate(nextDate, context.min.value, context.max.value);
        if (!ISO_DATE_RE.test(clamped)) return;
        // Same-month move: update focusedDate first so onFocus$ sees the synced state, then focus directly
        const targetTrigger = element.querySelector<HTMLElement>(
          `[data-leve-calendar-cell-trigger][data-date="${escapeCssAttrValue(clamped)}"]:not([data-outside-month])`,
        );
        if (targetTrigger) {
          await context.focusDate$(clamped, false);
          targetTrigger.focus();
        } else {
          await context.focusDate$(clamped, true);
        }
      }
    });

    const handlePointerLeave$ = $(() => {
      context.hoveredDate.value = null;
    });

    return (
      <table
        {...props}
        ref={ref}
        id={gridId}
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: WAI-ARIA APG Date Picker Dialog uses <table role="grid">
        role="grid"
        aria-labelledby={props['aria-labelledby'] ?? headingId}
        aria-multiselectable={context.selectionMode.value === 'range' ? 'true' : undefined}
        aria-disabled={context.disabled.value ? 'true' : undefined}
        aria-readonly={context.readOnly.value ? 'true' : undefined}
        onKeyDown$={[preventDefault$, handleKeyDown$, onKeyDown$]}
        onPointerLeave$={[handlePointerLeave$, onPointerLeave$]}
        data-leve-calendar-grid=""
        data-disabled={dataAttr(context.disabled.value)}
        data-readonly={dataAttr(context.readOnly.value)}
      >
        <Slot />
      </table>
    );
  },
);
