import {
  $,
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId, colorPickerSwatchContextId } from './color-picker-context';
import { areColorsEqual, parseColor, toCssColor } from './color-utils';

export type ColorPickerSwatchTriggerProps = PropsOf<'button'> & {
  /** Color string applied when this swatch trigger is activated. */
  value: string;
};

/**
 * Button (`<button type="button">`) that selects a preset color value.
 *
 * Outputs `aria-pressed` and `data-state="checked" | "unchecked"`, provides the swatch color
 * to any nested `ColorPicker.Swatch`, and closes the popover when `closeOnSelect` is `true`.
 */
export const ColorPickerSwatchTrigger = component$<ColorPickerSwatchTriggerProps>(
  ({ value, type, onClick$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const parsed = parseColor(value);
    const resolvedCss = useComputed$(() => (parsed ? toCssColor(parsed, true) : value));
    useContextProvider(colorPickerSwatchContextId, resolvedCss);

    const isDisabled = context.disabled.value || context.readOnly.value || Boolean(props.disabled);
    const isSelected = parsed ? areColorsEqual(parsed, context.internalColor.value) : false;

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      const updated = await context.setColorFromString$(value, true);
      if (updated && context.closeOnSelect.value) {
        await context.setOpen$(false);
      }
    });

    return (
      <button
        {...props}
        type={type ?? 'button'}
        disabled={isDisabled}
        aria-label={
          props['aria-label'] ?? (props['aria-labelledby'] ? undefined : `Select color ${value}`)
        }
        aria-pressed={isSelected ? 'true' : 'false'}
        onClick$={[handleClick$, onClick$]}
        data-leve-color-picker-swatch-trigger=""
        data-state={isSelected ? 'checked' : 'unchecked'}
        data-value={value}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </button>
    );
  },
);
