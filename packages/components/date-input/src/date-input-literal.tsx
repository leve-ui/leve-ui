import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { dateInputContextId } from './date-input-context';

export type DateInputLiteralProps = PropsOf<'span'>;

/**
 * Decorative separator between date segments (such as `"/"` or `"."`).
 *
 * Hidden from assistive technologies with `aria-hidden="true"`.
 */
export const DateInputLiteral = component$<DateInputLiteralProps>((props) => {
  const context = useContext(dateInputContextId, null);

  return (
    <span
      {...props}
      aria-hidden="true"
      data-leve-date-input-literal=""
      data-state={context?.state.value}
      data-disabled={dataAttr(Boolean(context?.disabled.value))}
      data-readonly={dataAttr(Boolean(context?.readOnly.value))}
      data-invalid={dataAttr(Boolean(context?.invalid.value))}
    >
      <Slot />
    </span>
  );
});
