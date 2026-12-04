---
name: create-promo-video
description: leve-ui の X（Twitter）広報・リリース告知用の短いデモ動画（Full HD 60fps MP4）と GIF を作成する手順。新バージョンのリリース告知動画や、個別コンポーネントのキーボード操作・フォーカス管理・WAI-ARIA 準拠を見せる 15〜30 秒のプロモーション動画を作るときに使う。
---

# X 向けプロモーション動画・GIF を作成する

アニメーションの作り物ではなく、**実際の `@leve-ui/*` コンポーネントを Chromium 上で本物のキーボード操作しながら録画**し、「最小限の JSX だけで WAI-ARIA 準拠のキーボード操作とフォーカス管理が動く」ことを 15〜30 秒で伝える動画を作成する。

## 出力フォーマットとデザイン規約

- **解像度・フレームレート**: CSS `1280×720` × `deviceScaleFactor: 1.5` → **1920×1080（Full HD）60fps MP4**（H.264 High / CRF 17 / `+faststart`）＋ **960px パレット最適化 GIF**（X の 15MB 上限内）
- **尺の目安**: **20〜29 秒**（X タイムラインで自動ループ再生され完視聴率が高いレンジ）
- **テーマ・配色**: `apps/docs/theme/tokens.ts` と `.github/assets/logo-light.svg` に合わせたダークテーマ（ベース CSS は `assets/stage.css` に定義済み）
  - 背景: `#0b0e22`〜`#121735` + 紫 `#925bed` / 青 `#009dfd` のアンビエントグロー + ドットグリッド
  - シンタックスハイライト: keyword `#c4a5f7` / tag `#4cb8ff` / attr `#f5c26b` / string `#7ee2a8`
  - フォーカスリング: `outline: 2.5px solid #009dfd; outline-offset: 3px; box-shadow: 0 0 0 6px rgba(0, 157, 253, 0.24);`（動画で視認しやすいよう強調）
- **画面構成**:
  - **Intro（2.2〜2.5 秒）**: リリースバッジ（任意）＋公式 SVG ロゴ＋キャッチコピー＋ハイライトピル
  - **Main Stage**:
    - 上部ヘッダー: ロゴ＋バージョン／サブタイトル＋ステップナビ（`01 ...` `02 ...`）
    - 左ペイン（530px）: 最小限のリアル JSX コード（操作中パーツの行を青ハイライト）
    - 右ペイン（670px）: `LIVE COMPONENT`＋1 行キャプション＋**本物の `@leve-ui/*` コンポーネント**
    - 下部ドック（82px）: 左＝押下時に光って沈むキーキャップ＋アクション名 / 右＝本物の DOM からリアルタイム読み取りする `LIVE DOM ATTRIBUTES` チップ
  - **Outro（2.6〜3.0 秒）**: ロゴ＋締めコピー＋`$ pnpm add @leve-ui/core`＋`leve-ui.dev · <N> Components · MIT License · @leve_ui`

## 手順

### 1. 内容と構成を決める

- **リリース告知動画**の場合:
  - `packages/core/CHANGELOG.md`・`.changeset/*.md`・`packages/components/` の数を確認し、目玉となる新コンポーネント（3〜4 個）や新機能を特定する。
- **コンポーネント単体動画**の場合:
  - 対象コンポーネントの `apps/storybook/stories/demos/<name>/` と `apps/e2e/tests/<name>.spec.ts` を読み、実際に E2E で検証されているキーボード操作（`Tab` / 矢印キー / `Shift+Arrow` / `Enter` / `Space` / `Escape` / `Home` / 無効項目スキップ等）と ARIA 属性を洗い出す。
- **言語・テーマ**: 指定がなければ **英語・ダークテーマ** をデフォルトにする（海外の Qwik コミュニティにも届き、X タイムラインでコードが映えるため）。

### 2. 一時的な Storybook ステージを作成する

`apps/storybook/stories/` に一時ファイル（先頭に `_promo-` を付け、録画後に確実に削除する）を作成する。

- `_promo-<slug>.css`: `.agents/skills/create-promo-video/assets/stage.css` を先頭で `@import` するかベースとして読み込み、各コンポーネント用のスタイルを追記する。
- `_promo-<slug>-stage.tsx`:
  - 本物の `@leve-ui/*` コンポーネントと `@qwikest/icons/lucide` を描画する。
  - `useVisibleTask$` で `MutationObserver`＋`focusin` リスナーを張り、**本物の DOM 属性**（`role`, `aria-expanded`, `aria-selected`, `aria-activedescendant`, `aria-current`, `aria-level`, `aria-multiselectable`, `document.activeElement` 等）を読み取って下部ドックのチップに反映する。
  - `window.__promo` にシーン切り替え・キャプション・ハイライト行・キーキャップ点灯の制御関数を公開する。
- `_promo-<slug>.stories.tsx`: `parameters: { layout: 'fullscreen' }` で `Default` ストーリーを定義する。

> **注意**: プロジェクトのトップレベルディレクトリを新設しない（`.agents/rules/project-structure.md`）。作業ファイルやシナリオ・出力ファイルはスクラッチ領域またはユーザー指定の出力先に置き、録画後に `apps/storybook/stories/_promo-*` を必ず削除する。

### 3. シナリオファイルを作成する

作業ディレクトリに `scenario.mjs` を作成し、`default export` で `async function runScenario({ page, sleep })` を実装する。

- 画面切り替え・キーキャップ表示は `page.evaluate(() => window.__promo.xxx(...))` で制御する。
- コンポーネント操作は**必ず Playwright の実入力**（`locator.focus()`, `page.keyboard.press(...)`, `page.keyboard.type(...)`）を使う。
- キー押下ビジュアルの目安: `holdMs = 180〜240ms`、次の操作まで `afterMs = 420〜760ms`（強調ポイントの直後は `750〜1050ms` で読ませる）。

### 4. 録画する（Storybook + Playwright + CDP Screencast）

```sh
node .agents/skills/create-promo-video/scripts/record.mjs \
  --story promo-<slug>--default \
  --scenario /path/to/scenario.mjs \
  --out /path/to/work-dir \
  --port 6198
```

- Storybook を `--host 127.0.0.1` で自動起動し、Chromium の CDP `Page.startScreencast`（ロスレス PNG）で全フレームをタイムスタンプ付きで保存する。
- 完了すると `<work-dir>/frames/` と `<work-dir>/frames.json` が生成される。

### 5. フレームを目視確認してからエンコードする

エンコード前に `<work-dir>/frames/` から各シーンの代表 PNG（Intro / 各コンポーネントの操作中・完了後 / Outro）を画像として確認し、以下を検品する：

- レイアウト崩れ・文字はみ出し・コントラスト不足がないか
- フォーカスリング・キーキャップ点灯・ARIA チップの値が実挙動と一致しているか
- 未選択項目のインジケーター（チェックマーク等）が誤表示されていないか

問題なければ MP4 と GIF を書き出す：

```sh
node .agents/skills/create-promo-video/scripts/encode.mjs \
  --in /path/to/work-dir \
  --out /path/to/output-dir \
  --name leve-ui-<slug>
```

- `<output-dir>/leve-ui-<slug>.mp4`（Full HD 60fps、通常 2〜5 MB）
- `<output-dir>/leve-ui-<slug>.gif`（960px、18fps、X の 15MB 上限内）
- `<work-dir>/qa/` に等間隔の検品サムネイル 6 枚が出力されるので、最終 MP4 に黒フレームや崩れがないことも確認する。

### 6. 後片付けと共有

1. `apps/storybook/stories/_promo-*` をすべて削除し、`git status` で一時ファイルが残っていないことを確認する。
2. 書き出した MP4 / GIF のパスと、手元で再生確認できる `open <mp4-path>` コマンドをユーザーへ案内する。
3. **X 投稿テキスト案**を英語・日本語で添える。

## 落とし穴（必ず守ること）

- **Qwik JSX の `data-*` 真偽値属性**: `data-visible={cond}` は HTML に `data-visible=""` として出力されるため、`[data-visible="true"]` にマッチしない。必ず `data-visible={cond ? 'true' : 'false'}` のように文字列で渡す。
- **`[hidden]` と `display: flex` の競合**: `Listbox.ItemIndicator`・`Select.ItemIndicator`・`Combobox.ClearTrigger` など `hidden` 属性で出し分けするパーツに `display: inline-flex` 等を当てると `[hidden]` の `display: none` を上書きして未選択時も表示されてしまう。必ず `.<class>[hidden] { display: none; }` を併記する。
- **ネイティブ `<dialog>`（`Dialog.Content`）の配置**: `showModal()` は top layer のビューポート中央に表示され左ペインのコードに被る。右ペイン中央（1280×720 ステージでは `left: 915px; top: 376px;`）に `position: fixed; margin: 0; transform: translate(-50%, -50%);` で配置し、`::backdrop { background: transparent; }` にしたうえで、右ペイン内の `.promo-preview-dim` で背景ディミングを演出する。
- **CDP Screencast のフレーム数**: 画面に変化がない間はフレームが送信されない。`.promo-live-dot` のパルスアニメーションを維持しておくとトランジションが滑らかに記録される。
- **X 投稿テキストの文字数制限**: X 無料枠の上限は **280 文字**（URL は長さにかかわらず 23 文字換算、絵文字は 2 文字換算）。英語案は必ず **265 文字以内**に収まるようカウントして提案する。
