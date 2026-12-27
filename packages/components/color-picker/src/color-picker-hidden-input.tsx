import { $, component$, type PropsOf, type Signal, useContext, useSignal } from '@builder.io/qwik';
import { useFormReset } from '@leve-ui/utils/qwik';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerHiddenInputProps = PropsOf<'input'> & {
  /** The `id` of the `<form>` element to associate this hidden input with. */
  form?: string;
};

/**
 * Visually hidden native `<input>` for submitting the formatted color string in a `<form>` (`adr/0026`).
 *
 * Submits the active format string (e.g. `#009dfd` or `rgb(0, 157, 253)`), participates in native
 * `required` constraint validation, and restores initial values on `<form>` reset.
 */
export const ColorPickerHiddenInput = component$<ColorPickerHiddenInputProps>((props) => {
  const context = useContext(colorPickerContextId);
  const internalRef = useSignal<HTMLInputElement>();
  const inputRef = (props.ref as Signal<HTMLInputElement | undefined> | undefined) ?? internalRef;

  const onDocumentReset$ = useFormReset(
    inputRef,
    $(async () => {
      await context.reset$();
      if (inputRef.value) {
        inputRef.value.value = context.formattedValue.value;
      }
    }),
  );

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      value={context.formattedValue.value}
      required={context.required.value}
      disabled={context.disabled.value}
      aria-hidden="true"
      tabIndex={-1}
      // functional inline style per adr/0026, keeps native required validation working, unlike hidden
      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', margin: 0, width: 0 }}
      data-leve-color-picker-hidden-input=""
      document:onReset$={[onDocumentReset$, props['document:onReset$']]}
    />
  );
});
