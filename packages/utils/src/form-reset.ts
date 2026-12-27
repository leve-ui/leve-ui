import { $, type QRL, type Signal } from '@builder.io/qwik';
import { getElementByIdInContainer } from './dom';

/**
 * `HiddenInput` 要素が所属する `<form>` 要素を取得します。
 *
 * ネイティブの `element.form` に加え、`form="id"` 属性による外部フォームへの関連付けを
 * Qwik コンテナ境界（`getElementByIdInContainer`）を考慮して解決し、
 * それでも見つからない場合は `closest('form')` にフォールバックします。
 */
export function getOwnerForm(element: HTMLInputElement): HTMLFormElement | null {
  if (element.form) return element.form;
  const formId = element.getAttribute('form');
  if (formId) {
    const target = getElementByIdInContainer(element, formId);
    if (target?.tagName === 'FORM') {
      return target as HTMLFormElement;
    }
  }
  return element.closest('form');
}

/**
 * `HiddenInput` 要素が所属する `<form>` の `reset` イベントを監視し、
 * フォームがリセットされたときに `onReset$` を呼び出す `document:onReset$` ハンドラーを返します。
 *
 * 返された QRL は `<input>` の `document:onReset$` に渡してください。
 * `useOnDocument('reset', ...)` は Qwik v1 の `patchElement` で要素再描画時に
 * `elCtx.li` がクリアされ再アタッチされないため、JSX の `document:onReset$` を使います。
 * フォームが実際にリセットされるまでクライアントで JS を読み込みません（Resumability）。
 * `queueMicrotask` で実行を遅らせることで、他の同期的な `reset` リスナーによる
 * `preventDefault()` とブラウザ自身のネイティブリセットが完了した後に
 * Qwik の状態復元と隠し入力の DOM プロパティ同期を行えます。
 */
export function useFormReset(
  inputRef: Signal<HTMLInputElement | undefined>,
  onReset$: QRL<() => void>,
): QRL<(event: Event) => void> {
  return $((event: Event) => {
    const input = inputRef.value;
    if (!input) return;
    const form = getOwnerForm(input);
    if (!form || event.target !== form) return;
    queueMicrotask(() => {
      if (event.defaultPrevented) return;
      void onReset$();
    });
  });
}
