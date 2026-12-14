import { $, component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { ScrollArea, type ScrollAreaEdge } from '@leve-ui/scroll-area';
import styles from './reach-edge.css?inline';

const POLICY_SECTIONS = Array.from({ length: 14 }, (_, index) => ({
  id: index + 1,
  title: `Section ${index + 1}`,
  body: 'By continuing to use this service, you agree to keep account credentials confidential and comply with published usage guidelines.',
}));

export default component$(() => {
  useStyles$(styles);
  const lastEdge = useSignal<ScrollAreaEdge | null>(null);
  const reachedBottom = useSignal(false);
  const accepted = useSignal(false);

  return (
    <div class="scroll-area-reach-edge">
      <ScrollArea.Root
        type="auto"
        class="scroll-area-reach-edge-root"
        onReachEdge$={$((edge: ScrollAreaEdge) => {
          lastEdge.value = edge;
          if (edge === 'bottom') {
            reachedBottom.value = true;
          }
        })}
      >
        <ScrollArea.Viewport class="scroll-area-reach-edge-viewport" aria-label="Terms of service">
          <ScrollArea.Content class="scroll-area-reach-edge-content">
            <div class="scroll-area-reach-edge-heading">Terms of Service</div>
            {POLICY_SECTIONS.map((section) => (
              <div key={section.id} class="scroll-area-reach-edge-section">
                <div class="scroll-area-reach-edge-section-title">{section.title}</div>
                <p class="scroll-area-reach-edge-section-body">{section.body}</p>
              </div>
            ))}
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" class="scroll-area-reach-edge-scrollbar">
          <ScrollArea.Thumb class="scroll-area-reach-edge-thumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>

      <div class="scroll-area-reach-edge-footer">
        <span class="scroll-area-reach-edge-status">Last edge: {lastEdge.value ?? 'none'}</span>
        <button
          type="button"
          class="scroll-area-reach-edge-button"
          disabled={!reachedBottom.value}
          onClick$={$(() => {
            accepted.value = true;
          })}
        >
          {accepted.value ? 'Accepted' : 'Accept terms'}
        </button>
      </div>
    </div>
  );
});
