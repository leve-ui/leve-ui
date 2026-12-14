import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { dateInputContextId } from './date-input-context';

export type DateInputLabelProps = PropsOf<'span'>;

/**
 * Accessible label for a `DateInput.Root` group.
 *
 * Automatically associated with `DateInput.Root` via `aria-labelledby`, and clicking
 * it moves focus to the first enabled `DateInput.Segment`.
 */
export const DateInputLabel = component$<DateInputLabelProps>((props) => {
  const context = useContext(dateInputContextId);

  const handleClick$ = $(() => {
    if (context.disabled.value) return;
    const root = context.rootRef.value;
    if (!root) return;
    const segments = Array.from(
      root.querySelectorAll<HTMLElement>('[data-leve-date-input-segment]'),
    ).filter(
      (el) => el.closest('[data-leve-date-input]') === root && !el.hasAttribute('data-disabled'),
    );
    segments[0]?.focus();
  });

  return (
    <span
      {...props}
      id={props.id ?? context.ids.label}
      onClick$={[handleClick$, props.onClick$]}
      data-leve-date-input-label=""
      data-state={context.state.value}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
    >
      <Slot />
    </span>
  );
});
