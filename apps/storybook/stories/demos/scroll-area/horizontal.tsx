import { component$, useStyles$ } from '@builder.io/qwik';
import { ScrollArea } from '@leve-ui/scroll-area';
import styles from './horizontal.css?inline';

const CARDS = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  title: `Panel ${index + 1}`,
  subtitle: 'Horizontal card item',
}));

export default component$(() => {
  useStyles$(styles);

  return (
    <ScrollArea.Root type="auto" class="scroll-area-horizontal">
      <ScrollArea.Viewport class="scroll-area-horizontal-viewport" aria-label="Panels">
        <ScrollArea.Content class="scroll-area-horizontal-content">
          {CARDS.map((card) => (
            <div key={card.id} class="scroll-area-horizontal-card">
              <div class="scroll-area-horizontal-card-title">{card.title}</div>
              <div class="scroll-area-horizontal-card-subtitle">{card.subtitle}</div>
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal" class="scroll-area-horizontal-scrollbar">
        <ScrollArea.Thumb class="scroll-area-horizontal-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
});
