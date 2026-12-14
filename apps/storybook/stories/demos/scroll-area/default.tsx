import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './default.css?inline';

const TAGS = Array.from({ length: 24 }, (_, index) => `v0.1.${24 - index}`);

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root class="scroll-area-default">
      <ScrollArea.Viewport class="scroll-area-default-viewport" aria-label="Release tags">
        <ScrollArea.Content class="scroll-area-default-content">
          <div class="scroll-area-default-heading">Releases</div>
          {TAGS.map((tag) => (
            <div key={tag} class="scroll-area-default-item">
              {tag}
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-default-scrollbar">
        <ScrollArea.Thumb class="scroll-area-default-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
});
