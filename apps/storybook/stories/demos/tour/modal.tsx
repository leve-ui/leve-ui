import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Tour, type TourStep } from '@leve-ui/tour';
import { LuX } from '@qwikest/icons/lucide';
import styles from './modal.css?inline';

const steps: TourStep[] = [
  {
    id: 'action',
    target: '.tour-modal-action',
    title: 'Modal step',
    description: 'Focus stays trapped inside the dialog, and clicks on the target are blocked.',
  },
  {
    id: 'settings',
    target: '.tour-modal-settings',
    title: 'Project settings',
    description: 'Click the dimmed backdrop or press Escape to exit the modal tour.',
  },
];

export default component$(() => {
  useStyles$(styles);
  const targetClicks = useSignal(0);

  return (
    <Tour.Root steps={steps} modal spotlightPadding={8} spotlightRadius={6} class="tour-modal">
      <div class="tour-modal-row">
        <button
          type="button"
          class="tour-modal-action"
          onClick$={() => {
            targetClicks.value += 1;
          }}
        >
          Blocked target ({targetClicks.value})
        </button>
        <button type="button" class="tour-modal-settings">
          Settings
        </button>
      </div>

      <Tour.Trigger class="tour-modal-trigger">Start modal tour</Tour.Trigger>

      <Tour.Backdrop class="tour-modal-backdrop" />
      <Tour.Spotlight class="tour-modal-spotlight" />
      <Tour.Content
        sideOffset={12}
        collisionPadding={16}
        closeOnOutsideClick
        class="tour-modal-content"
      >
        <div class="tour-modal-header">
          <Tour.Progress class="tour-modal-progress" />
          <Tour.Close class="tour-modal-close" aria-label="Close">
            <LuX class="tour-modal-icon" aria-hidden="true" />
          </Tour.Close>
        </div>
        <Tour.Title class="tour-modal-title" />
        <Tour.Description class="tour-modal-description" />
        <div class="tour-modal-footer">
          <Tour.PrevTrigger class="tour-modal-button">Back</Tour.PrevTrigger>
          <Tour.NextTrigger class="tour-modal-button tour-modal-button-primary">
            <span class="tour-modal-next-label">Next</span>
            <span class="tour-modal-done-label">Done</span>
          </Tour.NextTrigger>
        </div>
        <Tour.Arrow class="tour-modal-arrow" />
      </Tour.Content>
    </Tour.Root>
  );
});
