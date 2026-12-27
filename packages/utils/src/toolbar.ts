import {
  $,
  createContextId,
  getPlatform,
  type QRL,
  type ReadonlySignal,
  type Signal,
  useComputed$,
  useContext,
  useId,
  useTask$,
} from '@builder.io/qwik';
import { escapeCssAttrValue } from './dom';

/** An item registered with a Toolbar, used only to pick the initial tab stop during SSR. */
export interface ToolbarItemRegistration {
  id: string;
  disabled: boolean;
}

/**
 * `Toolbar.Root` が子孫に提供する Context の値。
 * Toolbar の中の leve-ui のコントロール（Toolbar.Button / Link、Toggle、Toggle Group）は、
 * これを読んでツールバーのロービングタブインデックスに加わります。
 */
export interface ToolbarContext {
  orientation: ReadonlySignal<'horizontal' | 'vertical'>;
  /**
   * 項目の登録順（描画順）の一覧。キー操作では使わず（DOM から読む。`adr/0035`）、
   * 最初のタブストップを SSR で決めるためだけに使います。
   */
  items: ToolbarItemRegistration[];
  /** 最後にフォーカスされた項目の ID（Tab で戻ったときのタブストップ） */
  activeId: Signal<string | null>;
  /** 現在のタブストップ項目の ID（Root で 1 度だけ計算） */
  tabStopId?: Signal<string | null>;
  /** Optional ref to the enclosing Toolbar root element for scoped item lookups. */
  rootRef?: Signal<Element | undefined>;
}

/** Toolbar の状態を共有するための Context ID。 */
export const toolbarContextId = createContextId<ToolbarContext>('leve-ui.toolbar');

/** 囲んでいる Toolbar の Context を取得します。Toolbar の外では `null` を返します。 */
export const useToolbarContext = (): ToolbarContext | null => {
  return useContext(toolbarContextId, null);
};

/** `useToolbarItem` の戻り値。 */
export interface ToolbarItemState {
  /** Toolbar の中にあるかどうか */
  inToolbar: boolean;
  /** 要素の `data-leve-toolbar-item` に設定する値。Toolbar の外では `undefined`（属性を出さない） */
  itemId: string | undefined;
  /** 要素に設定する `tabIndex`。Toolbar の外では `undefined` */
  tabIndex: ReadonlySignal<number | undefined>;
  /** 要素の `onFocus$` に加えるハンドラー（最後にフォーカスした項目を覚える） */
  onFocus$: QRL<() => void>;
}

// Items may register out of DOM order (client rendering, items added later); sort them
// by the DOM of this toolbar only (adr/0035). Exported so Qwik can extract the useTask$ QRL.
export function sortToolbarItems(
  el: Element | null | undefined,
  items: ToolbarItemRegistration[],
): boolean {
  const root = el?.closest('[data-leve-toolbar]');
  if (!root || items.length <= 1) return false;
  const order = Array.from(root.querySelectorAll('[data-leve-toolbar-item]'))
    .filter((node) => node.closest('[data-leve-toolbar]') === root)
    .map((node) => node.getAttribute('data-leve-toolbar-item'));
  const rank = new Map(order.map((value, index) => [value, index]));
  let isSorted = true;
  let prev = -1;
  for (const item of items) {
    const current = rank.get(item.id) ?? order.length;
    if (current < prev) {
      isSorted = false;
      break;
    }
    prev = current;
  }
  if (!isSorted) {
    items.sort((a, b) => (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length));
    return true;
  }
  return false;
}

/**
 * Computes which toolbar item ID should hold `tabIndex={0}`.
 */
export function computeToolbarTabStop(
  items: readonly ToolbarItemRegistration[],
  active: string | null,
): string | null {
  let firstEnabled: string | null = null;
  for (const item of items) {
    if (!item.disabled) {
      if (active !== null && item.id === active) {
        return active;
      }
      if (firstEnabled === null) {
        firstEnabled = item.id;
      }
    }
  }
  return firstEnabled;
}

/**
 * Recomputes `toolbar.tabStopId` from registered items and active focus state.
 * Exported so Qwik can extract the `useTask$` QRL.
 */
export function syncToolbarTabStop(toolbar: ToolbarContext): void {
  if (!toolbar.tabStopId) return;
  const next = computeToolbarTabStop(toolbar.items, toolbar.activeId.value);
  if (toolbar.tabStopId.value !== next) {
    toolbar.tabStopId.value = next;
  }
}

/**
 * Incrementally updates `toolbar.tabStopId` when a toolbar item is appended during registration.
 * Exported so Qwik can extract the `useTask$` QRL.
 */
export function onToolbarItemRegistered(
  toolbar: ToolbarContext,
  id: string,
  isDisabled: boolean,
): void {
  if (!toolbar.tabStopId || isDisabled) return;
  const active = toolbar.activeId.value;
  if (active !== null && id === active) {
    if (toolbar.tabStopId.value !== id) {
      toolbar.tabStopId.value = id;
    }
    return;
  }
  if (toolbar.tabStopId.value === null) {
    toolbar.tabStopId.value = id;
  }
}

const MAX_MICROTASK_RETRIES = 4;
const MAX_ZERO_TIMEOUT_RETRIES = 6;
const MAX_FRAME_TIMEOUT_RETRIES = 20;

interface PendingToolbarSort {
  toolbar: ToolbarContext;
  el: Element | null | undefined;
  fallback?: () => Element | null | undefined;
  attempt: number;
  timer?: ReturnType<typeof setTimeout>;
  queued: boolean;
}

const pendingToolbarSorts = new WeakMap<ToolbarItemRegistration[], PendingToolbarSort>();

function flushToolbarSort(entry: PendingToolbarSort): void {
  entry.queued = false;
  entry.timer = undefined;
  if (pendingToolbarSorts.get(entry.toolbar.items) !== entry) return;

  const candidate = entry.el?.closest('[data-leve-toolbar]') ? entry.el : entry.fallback?.();
  if (!candidate?.closest('[data-leve-toolbar]')) {
    const attempt = entry.attempt;
    entry.attempt = attempt + 1;
    if (attempt < MAX_MICROTASK_RETRIES) {
      entry.queued = true;
      queueMicrotask(() => flushToolbarSort(entry));
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushToolbarSort(entry), 0);
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES + MAX_FRAME_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushToolbarSort(entry), 16);
      return;
    }
    pendingToolbarSorts.delete(entry.toolbar.items);
    return;
  }
  pendingToolbarSorts.delete(entry.toolbar.items);
  if (sortToolbarItems(candidate, entry.toolbar.items)) {
    syncToolbarTabStop(entry.toolbar);
  }
}

/**
 * Coalesces DOM-order sorting for a Toolbar root across async chunk loads and DOM commit.
 * Exported so Qwik can extract the `useTask$` QRL.
 */
export function scheduleSortToolbarItems(
  toolbar: ToolbarContext,
  el: Element | null | undefined,
  fallback?: () => Element | null | undefined,
): void {
  const existing = pendingToolbarSorts.get(toolbar.items);
  if (existing) {
    if (el?.closest('[data-leve-toolbar]')) {
      if (!existing.el && !existing.fallback) {
        existing.el = el;
      }
    } else if (fallback) {
      existing.el = undefined;
      existing.fallback = fallback;
    }
    existing.attempt = 0;
    if (existing.timer !== undefined) {
      clearTimeout(existing.timer);
      existing.timer = undefined;
    }
    if (!existing.queued) {
      existing.queued = true;
      queueMicrotask(() => flushToolbarSort(existing));
    }
    return;
  }
  const entry: PendingToolbarSort = { toolbar, el, fallback, attempt: 0, queued: true };
  pendingToolbarSorts.set(toolbar.items, entry);
  queueMicrotask(() => flushToolbarSort(entry));
}

/**
 * Finds a toolbar item element by its `data-leve-toolbar-item` value, escaping the
 * selector and scoping the lookup to `rootEl` (or its enclosing `q:container`) when provided.
 */
export function findToolbarItemElement(id: string, rootEl?: Element | null): Element | null {
  if (typeof document === 'undefined' && !rootEl) return null;
  const selector = `[data-leve-toolbar-item="${escapeCssAttrValue(id)}"]`;
  if (rootEl) {
    const inRoot = rootEl.querySelector(selector);
    if (inRoot) return inRoot;
    const container = rootEl.closest('[q\\:container]');
    return container ? (container.querySelector(selector) ?? null) : null;
  }
  return document.querySelector(selector) ?? null;
}

/**
 * Toolbar の中のコントロールを、ツールバーのロービングタブインデックスに加えます。
 *
 * - Toolbar の中では項目を登録し、タブストップの項目だけ `tabIndex` を `0`、ほかを `-1` にします。
 *   タブストップは最後にフォーカスされた項目、なければ最初の有効な項目です。
 * - 要素には `data-leve-toolbar-item={item.itemId}` を付けてください。Toolbar はキー操作でこの属性の
 *   要素を探し、登録を DOM の順に並べ替えるためにも使います。
 * - Toolbar の外では何もせず、`tabIndex` は `undefined` です。
 *
 * @param disabled コントロールが無効かどうか（無効な項目はタブストップにならない）
 * @param ref コントロールの要素の ref（省略時は `data-leve-toolbar-item` から要素を探します）
 */
export const useToolbarItem = (
  disabled: boolean | ReadonlySignal<boolean>,
  ref?: Signal<Element | undefined>,
): ToolbarItemState => {
  const toolbar = useContext(toolbarContextId, null);
  const id = useId();

  useTask$(({ cleanup }) => {
    if (!toolbar) return;
    const isDisabled = typeof disabled === 'boolean' ? disabled : disabled.value;
    const existing = toolbar.items.find((item) => item.id === id);
    if (existing) {
      existing.disabled = isDisabled;
      syncToolbarTabStop(toolbar);
    } else {
      toolbar.items.push({ id, disabled: isDisabled });
      onToolbarItemRegistered(toolbar, id, isDisabled);
    }

    if (!getPlatform().isServer) {
      scheduleSortToolbarItems(
        toolbar,
        ref?.value,
        () => ref?.value ?? findToolbarItemElement(id, toolbar.rootRef?.value),
      );
      cleanup(() => {
        const index = toolbar.items.findIndex((item) => item.id === id);
        if (index !== -1) {
          toolbar.items.splice(index, 1);
          if (toolbar.tabStopId?.value === id) {
            syncToolbarTabStop(toolbar);
          }
        }
      });
    }
  });

  useTask$(({ track }) => {
    if (!toolbar || typeof disabled === 'boolean') return;
    const isDisabled = track(() => disabled.value);
    const existing = toolbar.items.find((item) => item.id === id);
    if (existing && existing.disabled !== isDisabled) {
      existing.disabled = isDisabled;
      if (!isDisabled || toolbar.tabStopId?.value === id) {
        syncToolbarTabStop(toolbar);
      }
    }
  });

  const tabIndex = useComputed$(() => {
    if (!toolbar) return undefined;
    if (typeof disabled === 'boolean' ? disabled : disabled.value) return -1;
    if (toolbar.tabStopId) {
      return toolbar.tabStopId.value === id ? 0 : -1;
    }
    const active = toolbar.activeId.value;
    const activeEnabled =
      active !== null && toolbar.items.some((item) => item.id === active && !item.disabled);
    const stop = activeEnabled ? active : toolbar.items.find((item) => !item.disabled)?.id;
    return stop === id ? 0 : -1;
  });

  const onFocus$ = $(() => {
    if (toolbar) toolbar.activeId.value = id;
  });

  return { inToolbar: toolbar !== null, itemId: toolbar ? id : undefined, tabIndex, onFocus$ };
};
