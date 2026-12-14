import { $, type Component, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { tourContextId } from './tour-context';

export type TourCloseProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

/**
 * Button that closes the tour without invoking `onComplete$`.
 * Give icon-only close buttons an `aria-label`.
 */
export const TourClose = component$<TourCloseProps>(
  ({ as: Component = 'button', type, onClick$, ...props }) => {
    const context = useContext(tourContextId);
    const Element = Component as 'button';
    const close$ = $(() => context.close$());

    return (
      <Element
        {...props}
        type={Component === 'button' ? (type ?? 'button') : type}
        onClick$={[close$, onClick$]}
        data-leve-tour-close=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
      </Element>
    );
  },
);
