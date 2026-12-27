import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type ReadonlySignal,
  type Signal,
  Slot,
  sync$,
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
  getEdgeMenuItem,
  getElementByIdInContainer,
  moveMenuFocus,
  openPopoverElement,
} from '@leve-ui/utils';
import { menuContextId } from './menu-context';

export type MenuContentProps = PropsOf<'div'> & {
  /**
   * The side of the Trigger (or the pointer of a context menu) to place the menu on. It flips when there is no room.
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
   * Whether to flip and shift the menu to keep it in the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * The padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * The padding between the arrow and the corners of the menu, in px.
   * @default 0
   */
  arrowPadding?: number;
};

interface MenuFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
}

const MenuAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<MenuFloatingOptions>;
}>(({ elementRef, floating }) => {
  const context = useContext(menuContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a menu that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const point = track(() => context.point.value);
      const element = elementRef.value;
      if (!element || !open) return;
      const edge = context.initialFocus.value;
      const document = element.ownerDocument;
      const anchor = point && {
        getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0),
      };
      const trigger = point
        ? point.keyboard
          ? (document.activeElement as HTMLElement | null)
          : null
        : getElementByIdInContainer(element, context.ids.trigger);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger,
          anchor,
          floating: {
            ...options,
            cssVarPrefix: '--leve-menu',
            arrowSelector: '[data-leve-menu-arrow]',
          },
          moveFocus: true,
          initialFocus: () => getEdgeMenuItem(element, edge),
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
 * メニュー本体です。`role="menu"` と `popover="manual"` を出力します。
 *
 * - 開くと最初（↑ で開いたときは最後）の有効な項目にフォーカスします。
 * - ↑ / ↓、Home / End、文字キー（タイプアヘッド）で項目を移動します。無効な項目は飛ばします。
 * - Escape で閉じて Trigger にフォーカスを戻します。外側のクリックや Tab でも閉じます。
 * - `Menu.ContextTrigger` で開いたときは、ポインタの位置（キーボードではフォーカスしていた要素の左下）に置きます。
 *   Trigger がないため、`aria-label` で名前を付けてください。
 * - Floating UI で Trigger の隣に置き（`adr/0030`）、反転後の `data-side` / `data-align` と CSS 変数
 *   （`--leve-menu-anchor-width` など）を出力します。位置のインラインスタイルは機能上必要なため出力します。
 */
export const MenuContent = component$<MenuContentProps>(
  ({
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    arrowPadding,
    onKeyDown$,
    ...props
  }) => {
    const context = useContext(menuContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const floating = useComputed$<MenuFloatingOptions>(() => ({
      side: side ?? 'bottom',
      align: align ?? 'start',
      sideOffset: sideOffset ?? 0,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
      arrowPadding: arrowPadding ?? 0,
    }));

    useTask$(({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const point = track(() => context.point.value);
      const element = ref.value;
      if (needsAutoOpen || getPlatform().isServer || !element || !open) return;
      const edge = context.initialFocus.value;
      const document = element.ownerDocument;
      // A context menu opens at the pointer (a virtual anchor, as Floating UI accepts). Opened
      // with the keyboard, focus returns to the element focused before; with the pointer, nowhere.
      const anchor = point && {
        getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0),
      };
      const trigger = point
        ? point.keyboard
          ? (document.activeElement as HTMLElement | null)
          : null
        : getElementByIdInContainer(element, context.ids.trigger);
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger,
          anchor,
          floating: {
            ...options,
            cssVarPrefix: '--leve-menu',
            arrowSelector: '[data-leve-menu-arrow]',
          },
          moveFocus: true,
          initialFocus: () => getEdgeMenuItem(element, edge),
          closeOnEscape: true,
          closeOnOutsideClick: true,
        }),
      );
    });

    // Arrow keys, Home / End and Space would scroll the page; Enter on <a> or keys on disabled items are handled by the item
    const preventScroll$ = sync$((event: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', ' '].includes(event.key)
      ) {
        event.preventDefault();
        return;
      }
      const item = (event.target as Element | null)?.closest?.('[data-leve-menu-item]');
      if (
        item &&
        (item.hasAttribute('data-disabled') || (event.key === 'Enter' && item.tagName === 'A'))
      ) {
        event.preventDefault();
      }
    });
    const move$ = $((event: KeyboardEvent, menu: HTMLElement) => {
      // Tab leaves the menu: close it, submenus included (APG)
      if (event.key === 'Tab') return context.setOpen$(false);
      // Keys in a submenu bubble up here; the submenu handles them
      if ((event.target as Element).closest('[role="menu"]') !== menu) return;
      moveMenuFocus(event, menu, { loop: context.loop.value });
    });

    return (
      <div
        {...props}
        ref={ref}
        id={context.ids.content}
        role="menu"
        popover="manual"
        tabIndex={props.tabIndex ?? -1}
        aria-labelledby={
          props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.ids.trigger)
        }
        onKeyDown$={[preventScroll$, move$, onKeyDown$]}
        data-leve-menu-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && <MenuAutoOpen elementRef={ref} floating={floating} />}
      </div>
    );
  },
);
