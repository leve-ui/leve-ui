import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Popover } from '@leve-ui/popover';
import { LuX } from '@qwikest/icons/lucide';
import styles from './controlled.css?inline';

export default component$(() => {
  useStyles$(styles);
  const open = useSignal(false);

  return (
    <div class="popover-controlled">
      <Popover.Root bind:open={open} class="popover-controlled-root">
        <Popover.Trigger class="popover-controlled-trigger">Settings</Popover.Trigger>
        <Popover.Content sideOffset={8} class="popover-controlled-content">
          <Popover.Title class="popover-controlled-title">Settings</Popover.Title>
          <Popover.Description class="popover-controlled-description">
            Close programmatically after applying changes.
          </Popover.Description>
          <div class="popover-controlled-actions">
            <button
              type="button"
              class="popover-controlled-apply"
              onClick$={() => {
                open.value = false;
              }}
            >
              Apply
            </button>
          </div>
          <Popover.Close class="popover-controlled-close" aria-label="Close">
            <LuX class="popover-controlled-icon" aria-hidden="true" />
          </Popover.Close>
          <Popover.Arrow class="popover-controlled-arrow" />
        </Popover.Content>
      </Popover.Root>
      <button
        type="button"
        class="popover-controlled-button"
        onClick$={() => {
          open.value = true;
        }}
      >
        Open from outside
      </button>
      <span class="popover-controlled-status">State: {open.value ? 'open' : 'closed'}</span>
    </div>
  );
});
