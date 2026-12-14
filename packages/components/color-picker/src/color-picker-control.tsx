import { component$, type PropsOf, Slot, useContext, useContextProvider } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId, colorPickerControlContextId } from './color-picker-context';

export type ColorPickerControlProps = PropsOf<'div'>;

/**
 * Groups the primary `ColorPicker.ChannelInput` and `ColorPicker.Trigger`,
 * and serves as the Floating UI positioning anchor for `ColorPicker.Content`.
 */
export const ColorPickerControl = component$<ColorPickerControlProps>((props) => {
  const context = useContext(colorPickerContextId);
  useContextProvider(colorPickerControlContextId, true);

  return (
    <div
      {...props}
      id={props.id ?? context.ids.control}
      data-leve-color-picker-control=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
    >
      <Slot />
    </div>
  );
});
