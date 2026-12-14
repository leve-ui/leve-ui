import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr, withCssVars } from '@leve-ui/utils';
import { colorPickerAreaContextId, colorPickerContextId } from './color-picker-context';
import { getAreaBackground } from './color-utils';

export type ColorPickerAreaBackgroundProps = PropsOf<'div'>;

/**
 * Decorative gradient surface inside `ColorPicker.Area` (`aria-hidden="true"`).
 *
 * Exposes `--leve-color-picker-area-background` with the multi-layer CSS gradient for the active hue and channels.
 */
export const ColorPickerAreaBackground = component$<ColorPickerAreaBackgroundProps>((props) => {
  const context = useContext(colorPickerContextId);
  const area = useContext(colorPickerAreaContextId);

  const background = getAreaBackground(
    context.internalColor.value,
    area.xChannel.value,
    area.yChannel.value,
    area.colorSpace.value,
  );

  return (
    <div
      aria-hidden="true"
      {...props}
      // Expose computed 2D color gradient via CSS custom property (per component-architecture.md)
      style={withCssVars(props.style, {
        '--leve-color-picker-area-background': background,
      })}
      data-leve-color-picker-area-background=""
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
    >
      <Slot />
    </div>
  );
});
