import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type Signal,
  Slot,
  sync$,
  useComputed$,
  useContext,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr, moveRovingFocus } from '@leve-ui/utils';
import { useToolbarItem } from '@leve-ui/utils/qwik';
import {
  onToggleGroupItemRegistered,
  syncToggleGroupTabStop,
  toggleGroupContextId,
} from './toggle-group-context';

export type ToggleGroupItemProps = Omit<PropsOf<'button'>, 'value'> & {
  /** The value of this item. */
  value: string;
  /**
   * Disables this item.
   * @default false
   */
  disabled?: boolean;
};

/**
 * キーボードイベントによるスクロール等のブラウザ既定挙動を同期的に抑止します。
 */
export const syncKeyDown$ = sync$((event: KeyboardEvent, target: HTMLElement) => {
  const current = target || (event.currentTarget as HTMLElement);
  const item = current?.closest?.('[data-leve-toggle-group-item]') || current;
  const orientation = item?.getAttribute('data-orientation');
  const isHorizontal = orientation !== 'vertical';
  const key = event.key;
  const isHorizontalKey = isHorizontal && (key === 'ArrowRight' || key === 'ArrowLeft');
  const isVerticalKey = !isHorizontal && (key === 'ArrowDown' || key === 'ArrowUp');
  if (isHorizontalKey || isVerticalKey || key === 'Home' || key === 'End') {
    event.preventDefault();
  }
});

/**
 * トグルグループ内の個別の切り替えボタン要素です。
 *
 * ネイティブの `<button type="button">` を使用し、`aria-pressed` 属性でオン/オフ状態を表します。
 * `rovingFocus` が有効な場合は、ロービングタブインデックスと矢印キーによるフォーカス移動をサポートします。
 */
export const ToggleGroupItem = component$<ToggleGroupItemProps>((props) => {
  const {
    value: _value,
    disabled: _disabled,
    onClick$,
    onKeyDown$,
    onFocus$,
    ...restProps
  } = props;
  const context = useContext(toggleGroupContextId);

  const isDisabledSignal = useComputed$(
    () => Boolean(props.disabled) || Boolean(context.disabled.value),
  );
  const isPressedSignal = useComputed$(() => context.value.value.includes(props.value));

  useTask$(({ track, cleanup }) => {
    const val = track(() => props.value);
    const disabled = isDisabledSignal.value;
    const existing = context.items.find((t) => t.value === val);
    if (existing) {
      existing.disabled = disabled;
      syncToggleGroupTabStop(context);
    } else {
      context.items.push({ value: val, disabled });
      onToggleGroupItemRegistered(context, val, disabled);
    }
    if (!getPlatform().isServer) {
      cleanup(() => {
        const index = context.items.findIndex((t) => t.value === val);
        if (index !== -1) {
          context.items.splice(index, 1);
          syncToggleGroupTabStop(context);
        }
      });
    }
  });

  useTask$(({ track }) => {
    const disabled = track(() => isDisabledSignal.value);
    const existing = context.items.find((t) => t.value === props.value);
    if (existing && existing.disabled !== disabled) {
      existing.disabled = disabled;
      if (!disabled || context.tabStopValue.value === props.value) {
        syncToggleGroupTabStop(context);
      }
    }
  });

  const tabIndexSignal = useComputed$(() => {
    if (!context.rovingFocus.value) return undefined;
    if (isDisabledSignal.value) return -1;
    return context.tabStopValue.value === props.value ? 0 : -1;
  });

  // Inside a Toolbar, the item joins the toolbar's roving tabindex
  const internalRef = useSignal<Element>();
  // A ref passed by the consumer is used as it is
  const ref = (props.ref as Signal<Element | undefined> | undefined) ?? internalRef;
  const toolbarItem = useToolbarItem(isDisabledSignal, ref);

  const handleClick$ = $(async () => {
    if (isDisabledSignal.value) return;
    await context.toggleItem$(props.value);
  });

  const handleFocus$ = $(() => {
    context.focusedValue.value = props.value;
  });

  const handleKeyDown$ = $(async (event: KeyboardEvent, currentTarget: HTMLElement) => {
    const target = currentTarget || (event.currentTarget as HTMLElement);
    if (!target) return;
    const root = target.closest('[data-leve-toggle-group]');
    if (!root) return;

    const allItems = Array.from(
      root.querySelectorAll<HTMLButtonElement>('[data-leve-toggle-group-item]'),
    );
    const items = allItems.filter((el) => el.closest('[data-leve-toggle-group]') === root);

    moveRovingFocus(event, items, {
      orientation: context.orientation.value,
      loop: context.loop.value,
    });
  });

  return (
    <button
      {...restProps}
      type="button"
      aria-pressed={isPressedSignal.value ? 'true' : 'false'}
      disabled={isDisabledSignal.value}
      tabIndex={toolbarItem.inToolbar ? toolbarItem.tabIndex.value : tabIndexSignal.value}
      ref={ref}
      data-leve-toolbar-item={toolbarItem.itemId}
      data-leve-toggle-group-item=""
      data-state={isPressedSignal.value ? 'on' : 'off'}
      data-disabled={dataAttr(isDisabledSignal.value)}
      data-orientation={context.orientation.value}
      value={props.value}
      onClick$={[handleClick$, onClick$]}
      onKeyDown$={
        context.rovingFocus.value ? [syncKeyDown$, handleKeyDown$, onKeyDown$] : onKeyDown$
      }
      onFocus$={[handleFocus$, toolbarItem.onFocus$, onFocus$]}
    >
      <Slot />
    </button>
  );
});
