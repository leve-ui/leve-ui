import { component$, useStyles$ } from '@builder.io/qwik';
import { Drawer } from '@leve-ui/drawer';
import { LuX } from '@qwikest/icons/lucide';
import styles from './drag-handle.css?inline';

export default component$(() => {
  useStyles$(styles);

  // Modal bottom sheet: drag the handle down to close, or use Close / Escape
  return (
    <Drawer.Root modal side="bottom" class="drawer-drag-handle">
      <Drawer.Trigger class="drawer-drag-handle-trigger">Share options</Drawer.Trigger>
      <Drawer.Content class="drawer-drag-handle-content">
        <Drawer.Handle class="drawer-drag-handle-handle">
          <span class="drawer-drag-handle-bar" aria-hidden="true" />
        </Drawer.Handle>
        <div class="drawer-drag-handle-body">
          <div class="drawer-drag-handle-header">
            <div>
              <Drawer.Title class="drawer-drag-handle-title">Share document</Drawer.Title>
              <Drawer.Description class="drawer-drag-handle-description">
                Drag the handle down, press Escape, or click Close to dismiss.
              </Drawer.Description>
            </div>
            <Drawer.Close class="drawer-drag-handle-close" aria-label="Close">
              <LuX class="drawer-drag-handle-icon" aria-hidden="true" />
            </Drawer.Close>
          </div>
          <p class="drawer-drag-handle-text">
            Dragging inside this content area selects text normally and does not drag the drawer.
          </p>
        </div>
      </Drawer.Content>
    </Drawer.Root>
  );
});
