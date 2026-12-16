import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';
import { itemId } from '@leve-ui/utils';

export interface TriggerItem {
  value: string;
  disabled: boolean;
}

export interface TabsContext {
  baseId: string;
  selectedVal: ReadonlySignal<string | null>;
  setSelectedVal$: QRL<(value: string) => Promise<void>>;
  orientation: ReadonlySignal<'horizontal' | 'vertical'>;
  activationMode: ReadonlySignal<'automatic' | 'manual'>;
  loop: ReadonlySignal<boolean>;
  tabStopValue: Signal<string | null>;
  triggers: TriggerItem[];
}

export const tabsContextId = createContextId<TabsContext>('leve-ui.tabs');

/**
 * Computes which tab value should hold `tabIndex={0}`.
 */
export function computeTabsTabStop(
  triggers: readonly TriggerItem[],
  selected: string | null,
): string | null {
  let firstEnabled: string | null = null;
  for (const trigger of triggers) {
    if (!trigger.disabled) {
      if (selected !== null && trigger.value === selected) {
        return trigger.value;
      }
      if (firstEnabled === null) {
        firstEnabled = trigger.value;
      }
    }
  }
  return firstEnabled;
}

/**
 * Recomputes `context.tabStopValue` from registered triggers and current selection.
 */
export function syncTabsTabStop(context: TabsContext): void {
  const next = computeTabsTabStop(context.triggers, context.selectedVal.value);
  if (context.tabStopValue.value !== next) {
    context.tabStopValue.value = next;
  }
}

/**
 * Incrementally updates `context.tabStopValue` when a tab trigger is appended during registration.
 */
export function onTabsTriggerRegistered(
  context: TabsContext,
  val: string,
  disabled: boolean,
): void {
  if (disabled) return;
  const selected = context.selectedVal.value;
  if (selected !== null && val === selected) {
    if (context.tabStopValue.value !== val) {
      context.tabStopValue.value = val;
    }
    return;
  }
  if (context.tabStopValue.value === null) {
    context.tabStopValue.value = val;
  }
}

/**
 * 指定された baseId と value から Trigger 要素の単射 ID を生成します（adr/0035）。
 */
export const getTriggerId = (baseId: string, value: string): string =>
  itemId(`${baseId}-trigger`, value);

/**
 * 指定された baseId と value から Content 要素の単射 ID を生成します（adr/0035）。
 */
export const getContentId = (baseId: string, value: string): string =>
  itemId(`${baseId}-content`, value);
