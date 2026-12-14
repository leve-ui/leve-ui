import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { tourContextId } from './tour-context';

export type TourSpotlightProps = PropsOf<'div'>;

/**
 * Highlight frame positioned over the active step's target element in the top layer (`popover="manual"`).
 * Set `background: transparent` in your CSS to override the browser's `[popover]` default background.
 * Hidden from assistive technologies with `aria-hidden="true"`.
 */
export const TourSpotlight = component$<TourSpotlightProps>((props) => {
  const context = useContext(tourContextId);
  const anchored = Boolean(context.currentStep.value?.target);

  return (
    <div
      {...props}
      id={context.ids.spotlight}
      popover="manual"
      aria-hidden="true"
      data-leve-tour-spotlight=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-anchored={dataAttr(anchored)}
    >
      <Slot />
    </div>
  );
});
