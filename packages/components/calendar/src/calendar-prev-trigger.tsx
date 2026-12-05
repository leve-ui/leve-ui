import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { type CalendarStep, calendarContextId } from './calendar-context';
import { canNavigatePrev } from './calendar-math';

export type CalendarPrevTriggerProps = PropsOf<'button'> & {
  /**
   * Amount to move backward when clicked.
   * @default 'month'
   */
  step?: CalendarStep;
};

/** Button that moves the calendar backward by one month or one year. */
export const CalendarPrevTrigger = component$<CalendarPrevTriggerProps>(
  ({ step, onClick$, ...props }) => {
    const context = useContext(calendarContextId);
    const resolvedStep = step ?? 'month';
    const isDisabled =
      context.disabled.value ||
      Boolean(props.disabled) ||
      !canNavigatePrev(context.visibleMonth.value, resolvedStep, context.min.value);

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      await context.navigate$(-1, step ?? 'month');
    });

    return (
      <button
        {...props}
        type="button"
        disabled={isDisabled}
        onClick$={[handleClick$, onClick$]}
        data-leve-calendar-prev-trigger=""
        data-step={resolvedStep}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </button>
    );
  },
);
