import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './nested.css?inline';

const INTRO_ITEMS = Array.from({ length: 4 }, (_, index) => `Intro section ${index + 1}`);
const INNER_ENTRIES = Array.from({ length: 12 }, (_, index) => `Nested entry ${index + 1}`);
const TRAILING_ITEMS = Array.from({ length: 6 }, (_, index) => `Following section ${index + 1}`);

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root type="auto" class="scroll-area-nested">
      <ScrollArea.Viewport class="scroll-area-nested-viewport" aria-label="Outer scroll area">
        <ScrollArea.Content class="scroll-area-nested-content">
          <div class="scroll-area-nested-heading">Workspace feed</div>
          {INTRO_ITEMS.map((item) => (
            <div key={item} class="scroll-area-nested-item">
              {item}
            </div>
          ))}

          <ScrollArea.Root type="auto" class="scroll-area-nested-inner">
            <ScrollArea.Viewport
              class="scroll-area-nested-inner-viewport"
              aria-label="Inner scroll area"
            >
              <ScrollArea.Content class="scroll-area-nested-inner-content">
                <div class="scroll-area-nested-inner-heading">Activity log</div>
                {INNER_ENTRIES.map((entry) => (
                  <div key={entry} class="scroll-area-nested-inner-item">
                    {entry}
                  </div>
                ))}
              </ScrollArea.Content>
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-nested-scrollbar">
              <ScrollArea.Thumb class="scroll-area-nested-thumb" />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>

          {TRAILING_ITEMS.map((item) => (
            <div key={item} class="scroll-area-nested-item">
              {item}
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-nested-scrollbar">
        <ScrollArea.Thumb class="scroll-area-nested-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
});
