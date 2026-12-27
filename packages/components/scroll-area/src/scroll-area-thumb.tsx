import { $, component$, type PropsOf, Slot, sync$, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { scrollAreaContextId, scrollAreaScrollbarContextId } from './scroll-area-context';
import { startScrollAreaDrag } from './scroll-area-runtime';

export type ScrollAreaThumbProps = PropsOf<'div'>;

/**
 * Pointer-draggable scrollbar thumb rendered inside a `Scrollbar`.
 */
export const ScrollAreaThumb = component$<ScrollAreaThumbProps>((props) => {
  const { onPointerDown$, ...restProps } = props;
  const context = useContext(scrollAreaContextId);
  const scrollbar = useContext(scrollAreaScrollbarContextId);

  const orientation = scrollbar.orientation.value;
  const isVertical = orientation === 'vertical';
  const hasOverflow = isVertical ? context.hasOverflowY.value : context.hasOverflowX.value;
  const isDragging = context.draggingAxis.value === orientation;
  const isScrolling = isVertical ? context.scrollingY.value : context.scrollingX.value;

  const preventSelection = sync$((event: PointerEvent) => {
    if (event.button === 0 || event.pointerType !== 'mouse') {
      event.preventDefault();
    }
  });

  const internalPointerDown$ = $((event: PointerEvent, element: HTMLElement) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const axis = scrollbar.orientation.value;
    const vertical = axis === 'vertical';
    const rootEl = context.rootRef.value;
    const viewportEl = context.viewportRef.value;
    const scrollbarEl = vertical ? context.scrollbarYRef.value : context.scrollbarXRef.value;
    const axisOverflow = vertical ? context.hasOverflowY.value : context.hasOverflowX.value;
    if (!rootEl || !viewportEl || !scrollbarEl || !axisOverflow) return;

    startScrollAreaDrag({
      rootEl,
      viewportEl,
      scrollbarEl,
      thumbEl: element,
      orientation: axis,
      startClient: vertical ? event.clientY : event.clientX,
      context,
    });
  });

  return (
    <div
      {...restProps}
      ref={isVertical ? context.thumbYRef : context.thumbXRef}
      hidden={!hasOverflow}
      onPointerDown$={[preventSelection, internalPointerDown$, onPointerDown$]}
      data-leve-scroll-area-thumb=""
      data-orientation={orientation}
      data-state={isDragging ? 'dragging' : 'idle'}
      data-scrolling={dataAttr(isScrolling)}
    >
      <Slot />
    </div>
  );
});
