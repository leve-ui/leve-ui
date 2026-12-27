import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { withCssVars } from '@leve-ui/utils';
import { colorPickerContextId, colorPickerSwatchContextId } from './color-picker-context';
import { parseColor, toCssColor } from './color-utils';

export type ColorPickerSwatchProps = PropsOf<'div'> & {
  /** Explicit color value to preview. Defaults to the parent `SwatchTrigger` value or the current picker color. */
  value?: string;
  /**
   * Whether the preview color includes the alpha channel.
   * @default true
   */
  respectAlpha?: boolean;
};

/**
 * Color preview element (`aria-hidden="true"` by default).
 *
 * Exposes `--leve-color-picker-swatch-color` with the CSS color resolved from `value`, an
 * enclosing `ColorPicker.SwatchTrigger`, or the current `ColorPicker.Root` color.
 */
export const ColorPickerSwatch = component$<ColorPickerSwatchProps>(
  ({ value: propValue, respectAlpha = true, ...props }) => {
    const context = useContext(colorPickerContextId);
    const swatchContext = useContext(colorPickerSwatchContextId, null);

    let resolvedColor: string | undefined;
    if (propValue !== undefined) {
      const parsed = parseColor(propValue);
      resolvedColor = parsed ? toCssColor(parsed, respectAlpha) : undefined;
    } else if (swatchContext !== null) {
      const parsed = parseColor(swatchContext.value);
      resolvedColor = parsed ? toCssColor(parsed, respectAlpha) : undefined;
    } else {
      resolvedColor = toCssColor(context.internalColor.value, respectAlpha);
    }

    return (
      <div
        aria-hidden="true"
        {...props}
        // Expose swatch preview color via CSS custom property (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-swatch-color': resolvedColor,
        })}
        data-leve-color-picker-swatch=""
        data-value={resolvedColor}
      >
        <Slot />
      </div>
    );
  },
);
