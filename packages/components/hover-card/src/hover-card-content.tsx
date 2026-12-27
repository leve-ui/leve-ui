import {
  $,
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
  openPopoverElement,
} from '@leve-ui/utils';
import { hoverCardContextId } from './hover-card-context';

export type HoverCardContentProps = PropsOf<'div'> & {
  /**
   * The side of the Trigger to place the card on. It flips when there is no room.
   * @default 'bottom'
   */
  side?: FloatingSide;
  /**
   * The alignment along that side.
   * @default 'center'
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
   * Whether to flip and shift the card to keep it in the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * The padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * The padding between the arrow and the corners of the card, in px.
   * @default 0
   */
  arrowPadding?: number;
};

interface HoverCardFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
}

const HoverCardAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<HoverCardFloatingOptions>;
}>(({ elementRef, floating }) => {
  const context = useContext(hoverCardContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a hover card that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const element = elementRef.value;
      if (!element || !open) return;
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger: getElementByIdInContainer(element, context.ids.trigger),
          floating: {
            ...options,
            cssVarPrefix: '--leve-hover-card',
            arrowSelector: '[data-leve-hover-card-arrow]',
          },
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
 * ホバーカード本体（リンク先のプレビュー）です。ブロック要素も含められるよう `<div>` を描画します。
 * `popover="manual"` で最前面（top layer）に出します。
 *
 * - 補足のプレビューなので `role` は付けず、Trigger とも ARIA で関連付けません。フォーカスも移しません。
 *   Content にしかない情報や操作を置かず、リンク先でも同じ情報を得られるようにしてください。
 * - ポインタが Content の上にある間は閉じません（WCAG 1.4.13）。中のリンクはクリックできます。
 *   Escape で閉じます。
 * - Floating UI で Trigger の隣に置き（`adr/0030`）、反転後の `data-side` / `data-align` と CSS 変数
 *   （`--leve-hover-card-anchor-width` など）を出力します。位置のインラインスタイルは機能上必要なため出力します。
 */
export const HoverCardContent = component$<HoverCardContentProps>(
  ({
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    arrowPadding,
    onPointerEnter$,
    onPointerLeave$,
    ...props
  }) => {
    const context = useContext(hoverCardContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const floating = useComputed$<HoverCardFloatingOptions>(() => ({
      side: side ?? 'bottom',
      align: align ?? 'center',
      sideOffset: sideOffset ?? 0,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
      arrowPadding: arrowPadding ?? 0,
    }));

    useTask$(({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const element = ref.value;
      if (needsAutoOpen || getPlatform().isServer || !element || !open) return;
      cleanup(
        openPopoverElement(element, {
          open: context.open,
          setOpen$: context.setOpen$,
          trigger: getElementByIdInContainer(element, context.ids.trigger),
          floating: {
            ...options,
            cssVarPrefix: '--leve-hover-card',
            arrowSelector: '[data-leve-hover-card-arrow]',
          },
          moveFocus: false,
          closeOnEscape: true,
          closeOnOutsideClick: true,
        }),
      );
    });

    // Keeps the card open while the pointer is on it (WCAG 1.4.13)
    const enter$ = $(() => {
      context.pointerOnContent.value = true;
      context.cancel$();
    });
    const leave$ = $(() => {
      context.pointerOnContent.value = false;
      context.hide$(false);
    });

    return (
      <div
        {...props}
        ref={ref}
        id={context.ids.content}
        popover="manual"
        onPointerEnter$={[enter$, onPointerEnter$]}
        onPointerLeave$={[leave$, onPointerLeave$]}
        data-leve-hover-card-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && <HoverCardAutoOpen elementRef={ref} floating={floating} />}
      </div>
    );
  },
);
