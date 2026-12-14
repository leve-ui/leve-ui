import { component$, type PropsOf, Slot } from '@builder.io/qwik';

export type TourArrowProps = PropsOf<'div'>;

/**
 * Decorative arrow placed inside `Tour.Content` pointing toward the active target (`adr/0030`).
 * Hidden on centered (targetless) steps and hidden from assistive technologies with `aria-hidden="true"`.
 */
export const TourArrow = component$<TourArrowProps>((props) => {
  return (
    <div {...props} aria-hidden="true" data-leve-tour-arrow="">
      <Slot />
    </div>
  );
});
