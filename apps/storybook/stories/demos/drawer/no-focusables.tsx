import { component$, useStyles$ } from '@builder.io/qwik';
import { Drawer } from '@leve-ui/drawer';
import styles from './no-focusables.css?inline';

export default component$(() => {
  useStyles$(styles);

  // When a drawer has no tabbable descendants, focus falls back to Content (tabIndex=-1)
  return (
    <Drawer.Root class="drawer-no-focusables">
      <Drawer.Trigger class="drawer-no-focusables-trigger">View status</Drawer.Trigger>
      <Drawer.Content
        class="drawer-no-focusables-content"
        aria-label="Status drawer"
        aria-describedby="drawer-no-focusables-note"
      >
        <p id="drawer-no-focusables-note" class="drawer-no-focusables-note">
          All services operational. Press Escape to close this panel.
        </p>
      </Drawer.Content>
    </Drawer.Root>
  );
});
