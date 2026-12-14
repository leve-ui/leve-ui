import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerLabelProps = PropsOf<'label'>;

/** Label (`<label>`) associated with the primary `ColorPicker.ChannelInput` and dialog. */
export const ColorPickerLabel = component$<ColorPickerLabelProps>((props) => {
  const context = useContext(colorPickerContextId);

  return (
    <label
      {...props}
      id={props.id ?? context.ids.label}
      for={props.for ?? context.ids.input}
      data-leve-color-picker-label=""
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
    >
      <Slot />
    </label>
  );
});
