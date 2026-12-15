import { component$, useStyles$ } from '@builder.io/qwik';
import { HoverCard } from '@leve-ui/hover-card';
import styles from './default.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <div class="hover-card-default">
      Reviewed by{' '}
      <HoverCard.Root class="hover-card-default-root">
        <HoverCard.Trigger href="#ada" class="hover-card-default-trigger">
          @ada
        </HoverCard.Trigger>
        {/* A preview only: the profile page has the same information */}
        <HoverCard.Content sideOffset={8} class="hover-card-default-content">
          <div class="hover-card-default-avatar" aria-hidden="true">
            AL
          </div>
          <div class="hover-card-default-body">
            <p class="hover-card-default-name">Ada Lovelace</p>
            <p class="hover-card-default-bio">Writes the first programs. Joined in 1843.</p>
            <a href="#ada" class="hover-card-default-link">
              View profile
            </a>
          </div>
          <HoverCard.Arrow class="hover-card-default-arrow" />
        </HoverCard.Content>
      </HoverCard.Root>{' '}
      yesterday.
    </div>
  );
});
