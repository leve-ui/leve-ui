import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { tourContextId } from './tour-context';

export type TourDescriptionProps = PropsOf<'p'>;

/**
 * Description text for the active tour step (`<p>`). Referenced by `Tour.Content`'s `aria-describedby`.
 * Renders the active step's `description` alongside any slotted children.
 */
export const TourDescription = component$<TourDescriptionProps>((props) => {
  const context = useContext(tourContextId);

  return (
    <p
      {...props}
      id={context.ids.description}
      data-leve-tour-description=""
      data-state={context.open.value ? 'open' : 'closed'}
    >
      <Slot />
      {context.currentStep.value?.description}
    </p>
  );
});
