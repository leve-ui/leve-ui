import { component$, type PropsOf, Slot, useContext, useVisibleTask$ } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { scrollAreaContextId } from './scroll-area-context';
import { mergeViewportStyle, observeScrollAreaViewport } from './scroll-area-utils';

export type ScrollAreaViewportProps = PropsOf<'div'>;

/**
 * Native scrollable viewport container with hidden native scrollbars.
 *
 * Automatically receives `tabIndex={0}` when content overflows so keyboard users can
 * scroll natively, and observes both `Viewport` and `Content` size changes via `ResizeObserver`.
 */
export const ScrollAreaViewport = component$<ScrollAreaViewportProps>((props) => {
  const context = useContext(scrollAreaContextId);

  // biome-ignore lint/correctness/noQwikUseVisibleTask: measuring DOM overflow, observing resizes, and attaching a passive scroll listener require the browser DOM
  useVisibleTask$(
    ({ track, cleanup }) => {
      track(() => context.measureVersion.value);
      const viewportEl = track(() => context.viewportRef.value);
      const contentEl = track(() => context.contentRef.value);
      if (!viewportEl) return;

      cleanup(observeScrollAreaViewport(viewportEl, contentEl, context));
    },
    { strategy: 'document-ready' },
  );

  const hasOverflow = context.hasOverflowX.value || context.hasOverflowY.value;

  return (
    <div
      {...props}
      ref={context.viewportRef}
      // Make overflowing scrollable regions keyboard-focusable without adding non-overflowing containers to tab order
      tabIndex={props.tabIndex ?? (hasOverflow ? 0 : undefined)}
      // Functional inline style to hide native scrollbars (exception per component-architecture.md)
      style={mergeViewportStyle(props.style)}
      data-leve-scroll-area-viewport=""
      data-scrolling={dataAttr(context.scrollingX.value || context.scrollingY.value)}
      data-overflow-x={dataAttr(context.hasOverflowX.value)}
      data-overflow-y={dataAttr(context.hasOverflowY.value)}
      data-overflow-x-start={dataAttr(context.overflowXStart.value)}
      data-overflow-x-end={dataAttr(context.overflowXEnd.value)}
      data-overflow-y-start={dataAttr(context.overflowYStart.value)}
      data-overflow-y-end={dataAttr(context.overflowYEnd.value)}
    >
      <Slot />
    </div>
  );
});
