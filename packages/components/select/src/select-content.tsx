import {
  component$,
  getPlatform,
  type PropsOf,
  type ReadonlySignal,
  type Signal,
  Slot,
  useComputed$,
  useConstant,
  useContext,
  useSignal,
  useTask$,
  useVisibleTask$,
} from '@builder.io/qwik';
import {
  type FloatingAlign,
  type FloatingSide,
  getElementByIdInContainer,
  itemId,
  openPopoverElement,
} from '@leve-ui/utils';
import { getSelectTrigger, selectContextId } from './select-context';

export type SelectContentProps = PropsOf<'div'> & {
  /**
   * The side of the Trigger to place the listbox on. It flips when there is no room.
   * @default 'bottom'
   */
  side?: FloatingSide;
  /**
   * The alignment along that side.
   * @default 'start'
   */
  align?: FloatingAlign;
  /**
   * The distance from the Trigger in px.
   * @default 0
   */
  sideOffset?: number;
  /**
   * The offset along the side in px.
   * @default 0
   */
  alignOffset?: number;
  /**
   * Whether to flip and shift the listbox to keep it in the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * The padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
};

interface SelectFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
}

const SelectAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<SelectFloatingOptions>;
}>(({ elementRef, floating }) => {
  const context = useContext(selectContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a select listbox that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const element = elementRef.value;
      if (!element || !open) return;
      const trigger = getSelectTrigger(element, context.ids.trigger);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger,
          floating: { ...options, cssVarPrefix: '--leve-select' },
          moveFocus: false,
          closeOnEscape: true,
          closeOnOutsideClick: true,
        }),
      );
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * Top-layer popup (`popover="manual"`) that contains `Select.List` and positions it next to `Select.Trigger`.
 *
 * Exposes `--leve-select-anchor-width`, `--leve-select-anchor-height`,
 * `--leve-select-available-width`, `--leve-select-available-height`, and `data-side` / `data-align`.
 * Keeps focus on `Trigger` and scrolls the highlighted option into view.
 */
export const SelectContent = component$<SelectContentProps>(
  ({ side, align, sideOffset, alignOffset, avoidCollisions, collisionPadding, ...props }) => {
    const context = useContext(selectContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const floating = useComputed$<SelectFloatingOptions>(() => ({
      side: side ?? 'bottom',
      align: align ?? 'start',
      sideOffset: sideOffset ?? 0,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
    }));

    useTask$(({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const element = ref.value;
      if (needsAutoOpen || getPlatform().isServer || !element || !open) return;
      const trigger = getSelectTrigger(element, context.ids.trigger);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger,
          floating: { ...options, cssVarPrefix: '--leve-select' },
          moveFocus: false,
          closeOnEscape: true,
          closeOnOutsideClick: true,
        }),
      );
    });

    // Scroll the highlighted option into view when highlight changes while open
    useTask$(({ track }) => {
      const open = track(() => context.open.value);
      const highlighted = track(() => context.highlighted.value);
      if (getPlatform().isServer || !open || highlighted === null) return;
      const list = ref.value && getElementByIdInContainer(ref.value, context.ids.list);
      if (!list) return;
      const candidate = getElementByIdInContainer(list, itemId(context.ids.list, highlighted));
      const item = candidate && list.contains(candidate) ? candidate : null;
      if (!item) {
        context.highlighted.value = null;
        return;
      }
      item.scrollIntoView?.({ block: 'nearest' });
    });

    return (
      <div
        {...props}
        ref={ref}
        popover="manual"
        tabIndex={props.tabIndex ?? -1}
        data-leve-select-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && <SelectAutoOpen elementRef={ref} floating={floating} />}
      </div>
    );
  },
);
