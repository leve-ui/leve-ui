import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { scrollAreaContextId } from './scroll-area-context';
import { isScrollbarVisible } from './scroll-area-utils';

export type ScrollAreaCornerProps = PropsOf<'div'>;

/**
 * Intersection corner rendered when both vertical and horizontal scrollbars are active.
 */
export const ScrollAreaCorner = component$<ScrollAreaCornerProps>((props) => {
  const context = useContext(scrollAreaContextId);

  const bothPresent = context.hasVerticalScrollbar.value && context.hasHorizontalScrollbar.value;
  const type = context.type.value;
  const bothEnabled =
    bothPresent &&
    (type === 'always' || (context.hasOverflowX.value && context.hasOverflowY.value));

  const verticalVisible = isScrollbarVisible({
    type,
    hasOverflow: context.hasOverflowY.value,
    hoverVisible: context.hoverVisible.value,
    scrollVisible: context.scrollVisibleY.value,
    isDragging: context.draggingAxis.value === 'vertical',
  });
  const horizontalVisible = isScrollbarVisible({
    type,
    hasOverflow: context.hasOverflowX.value,
    hoverVisible: context.hoverVisible.value,
    scrollVisible: context.scrollVisibleX.value,
    isDragging: context.draggingAxis.value === 'horizontal',
  });
  const visible = bothPresent && verticalVisible && horizontalVisible;

  return (
    <div
      {...props}
      hidden={!bothEnabled}
      data-leve-scroll-area-corner=""
      data-state={visible ? 'visible' : 'hidden'}
    >
      <Slot />
    </div>
  );
});
