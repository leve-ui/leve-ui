import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Drawer, type DrawerSide } from '@leve-ui/drawer';
import { LuX } from '@qwikest/icons/lucide';
import styles from './drag-sides.css?inline';

const SIDES: { value: DrawerSide; label: string }[] = [
  { value: 'top', label: 'Top' },
  { value: 'right', label: 'Right' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
];

export default component$(() => {
  useStyles$(styles);
  const side = useSignal<DrawerSide>('bottom');
  const modal = useSignal(false);

  return (
    <div class="drawer-drag-sides">
      <div class="drawer-drag-sides-controls">
        <fieldset class="drawer-drag-sides-options" aria-label="Drawer side">
          {SIDES.map((item) => (
            <button
              key={item.value}
              type="button"
              class="drawer-drag-sides-side-button"
              aria-pressed={side.value === item.value ? 'true' : 'false'}
              data-state={side.value === item.value ? 'on' : 'off'}
              onClick$={() => {
                side.value = item.value;
              }}
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        <label class="drawer-drag-sides-toggle">
          <input
            type="checkbox"
            checked={modal.value}
            onChange$={(_event, el) => {
              modal.value = el.checked;
            }}
          />
          Modal
        </label>
      </div>

      <Drawer.Root side={side.value} modal={modal.value}>
        <Drawer.Trigger class="drawer-drag-sides-trigger">Open drawer</Drawer.Trigger>
        <Drawer.Content class="drawer-drag-sides-content">
          <Drawer.Handle class="drawer-drag-sides-handle">
            <span class="drawer-drag-sides-bar" aria-hidden="true" />
          </Drawer.Handle>
          <div class="drawer-drag-sides-body">
            <div class="drawer-drag-sides-header">
              <div>
                <Drawer.Title class="drawer-drag-sides-title">Panel ({side.value})</Drawer.Title>
                <Drawer.Description class="drawer-drag-sides-description">
                  Drag the handle toward the {side.value} edge to close.
                </Drawer.Description>
              </div>
              <Drawer.Close class="drawer-drag-sides-close" aria-label="Close">
                <LuX class="drawer-drag-sides-icon" aria-hidden="true" />
              </Drawer.Close>
            </div>
            <p class="drawer-drag-sides-text">
              Supports all four edges in both non-modal and modal modes.
            </p>
          </div>
        </Drawer.Content>
      </Drawer.Root>
    </div>
  );
});
