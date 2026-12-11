import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { calendarContextId } from './calendar-context';

export type CalendarFooterProps = PropsOf<'div'>;

/**
 * Custom footer container rendered below `Calendar.Grid`.
 * Accepts arbitrary text, status readouts, or action buttons using `useCalendar()`.
 */
export const CalendarFooter = component$<CalendarFooterProps>((props) => {
  const context = useContext(calendarContextId);

  return (
    <div
      {...props}
      data-leve-calendar-footer=""
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
    >
      <Slot />
    </div>
  );
});
