import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Tooltip } from '@leve-ui/tooltip';
import { LuUndo2 } from '@qwikest/icons/lucide';
import styles from './controlled.css?inline';

export default component$(() => {
  useStyles$(styles);
  const open = useSignal(false);

  return (
    <div class="tooltip-controlled">
      <Tooltip.Root bind:open={open}>
        <Tooltip.Trigger aria-label="Undo" class="tooltip-controlled-trigger">
          <LuUndo2 class="tooltip-controlled-icon" aria-hidden="true" />
        </Tooltip.Trigger>
        <Tooltip.Content sideOffset={6} class="tooltip-controlled-content">
          Undo the last change (Ctrl+Z)
          <Tooltip.Arrow class="tooltip-controlled-arrow" />
        </Tooltip.Content>
      </Tooltip.Root>
      <button
        type="button"
        class="tooltip-controlled-button"
        onClick$={() => {
          open.value = true;
        }}
      >
        Show
      </button>
      <button
        type="button"
        class="tooltip-controlled-button"
        onClick$={() => {
          open.value = false;
        }}
      >
        Hide
      </button>
      <span class="tooltip-controlled-status">State: {open.value ? 'open' : 'closed'}</span>
    </div>
  );
});
