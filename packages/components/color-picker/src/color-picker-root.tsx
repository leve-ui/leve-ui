import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  useComputed$,
  useContextProvider,
  useId,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { clamp, dataAttr, stopPointerDrag, withCssVars } from '@leve-ui/utils';
import { useControllableState, useFieldContext, useInheritedDisabled } from '@leve-ui/utils/qwik';
import { type ColorPickerIds, colorPickerContextId } from './color-picker-context';
import {
  type ColorChannel,
  type ColorFormat,
  type ColorInputChannel,
  type ColorSpace,
  formatColor,
  type InternalColor,
  parseChannelInputValue,
  parseColor,
  parseColorOrDefault,
  setAreaChannelValues,
  setChannelValue,
  toCssColor,
} from './color-utils';

export type ColorPickerRootProps = PropsOf<'div'> & {
  /** Overrides the generated IDs of the color picker parts. Inside a Field, the Field's ids apply. */
  ids?: Partial<ColorPickerIds>;
  /**
   * Initial color value string (uncontrolled).
   * @default '#000000'
   */
  defaultValue?: string;
  /** Controlled color value string signal. */
  'bind:value'?: Signal<string>;
  /** Called whenever the color value changes during dragging, typing, or swatch selection. */
  onValueChange$?: QRL<(value: string) => void>;
  /** Called when a color interaction finishes (pointerup, keyboard change, input commit, swatch, or EyeDropper). */
  onValueCommit$?: QRL<(value: string) => void>;
  /**
   * Initial output/display color format (uncontrolled).
   * @default 'hex'
   */
  defaultFormat?: ColorFormat;
  /** Controlled color format signal. */
  'bind:format'?: Signal<ColorFormat>;
  /** Called when the active color format changes. */
  onFormatChange$?: QRL<(format: ColorFormat) => void>;
  /**
   * Whether the color picker popover is open initially (uncontrolled).
   * @default false
   */
  defaultOpen?: boolean;
  /** Controlled open state signal of the color picker popover. */
  'bind:open'?: Signal<boolean>;
  /** Called when the color picker popover opens or closes. */
  onOpenChange$?: QRL<(open: boolean) => void>;
  /**
   * Whether selecting a swatch or EyeDropper color closes the popover automatically.
   * @default false
   */
  closeOnSelect?: boolean;
  /**
   * Whether the color picker is disabled. Inside a Field or Fieldset, inherited `disabled` also applies.
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the color picker is read-only. Inside a Field, the Field's `readOnly` also applies.
   * @default false
   */
  readOnly?: boolean;
  /**
   * Whether a value is required in a native form. Inside a Field, the Field's `required` also applies.
   * @default false
   */
  required?: boolean;
  /**
   * Whether the color picker is in an invalid state. Inside a Field, the Field's `invalid` also applies.
   * @default false
   */
  invalid?: boolean;
};

/**
 * Root container for `ColorPicker` (`adr/0026`, `adr/0029`, `adr/0030`).
 *
 * Manages lossless HSB/HSL/RGB/Alpha color state, serializes values to the active format
 * (`hex`, `rgb`, `hsl`, `hsb`), coordinates top-layer popover state, and exposes
 * `--leve-color-picker-value` and `--leve-color-picker-hue` CSS custom properties.
 */
export const ColorPickerRoot = component$<ColorPickerRootProps>((props) => {
  const {
    ids: propIds,
    defaultValue = '#000000',
    'bind:value': bindValue,
    onValueChange$,
    onValueCommit$,
    defaultFormat = 'hex',
    'bind:format': bindFormat,
    onFormatChange$,
    defaultOpen = false,
    'bind:open': bindOpen,
    onOpenChange$,
    closeOnSelect: _closeOnSelect = false,
    disabled: _disabled = false,
    readOnly: _readOnly = false,
    required: _required = false,
    invalid: _invalid = false,
    ref: propRef,
    ...restProps
  } = props;
  const field = useFieldContext();
  const inheritedDisabled = useInheritedDisabled();

  const closeOnSelect = useComputed$(() => Boolean(props.closeOnSelect));
  const disabled = useComputed$(() => Boolean(props.disabled) || inheritedDisabled.value);
  const readOnly = useComputed$(
    () =>
      Boolean(props.readOnly) ||
      (typeof field?.readOnly === 'boolean' ? field.readOnly : Boolean(field?.readOnly.value)),
  );
  const required = useComputed$(() => Boolean(props.required) || Boolean(field?.required.value));
  const invalid = useComputed$(() => Boolean(props.invalid) || Boolean(field?.invalid.value));

  const initialFormat = bindFormat?.value ?? defaultFormat;
  const initialParsed = parseColorOrDefault(bindValue?.value ?? defaultValue, '#000000');
  const initialFormatted = formatColor(initialParsed, initialFormat);

  const [format, setFormatState$, resetFormatState$] = useControllableState<ColorFormat>({
    value: bindFormat,
    defaultValue: defaultFormat,
    onChange$: onFormatChange$,
  });
  const [value, setValueState$, resetValueState$] = useControllableState<string>({
    value: bindValue,
    defaultValue: initialFormatted,
    onChange$: onValueChange$,
  });
  const [open, setOpenState$] = useControllableState<boolean>({
    value: bindOpen,
    defaultValue: defaultOpen ?? false,
    onChange$: onOpenChange$,
  });

  const internalColor = useSignal<InternalColor>(initialParsed);
  const lastEmittedValue = useSignal<string>(value.value);
  const lastSeenFormat = useSignal<ColorFormat>(format.value);
  const activeControl = useSignal<string | null>(null);
  const isDragging = useComputed$(() => activeControl.value !== null);
  const internalRootRef = useSignal<HTMLElement>();
  const isSignalRef = typeof propRef === 'object' && propRef !== null && 'value' in propRef;
  const rootRef = isSignalRef ? (propRef as Signal<HTMLElement | undefined>) : internalRootRef;
  const activeDragOwner = useSignal<HTMLElement>();
  const inputSyncCounter = useSignal(0);

  // Sync external bind:value or bind:format mutations into lossless internal state
  useTask$(({ track }) => {
    const currentValue = track(() => value.value);
    const currentFormat = track(() => format.value);

    if (currentFormat !== lastSeenFormat.value) {
      lastSeenFormat.value = currentFormat;
      const formattedForNewFormat = formatColor(internalColor.value, currentFormat);
      lastEmittedValue.value = formattedForNewFormat;
      if (currentValue !== formattedForNewFormat) {
        void setValueState$(formattedForNewFormat);
      }
      inputSyncCounter.value += 1;
      return;
    }

    if (currentValue !== lastEmittedValue.value) {
      const parsed = parseColor(currentValue, internalColor.value);
      if (parsed) {
        internalColor.value = parsed;
      }
      lastEmittedValue.value = currentValue;
      inputSyncCounter.value += 1;
    }
  });

  useTask$(({ track, cleanup }) => {
    const dragging = track(() => isDragging.value);
    const blocked = track(() => disabled.value || readOnly.value);
    // Use runtime getPlatform().isServer (not build-time isServer) so SSR skips cleanup
    // while both browsers and Vitest createDOM() register unmount cleanup.
    if (getPlatform().isServer || !dragging) return;
    const ownerEl = activeDragOwner.value ?? rootRef.value;
    if (blocked) {
      if (ownerEl) {
        stopPointerDrag(ownerEl);
      }
      activeDragOwner.value = undefined;
      if (activeControl.value !== null) {
        activeControl.value = null;
      }
      return;
    }
    cleanup(() => {
      const currentOwner = activeDragOwner.value ?? ownerEl ?? rootRef.value;
      if (currentOwner) {
        stopPointerDrag(currentOwner);
      }
      activeDragOwner.value = undefined;
      if (activeControl.value !== null) {
        activeControl.value = null;
      }
    });
  });

  const prevOpen = useSignal(open.value);
  useTask$(({ track }) => {
    const currentOpen = track(() => open.value);
    const wasOpen = prevOpen.value;
    prevOpen.value = currentOpen;
    if (getPlatform().isServer) return;
    if (wasOpen && !currentOpen && isDragging.value) {
      const ownerEl = activeDragOwner.value ?? rootRef.value;
      if (ownerEl) {
        stopPointerDrag(ownerEl);
      }
      activeDragOwner.value = undefined;
      if (activeControl.value !== null) {
        activeControl.value = null;
      }
    }
  });

  const formattedValue = useComputed$(() => formatColor(internalColor.value, format.value));
  const cssValue = useComputed$(() => toCssColor(internalColor.value, true));

  const commit$ = $(async () => {
    await onValueCommit$?.(formatColor(internalColor.value, format.value));
  });

  const setOpen$ = $(async (next: boolean) => {
    if (next && (disabled.value || readOnly.value)) return;
    if (open.value !== next) {
      await setOpenState$(next);
    }
  });

  const setFormat$ = $(async (nextFormat: ColorFormat) => {
    if (format.value === nextFormat) return;
    lastSeenFormat.value = nextFormat;
    await setFormatState$(nextFormat);
    const nextFormatted = formatColor(internalColor.value, nextFormat);
    lastEmittedValue.value = nextFormatted;
    inputSyncCounter.value += 1;
    if (value.value !== nextFormatted) {
      await setValueState$(nextFormatted);
    }
  });

  const setColorFromString$ = $(async (raw: string, shouldCommit = true): Promise<boolean> => {
    if (disabled.value || readOnly.value) return false;
    const parsed = parseColor(raw, internalColor.value);
    if (!parsed) return false;
    internalColor.value = parsed;
    const nextFormatted = formatColor(parsed, format.value);
    lastEmittedValue.value = nextFormatted;
    inputSyncCounter.value += 1;
    if (value.value !== nextFormatted) {
      await setValueState$(nextFormatted);
    }
    if (shouldCommit) {
      await onValueCommit$?.(nextFormatted);
    }
    return true;
  });

  const setChannel$ = $(
    async (channel: ColorChannel, nextValue: number, colorSpace: ColorSpace = 'hsb') => {
      if (disabled.value || readOnly.value) return;
      const nextColor = setChannelValue(internalColor.value, channel, nextValue, colorSpace);
      internalColor.value = nextColor;
      const nextFormatted = formatColor(nextColor, format.value);
      lastEmittedValue.value = nextFormatted;
      inputSyncCounter.value += 1;
      if (value.value !== nextFormatted) {
        await setValueState$(nextFormatted);
      }
    },
  );

  const setAreaChannels$ = $(
    async (
      xChannel: ColorChannel,
      xValue: number,
      yChannel: ColorChannel,
      yValue: number,
      colorSpace: ColorSpace = 'hsb',
    ) => {
      if (disabled.value || readOnly.value) return;
      const nextColor = setAreaChannelValues(
        internalColor.value,
        xChannel,
        xValue,
        yChannel,
        yValue,
        colorSpace,
      );
      internalColor.value = nextColor;
      const nextFormatted = formatColor(nextColor, format.value);
      lastEmittedValue.value = nextFormatted;
      inputSyncCounter.value += 1;
      if (value.value !== nextFormatted) {
        await setValueState$(nextFormatted);
      }
    },
  );

  const commitChannelInput$ = $(
    async (channel: ColorInputChannel, raw: string, colorSpace: ColorSpace = 'hsb') => {
      if (disabled.value || readOnly.value) {
        inputSyncCounter.value += 1;
        return;
      }
      const parsed = parseChannelInputValue(raw, internalColor.value, channel, colorSpace);
      if (!parsed) {
        inputSyncCounter.value += 1;
        return;
      }
      internalColor.value = parsed;
      const nextFormatted = formatColor(parsed, format.value);
      lastEmittedValue.value = nextFormatted;
      inputSyncCounter.value += 1;
      if (value.value !== nextFormatted) {
        await setValueState$(nextFormatted);
      }
      await onValueCommit$?.(nextFormatted);
    },
  );

  const reset$ = $(async () => {
    await resetFormatState$();
    lastSeenFormat.value = format.value;
    await resetValueState$();
    const restored = parseColorOrDefault(
      bindValue !== undefined ? value.value : defaultValue,
      '#000000',
    );
    internalColor.value = restored;
    lastEmittedValue.value = formatColor(restored, format.value);
    inputSyncCounter.value += 1;
  });

  const base = useId();
  const ids: ColorPickerIds = {
    label: field?.ids.label ?? propIds?.label ?? `${base}-label`,
    control: propIds?.control ?? `${base}-control`,
    input: field?.ids.control ?? propIds?.input ?? `${base}-input`,
    trigger: propIds?.trigger ?? `${base}-trigger`,
    content: propIds?.content ?? `${base}-content`,
  };

  useContextProvider(colorPickerContextId, {
    ids,
    value,
    formattedValue,
    cssValue,
    internalColor,
    format,
    open,
    closeOnSelect,
    disabled,
    readOnly,
    required,
    invalid,
    activeControl,
    activeDragOwner,
    rootRef,
    inputSyncCounter,
    setOpen$,
    setFormat$,
    setColorFromString$,
    setChannel$,
    setAreaChannels$,
    commitChannelInput$,
    commit$,
    reset$,
  });

  return (
    <div
      {...restProps}
      ref={
        typeof propRef === 'function'
          ? (el: HTMLDivElement) => {
              internalRootRef.value = el;
              propRef(el);
            }
          : rootRef
      }
      // Expose live color and hue via CSS custom properties only (per component-architecture.md)
      style={withCssVars(props.style, {
        '--leve-color-picker-value': cssValue.value,
        '--leve-color-picker-hue': `${Math.round(clamp(internalColor.value.h, 0, 360))}deg`,
      })}
      data-leve-color-picker=""
      data-state={open.value ? 'open' : 'closed'}
      data-format={format.value}
      data-disabled={dataAttr(disabled.value)}
      data-readonly={dataAttr(readOnly.value)}
      data-invalid={dataAttr(invalid.value)}
    >
      <Slot />
    </div>
  );
});
