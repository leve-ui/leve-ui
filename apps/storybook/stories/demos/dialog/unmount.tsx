import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Dialog } from '@leve-ui/dialog';
import styles from './unmount.css?inline';

export default component$(() => {
  useStyles$(styles);
  const mounted = useSignal(true);

  return (
    <div class="dialog-unmount">
      {mounted.value && (
        <Dialog.Root>
          <Dialog.Trigger class="dialog-unmount-trigger">Delete item</Dialog.Trigger>
          <Dialog.Content class="dialog-unmount-content">
            <Dialog.Title class="dialog-unmount-title">Delete item?</Dialog.Title>
            <Dialog.Description class="dialog-unmount-description">
              Unmounts the open dialog directly without leaving scroll lock or focus trap active.
            </Dialog.Description>
            <div class="dialog-unmount-actions">
              <Dialog.Close class="dialog-unmount-button">Cancel</Dialog.Close>
              <button
                type="button"
                class="dialog-unmount-button dialog-unmount-button-primary"
                onClick$={() => {
                  mounted.value = false;
                }}
              >
                Confirm delete
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Root>
      )}
      <button
        type="button"
        class="dialog-unmount-button"
        onClick$={() => {
          mounted.value = true;
        }}
      >
        Restore item
      </button>
    </div>
  );
});
