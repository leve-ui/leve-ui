import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Tour, type TourStep } from '@leve-ui/tour';
import { LuX } from '@qwikest/icons/lucide';
import styles from './centered.css?inline';

export default component$(() => {
  useStyles$(styles);
  const publishRef = useSignal<HTMLButtonElement>();

  const steps: TourStep[] = [
    {
      id: 'welcome',
      title: 'Welcome aboard',
      description: 'Steps without a target appear centered in the viewport.',
    },
    {
      id: 'publish',
      target: publishRef,
      title: 'Publish changes',
      description: 'You can also reference target elements directly with a Qwik signal.',
      side: 'bottom',
    },
    {
      id: 'complete',
      title: 'All set',
      description: 'Close the tour whenever you are ready to start building.',
    },
  ];

  return (
    <Tour.Root steps={steps} spotlightPadding={8} spotlightRadius={6} class="tour-centered">
      <div class="tour-centered-actions">
        <button ref={publishRef} type="button" class="tour-centered-target">
          Publish
        </button>
        <Tour.Trigger class="tour-centered-trigger">Start tour</Tour.Trigger>
      </div>

      <Tour.Backdrop class="tour-centered-backdrop" />
      <Tour.Spotlight class="tour-centered-spotlight" />
      <Tour.Content sideOffset={12} collisionPadding={16} class="tour-centered-content">
        <div class="tour-centered-header">
          <Tour.Progress class="tour-centered-progress" />
          <Tour.Close class="tour-centered-close" aria-label="Close">
            <LuX class="tour-centered-icon" aria-hidden="true" />
          </Tour.Close>
        </div>
        <Tour.Title class="tour-centered-title" />
        <Tour.Description class="tour-centered-description" />
        <div class="tour-centered-footer">
          <Tour.PrevTrigger class="tour-centered-button">Back</Tour.PrevTrigger>
          <Tour.NextTrigger class="tour-centered-button tour-centered-button-primary">
            <span class="tour-centered-next-label">Next</span>
            <span class="tour-centered-done-label">Done</span>
          </Tour.NextTrigger>
        </div>
        <Tour.Arrow class="tour-centered-arrow" />
      </Tour.Content>
    </Tour.Root>
  );
});
