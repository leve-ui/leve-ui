---
name: write-tests
description: leve-ui のコンポーネントのテスト（Vitest + createDOM のユニットテスト、Storybook のストーリー、Playwright の E2E）の書き方。テストの追加・修正、キーボード操作やフォーカスの E2E、ARIA 属性の検証を書くときに使う。
---

# テストを書く

必須事項は `.agents/rules/testing.md`。ここでは具体的な書き方をまとめる。

## ユニットテスト（Vitest + createDOM）

場所: `packages/components/<name>/src/<name>.test.tsx`

```tsx
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { Dialog } from './index';

describe('Dialog', () => {
  it('Trigger に aria-expanded と aria-controls が付く', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Dialog.Root>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Content>Body</Dialog.Content>
      </Dialog.Root>,
    );

    const trigger = screen.querySelector('[data-leve-dialog-trigger]');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');

    await userEvent('[data-leve-dialog-trigger]', 'click');
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
  });
});
```

- `createDOM()` は疑似 DOM 上でクライアント描画する。`useVisibleTask$` も実行される。SSR → resume の流れは再現されないため、SSR に関わる振る舞いは docs サイトで確認する。
- `userEvent(selector, eventName)` でクリックなどのイベントを発火でき、`await` すると再描画まで完了する。
- 要素は `[data-leve-<name>-<part>]` で取得すると、実装の要素変更（`div` → `button` など）に強い。
- 実際のフォーカス移動やキーボード操作は jsdom 相当の環境では正しく再現できないため、E2E で確認する。
- 実行: `pnpm --filter @leve-ui/<name> test`

## ストーリー（Storybook）

場所: `apps/storybook/stories/<name>.stories.tsx` と `apps/storybook/stories/demos/<name>/<story>.tsx`・`<story>.css`

- `title` は `Components/<Name>`。
- テストしたい状態ごとにストーリーを用意する（E2E はストーリー単位でしか開けないため）。
- autodocs が有効なので、Docs の「Show code」に表示するコードを、**スタイルを含めて利用者がそのままコピーして使える形にする**（`.agents/rules/storybook.md`）。

demo ファイル（ストーリー 1 つにつき TSX と CSS を 1 組。コメントは英語）:

```tsx
// stories/demos/progress/default.tsx
import { component$, useStyles$ } from '@builder.io/qwik';
import { Progress } from '@leve-ui/progress';
import styles from './default.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <Progress.Root value={40} class="progress-default">
      <Progress.Label>Uploading</Progress.Label>
      <Progress.Track class="progress-default-track">
        <Progress.Indicator class="progress-default-indicator" />
      </Progress.Track>
    </Progress.Root>
  );
});
```

```css
/* stories/demos/progress/default.css */
.progress-default-track {
  height: 0.5rem;
  background: light-dark(#e2e8f0, #ffffff1f);
}

.progress-default-indicator {
  height: 100%;
  width: var(--leve-progress-percent);
  background: #009dfd;
}
```

ストーリーファイル:

```tsx
// stories/progress.stories.tsx
import type { Meta, StoryObj } from 'storybook-framework-qwik';
import DefaultDemo from './demos/progress/default';
import defaultSource from './demos/progress/default?raw';
import defaultCss from './demos/progress/default.css?raw';
import { demoSource } from './source';

const meta: Meta = {
  title: 'Components/Progress',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};
```

- 状態を持つ例（`useSignal` など）も同じ形で書ける。`render` はコンポーネントとして実行されないので、フックは demo の中で使う。
- クラス名は `<component>-<story>` で始める（`useStyles$` の CSS はページ全体に効き、Docs では複数の demo が同じページに並ぶため）。
- 色・角丸・フォーカスなどは `.agents/rules/storybook.md` の「demo の見た目」の値を使う。
- `@keyframes` や `[data-state="..."]` のような属性セレクタも CSS に書く。ライブラリが出す data 属性・CSS 変数の使い方の例にもなる。

## E2E（Playwright）

場所: `apps/e2e/tests/<name>.spec.ts`

```ts
import { expect, test } from '@playwright/test';
import { gotoStory } from './story';

test.describe('Dialog', () => {
  test('Escape で閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    await gotoStory(page, 'components-dialog--default');

    const trigger = page.getByRole('button', { name: 'Open' });
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
```

- story ID は `title` を小文字にして `/` を `-` に変え、`--` の後に export 名を kebab-case にしてつなげたもの。
  - `Components/Dialog` の `Default` → `components-dialog--default`
  - `Components/RadioGroup` の `WithDisabled` → `components-radiogroup--with-disabled`（単語の区切りは入らない）
- 要素は `getByRole` を優先する。ロールで取れないこと自体が、アクセシビリティの問題を示している場合が多い。
- フォーカスは `toBeFocused()`、キー入力は `page.keyboard.press('ArrowDown')` などで確認する。
- **Tab / Shift+Tab は `page.keyboard.press('Tab')` ではなく、`./keyboard` の `pressTab(page)` / `pressTab(page, { shift: true })` で押す。** macOS の WebKit（Safari と同じ）は、既定では Tab でテキスト入力欄の間しか移らず、ボタンやリンクを飛ばすため、そこでは Safari の利用者と同じく Option+Tab を押す（#170）。これでテストは手元の macOS でも CI（Linux）でも同じ意味になる。コンポーネント側で Tab を扱う処理は、Option+Tab も Tab として扱うこと（Ctrl+Tab と Cmd+Tab はブラウザ・OS の切り替えなので扱わない）。
- Tab でフォーカスが入る・抜ける・無効な要素を飛ばすことを確かめるときは、`gotoStory(page, id, { focusGuards: true })` で開く。ストーリーの前後に `Before` / `After` ボタンが置かれる（`.storybook/preview.tsx` のデコレーター）。**demo にはこうしたテスト用のボタンを書かない**（demo は docs サイトにも載るため）。
- 外部リソースは `page.route` でモックする（例: `apps/e2e/tests/avatar.spec.ts`）。
- E2E はすべて Chromium・WebKit・Firefox の 3 つで動く（CI はブラウザごとに別のジョブ。`adr/0029`）。WebKit はクリックでボタンにフォーカスしないので、クリックのあとのフォーカスを確かめるテストでは `focus()` でフォーカスを移す。
- 実行: `pnpm e2e`（Storybook が 6106 番から空いているポートで自動起動する。`adr/0008` を参照）。別の worktree で E2E が走っていても、そのまま `pnpm e2e` を実行すればよい（ポートは自動でずれる）。起動済みの Storybook を使い回すときだけ `E2E_REUSE=1` を付ける。`E2E_PORT` で番号を固定した場合に `is already used` で止まったら、`playwright.config.ts` の `reuseExistingServer` を書き換えたり、そのポートのプロセスを止めたりしない（別の worktree の実行中のテストかもしれない）。`E2E_PORT` を外して実行し直す。ブラウザを絞るときは `pnpm e2e -- --project=chromium`（CI はブラウザごとに別のジョブで動かす）。CI はビルド済みの Storybook に対して動かす（`E2E_STATIC=1`。開発用サーバーは最初に開いたストーリーをその場でコンパイルし、最初のテストが時間切れになりやすいため。#161）。手元で同じ条件にするには、`pnpm turbo run build --filter=@leve-ui/storybook...` のあと `E2E_STATIC=1 pnpm e2e`
