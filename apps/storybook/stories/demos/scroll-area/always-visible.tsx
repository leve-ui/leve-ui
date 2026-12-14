import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './always-visible.css?inline';

const ITEMS = Array.from({ length: 20 }, (_, index) => `Row ${index + 1}`);

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root type="always" class="scroll-area-always-visible">
      <ScrollArea.Viewport class="scroll-area-always-visible-viewport" aria-label="Always visible">
        <ScrollArea.Content class="scroll-area-always-visible-content">
          <div class="scroll-area-always-visible-heading">Always visible</div>
          {ITEMS.map((item) => (
            <div key={item} class="scroll-area-always-visible-item">
              {item}
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-always-visible-scrollbar">
        <ScrollArea.Thumb class="scroll-area-always-visible-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
});
