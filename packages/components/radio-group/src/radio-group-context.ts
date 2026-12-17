import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';

const ROOT_SELECTOR = '[data-leve-radio-group]';
const ITEM_SELECTOR = '[data-leve-radio-group-item]';

export interface RadioGroupIds {
  label: string;
  root: string;
}

export interface RadioGroupItemRegistration {
  value: string;
  disabled: boolean;
}

export interface RadioGroupContext {
  ids: RadioGroupIds;
  value: ReadonlySignal<string | null>;
  select$: QRL<(value: string) => void>;
  reset$: QRL<() => Promise<void>>;
  disabled: ReadonlySignal<boolean>;
  required: ReadonlySignal<boolean>;
  orientation: ReadonlySignal<'horizontal' | 'vertical'>;
  loop: ReadonlySignal<boolean>;
  tabStopValue: Signal<string | null>;
  items: RadioGroupItemRegistration[];
}

export const radioGroupContextId = createContextId<RadioGroupContext>('leve-ui.radio-group');

/**
 * Sorts registered radio items in DOM order within the enclosing RadioGroup root (`adr/0035`).
 */
export function sortRadioGroupItems(
  el: Element | null | undefined,
  items: RadioGroupItemRegistration[],
): boolean {
  const root = el?.closest(ROOT_SELECTOR);
  if (!root || items.length <= 1) return false;
  const order = Array.from(root.querySelectorAll(ITEM_SELECTOR))
    .filter((node) => node.closest(ROOT_SELECTOR) === root)
    .map((node) => node.getAttribute('value'));
  const rank = new Map(order.map((v, i) => [v, i]));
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
 * Computes which radio item value should hold `tabIndex={0}`.
 */
export function computeRadioGroupTabStop(
  items: readonly RadioGroupItemRegistration[],
  selectedValue: string | null,
  rootDisabled: boolean,
  allowSingleFallback = false,
): string | null {
  if (rootDisabled) return null;

  let firstEnabled: string | null = null;
  let selectedItem: RadioGroupItemRegistration | undefined;

  for (const item of items) {
    if (!item.disabled && firstEnabled === null) {
      firstEnabled = item.value;
    }
    if (selectedValue !== null && item.value === selectedValue) {
      selectedItem = item;
    }
  }

  if (selectedValue === null) {
    return firstEnabled;
  }
  if (selectedItem) {
    return selectedItem.disabled ? firstEnabled : selectedItem.value;
  }
  // Selected value not yet registered during SSR, or unmounted/nonexistent on client
  return allowSingleFallback || items.length > 1 ? firstEnabled : null;
}

/**
 * Recomputes `context.tabStopValue` from registered radio items and selection state.
 */
export function syncRadioGroupTabStop(
  context: RadioGroupContext,
  allowSingleFallback = false,
): void {
  const next = computeRadioGroupTabStop(
    context.items,
    context.value.value,
    context.disabled.value,
    allowSingleFallback,
  );
  if (context.tabStopValue.value !== next) {
    context.tabStopValue.value = next;
  }
}

/**
 * Incrementally updates `context.tabStopValue` when a radio item is registered.
 */
export function onRadioGroupItemRegistered(
  context: RadioGroupContext,
  val: string,
  disabled: boolean,
): void {
  if (context.disabled.value) {
    if (context.tabStopValue.value !== null) {
      context.tabStopValue.value = null;
    }
    return;
  }

  const selectedValue = context.value.value;
  if (selectedValue === null) {
    if (!disabled && context.tabStopValue.value === null) {
      context.tabStopValue.value = val;
    }
    return;
  }

  if (val === selectedValue) {
    if (!disabled) {
      if (context.tabStopValue.value !== val) {
        context.tabStopValue.value = val;
      }
      return;
    }
    if (context.tabStopValue.value === val || context.tabStopValue.value === null) {
      syncRadioGroupTabStop(context);
    }
    return;
  }

  if (!disabled && context.items.length > 1) {
    const current = context.tabStopValue.value;
    if (
      current === null ||
      (current === selectedValue && !context.items.some((item) => item.value === selectedValue))
    ) {
      syncRadioGroupTabStop(context);
    }
  }
}

const MAX_MICROTASK_RETRIES = 4;
const MAX_ZERO_TIMEOUT_RETRIES = 6;
const MAX_FRAME_TIMEOUT_RETRIES = 20;

interface PendingRadioSort {
  context: RadioGroupContext;
  el: Element | null | undefined;
  fallback?: () => Element | null | undefined;
  attempt: number;
  timer?: ReturnType<typeof setTimeout>;
  queued: boolean;
}

const pendingRadioSorts = new WeakMap<RadioGroupItemRegistration[], PendingRadioSort>();

function flushRadioSort(entry: PendingRadioSort): void {
  entry.queued = false;
  entry.timer = undefined;
  if (pendingRadioSorts.get(entry.context.items) !== entry) return;

  const candidate = entry.el?.closest(ROOT_SELECTOR) ? entry.el : entry.fallback?.();
  if (!candidate?.closest(ROOT_SELECTOR)) {
    const attempt = entry.attempt;
    entry.attempt = attempt + 1;
    if (attempt < MAX_MICROTASK_RETRIES) {
      entry.queued = true;
      queueMicrotask(() => flushRadioSort(entry));
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushRadioSort(entry), 0);
      return;
    }
    if (attempt < MAX_MICROTASK_RETRIES + MAX_ZERO_TIMEOUT_RETRIES + MAX_FRAME_TIMEOUT_RETRIES) {
      entry.timer = setTimeout(() => flushRadioSort(entry), 16);
      return;
    }
    pendingRadioSorts.delete(entry.context.items);
    return;
  }
  pendingRadioSorts.delete(entry.context.items);
  sortRadioGroupItems(candidate, entry.context.items);
  syncRadioGroupTabStop(entry.context, true);
}

/**
 * Coalesces DOM-order sorting for a RadioGroup root across async chunk loads and DOM commit.
 */
export function scheduleSortRadioGroupItems(
  context: RadioGroupContext,
  el: Element | null | undefined,
  fallback?: () => Element | null | undefined,
): void {
  const existing = pendingRadioSorts.get(context.items);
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
      queueMicrotask(() => flushRadioSort(existing));
    }
    return;
  }
  const entry: PendingRadioSort = { context, el, fallback, attempt: 0, queued: true };
  pendingRadioSorts.set(context.items, entry);
  queueMicrotask(() => flushRadioSort(entry));
}

export interface RadioGroupItemContext {
  checked: ReadonlySignal<boolean>;
  disabled: ReadonlySignal<boolean>;
}

export const radioGroupItemContextId = createContextId<RadioGroupItemContext>(
  'leve-ui.radio-group-item',
);
