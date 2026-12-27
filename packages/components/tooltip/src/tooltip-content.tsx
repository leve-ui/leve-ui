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
import { tooltipContextId } from './tooltip-context';

export type TooltipContentProps = PropsOf<'span'> & {
  /**
   * The side of the Trigger to place the tooltip on. It flips when there is no room.
   * @default 'top'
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
   * Whether to flip and shift the tooltip to keep it in the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * The padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * The padding between the arrow and the corners of the tooltip, in px.
   * @default 0
   */
  arrowPadding?: number;
};

interface TooltipFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
}

const TooltipAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<TooltipFloatingOptions>;
}>(({ elementRef, floating }) => {
  const context = useContext(tooltipContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a tooltip that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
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
            cssVarPrefix: '--leve-tooltip',
            arrowSelector: '[data-leve-tooltip-arrow]',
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
 * ツールチップ本体です。文中（`<p>` の中）にも置けるよう `<span>` を描画します。
 * `role="tooltip"` と `popover="manual"` を出力し、最前面（top layer）に出します。
 *
 * - フォーカスは移しません。中にボタンなどの操作できる要素を置かないでください（Popover を使います）。
 * - ポインタが Content の上にある間は閉じません（WCAG 1.4.13）。Escape で閉じます。
 * - Floating UI で Trigger の隣に置き（`adr/0030`）、反転後の `data-side` / `data-align` と CSS 変数
 *   （`--leve-tooltip-anchor-width` など）を出力します。位置のインラインスタイルは機能上必要なため出力します。
 */
export const TooltipContent = component$<TooltipContentProps>(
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
    const context = useContext(tooltipContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const floating = useComputed$<TooltipFloatingOptions>(() => ({
      side: side ?? 'top',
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
            cssVarPrefix: '--leve-tooltip',
            arrowSelector: '[data-leve-tooltip-arrow]',
          },
          moveFocus: false,
          closeOnEscape: true,
          closeOnOutsideClick: true,
        }),
      );
    });

    // Keeps the tooltip open while the pointer is on it (WCAG 1.4.13)
    const enter$ = $(() => {
      context.pointerOnContent.value = true;
      context.cancel$();
    });
    const leave$ = $(() => {
      context.pointerOnContent.value = false;
      context.hide$(false);
    });

    return (
      <span
        {...props}
        ref={ref}
        id={context.ids.content}
        role="tooltip"
        popover="manual"
        onPointerEnter$={[enter$, onPointerEnter$]}
        onPointerLeave$={[leave$, onPointerLeave$]}
        data-leve-tooltip-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && <TooltipAutoOpen elementRef={ref} floating={floating} />}
      </span>
    );
  },
);
