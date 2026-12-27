import { $, component$, type PropsOf, type Signal, useContext, useSignal } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { useFormReset } from '@leve-ui/utils/qwik';
import { dateInputContextId } from './date-input-context';

export type DateInputHiddenInputProps = PropsOf<'input'> & {
  /** The `id` of the form element to associate the input with. */
  form?: string;
};

/**
 * Visually hidden native `<input>` for submitting the ISO 8601 date value (`"YYYY-MM-DD"`)
 * in a `<form>`.
 *
 * Participates in `FormData`, native `required` validation, and `<form>` reset per ADR 0026.
 */
export const DateInputHiddenInput = component$<DateInputHiddenInputProps>((props) => {
  const context = useContext(dateInputContextId);
  const internalRef = useSignal<HTMLInputElement>();
  const inputRef = (props.ref as Signal<HTMLInputElement | undefined> | undefined) ?? internalRef;

  const onDocumentReset$ = useFormReset(
    inputRef,
    $(async () => {
      await context.reset$();
      if (inputRef.value) {
        inputRef.value.value = context.value.value ?? '';
      }
    }),
  );

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      value={context.value.value ?? ''}
      required={context.required.value}
      disabled={context.disabled.value}
      aria-hidden="true"
      tabIndex={-1}
      // functional inline style per adr/0026, keeps native required validation working, unlike hidden
      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', margin: 0, width: 0 }}
      data-leve-date-input-hidden-input=""
      data-state={context.state.value}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
      document:onReset$={[onDocumentReset$, props['document:onReset$']]}
    />
  );
});
