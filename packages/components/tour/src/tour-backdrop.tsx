import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { tourContextId } from './tour-context';

export type TourBackdropProps = PropsOf<'div'>;

/**
 * Full-viewport dimmed backdrop layer rendered in the top layer with `popover="manual"` (`adr/0029`).
 * When the active step has a target, the library applies an SVG `clip-path` cutout around the spotlight area.
 * Hidden from assistive technologies with `aria-hidden="true"`.
 */
export const TourBackdrop = component$<TourBackdropProps>((props) => {
  const context = useContext(tourContextId);

  return (
    <div
      {...props}
      id={context.ids.backdrop}
      popover="manual"
      aria-hidden="true"
      data-leve-tour-backdrop=""
      data-state={context.open.value ? 'open' : 'closed'}
    >
      <Slot />
    </div>
  );
});
