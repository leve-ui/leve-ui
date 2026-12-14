import { component$, type PropsOf, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerValueTextProps = PropsOf<'span'>;

/** Displays the formatted color string in the active `ColorFormat`. */
export const ColorPickerValueText = component$<ColorPickerValueTextProps>((props) => {
  const context = useContext(colorPickerContextId);

  return (
    <span
      {...props}
      data-leve-color-picker-value-text=""
      data-format={context.format.value}
      data-disabled={dataAttr(context.disabled.value)}
    >
      {context.formattedValue.value}
    </span>
  );
});
