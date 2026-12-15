import { component$, useStyles$ } from '@builder.io/qwik';
import { Dialog } from '@leve-ui/dialog';
import styles from './no-focusables.css?inline';

export default component$(() => {
  useStyles$(styles);

  // When a dialog has no tabbable descendants, focus falls back to Content (tabIndex=-1)
  return (
    <Dialog.Root class="dialog-no-focusables">
      <Dialog.Trigger class="dialog-no-focusables-trigger">View status</Dialog.Trigger>
      <Dialog.Content
        class="dialog-no-focusables-content"
        aria-label="Status notice"
        aria-describedby="dialog-no-focusables-note"
      >
        <p id="dialog-no-focusables-note" class="dialog-no-focusables-note">
          Maintenance window starts at 02:00 UTC. Press Escape to dismiss.
        </p>
      </Dialog.Content>
    </Dialog.Root>
  );
});
