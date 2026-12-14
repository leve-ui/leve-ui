import { component$, useStyles$ } from '@builder.io/qwik';
import { Tour, type TourStep } from '@leve-ui/tour';
import { LuX } from '@qwikest/icons/lucide';
import styles from './scroll-into-view.css?inline';

const steps: TourStep[] = [
  {
    id: 'top',
    target: '.tour-scroll-into-view-top',
    title: 'Top target',
    description: 'Advance to scroll automatically to the off-screen step below.',
  },
  {
    id: 'bottom',
    target: '.tour-scroll-into-view-bottom',
    title: 'Bottom target',
    description: 'The viewport scrolled to keep this target in view.',
    side: 'top',
  },
];

export default component$(() => {
  useStyles$(styles);

  return (
    <Tour.Root steps={steps} spotlightPadding={8} spotlightRadius={6} class="tour-scroll-into-view">
      <div class="tour-scroll-into-view-header">
        <div class="tour-scroll-into-view-box tour-scroll-into-view-top">Top section</div>
        <Tour.Trigger class="tour-scroll-into-view-trigger">Start tour</Tour.Trigger>
      </div>

      <div class="tour-scroll-into-view-spacer" />

      <div class="tour-scroll-into-view-box tour-scroll-into-view-bottom">Bottom section</div>

      <Tour.Backdrop class="tour-scroll-into-view-backdrop" />
      <Tour.Spotlight class="tour-scroll-into-view-spotlight" />
      <Tour.Content sideOffset={12} collisionPadding={16} class="tour-scroll-into-view-content">
        <div class="tour-scroll-into-view-dialog-header">
          <Tour.Progress class="tour-scroll-into-view-progress" />
          <Tour.Close class="tour-scroll-into-view-close" aria-label="Close">
            <LuX class="tour-scroll-into-view-icon" aria-hidden="true" />
          </Tour.Close>
        </div>
        <Tour.Title class="tour-scroll-into-view-title" />
        <Tour.Description class="tour-scroll-into-view-description" />
        <div class="tour-scroll-into-view-footer">
          <Tour.PrevTrigger class="tour-scroll-into-view-button">Back</Tour.PrevTrigger>
          <Tour.NextTrigger class="tour-scroll-into-view-button tour-scroll-into-view-button-primary">
            <span class="tour-scroll-into-view-next-label">Next</span>
            <span class="tour-scroll-into-view-done-label">Done</span>
          </Tour.NextTrigger>
        </div>
        <Tour.Arrow class="tour-scroll-into-view-arrow" />
      </Tour.Content>
    </Tour.Root>
  );
});
