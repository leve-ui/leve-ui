import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';
import {
  getAdjacentItem,
  getCollectionItems,
  getTypeaheadIndex,
  isItemDisabled,
  isTypeaheadKey,
} from '@leve-ui/utils';

export const ROOT_SELECTOR = '[data-leve-tree-view]';
export const ITEM_SELECTOR = '[data-leve-tree-view-item]';
export const GROUP_SELECTOR = '[data-leve-tree-view-group]';
const CONTAINER_SELECTOR = `${GROUP_SELECTOR}, ${ROOT_SELECTOR}`;

/** An item registered with a TreeView, used only to pick the initial tab stop during SSR. */
export interface TreeViewItemRegistration {
  value: string;
  disabled: boolean;
  visible: boolean;
}

export function isTreeItemAvailable(item: TreeViewItemRegistration): boolean {
  return item.visible && !item.disabled;
}

export interface TreeViewContext {
  selectedValues: ReadonlySignal<string[]>;
  expandedValues: ReadonlySignal<string[]>;
  multiple: ReadonlySignal<boolean>;
  disabled: ReadonlySignal<boolean>;
  focusedValue: Signal<string | null>;
  tabStopValue: Signal<string | null>;
  items: TreeViewItemRegistration[];
  selectItem$: QRL<(value: string) => Promise<void>>;
  toggleExpanded$: QRL<(value: string) => Promise<void>>;
  expandItem$: QRL<(value: string) => Promise<void>>;
  collapseItem$: QRL<(value: string) => Promise<void>>;
  expandItems$: QRL<(values: string[]) => Promise<void>>;
}

export const treeViewContextId = createContextId<TreeViewContext>('leve-ui.tree-view');

export interface TreeViewItemContext {
  value: string;
  branch: ReadonlySignal<boolean>;
  expanded: ReadonlySignal<boolean>;
  selected: ReadonlySignal<boolean>;
  disabled: ReadonlySignal<boolean>;
  visible: ReadonlySignal<boolean>;
  depth: ReadonlySignal<number>;
}

export const treeViewItemContextId = createContextId<TreeViewItemContext>('leve-ui.tree-view-item');

export interface TreeViewGroupContext {
  depth: ReadonlySignal<number>;
  visible: ReadonlySignal<boolean>;
  disabled: ReadonlySignal<boolean>;
}

export const treeViewGroupContextId =
  createContextId<TreeViewGroupContext>('leve-ui.tree-view-group');

/**
 * Sorts registered items in DOM order within the enclosing TreeView root (`adr/0035`).
 */
export function sortTreeViewItems(
  el: Element | null | undefined,
  items: TreeViewItemRegistration[],
): boolean {
  const root = el?.closest(ROOT_SELECTOR);
  if (!root || items.length <= 1) return false;
  const order = getCollectionItems(root, ITEM_SELECTOR, ROOT_SELECTOR).map((node) =>
    node.getAttribute('data-value'),
  );
  const rank = new Map(order.map((value, index) => [value, index]));
  let isSorted = true;
  let prev = -1;
  for (const item of items) {
    const current = rank.get(item.value) ?? order.length;
    if (current < prev) {
      isSorted = false;
      break;
    }
    prev = current;
  }
  if (!isSorted) {
    items.sort((a, b) => (rank.get(a.value) ?? order.length) - (rank.get(b.value) ?? order.length));
    return true;
  }
  return false;
}

/**
 * Computes which tree item value should hold `tabIndex={0}`.
 */
export function computeTreeViewTabStop(
  items: readonly TreeViewItemRegistration[],
  focused: string | null,
  selected: readonly string[],
  rootDisabled: boolean,
): string | null {
  if (rootDisabled) return null;

  const selectedSet = selected.length > 0 ? new Set(selected) : null;

  let firstAvailable: string | null = null;
  let firstSelectedAvailable: string | null = null;
  let matchedSelectedCount = 0;

  for (const item of items) {
    const available = isTreeItemAvailable(item);
    if (focused !== null && item.value === focused && available) {
      return focused;
    }
    if (available && firstAvailable === null) {
      firstAvailable = item.value;
    }
    if (selectedSet?.has(item.value)) {
      matchedSelectedCount += 1;
      if (available && firstSelectedAvailable === null) {
        firstSelectedAvailable = item.value;
      }
    }
  }

  if (firstSelectedAvailable !== null) {
    return firstSelectedAvailable;
  }
  if (!selectedSet) {
    return firstAvailable;
  }
  if (matchedSelectedCount >= selectedSet.size) {
    return firstAvailable;
  }
  if (matchedSelectedCount === 0 && items.length > 1) {
    return firstAvailable;
  }
  return null;
}

/**
 * Recomputes `context.tabStopValue` from the current registered items and root state.
 */
export function syncTreeViewTabStop(context: TreeViewContext): void {
  const next = computeTreeViewTabStop(
    context.items,
    context.focusedValue.value,
    context.selectedValues.value,
    context.disabled.value,
  );
  if (context.tabStopValue.value !== next) {
    context.tabStopValue.value = next;
  }
}

/**
 * Incrementally updates `context.tabStopValue` when a tree item is appended during registration.
 */
export function onTreeViewItemRegistered(
  context: TreeViewContext,
  val: string,
  available: boolean,
): void {
  if (context.disabled.value) {
    if (context.tabStopValue.value !== null) {
      context.tabStopValue.value = null;
    }
    return;
  }

  const focused = context.focusedValue.value;
  if (focused !== null) {
    if (val === focused && available && context.tabStopValue.value !== val) {
      context.tabStopValue.value = val;
    }
    return;
  }

  const selected = context.selectedValues.value;
  if (selected.length === 0) {
    if (available && context.tabStopValue.value === null) {
      context.tabStopValue.value = val;
    }
    return;
  }

  const current = context.tabStopValue.value;
  if (selected.includes(val)) {
    if (available) {
      if (current === val) return;
      const currentIsRegisteredSelected =
        current !== null &&
        selected.includes(current) &&
        context.items.some((item) => item.value === current && isTreeItemAvailable(item));
      if (!currentIsRegisteredSelected) {
        context.tabStopValue.value = val;
      }
      return;
    }
    if (current === null || current === val) {
      syncTreeViewTabStop(context);
    }
    return;
  }

  if (available && context.items.length > 1) {
    if (
      current === null ||
      (current === selected[0] && !context.items.some((item) => item.value === current))
    ) {
      syncTreeViewTabStop(context);
    }
  }
}

/**
 * Updates `context.tabStopValue` after an already-registered tree item changes availability.
 */
export function onTreeViewItemAvailabilityChanged(
  context: TreeViewContext,
  val: string,
  available: boolean,
): void {
  if (!available) {
    if (context.tabStopValue.value === val) {
      syncTreeViewTabStop(context);
    }
    return;
  }

  const focused = context.focusedValue.value;
  if (focused !== null && focused !== val && context.tabStopValue.value === focused) {
    return;
  }
  syncTreeViewTabStop(context);
}

const MAX_MICROTASK_RETRIES = 4;
const MAX_ZERO_TIMEOUT_RETRIES = 6;
const MAX_FRAME_TIMEOUT_RETRIES = 20;

interface PendingTreeSort {
  context: TreeViewContext;
  el: Element | null | undefined;
  fallback?: () => Element | null | undefined;
  attempt: number;
  timer?: ReturnType<typeof setTimeout>;
  queued: boolean;
}

const pendingTreeSorts = new WeakMap<TreeViewItemRegistration[], PendingTreeSort>();

function flushTreeSort(entry: PendingTreeSort): void {
  entry.queued = false;
  entry.timer = undefined;
  if (pendingTreeSorts.get(entry.context.items) !== entry) return;

  const candidate = entry.el?.closest(ROOT_SELECTOR) ? entry.el : entry.fallback?.();
  if (!candidate?.closest(ROOT_SELECTOR)) {
    const attempt = entry.attempt;
    entry.attempt = attempt + 1;
    if (attempt < MAX_MICROTASK_RETRIES) {
      entry.queued = true;
      queueMicrotask(() => flushTreeSort(entry));
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushTreeSort(entry), 0);
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES + MAX_FRAME_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushTreeSort(entry), 16);
      return;
    }
    pendingTreeSorts.delete(entry.context.items);
    return;
  }
  pendingTreeSorts.delete(entry.context.items);
  if (sortTreeViewItems(candidate, entry.context.items)) {
    syncTreeViewTabStop(entry.context);
  }
}

/**
 * Coalesces DOM-order sorting for a TreeView root across async chunk loads and DOM commit.
 */
export function scheduleSortTreeViewItems(
  context: TreeViewContext,
  el: Element | null | undefined,
  fallback?: () => Element | null | undefined,
): void {
  const existing = pendingTreeSorts.get(context.items);
  if (existing) {
    if (el?.closest(ROOT_SELECTOR)) {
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
      queueMicrotask(() => flushTreeSort(existing));
    }
    return;
  }
  const entry: PendingTreeSort = { context, el, fallback, attempt: 0, queued: true };
  pendingTreeSorts.set(context.items, entry);
  queueMicrotask(() => flushTreeSort(entry));
}

/**
 * Returns `true` when no ancestor container between `item` and `root` is hidden or collapsed.
 */
export function isTreeItemVisible(item: HTMLElement, root: Element): boolean {
  let current: HTMLElement | null = item.parentElement;
  while (current && current !== root) {
    if (
      current.hasAttribute('hidden') ||
      (current.hasAttribute('data-leve-tree-view-group') &&
        current.getAttribute('data-state') === 'closed')
    ) {
      return false;
    }
    current = current.parentElement;
  }
  return true;
}

/**
 * Returns all visible tree items belonging to `root` in DOM order.
 */
export function getVisibleTreeItems(root: Element): HTMLElement[] {
  return getCollectionItems(root, ITEM_SELECTOR, ROOT_SELECTOR).filter((item) =>
    isTreeItemVisible(item, root),
  );
}

/**
 * Returns the direct child `TreeView.Group` element owned by `item`, if any.
 */
export function getDirectChildGroup(item: Element): HTMLElement | null {
  const groups = Array.from(item.querySelectorAll<HTMLElement>(GROUP_SELECTOR));
  return groups.find((group) => group.closest(ITEM_SELECTOR) === item) ?? null;
}

/**
 * Returns the direct child `TreeView.Item` elements owned by `container` (`TreeView.Group` or `TreeView.Root`) in DOM order.
 */
export function getDirectChildItems(container: Element): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (child) => child.closest(CONTAINER_SELECTOR) === container,
  );
}

function collectVisibleText(node: Node): string {
  if (node.nodeType === 3) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== 1) {
    return '';
  }
  const el = node as Element;
  if (el.hasAttribute('data-leve-tree-view-group') || el.getAttribute('aria-hidden') === 'true') {
    return '';
  }
  let text = '';
  for (const child of Array.from(el.childNodes)) {
    text += collectVisibleText(child);
  }
  return text;
}

/**
 * Extracts the accessible label of a tree item for typeahead matching,
 * ignoring nested groups and decorative `aria-hidden="true"` indicators.
 */
export function getTreeItemLabel(item: HTMLElement): string {
  const explicit = item.getAttribute('data-text-value');
  if (explicit !== null) return explicit;
  return collectVisibleText(item).trim();
}

/**
 * Updates roving `tabIndex` across all items in `root` so only `target` has `tabIndex={0}`.
 */
export function setTreeTabStop(
  root: Element,
  target: HTMLElement,
  allItems?: readonly HTMLElement[],
): void {
  const items = allItems ?? getCollectionItems(root, ITEM_SELECTOR, ROOT_SELECTOR);
  for (const el of items) {
    const next = el === target ? 0 : -1;
    if (el.tabIndex !== next) {
      el.tabIndex = next;
    }
  }
}

/**
 * Updates roving `tabIndex`, syncs `focusedValue`, and focuses `target`.
 */
export function focusTreeItem(
  root: Element,
  target: HTMLElement,
  focusedValue?: Signal<string | null>,
  allItems?: readonly HTMLElement[],
): void {
  if (focusedValue) {
    const val = target.getAttribute('data-value');
    if (val !== null) {
      focusedValue.value = val;
    }
  }
  setTreeTabStop(root, target, allItems);
  target.focus();
}

/**
 * Moves roving focus among visible enabled tree items using exact element identity
 * (avoiding ancestor-containment ambiguity on nested `treeitem` elements).
 */
export function moveTreeRovingFocus(
  event: KeyboardEvent,
  root: Element,
  visibleItems: readonly HTMLElement[],
  currentItem: HTMLElement,
  focusedValue: Signal<string | null>,
  allItems?: readonly HTMLElement[],
): HTMLElement | null {
  const directionMap: Record<string, 'next' | 'previous' | 'first' | 'last'> = {
    ArrowDown: 'next',
    ArrowUp: 'previous',
    Home: 'first',
    End: 'last',
  };
  const direction = directionMap[event.key];
  if (!direction) return null;

  const nextItem = getAdjacentItem(visibleItems, currentItem, direction, { loop: false });
  if (!nextItem || nextItem === currentItem) return null;

  event.preventDefault();
  focusTreeItem(root, nextItem, focusedValue, allItems);
  return nextItem;
}

const treeTypeaheadStates = new WeakMap<Element, { buffer: string; lastTime: number }>();

/**
 * Clears the typeahead buffer associated with `root`.
 */
export function resetTreeTypeahead(root: Element): void {
  treeTypeaheadStates.delete(root);
}

/**
 * Moves focus to the next visible enabled tree item matching typed characters,
 * using exact element identity for nested tree items.
 */
export function moveTreeTypeaheadFocus(
  event: KeyboardEvent,
  root: Element,
  currentItem: HTMLElement,
  focusedValue: Signal<string | null>,
): HTMLElement | null {
  const state = treeTypeaheadStates.get(root);
  let buffer = '';
  if (state && Date.now() - state.lastTime <= 500) {
    buffer = state.buffer;
  }

  if (!isTypeaheadKey(event, buffer)) {
    return null;
  }

  const allItems = getCollectionItems(root, ITEM_SELECTOR, ROOT_SELECTOR);
  const visibleItems = allItems.filter((el) => isTreeItemVisible(el, root));
  if (visibleItems.length === 0) return null;

  buffer += event.key;
  treeTypeaheadStates.set(root, { buffer, lastTime: Date.now() });

  const currentIndex = visibleItems.indexOf(currentItem);
  const labels = visibleItems.map(getTreeItemLabel);
  const isFocusable = visibleItems.map((el) => !isItemDisabled(el));

  const nextIndex = getTypeaheadIndex(buffer, currentIndex, labels, isFocusable);
  if (nextIndex !== null) {
    event.preventDefault();
    const nextItem = visibleItems[nextIndex];
    if (nextItem && nextItem !== currentItem) {
      focusTreeItem(root, nextItem, focusedValue, allItems);
      return nextItem;
    }
  }

  if (event.key === ' ') {
    event.preventDefault();
  }

  return null;
}
