import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Tour, type TourStep } from '@leve-ui/tour';
import { LuX } from '@qwikest/icons/lucide';
import styles from './controlled.css?inline';

const steps: TourStep[] = [
  {
    id: 'profile',
    target: '.tour-controlled-profile',
    title: 'Profile settings',
    description: 'Update your display name and avatar here.',
  },
  {
    id: 'billing',
    target: '.tour-controlled-billing',
    title: 'Billing plan',
    description: 'Review usage and manage invoices.',
  },
  {
    id: 'api',
    target: '.tour-controlled-api',
    title: 'API keys',
    description: 'Generate tokens for external integrations.',
  },
];

export default component$(() => {
  useStyles$(styles);
  const open = useSignal(false);
  const step = useSignal(0);
  const completed = useSignal(false);

  return (
    <Tour.Root
      steps={steps}
      bind:open={open}
      bind:step={step}
      onComplete$={() => {
        completed.value = true;
      }}
      spotlightPadding={8}
      spotlightRadius={6}
      class="tour-controlled"
    >
      <div class="tour-controlled-targets">
        <span class="tour-controlled-chip tour-controlled-profile">Profile</span>
        <span class="tour-controlled-chip tour-controlled-billing">Billing</span>
        <span class="tour-controlled-chip tour-controlled-api">API Keys</span>
      </div>

      <div class="tour-controlled-controls">
        <button
          type="button"
          class="tour-controlled-button"
          onClick$={() => {
            completed.value = false;
            step.value = 0;
            open.value = true;
          }}
        >
          Open at step 1
        </button>
        <button
          type="button"
          class="tour-controlled-button"
          onClick$={() => {
            completed.value = false;
            step.value = 1;
            open.value = true;
          }}
        >
          Open at step 2
        </button>
      </div>

      <p class="tour-controlled-status" data-testid="tour-controlled-status">
        {`Step: ${step.value + 1} / ${steps.length} · ${completed.value ? 'Completed' : 'In progress'}`}
      </p>

      <Tour.Backdrop class="tour-controlled-backdrop" />
      <Tour.Spotlight class="tour-controlled-spotlight" />
      <Tour.Content sideOffset={12} collisionPadding={16} class="tour-controlled-content">
        <div class="tour-controlled-header">
          <Tour.Progress class="tour-controlled-progress" />
          <Tour.Close class="tour-controlled-close" aria-label="Close">
            <LuX class="tour-controlled-icon" aria-hidden="true" />
          </Tour.Close>
        </div>
        <Tour.Title class="tour-controlled-title" />
        <Tour.Description class="tour-controlled-description" />
        <div class="tour-controlled-footer">
          <Tour.PrevTrigger class="tour-controlled-button">Back</Tour.PrevTrigger>
          <Tour.NextTrigger class="tour-controlled-button tour-controlled-button-primary">
            {step.value === steps.length - 1 ? 'Finish' : 'Next'}
          </Tour.NextTrigger>
        </div>
        <Tour.Arrow class="tour-controlled-arrow" />
      </Tour.Content>
    </Tour.Root>
  );
});
