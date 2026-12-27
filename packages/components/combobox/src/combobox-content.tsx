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
  getAdjacentItem,
  getCollectionItems,
  getElementByIdInContainer,
  itemId,
  openPopoverElement,
} from '@leve-ui/utils';
import { comboboxContextId, getComboboxInput, ITEM_SELECTOR } from './combobox-context';

export type ComboboxContentProps = PropsOf<'div'> & {
  /**
   * The side of the Control to place the listbox on. It flips when there is no room.
   * @default 'bottom'
   */
  side?: FloatingSide;
  /**
   * The alignment along that side.
   * @default 'start'
   */
  align?: FloatingAlign;
  /**
   * The distance from the Control in px.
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

interface ComboboxFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
}

const ComboboxAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<ComboboxFloatingOptions>;
}>(({ elementRef, floating }) => {
  const context = useContext(comboboxContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a combobox listbox that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const element = elementRef.value;
      if (!element || !open) return;
      const control = getElementByIdInContainer(element, context.ids.control);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger: control ?? getComboboxInput(element, context.ids.input),
          floating: { ...options, cssVarPrefix: '--leve-combobox' },
          moveFocus: false,
          closeOnEscape: false,
          closeOnOutsideClick: true,
        }),
      );
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * 候補の一覧を包むポップアップ（`popover="manual"`）です。中に `List` と `Empty` を置きます。
 *
 * - Control（なければ Input）の下に置き、`--leve-combobox-anchor-width` などの CSS 変数と、反転後の
 *   `data-side` / `data-align` を出力します。位置のインラインスタイルは機能上必要なため出力します。
 * - フォーカスは Input に残します。外側を押すと閉じます。
 * - 強調中の項目を見える位置までスクロールし、項目が消えたら強調を外します。`autoHighlight` のときは、
 *   入力のたびに最初の項目を強調します。
 */
export const ComboboxContent = component$<ComboboxContentProps>(
  ({ side, align, sideOffset, alignOffset, avoidCollisions, collisionPadding, ...props }) => {
    const context = useContext(comboboxContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const floating = useComputed$<ComboboxFloatingOptions>(() => ({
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
      const control = getElementByIdInContainer(element, context.ids.control);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          // Pressing the Control (the input or the Trigger) is not outside
          trigger: control ?? getComboboxInput(element, context.ids.input),
          floating: { ...options, cssVarPrefix: '--leve-combobox' },
          moveFocus: false,
          // The input handles Escape: it closes, or clears when closed
          closeOnEscape: false,
          closeOnOutsideClick: true,
        }),
      );
    });

    // Follow filtered DOM items for highlight updates and scrolling while open
    useTask$(({ track }) => {
      track(() => context.inputValue.value);
      const open = track(() => context.open.value);
      const highlighted = track(() => context.highlighted.value);
      if (getPlatform().isServer || !open) return;
      const list = ref.value && getElementByIdInContainer(ref.value, context.ids.list);
      if (!list) return;
      const candidate =
        highlighted !== null
          ? getElementByIdInContainer(list, itemId(context.ids.list, highlighted))
          : null;
      const item = candidate && list.contains(candidate) ? candidate : null;
      if (context.autoHighlight.value && context.inputValue.value !== '' && !item) {
        const items = getCollectionItems(list, ITEM_SELECTOR);
        context.highlighted.value =
          getAdjacentItem(items, null, 'first')?.getAttribute('data-value') ?? null;
        return;
      }
      if (highlighted !== null && !item) {
        context.highlighted.value = null;
        return;
      }
      item?.scrollIntoView?.({ block: 'nearest' });
    });

    return (
      <div
        {...props}
        ref={ref}
        popover="manual"
        data-leve-combobox-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && <ComboboxAutoOpen elementRef={ref} floating={floating} />}
      </div>
    );
  },
);
