import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { HoverCard } from '@leve-ui/hover-card';
import styles from './controlled.css?inline';

export default component$(() => {
  useStyles$(styles);
  const open = useSignal(false);

  return (
    <div class="hover-card-controlled">
      <HoverCard.Root bind:open={open} class="hover-card-controlled-root">
        <HoverCard.Trigger href="#ada" class="hover-card-controlled-trigger">
          @ada
        </HoverCard.Trigger>
        {/* A preview only: the profile page has the same information */}
        <HoverCard.Content sideOffset={8} class="hover-card-controlled-content">
          <div class="hover-card-controlled-avatar" aria-hidden="true">
            AL
          </div>
          <div class="hover-card-controlled-body">
            <p class="hover-card-controlled-name">Ada Lovelace</p>
            <p class="hover-card-controlled-bio">Writes the first programs. Joined in 1843.</p>
            <a href="#ada" class="hover-card-controlled-link">
              View profile
            </a>
          </div>
          <HoverCard.Arrow class="hover-card-controlled-arrow" />
        </HoverCard.Content>
      </HoverCard.Root>
      <button
        type="button"
        class="hover-card-controlled-button"
        onClick$={() => {
          open.value = true;
        }}
      >
        Show
      </button>
      <button
        type="button"
        class="hover-card-controlled-button"
        onClick$={() => {
          open.value = false;
        }}
      >
        Hide
      </button>
      <span class="hover-card-controlled-status">State: {open.value ? 'open' : 'closed'}</span>
    </div>
  );
});
