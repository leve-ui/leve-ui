import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { scrollAreaContextId } from './scroll-area-context';

export type ScrollAreaContentProps = PropsOf<'div'>;

/**
 * Inner content wrapper inside `Viewport` observed by `ResizeObserver` for size changes.
 */
export const ScrollAreaContent = component$<ScrollAreaContentProps>((props) => {
  const context = useContext(scrollAreaContextId);

  return (
    <div {...props} ref={context.contentRef} data-leve-scroll-area-content="">
      <Slot />
    </div>
  );
});
