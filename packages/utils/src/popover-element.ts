import type { QRL, ReadonlySignal } from '@builder.io/qwik';
import { createDismissableLayer } from './dismissable-layer';
import { type FloatingAnchor, type FloatingOptions, startFloating } from './floating';
import { createFocusScope } from './focus-scope';

const FLOATING_INLINE_PROPS = ['position', 'left', 'top', 'right', 'bottom', 'margin'] as const;
const ARROW_INLINE_PROPS = ['position', 'top', 'right', 'bottom', 'left'] as const;

/** `openPopoverElement` のオプション。 */
export interface PopoverElementOptions {
  /** 開閉状態。閉じる操作のときに `setOpen$(false)` を呼ぶ */
  open: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => unknown>;
  /** Trigger の要素。外側の判定から除き（Trigger 自身が開閉する）、フォーカスの戻り先にする */
  trigger: HTMLElement | null;
  /** 位置の基準（要素、またはポインタの座標などの仮想要素）。省略時は Trigger */
  anchor?: FloatingAnchor | null;
  /** 位置決めのオプション（`adr/0030`） */
  floating: ReadonlyFloatingOptions;
  /** 開いたときにフォーカスを中へ移すかどうか（Popover は移す、Tooltip は移さない） */
  moveFocus: boolean;
  /**
   * Whether to trap Tab / Shift+Tab focus inside the popover while open.
   * @default false
   */
  trapFocus?: boolean;
  /**
   * `moveFocus` のとき、最初にフォーカスする要素。省略時は最初のフォーカス可能な要素（なければ要素自身）。
   * 例: Menu は最初（または最後）の項目を返す。
   */
  initialFocus?: (() => HTMLElement | null | undefined) | false;
  /**
   * 外側でのポインタ押下で閉じるときに呼ばれます（`closeOnOutsideClick` のとき）。
   * 例: サブメニューの外側、親メニューの外側を押したら親メニューも閉じる。
   */
  onOutsidePointerDown?: (target: EventTarget | null) => void;
  /** Escape で閉じるかどうか */
  closeOnEscape: boolean | ReadonlySignal<boolean>;
  /** 外側でのポインタ押下で閉じるかどうか */
  closeOnOutsideClick: boolean | ReadonlySignal<boolean>;
}

type ReadonlyFloatingOptions = Readonly<Omit<FloatingOptions, 'arrow'>> & {
  /** 矢印の要素を探すセレクター（例: `'[data-leve-popover-arrow]'`） */
  arrowSelector?: string;
};

/**
 * `popover="manual"` の要素を最前面（top layer）に開き、位置決め・フォーカス・閉じる操作を配線します
 * （`adr/0029`、`adr/0030`）。クライアントでだけ呼び出してください。戻り値の関数で閉じます。
 *
 * - Floating UI で Trigger（または `anchor`）の隣に置き、開いている間だけ位置を更新します。
 * - `moveFocus` のときは、最初のフォーカス可能な要素（なければ要素自身）にフォーカスを移します。
 * - Escape、外側でのポインタ押下、外側へのフォーカス移動で閉じます。Trigger は外側に含めません。
 * - Escape や Close で閉じたときは Trigger にフォーカスを戻し、外側の操作で閉じたときは戻しません。
 */
export function openPopoverElement(
  element: HTMLElement,
  options: PopoverElementOptions,
): () => void {
  const document = element.ownerDocument;
  try {
    if (!element.matches(':popover-open')) element.showPopover();
  } catch {
    // Not a browser with popover support (e.g. the test DOM of @builder.io/qwik/testing)
    return function cleanup() {};
  }

  const { arrowSelector, ...floatingOptions } = options.floating;
  const arrow = arrowSelector ? element.querySelector<HTMLElement>(arrowSelector) : null;
  let dismissedOutside = false;
  let restore = true;
  let closed = false;
  function restoreTarget() {
    return restore ? options.trigger : null;
  }
  // Focus moves in only after the first positioning: focusing earlier would scroll the page to
  // where the browser first renders the popover
  let focusScope: ReturnType<typeof createFocusScope> | null = null;
  function onPositioned() {
    if (focusScope || closed || !options.moveFocus) return;
    focusScope = createFocusScope(element, {
      trap: Boolean(options.trapFocus),
      initialFocus: options.initialFocus,
      restoreFocus: restoreTarget,
    });
  }
  const stopFloating = startFloating(options.anchor ?? options.trigger ?? element, element, {
    ...floatingOptions,
    arrow,
    onUpdate: onPositioned,
  });

  function close() {
    if (options.open.value) options.setOpen$(false);
  }
  const layer = createDismissableLayer(element, {
    onDismiss(reason) {
      if (reason !== 'escape-key') dismissedOutside = true;
      close();
    },
    onEscapeKeyDown(event) {
      const closeOnEscape =
        typeof options.closeOnEscape === 'boolean'
          ? options.closeOnEscape
          : options.closeOnEscape.value;
      if (!closeOnEscape) event.preventDefault();
    },
    onPointerDownOutside(event) {
      const closeOnOutsideClick =
        typeof options.closeOnOutsideClick === 'boolean'
          ? options.closeOnOutsideClick
          : options.closeOnOutsideClick.value;
      if (!closeOnOutsideClick) event.preventDefault();
      else options.onOutsidePointerDown?.(event.originalEvent.target);
    },
    onFocusOutside(event) {
      // Only a non-trapped popover that took focus closes when focus leaves it
      if (!options.moveFocus || options.trapFocus) event.preventDefault();
    },
    branches() {
      return [options.trigger];
    },
  });

  // WebKit moves focus to the body when Tab leaves the last element of a top-layer popover, so no
  // focusin reaches the dismissable layer; close then. When the window loses focus, the active
  // element does not change, so that case is not closed.
  // WebKit also does not focus a button on click: pressing the Trigger moves focus to the body
  // too, and the Trigger then toggles the popover itself.
  let triggerPressed = false;
  let triggerPressTimer: ReturnType<typeof setTimeout> | null = null;
  let focusOutTimer: ReturnType<typeof setTimeout> | null = null;
  function clearTriggerPressTimer() {
    if (triggerPressTimer !== null) {
      clearTimeout(triggerPressTimer);
      triggerPressTimer = null;
    }
  }
  function clearFocusOutTimer() {
    if (focusOutTimer !== null) {
      clearTimeout(focusOutTimer);
      focusOutTimer = null;
    }
  }
  function detachPointerEndListeners() {
    document.removeEventListener('pointerup', onTriggerPointerUp, true);
    document.removeEventListener('pointercancel', onTriggerPointerCancel, true);
  }
  function onTriggerPointerDown() {
    clearTriggerPressTimer();
    triggerPressed = true;
    document.addEventListener('pointerup', onTriggerPointerUp, true);
    document.addEventListener('pointercancel', onTriggerPointerCancel, true);
  }
  function onTriggerPointerUp() {
    detachPointerEndListeners();
    clearTriggerPressTimer();
    triggerPressTimer = setTimeout(() => {
      triggerPressTimer = null;
      triggerPressed = false;
    }, 0);
  }
  function onTriggerPointerCancel() {
    detachPointerEndListeners();
    clearTriggerPressTimer();
    triggerPressed = false;
  }
  function onFocusOut(event: FocusEvent) {
    if (!options.moveFocus || options.trapFocus || event.relatedTarget) return;
    clearFocusOutTimer();
    focusOutTimer = setTimeout(() => {
      focusOutTimer = null;
      // Already closed: the menu may have been opened again in the meantime (e.g. a context menu)
      if (triggerPressed || closed) return;
      const active = document.activeElement;
      if (active === null || active === document.body) close();
    }, 0);
  }
  element.addEventListener('focusout', onFocusOut);
  options.trigger?.addEventListener('pointerdown', onTriggerPointerDown);

  return function cleanup() {
    closed = true;
    clearTriggerPressTimer();
    clearFocusOutTimer();
    detachPointerEndListeners();
    element.removeEventListener('focusout', onFocusOut);
    options.trigger?.removeEventListener('pointerdown', onTriggerPointerDown);
    layer.destroy();
    stopFloating();
    // Return focus only when it was inside, not after the user moved on to the page
    const active = document.activeElement;
    restore =
      !dismissedOutside &&
      (active === null || active === document.body || element.contains(active));
    try {
      if (element.matches(':popover-open')) element.hidePopover();
    } catch {
      // Already removed from the document
    } finally {
      const prefix = floatingOptions.cssVarPrefix;
      for (const prop of FLOATING_INLINE_PROPS) {
        element.style.removeProperty(prop);
      }
      for (const suffix of [
        'anchor-width',
        'anchor-height',
        'available-width',
        'available-height',
      ]) {
        element.style.removeProperty(`${prefix}-${suffix}`);
      }
      element.removeAttribute('data-side');
      element.removeAttribute('data-align');
      const arrowEl =
        (arrowSelector ? element.querySelector<HTMLElement>(arrowSelector) : null) ?? arrow;
      if (arrowEl) {
        for (const prop of ARROW_INLINE_PROPS) {
          arrowEl.style.removeProperty(prop);
        }
        arrowEl.removeAttribute('data-side');
      }
      focusScope?.destroy();
    }
  };
}
