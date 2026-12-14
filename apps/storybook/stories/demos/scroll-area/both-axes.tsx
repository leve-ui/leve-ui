import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './both-axes.css?inline';

const ROWS = Array.from({ length: 16 }, (_, row) => row + 1);
const COLS = Array.from({ length: 10 }, (_, col) => col + 1);

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root type="auto" class="scroll-area-both-axes">
      <ScrollArea.Viewport class="scroll-area-both-axes-viewport" aria-label="Matrix">
        <ScrollArea.Content class="scroll-area-both-axes-content">
          <div class="scroll-area-both-axes-grid">
            {ROWS.map((row) => (
              <div key={row} class="scroll-area-both-axes-row">
                {COLS.map((col) => (
                  <div key={col} class="scroll-area-both-axes-cell">
                    R{row}:C{col}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-both-axes-scrollbar">
        <ScrollArea.Thumb class="scroll-area-both-axes-thumb" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar orientation="horizontal" class="scroll-area-both-axes-scrollbar">
        <ScrollArea.Thumb class="scroll-area-both-axes-thumb" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner class="scroll-area-both-axes-corner" />
    </ScrollArea.Root>
  );
});
