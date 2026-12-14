import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';
import type { ColorFormat } from './color-utils';

const DEFAULT_FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl', 'hsb'];

export type ColorPickerFormatTriggerProps = PropsOf<'button'> & {
  /**
   * Ordered list of formats to cycle through when clicked.
   * @default ['hex', 'rgb', 'hsl', 'hsb']
   */
  formats?: ColorFormat[];
};

/**
 * Button (`<button type="button">`) that cycles the active `ColorFormat` (`hex` → `rgb` → `hsl` → `hsb`).
 */
export const ColorPickerFormatTrigger = component$<ColorPickerFormatTriggerProps>(
  ({ formats = DEFAULT_FORMATS, type, onClick$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const isDisabled = context.disabled.value || context.readOnly.value || Boolean(props.disabled);

    const handleClick$ = $(async () => {
      if (isDisabled) return;
      const list = formats.length > 0 ? formats : DEFAULT_FORMATS;
      const currentIndex = list.indexOf(context.format.value);
      const nextFormat = list[(currentIndex + 1) % list.length];
      await context.setFormat$(nextFormat);
    });

    return (
      <button
        {...props}
        type={type ?? 'button'}
        disabled={isDisabled}
        onClick$={[handleClick$, onClick$]}
        data-leve-color-picker-format-trigger=""
        data-format={context.format.value}
        data-disabled={dataAttr(isDisabled)}
      >
        <Slot />
      </button>
    );
  },
);
