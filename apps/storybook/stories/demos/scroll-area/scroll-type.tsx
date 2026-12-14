import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './scroll-type.css?inline';

const LOGS = Array.from({ length: 24 }, (_, index) => `Event #${index + 1} recorded`);

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root type="scroll" scrollHideDelay={300} class="scroll-area-scroll-type">
      <ScrollArea.Viewport class="scroll-area-scroll-type-viewport" aria-label="Activity log">
        <ScrollArea.Content class="scroll-area-scroll-type-content">
          <div class="scroll-area-scroll-type-heading">Activity log</div>
          {LOGS.map((entry) => (
            <div key={entry} class="scroll-area-scroll-type-item">
              {entry}
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-scroll-type-scrollbar">
        <ScrollArea.Thumb class="scroll-area-scroll-type-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
});
