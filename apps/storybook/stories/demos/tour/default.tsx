import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Tour, type TourStep } from '@leve-ui/tour';
import { LuPlus, LuSearch, LuShare2, LuX } from '@qwikest/icons/lucide';
import styles from './default.css?inline';

const steps: TourStep[] = [
  {
    id: 'search',
    target: '.tour-default-search',
    title: 'Search anything',
    description: 'Press here to filter projects and files across your workspace.',
    side: 'bottom',
  },
  {
    id: 'create',
    target: '.tour-default-create',
    title: 'Create a new item',
    description: 'Try clicking the highlighted button while the tour is open.',
    side: 'bottom',
  },
  {
    id: 'share',
    target: '.tour-default-share',
    title: 'Share with your team',
    description: 'Invite collaborators once your draft is ready.',
    side: 'bottom',
  },
];

export default component$(() => {
  useStyles$(styles);
  const createdCount = useSignal(0);

  return (
    <Tour.Root steps={steps} spotlightPadding={8} spotlightRadius={6} class="tour-default">
      <div class="tour-default-toolbar">
        <button type="button" class="tour-default-search">
          <LuSearch class="tour-default-icon" aria-hidden="true" />
          <span>Search</span>
        </button>
        <button
          type="button"
          class="tour-default-create"
          onClick$={() => {
            createdCount.value += 1;
          }}
        >
          <LuPlus class="tour-default-icon" aria-hidden="true" />
          <span>New ({createdCount.value})</span>
        </button>
        <button type="button" class="tour-default-share">
          <LuShare2 class="tour-default-icon" aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>

      <Tour.Trigger class="tour-default-trigger">Start tour</Tour.Trigger>

      <Tour.Backdrop class="tour-default-backdrop" />
      <Tour.Spotlight class="tour-default-spotlight" />
      <Tour.Content sideOffset={12} collisionPadding={16} class="tour-default-content">
        <div class="tour-default-header">
          <Tour.Progress class="tour-default-progress" />
          <Tour.Close class="tour-default-close" aria-label="Close">
            <LuX class="tour-default-icon" aria-hidden="true" />
          </Tour.Close>
        </div>
        <Tour.Title class="tour-default-title" />
        <Tour.Description class="tour-default-description" />
        <div class="tour-default-footer">
          <Tour.PrevTrigger class="tour-default-button">Back</Tour.PrevTrigger>
          <Tour.NextTrigger class="tour-default-button tour-default-button-primary">
            <span class="tour-default-next-label">Next</span>
            <span class="tour-default-done-label">Done</span>
          </Tour.NextTrigger>
        </div>
        {/* The library positions the arrow along the edge facing the target */}
        <Tour.Arrow class="tour-default-arrow" />
      </Tour.Content>
    </Tour.Root>
  );
});
