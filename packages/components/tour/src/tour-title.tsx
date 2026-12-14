import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { tourContextId } from './tour-context';

export type TourTitleProps = PropsOf<'h2'>;

/**
 * Heading for the active tour step (`<h2>`). Referenced by `Tour.Content`'s `aria-labelledby`.
 * Renders the active step's `title` alongside any slotted children.
 */
export const TourTitle = component$<TourTitleProps>((props) => {
  const context = useContext(tourContextId);

  return (
    <h2
      {...props}
      id={context.ids.title}
      data-leve-tour-title=""
      data-state={context.open.value ? 'open' : 'closed'}
    >
      <Slot />
      {context.currentStep.value?.title}
    </h2>
  );
});
