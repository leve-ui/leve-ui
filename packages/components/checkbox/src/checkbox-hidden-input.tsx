import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type Signal,
  useConstant,
  useContext,
  useSignal,
  useTask$,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { useFormReset } from '@leve-ui/utils/qwik';
import { checkboxContextId, getCheckboxDataState } from './checkbox-context';

export type CheckboxHiddenInputProps = PropsOf<'input'> & {
  /** The `id` of the form element to associate the input with. */
  form?: string;
};

const CheckboxIndeterminateSync = component$<{
  inputRef: Signal<HTMLInputElement | undefined>;
}>(({ inputRef }) => {
  const context = useContext(checkboxContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: initial indeterminate state can only be set via the DOM property (adr/0026)
  useVisibleTask$(
    ({ track }) => {
      const checked = track(() => context.checked.value);
      if (inputRef.value) {
        inputRef.value.indeterminate = checked === 'indeterminate';
      }
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * フォーム送信用の隠しチェックボックス要素です。
 *
 * `<form>` の送信や FormData にチェックボックスの状態を含める場合に使用します。
 * `name`、`value`、`form` などの属性を指定してください。
 *
 * この要素は絶対配置（position: absolute）されるため、利用側で Checkbox.Root に
 * `position: relative` を指定してください。
 */
export const CheckboxHiddenInput = component$<CheckboxHiddenInputProps>((props) => {
  const context = useContext(checkboxContextId);
  const inputRef = useSignal<HTMLInputElement>();
  const needsInitialSync = useConstant(() => context.checked.value === 'indeterminate');

  const onDocumentReset$ = useFormReset(
    inputRef,
    $(async () => {
      await context.reset$();
      if (inputRef.value) {
        inputRef.value.checked = context.checked.value === true;
        inputRef.value.indeterminate = context.checked.value === 'indeterminate';
      }
    }),
  );

  // HTMLInputElement.indeterminate is a DOM property only (not an HTML attribute).
  // Idle unchecked/checked inputs ship zero eager JS; initial indeterminate mounts CheckboxIndeterminateSync.
  useTask$(({ track }) => {
    const checked = track(() => context.checked.value);
    if (needsInitialSync || getPlatform().isServer) return;
    if (inputRef.value) {
      inputRef.value.indeterminate = checked === 'indeterminate';
    }
  });

  const state = getCheckboxDataState(context.checked.value);

  const input = (
    <input
      {...props}
      ref={inputRef}
      type="checkbox"
      name={props.name ?? context.name.value}
      value={props.value ?? context.value.value}
      checked={context.checked.value === true}
      required={context.required.value}
      disabled={context.disabled.value}
      aria-hidden="true"
      tabIndex={-1}
      // functional inline style per adr/0026, keeps native required validation working, unlike hidden
      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', margin: 0 }}
      data-leve-checkbox-hidden-input=""
      data-state={state}
      data-disabled={dataAttr(context.disabled.value)}
      data-readonly={dataAttr(context.readOnly.value)}
      data-invalid={dataAttr(context.invalid.value)}
      document:onReset$={[onDocumentReset$, props['document:onReset$']]}
    />
  );

  if (!needsInitialSync) {
    return input;
  }

  return (
    <>
      {input}
      <CheckboxIndeterminateSync inputRef={inputRef} />
    </>
  );
});
