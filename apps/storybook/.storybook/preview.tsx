import { render as renderQwik } from '@builder.io/qwik';
import type { RenderContext } from 'storybook/internal/types';
import type { Decorator, Preview, QwikRenderer } from 'storybook-framework-qwik';

let containerSeq = 0;

/**
 * Storybook Docs ページでは複数のストーリーが同じドキュメント上に別々の Qwik コンテナとして
 * マウントされる。`q:base` が未設定だと全コンテナの `useId()` が同じ値を返し、`<label for>` や
 * ARIA 参照が先頭ストーリーの要素に解決されてしまう（#271）。
 * 各コンテナに一意な `q:base` を付与して `useId()` のハッシュを分離する。
 * `globals.duplicateIds` が true のときはあえて付与せず、複数コンテナ重複 ID テスト（#167）に使う。
 */
export const renderToCanvas = async (
  { id, storyFn, showMain, storyContext }: RenderContext<QwikRenderer<unknown>>,
  canvasElement: QwikRenderer<unknown>['canvasElement'],
) => {
  const container = document.createElement('div');
  if (!storyContext.globals.duplicateIds) {
    container.setAttribute('q:base', `/#${id}-${++containerSeq}`);
  }
  canvasElement.replaceChildren(container);
  await renderQwik(container, storyFn());
  showMain();
};

/**
 * E2E でフォーカスの出入り（Tab で入る・抜ける、無効な要素を飛ばす）を確かめるため、
 * ストーリーの前後にボタンを置く。demo は docs サイトにも載るので demo には書かず、
 * URL に `&globals=focusGuards:!true` を付けたときだけ有効にする（apps/e2e/tests/story.ts）。
 */
const withFocusGuards: Decorator = (Story, { globals }) => {
  if (!globals.focusGuards) return Story();

  return (
    <>
      <button type="button">Before</button>
      {Story()}
      <button type="button">After</button>
    </>
  );
};

const preview: Preview = {
  // すべてのコンポーネントに Docs ページを自動生成する
  tags: ['autodocs'],
  decorators: [withFocusGuards],
  initialGlobals: { focusGuards: false, duplicateIds: false },
  parameters: {
    layout: 'centered',
  },
};

export default preview;
