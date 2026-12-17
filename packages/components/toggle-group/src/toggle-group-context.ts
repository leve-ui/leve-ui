import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';

export interface ToggleGroupItemRegistration {
  value: string;
  disabled: boolean;
}

export interface ToggleGroupContext {
  value: ReadonlySignal<string[]>;
  toggleItem$: QRL<(value: string) => Promise<void>>;
  type: ReadonlySignal<'single' | 'multiple'>;
  disabled: ReadonlySignal<boolean>;
  orientation: ReadonlySignal<'horizontal' | 'vertical'>;
  loop: ReadonlySignal<boolean>;
  rovingFocus: ReadonlySignal<boolean>;
  tabStopValue: Signal<string | null>;
  items: ToggleGroupItemRegistration[];
  focusedValue: Signal<string | null>;
}

export const toggleGroupContextId = createContextId<ToggleGroupContext>('leve-ui.toggle-group');

/**
 * Computes which toggle item value should hold `tabIndex={0}`.
 */
export function computeToggleGroupTabStop(
  items: readonly ToggleGroupItemRegistration[],
  rovingFocus: boolean,
  rootDisabled: boolean,
  focused: string | null,
  pressed: readonly string[],
): string | null {
  if (!rovingFocus || rootDisabled) return null;

  const pressedSet = pressed.length > 0 ? new Set(pressed) : null;

  let firstEnabled: string | null = null;
  let firstPressedEnabled: string | null = null;
  let matchedPressedCount = 0;

  for (const item of items) {
    const enabled = !item.disabled;
    if (focused !== null && item.value === focused && enabled) {
      return focused;
    }
    if (enabled && firstEnabled === null) {
      firstEnabled = item.value;
    }
    if (pressedSet?.has(item.value)) {
      matchedPressedCount += 1;
      if (enabled && firstPressedEnabled === null) {
        firstPressedEnabled = item.value;
      }
    }
  }

  if (firstPressedEnabled !== null) {
    return firstPressedEnabled;
  }
  if (!pressedSet) {
    return firstEnabled;
  }
  if (matchedPressedCount >= pressedSet.size) {
    return firstEnabled;
  }
  if (matchedPressedCount === 0 && items.length > 1) {
    return firstEnabled;
  }
  return null;
}

/**
 * Recomputes `context.tabStopValue` from registered items and root state.
 */
export function syncToggleGroupTabStop(context: ToggleGroupContext): void {
  const next = computeToggleGroupTabStop(
    context.items,
    context.rovingFocus.value,
    context.disabled.value,
    context.focusedValue.value,
    context.value.value,
  );
  if (context.tabStopValue.value !== next) {
    context.tabStopValue.value = next;
  }
}

/**
 * Incrementally updates `context.tabStopValue` when a toggle item is appended during registration.
 */
export function onToggleGroupItemRegistered(
  context: ToggleGroupContext,
  val: string,
  disabled: boolean,
): void {
  if (!context.rovingFocus.value || context.disabled.value) {
    if (context.tabStopValue.value !== null) {
      context.tabStopValue.value = null;
    }
    return;
  }

  const focused = context.focusedValue.value;
  if (focused !== null) {
    if (val === focused && !disabled && context.tabStopValue.value !== val) {
      context.tabStopValue.value = val;
    }
    return;
  }

  const pressed = context.value.value;
  if (pressed.length === 0) {
    if (!disabled && context.tabStopValue.value === null) {
      context.tabStopValue.value = val;
    }
    return;
  }

  const current = context.tabStopValue.value;
  if (pressed.includes(val)) {
    if (!disabled) {
      if (current === val) return;
      const currentIsRegisteredPressed =
        current !== null &&
        pressed.includes(current) &&
        context.items.some((item) => item.value === current && !item.disabled);
      if (!currentIsRegisteredPressed) {
        context.tabStopValue.value = val;
      }
      return;
    }
    if (current === null || current === val) {
      syncToggleGroupTabStop(context);
    }
    return;
  }

  if (!disabled && context.items.length > 1) {
    if (
      current === null ||
      (current === pressed[0] && !context.items.some((item) => item.value === current))
    ) {
      syncToggleGroupTabStop(context);
    }
  }
}
