import { $, component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './dynamic-content.css?inline';

export default component$(() => {
  useStyles$(styles);
  const count = useSignal(2);

  return (
    <div class="scroll-area-dynamic-content">
      <div class="scroll-area-dynamic-content-actions">
        <button
          type="button"
          class="scroll-area-dynamic-content-button"
          onClick$={$(() => {
            count.value = 18;
          })}
        >
          Add items
        </button>
        <button
          type="button"
          class="scroll-area-dynamic-content-button"
          onClick$={$(() => {
            count.value = 2;
          })}
        >
          Reset
        </button>
      </div>

      <ScrollArea.Root type="auto" class="scroll-area-dynamic-content-root">
        <ScrollArea.Viewport
          class="scroll-area-dynamic-content-viewport"
          aria-label="Dynamic items"
        >
          <ScrollArea.Content class="scroll-area-dynamic-content-inner">
            {Array.from({ length: count.value }, (_, index) => (
              <div key={index} class="scroll-area-dynamic-content-item">
                Dynamic item {index + 1}
              </div>
            ))}
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-dynamic-content-scrollbar">
          <ScrollArea.Thumb class="scroll-area-dynamic-content-thumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </div>
  );
});
