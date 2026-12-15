import {
  $,
  type Component,
  component$,
  type PropsOf,
  Slot,
  sync$,
  useContext,
} from '@builder.io/qwik';
import { tooltipContextId } from './tooltip-context';

export type TooltipTriggerProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

type TooltipTriggerElement = HTMLElement & {
  levePointerDown?: boolean;
  leveFocusFromPointer?: boolean;
};

/**
 * ツールチップで説明される要素です。既定では `<button type="button">` を描画し、
 * `aria-describedby` で Content を指します。`as` でリンクなどほかの要素やコンポーネントに差し替えられます。
 */
export const TooltipTrigger = component$<TooltipTriggerProps>(
  ({
    as: Component = 'button',
    type,
    onPointerEnter$,
    onPointerLeave$,
    onPointerDown$,
    onPointerUp$,
    onPointerCancel$,
    onFocus$,
    onBlur$,
    ...props
  }) => {
    const context = useContext(tooltipContextId);
    const Element = Component as 'button';

    const isHostElement = typeof Component === 'string';

    // Track pointer-initiated focus synchronously before async focus$ resumes so mouse clicks do
    // not latch focused.value and keep the tooltip open after pointerleave
    const syncPointerDown$ = sync$((_event: PointerEvent, element: HTMLElement) => {
      (element as TooltipTriggerElement).levePointerDown = true;
    });
    const syncPointerEnd$ = sync$((_event: PointerEvent, element: HTMLElement) => {
      (element as TooltipTriggerElement).levePointerDown = false;
    });
    const syncFocus$ = sync$((_event: FocusEvent, element: HTMLElement) => {
      const el = element as TooltipTriggerElement;
      el.leveFocusFromPointer = Boolean(el.levePointerDown);
      el.levePointerDown = false;
    });
    const syncBlur$ = sync$((_event: FocusEvent, element: HTMLElement) => {
      const el = element as TooltipTriggerElement;
      el.levePointerDown = false;
      el.leveFocusFromPointer = false;
    });

    const pointerEnd$ = $((_event: PointerEvent, element: HTMLElement) => {
      (element as TooltipTriggerElement).levePointerDown = false;
    });
    const enter$ = $((event: PointerEvent) => {
      // Touch has no hover; a tap would show it and leave it open
      if (event.pointerType === 'touch') return;
      context.pointerOnTrigger.value = true;
      context.show$(false);
    });
    const leave$ = $((_event: PointerEvent, element: HTMLElement) => {
      if (!isHostElement) (element as TooltipTriggerElement).levePointerDown = false;
      context.pointerOnTrigger.value = false;
      context.hide$(false);
    });
    const press$ = $((_event: PointerEvent, element: HTMLElement) => {
      if (!isHostElement) (element as TooltipTriggerElement).levePointerDown = true;
      context.focused.value = false;
      context.hide$(true);
    });
    const focus$ = $((_event: FocusEvent, element: HTMLElement) => {
      const el = element as TooltipTriggerElement;
      if (el.leveFocusFromPointer || (!isHostElement && el.levePointerDown)) {
        el.leveFocusFromPointer = true;
        el.levePointerDown = false;
        return;
      }
      context.focused.value = true;
      context.show$(true);
    });
    const blur$ = $((_event: FocusEvent, element: HTMLElement) => {
      const el = element as TooltipTriggerElement;
      el.levePointerDown = false;
      el.leveFocusFromPointer = false;
      context.focused.value = false;
      context.hide$(true);
    });
    const customDescribedBy =
      typeof props['aria-describedby'] === 'string' ? props['aria-describedby'].trim() : '';
    const describedBy = customDescribedBy
      ? customDescribedBy.split(/\s+/).includes(context.ids.content)
        ? customDescribedBy
        : `${customDescribedBy} ${context.ids.content}`
      : context.ids.content;

    return (
      <Element
        type={Component === 'button' ? (type ?? 'button') : type}
        {...props}
        id={context.ids.trigger}
        aria-describedby={describedBy}
        onPointerEnter$={[enter$, onPointerEnter$]}
        onPointerLeave$={[isHostElement ? syncPointerEnd$ : undefined, leave$, onPointerLeave$]}
        onPointerDown$={[isHostElement ? syncPointerDown$ : undefined, press$, onPointerDown$]}
        onPointerUp$={[isHostElement ? syncPointerEnd$ : pointerEnd$, onPointerUp$]}
        onPointerCancel$={[isHostElement ? syncPointerEnd$ : pointerEnd$, onPointerCancel$]}
        onFocus$={[isHostElement ? syncFocus$ : undefined, focus$, onFocus$]}
        onBlur$={[isHostElement ? syncBlur$ : undefined, blur$, onBlur$]}
        data-leve-tooltip-trigger=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
      </Element>
    );
  },
);
