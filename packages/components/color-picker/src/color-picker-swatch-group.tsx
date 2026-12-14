import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerSwatchGroupProps = PropsOf<'div'>;

/** Grouping container (`role="group"`) for preset `ColorPicker.SwatchTrigger` buttons. */
export const ColorPickerSwatchGroup = component$<ColorPickerSwatchGroupProps>((props) => {
  const context = useContext(colorPickerContextId);

  return (
    // biome-ignore lint/a11y/useSemanticElements: SwatchGroup uses <div role="group"> per specification rather than <fieldset>
    <div
      {...props}
      role="group"
      data-leve-color-picker-swatch-group=""
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
    >
      <Slot />
    </div>
  );
});
