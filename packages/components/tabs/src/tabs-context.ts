import { createContextId, type QRL, type ReadonlySignal } from '@builder.io/qwik';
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
  triggers: TriggerItem[];
}

export const tabsContextId = createContextId<TabsContext>('leve-ui.tabs');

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
