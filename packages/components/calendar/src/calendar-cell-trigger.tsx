import { $, component$, type PropsOf, Slot, sync$, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { calendarCellContextId, calendarContextId } from './calendar-context';
import { formatFullDateLabel } from './calendar-math';

type GridWithFocusStamp = HTMLElement & { __leveFocusDate?: string | null };

export type CalendarCellTriggerProps = PropsOf<'button'>;

/**
 * Interactive day button (`<button type="button">`) inside `Calendar.Cell`.
 *
 * Uses roving `tabIndex` (`0` for the focused in-month day, `-1` for all others).
 * Unavailable and out-of-range days use `aria-disabled="true"` rather than native `disabled`
 * so keyboard navigation can still reach and announce them per WAI-ARIA APG.
 */
export const CalendarCellTrigger = component$<CalendarCellTriggerProps>(
  ({ onClick$, onFocus$, onPointerEnter$, ...props }) => {
    const calendar = useContext(calendarContextId);
    const cell = useContext(calendarCellContextId);

    const handleClick$ = $(async () => {
      await calendar.selectDate$(cell.date.value);
    });

    const markFocusSync$ = sync$((_event: FocusEvent, element: HTMLElement) => {
      const grid = element.closest('[data-leve-calendar-grid]') as GridWithFocusStamp | null;
      if (grid) {
        grid.__leveFocusDate = element.getAttribute('data-date');
      }
    });

    const handleFocus$ = $(async (_event: FocusEvent, element: HTMLElement) => {
      // Ignore stale async focus callbacks after focus moved or a navigation keydown superseded it
      if (element.ownerDocument.activeElement !== element) return;
      const grid = element.closest('[data-leve-calendar-grid]') as GridWithFocusStamp | null;
      if (grid && grid.__leveFocusDate !== cell.date.value) return;
      if (!cell.outsideMonth.value && calendar.focusedDate.value !== cell.date.value) {
        await calendar.focusDate$(cell.date.value, false);
      }
      if (
        calendar.selectionMode.value === 'range' &&
        calendar.rangeValue.value.start !== null &&
        calendar.rangeValue.value.end === null
      ) {
        calendar.hoveredDate.value = cell.date.value;
      }
    });

    const handlePointerEnter$ = $(() => {
      if (calendar.selectionMode.value === 'range') {
        calendar.hoveredDate.value = cell.date.value;
      }
    });

    const fullLabel = formatFullDateLabel(cell.date.value, calendar.locale.value);
    const isAriaDisabled = cell.disabled.value || cell.unavailable.value;
    const isTabStop = cell.focused.value && !cell.outsideMonth.value && !calendar.disabled.value;

    return (
      <button
        {...props}
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        disabled={calendar.disabled.value}
        aria-label={props['aria-label'] ?? fullLabel}
        aria-current={cell.today.value ? 'date' : undefined}
        aria-disabled={isAriaDisabled ? 'true' : undefined}
        onClick$={[handleClick$, onClick$]}
        onFocus$={[markFocusSync$, handleFocus$, onFocus$]}
        onPointerEnter$={[handlePointerEnter$, onPointerEnter$]}
        data-leve-calendar-cell-trigger=""
        data-date={cell.date.value}
        data-state={cell.selected.value ? 'selected' : 'unselected'}
        data-selected={dataAttr(cell.selected.value)}
        data-today={dataAttr(cell.today.value)}
        data-outside-month={dataAttr(cell.outsideMonth.value)}
        data-disabled={dataAttr(cell.disabled.value)}
        data-unavailable={dataAttr(cell.unavailable.value)}
        data-in-range={dataAttr(cell.inRange.value)}
        data-range-start={dataAttr(cell.rangeStart.value)}
        data-range-end={dataAttr(cell.rangeEnd.value)}
        data-focused={dataAttr(cell.focused.value)}
      >
        <Slot />
      </button>
    );
  },
);
