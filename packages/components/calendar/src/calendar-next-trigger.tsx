import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { type CalendarStep, calendarContextId } from './calendar-context';
import { canNavigateNext } from './calendar-math';

export type CalendarNextTriggerProps = PropsOf<'button'> & {
  /**
   * Amount to move forward when clicked.
   * @default 'month'
   */
  step?: CalendarStep;
};

/** Button that moves the calendar forward by one month or one year. */
export const CalendarNextTrigger = component$<CalendarNextTriggerProps>(
  ({ step, onClick$, ...props }) => {
    const context = useContext(calendarContextId);
    const resolvedStep = step ?? 'month';
    const isDisabled =
      context.disabled.value ||
      Boolean(props.disabled) ||
      !canNavigateNext(
        context.visibleMonth.value,
        resolvedStep,
        context.max.value,
        context.numberOfMonths.value,
      );

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      await context.navigate$(1, step ?? 'month');
    });

    return (
      <button
        {...props}
        type="button"
        disabled={isDisabled}
        onClick$={[handleClick$, onClick$]}
        data-leve-calendar-next-trigger=""
        data-step={resolvedStep}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </button>
    );
  },
);
