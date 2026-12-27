import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  sync$,
  useContext,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { useFieldControl } from '@leve-ui/utils/qwik';
import {
  colorPickerContextId,
  colorPickerControlContextId,
  colorPickerViewContextId,
} from './color-picker-context';
import {
  type ColorInputChannel,
  type ColorSpace,
  formatChannelInputValue,
  getChannelLabel,
  getChannelRange,
  getChannelValue,
  snapChannelValue,
} from './color-utils';

export type ColorPickerChannelInputProps = Omit<PropsOf<'input'>, 'value' | 'type'> & {
  /**
   * Which value or color channel this input edits.
   * @default 'value'
   */
  channel?: ColorInputChannel;
  /** Color space used when `channel` is `'saturation'`. Inherits `'hsl'` inside an HSL `View`, otherwise `'hsb'`. */
  colorSpace?: ColorSpace;
  /** Stepping interval for `ArrowUp`/`ArrowDown` on numeric channels. */
  step?: number;
  /** Stepping interval for `Shift+Arrow` and `PageUp`/`PageDown` on numeric channels. */
  largeStep?: number;
};

const preventInputKeysSync$ = sync$((event: KeyboardEvent, element: HTMLInputElement) => {
  if (element.disabled || element.readOnly) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    return;
  }
  const ch = element.getAttribute('data-channel');
  if (ch !== 'hex' && ch !== 'value') {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown'
    ) {
      event.preventDefault();
    }
  }
});

/**
 * Editable text `<input>` for entering full color strings (`'value'`), hex codes (`'hex'`),
 * or individual numeric color channels (`'hue'`, `'saturation'`, `'brightness'`, `'lightness'`,
 * `'red'`, `'green'`, `'blue'`, `'alpha'`).
 *
 * Inside `ColorPicker.Control`, automatically connects to `ColorPicker.Label` and `Field`.
 * Commits typed values on `Enter` or `blur` and reverts invalid entries to the current color.
 */
export const ColorPickerChannelInput = component$<ColorPickerChannelInputProps>(
  ({
    channel: propChannel,
    colorSpace: propColorSpace,
    step: propStep,
    largeStep: propLargeStep,
    onBlur$,
    onKeyDown$,
    ...props
  }) => {
    const context = useContext(colorPickerContextId);
    const inControl = useContext(colorPickerControlContextId, false);
    const viewFormat = useContext(colorPickerViewContextId, null);
    const ref = useSignal<HTMLInputElement>();

    const resolvedChannel: ColorInputChannel = propChannel ?? 'value';
    const resolvedSpace: ColorSpace =
      propColorSpace ??
      (resolvedChannel === 'lightness'
        ? 'hsl'
        : viewFormat?.value === 'hsl' || (!viewFormat && context.format.value === 'hsl')
          ? 'hsl'
          : 'hsb');

    const control = useFieldControl(props);
    const isDisabled = context.disabled.value || control.value.disabled;
    const isReadOnly = context.readOnly.value || control.value.readOnly;
    const isRequired = inControl
      ? context.required.value || control.value.required
      : Boolean(props.required);
    const isInvalid = inControl
      ? context.invalid.value || control.value.invalid || props['aria-invalid'] === 'true'
      : context.invalid.value || props['aria-invalid'] === 'true';

    const textValue = formatChannelInputValue(
      context.internalColor.value,
      resolvedChannel,
      context.format.value,
      resolvedSpace,
    );

    // Keep the DOM value property synced after programmatic updates, format changes, resets, or invalid reverts
    useTask$(({ track, cleanup }) => {
      track(() => context.inputSyncCounter.value);
      track(() => context.internalColor.value);
      track(() => context.format.value);
      if (getPlatform().isServer) return;
      let cancelled = false;
      let raf: number | undefined;
      function syncValue() {
        if (cancelled) return;
        const element = ref.value;
        if (!element) return;
        const expected = formatChannelInputValue(
          context.internalColor.value,
          resolvedChannel,
          context.format.value,
          resolvedSpace,
        );
        if (element.value !== expected) {
          element.value = expected;
        }
      }
      if (ref.value) {
        syncValue();
      } else if (typeof requestAnimationFrame === 'function') {
        raf = requestAnimationFrame(syncValue);
      } else {
        queueMicrotask(syncValue);
      }
      cleanup(() => {
        cancelled = true;
        if (raf !== undefined && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(raf);
        }
      });
    });

    const handleBlur$ = $(async (_event: FocusEvent, element: HTMLInputElement) => {
      await context.commitChannelInput$(resolvedChannel, element.value, resolvedSpace);
    });

    const handleKeyDown$ = $(async (event: KeyboardEvent, element: HTMLInputElement) => {
      if (event.isComposing) return;

      if (event.key === 'Enter') {
        await context.commitChannelInput$(resolvedChannel, element.value, resolvedSpace);
        return;
      }

      if (event.key === 'Escape' && inControl && context.open.value) {
        await context.setOpen$(false);
        return;
      }

      if (resolvedChannel === 'hex' || resolvedChannel === 'value') return;
      if (isDisabled || isReadOnly) return;

      const range = getChannelRange(resolvedChannel);
      const baseStep = propStep ?? range.step;
      const baseLarge = propLargeStep ?? (propStep !== undefined ? propStep * 10 : range.largeStep);
      const curVal = getChannelValue(context.internalColor.value, resolvedChannel, resolvedSpace);

      let target: number | undefined;
      switch (event.key) {
        case 'ArrowUp':
          target = curVal + (event.shiftKey ? baseLarge : baseStep);
          break;
        case 'ArrowDown':
          target = curVal - (event.shiftKey ? baseLarge : baseStep);
          break;
        case 'PageUp':
          target = curVal + baseLarge;
          break;
        case 'PageDown':
          target = curVal - baseLarge;
          break;
        default:
          return;
      }

      const nextVal = snapChannelValue(target, range.min, range.max, baseStep);
      if (nextVal !== curVal) {
        await context.setChannel$(resolvedChannel, nextVal, resolvedSpace);
        await context.commit$();
      }
    });

    const resolvedId = inControl
      ? control.value.labelId
        ? control.value.id
        : (props.id ?? context.ids.input)
      : props.id;

    const ariaLabel = inControl
      ? props['aria-label']
      : (props['aria-label'] ??
        (props['aria-labelledby'] ? undefined : getChannelLabel(resolvedChannel)));

    const inputMode =
      resolvedChannel === 'alpha'
        ? 'decimal'
        : resolvedChannel === 'hex' || resolvedChannel === 'value'
          ? 'text'
          : 'numeric';

    return (
      <input
        {...props}
        ref={ref}
        type="text"
        inputMode={props.inputMode ?? inputMode}
        autoComplete="off"
        spellcheck={false}
        id={resolvedId}
        value={textValue}
        disabled={isDisabled}
        readOnly={isReadOnly}
        required={isRequired}
        aria-label={ariaLabel}
        aria-describedby={inControl ? control.value.describedBy : props['aria-describedby']}
        aria-invalid={isInvalid ? 'true' : undefined}
        onBlur$={[handleBlur$, onBlur$]}
        onKeyDown$={[preventInputKeysSync$, handleKeyDown$, onKeyDown$]}
        data-leve-color-picker-channel-input=""
        data-channel={resolvedChannel}
        data-disabled={dataAttr(isDisabled)}
        data-readonly={dataAttr(isReadOnly)}
        data-invalid={dataAttr(isInvalid)}
      />
    );
  },
);
