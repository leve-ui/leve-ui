import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './rtl.css?inline';

const ROWS = Array.from({ length: 14 }, (_, row) => row + 1);
const COLS = Array.from({ length: 10 }, (_, col) => col + 1);

export default component$(() => {
  useStyles$(styles);

  return (
    <div dir="rtl" class="scroll-area-rtl-wrapper">
      <ScrollArea.Root type="auto" class="scroll-area-rtl">
        <ScrollArea.Viewport class="scroll-area-rtl-viewport" aria-label="RTL scroll area">
          <ScrollArea.Content class="scroll-area-rtl-content">
            <div class="scroll-area-rtl-grid">
              {ROWS.map((row) => (
                <div key={row} class="scroll-area-rtl-row">
                  {COLS.map((col) => (
                    <div key={col} class="scroll-area-rtl-cell">
                      صف {row} - عمود {col}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-rtl-scrollbar">
          <ScrollArea.Thumb class="scroll-area-rtl-thumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Scrollbar orientation="horizontal" class="scroll-area-rtl-scrollbar">
          <ScrollArea.Thumb class="scroll-area-rtl-thumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner class="scroll-area-rtl-corner" />
      </ScrollArea.Root>
    </div>
  );
});
