import { $, type Component, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { tourContextId } from './tour-context';

export type TourTriggerProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

/**
 * Button that toggles the tour open or closed.
 * Outputs `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls` pointing to `Tour.Content`.
 */
export const TourTrigger = component$<TourTriggerProps>(
  ({ as: Component = 'button', type, onClick$, ...props }) => {
    const context = useContext(tourContextId);
    const Element = Component as 'button';
    const toggle$ = $(() => context.setOpen$(!context.open.value));

    return (
      <Element
        {...props}
        type={Component === 'button' ? (type ?? 'button') : type}
        id={context.ids.trigger}
        aria-haspopup="dialog"
        aria-expanded={context.open.value ? 'true' : 'false'}
        aria-controls={context.ids.content}
        onClick$={[toggle$, onClick$]}
        data-leve-tour-trigger=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
      </Element>
    );
  },
);
