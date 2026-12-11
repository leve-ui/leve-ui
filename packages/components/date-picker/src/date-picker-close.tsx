import { $, type Component, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { datePickerContextId } from './date-picker-context';

export type DatePickerCloseProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

/**
 * Button that closes the `DatePicker.Content` dialog and restores focus to `DatePicker.Trigger`.
 * Commonly placed inside a custom footer (for example as a Confirm / Apply or Cancel button
 * when `closeOnSelect={false}`). Supports `as` (`adr/0038`).
 */
export const DatePickerClose = component$<DatePickerCloseProps>(
  ({ as: Component = 'button', type, onClick$, ...props }) => {
    const context = useContext(datePickerContextId);
    const Element = Component as 'button';
    const close$ = $(async () => {
      await context.setOpen$(false);
    });

    return (
      <Element
        {...props}
        type={Component === 'button' ? (type ?? 'button') : type}
        onClick$={[close$, onClick$]}
        data-leve-date-picker-close=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
      </Element>
    );
  },
);
