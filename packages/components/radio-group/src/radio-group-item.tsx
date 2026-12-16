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
  useContextProvider,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr, moveRovingFocus } from '@leve-ui/utils';
import { radioGroupContextId, radioGroupItemContextId } from './radio-group-context';

export type RadioGroupItemProps = PropsOf<'button'> & {
  /** The value of this radio button. */
  value: string;
  /**
   * Disables this radio button.
   * @default false
   */
  disabled?: boolean;
};

/**
 * ラジオグループ内の個別のラジオボタン要素です。
 *
 * `type="button"`、`role="radio"`、`aria-checked` を出力し、
 * ロービングタブインデックスにより矢印キーでの移動と自動選択を処理します。
 */
export const RadioGroupItem = component$<RadioGroupItemProps>((props) => {
  const { value: _value, onClick$, onKeyDown$, ...restProps } = props;
  const context = useContext(radioGroupContextId);
  const internalRef = useSignal<HTMLButtonElement>();
  const buttonRef = (props.ref as Signal<HTMLButtonElement | undefined> | undefined) ?? internalRef;

  const isDisabledSignal = useComputed$(
    () => Boolean(props.disabled) || Boolean(context.disabled.value),
  );
  const isCheckedSignal = useComputed$(() => context.value.value === props.value);

  useTask$(({ track, cleanup }) => {
    const val = track(() => props.value);
    track(() => props.disabled);
    track(() => context.disabled.value);
    track(() => isDisabledSignal.value);
    const button = track(() => buttonRef.value);

    const disabled = Boolean(props.disabled) || Boolean(context.disabled.value);
    const existing = context.items.find((item) => item.value === val);
    if (!existing) {
      context.items.push({ value: val, disabled });
    } else {
      existing.disabled = disabled;
    }

    // Keeps the items in document order, looking only at the items of this group
    const root = button?.closest('[data-leve-radio-group]');
    if (root && context.items.length > 1) {
      const order = Array.from(root.querySelectorAll('[data-leve-radio-group-item]'))
        .filter((el) => el.closest('[data-leve-radio-group]') === root)
        .map((el) => el.getAttribute('value'));
      // Items not in the DOM yet go last
      const rank = new Map(order.map((v, i) => [v, i]));
      context.items.sort(
        (a, b) => (rank.get(a.value) ?? order.length) - (rank.get(b.value) ?? order.length),
      );
    }

    // Qwik 1.x SSR runs task cleanups on container pause before serialization,
    // which would empty context.items. Register cleanup only on the client,
    // using runtime getPlatform().isServer so Vitest createDOM also runs it.
    if (!getPlatform().isServer) {
      cleanup(() => {
        const index = context.items.findIndex((item) => item.value === val);
        if (index !== -1) {
          context.items.splice(index, 1);
        }
      });
    }
  });

  useContextProvider(radioGroupItemContextId, {
    checked: isCheckedSignal,
    disabled: isDisabledSignal,
  });

  const isChecked = isCheckedSignal.value;
  const isDisabled = isDisabledSignal.value;

  const tabIndexSignal = useComputed$(() => {
    if (isDisabledSignal.value) return -1;

    const selectedValue = context.value.value;

    // 1. If this item is the selected item, it gets 0 (since it is enabled).
    if (selectedValue === props.value) {
      return 0;
    }

    // 2. If another registered item is enabled and selected, this item cannot be the tab stop.
    const hasOtherEnabledSelected =
      selectedValue !== null &&
      context.items.some((item) => item.value === selectedValue && !item.disabled);
    if (hasOtherEnabledSelected) {
      return -1;
    }

    // 3. Check if the selected item is registered and disabled.
    const selectedItem =
      selectedValue !== null
        ? context.items.find((item) => item.value === selectedValue)
        : undefined;
    const isSelectedDisabled = selectedItem ? selectedItem.disabled : false;

    // 4. If selectedValue is null, or known to be disabled:
    if (selectedValue === null || isSelectedDisabled) {
      const firstEnabled = context.items.find((item) => !item.disabled)?.value ?? props.value;
      return firstEnabled === props.value ? 0 : -1;
    }

    // 5. If selectedValue is not registered in context.items yet (or was unmounted on client):
    const matchingRegistered = context.items.some((item) => item.value === selectedValue);
    if (!matchingRegistered) {
      const currentIndex = context.items.findIndex((item) => item.value === props.value);
      const hasItemsAfter = currentIndex !== -1 && currentIndex < context.items.length - 1;
      if (hasItemsAfter || buttonRef.value) {
        const firstEnabled = context.items.find((item) => !item.disabled)?.value ?? props.value;
        return firstEnabled === props.value ? 0 : -1;
      }
    }

    return -1;
  });

  const preventKeyEvents = sync$((event: KeyboardEvent) => {
    const key = event.key;
    if (
      key === 'ArrowUp' ||
      key === 'ArrowDown' ||
      key === 'ArrowLeft' ||
      key === 'ArrowRight' ||
      key === 'Home' ||
      key === 'End' ||
      key === 'Enter'
    ) {
      event.preventDefault();
    }
  });

  const internalKeyDown$ = $(async (event: KeyboardEvent, element: HTMLButtonElement) => {
    const key = event.key;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) {
      return;
    }

    const currentButton =
      element ??
      (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-leve-radio-group-item]');
    const root = currentButton?.closest('[data-leve-radio-group]') as HTMLElement | null;
    if (!root || !currentButton) return;

    const allItems = Array.from(
      root.querySelectorAll<HTMLElement>('[data-leve-radio-group-item]'),
    ).filter((el) => el.closest('[data-leve-radio-group]') === root);

    const nextItem = moveRovingFocus(event, allItems, {
      orientation: 'both',
      loop: context.loop.value,
    });

    if (nextItem) {
      const nextValue = nextItem.getAttribute('value');
      if (nextValue !== null) {
        await context.select$(nextValue);
      }
    }
  });

  const internalClick$ = $(async () => {
    if (isDisabled) return;
    await context.select$(props.value);
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: APG Radio Group パターンに従い、button に role="radio" を付与するため
    <button
      {...restProps}
      ref={buttonRef}
      type="button"
      role="radio"
      aria-checked={isChecked ? 'true' : 'false'}
      value={props.value}
      tabIndex={tabIndexSignal.value}
      disabled={isDisabled}
      onClick$={[internalClick$, onClick$]}
      onKeyDown$={[preventKeyEvents, internalKeyDown$, onKeyDown$]}
      data-leve-radio-group-item=""
      data-state={isChecked ? 'checked' : 'unchecked'}
      data-disabled={dataAttr(isDisabled)}
      data-orientation={context.orientation.value}
    >
      <Slot />
    </button>
  );
});
