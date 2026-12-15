import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Drawer } from '@leve-ui/drawer';
import styles from './unmount.css?inline';

export default component$(() => {
  useStyles$(styles);
  const mounted = useSignal(true);

  return (
    <div class="drawer-unmount">
      {mounted.value && (
        <Drawer.Root modal>
          <Drawer.Trigger class="drawer-unmount-trigger">Order actions</Drawer.Trigger>
          <Drawer.Content class="drawer-unmount-content">
            <Drawer.Title class="drawer-unmount-title">Order #1042</Drawer.Title>
            <Drawer.Description class="drawer-unmount-description">
              Unmounts the open modal drawer directly without leaving scroll lock or focus trap
              active.
            </Drawer.Description>
            <div class="drawer-unmount-actions">
              <Drawer.Close class="drawer-unmount-button">Cancel</Drawer.Close>
              <button
                type="button"
                class="drawer-unmount-button drawer-unmount-button-primary"
                onClick$={() => {
                  mounted.value = false;
                }}
              >
                Archive order
              </button>
            </div>
          </Drawer.Content>
        </Drawer.Root>
      )}
      <button
        type="button"
        class="drawer-unmount-button"
        onClick$={() => {
          mounted.value = true;
        }}
      >
        Restore order
      </button>
    </div>
  );
});
