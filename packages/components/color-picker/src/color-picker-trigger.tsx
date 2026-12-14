import { $, type Component, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerTriggerProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

/**
 * Button that opens and closes `ColorPicker.Content`.
 * Outputs `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls` pointing to `ColorPicker.Content`.
 * Supports rendering another element or Qwik component via the `as` prop (`adr/0038`).
 */
export const ColorPickerTrigger = component$<ColorPickerTriggerProps>(
  ({ as: Component = 'button', type, onClick$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const Element = Component as 'button';
    const isDisabled = context.disabled.value || context.readOnly.value || Boolean(props.disabled);

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      await context.setOpen$(!context.open.value);
    });

    return (
      <Element
        {...props}
        type={Component === 'button' ? (type ?? 'button') : type}
        id={props.id ?? context.ids.trigger}
        disabled={isDisabled}
        aria-haspopup="dialog"
        aria-expanded={context.open.value ? 'true' : 'false'}
        aria-controls={context.ids.content}
        onClick$={[handleClick$, onClick$]}
        data-leve-color-picker-trigger=""
        data-state={context.open.value ? 'open' : 'closed'}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </Element>
    );
  },
);
