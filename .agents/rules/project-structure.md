---
trigger: always_on
description: モノレポのディレクトリ構成とファイル配置のルール
---

# プロジェクトのディレクトリ構成

```
leve-ui/
├── apps/                          # 公開しないアプリ（すべて "private": true）
│   ├── docs/                      # @leve-ui/docs       ドキュメントサイト（Qwik City）
│   ├── storybook/                 # @leve-ui/storybook  Storybook
│   │   └── stories/
│   │       ├── <name>.stories.tsx
│   │       └── demos/<name>/<story>.tsx   # ストーリーごとの例（Docs にソースを表示する）
│   └── e2e/                       # @leve-ui/e2e        Playwright
│       └── tests/<name>.spec.ts
├── packages/                      # npm に公開するパッケージ
│   ├── core/                      # @leve-ui/core       全部入り（再エクスポートのみ）
│   ├── components/
│   │   └── <name>/                # @leve-ui/<name>     個別コンポーネント
│   │       ├── README.md                  # npm 用。package.json から生成（pnpm readme:generate、手で編集しない）
│   │       └── src/
│   │           ├── index.ts               # 公開 API（namespace export と型）
│   │           ├── <name>.ts              # パーツの束ね（Root, Trigger, ...）
│   │           ├── <name>-context.ts      # Context 定義
│   │           ├── <name>-<part>.tsx      # パーツごとのコンポーネント
│   │           └── <name>.test.tsx        # ユニットテスト
│   └── utils/                     # @leve-ui/utils      コンポーネント間で共有する内部ユーティリティ
├── tooling/                       # 共有設定（private）
│   ├── tsconfig/                  # @leve-ui/tsconfig   base / library / app
│   └── vite-config/               # @leve-ui/vite-config
├── adr/                           # 設計判断の記録（ADR、英語で書く）
│   ├── README.md                  # 運用ルールと一覧
│   ├── template.md
│   └── NNNN-<title>.md
├── .changeset/
├── .github/
│   ├── assets/                    # README 用の画像（logo-dark.svg: 明るい背景用 / logo-light.svg: 暗い背景用）
│   ├── actions/setup/             # CI 共通のセットアップ（pnpm / Node / install）
│   ├── scripts/                   # リリース用スクリプト（package:bootstrap / package:check-npm / release.mjs / sync-hotfix.mjs）
│   ├── ISSUE_TEMPLATE/            # Issue テンプレート（英語）
│   ├── pull_request_template.md   # PR テンプレート（英語）
│   ├── CODEOWNERS
│   └── workflows/
│       ├── ci.yml                 # PR と main への push で実行する CI
│       ├── cloudflare-pages-deploy.yml # Cloudflare Pages ビルド・デプロイ用の共通再利用ワークフロー（build と deploy を分離）
│       ├── docs-deploy.yml        # docs サイトを静的ビルドして Cloudflare Pages にデプロイ（PR プレビュー / リリース時本番更新。adr/0034, adr/0039）
│       ├── docs-translate.yml     # main の英語の docs を Gemini で翻訳し、i18n/*.json の PR を作る（adr/0033）
│       ├── hotfix-cleanup.yml     # Hotfix の同期 PR が main にマージされたら release/* ブランチを削除する（adr/0045）
│       ├── release.yml            # リリース PR の作成・npm への公開・本番 Docs/Storybook デプロイ・Hotfix 同期（Changesets, adr/0019, adr/0039, adr/0044, adr/0045）
│       └── storybook-preview.yml  # Storybook を Cloudflare Pages にデプロイ（PR プレビュー / リリース時本番更新。adr/0027, adr/0039）
├── .agents/
│   ├── rules/                     # AI 向けの制約（常に読み込まれる）
│   └── skills/<name>/SKILL.md     # AI 向けの作業手順（必要なときに読み込まれる）
├── .claude/rules -> ../.agents/rules
├── .claude/skills -> ../.agents/skills
├── AGENTS.md                      # AI エージェント向けの入口（正本）
├── CONTRIBUTING.md                # 人間の Contributor 向けガイド（英語）
├── README.md                      # ライブラリ利用者向け（英語）
├── CLAUDE.md -> AGENTS.md
├── biome.json
├── mise.toml                      # Node.js / pnpm のバージョン（CI も Node.js バージョンを参照）
├── LICENSE                        # MIT（各公開パッケージにもコピーを置く）
├── commitlint.config.ts
├── lefthook.yml                   # git フック（commitlint / Biome）
├── pnpm-workspace.yaml
└── turbo.json
```

## 配置のルール

- コンポーネントの実装は `packages/components/<name>/` にだけ置く。`packages/core`（`@leve-ui/core`）の `src/` には再エクスポートだけを行い、公開用のビルド（`lib/`・`lib-types/`）時に各コンポーネントをモジュール分割して内包する（`adr/0043`。個別コンポーネントは `devDependencies` に置く）。
- 2 つ以上のコンポーネントで使うロジック（ID 生成、フォーカス管理、キーボード操作、制御/非制御の状態管理など）は `packages/utils` に置く。純粋な DOM/JS ユーティリティは `@leve-ui/utils` から、Qwik のフック・マクロ（`component$` / `$` / `useTask$` 等）に依存するユーティリティは内部サブパス `@leve-ui/utils/qwik` からインポートし、`@leve-ui/utils/qwik` は各 Qwik パッケージのビルド成果物に内包する（`adr/0043`）。コンポーネントパッケージ同士で直接依存させない（循環依存の防止）。
- ストーリーは `apps/storybook/stories/`、E2E は `apps/e2e/tests/` に置く。パッケージ内には置かない。
- ディレクトリ名・ファイル名は kebab-case。パッケージ名は `@leve-ui/<ディレクトリ名>` にする。
- 上記にないトップレベルのディレクトリやワークスペースを新設する場合は、作業前にユーザーに確認する。

## 文書の言語

- 英語で書く: `README.md`、`CONTRIBUTING.md`、`.github/` のテンプレート、issue のタイトルと本文、ADR、コミットメッセージ、PR タイトル、changeset（`adr/0021`）。
- 日本語でよい: `AGENTS.md`、`.agents/rules/`、`.agents/skills/`、PR の本文、レビューコメント。
- 規約を変えたときは、`.agents/rules/` と `CONTRIBUTING.md` の両方を更新する。

## 新しいコンポーネントの追加

新しいコンポーネントは、必ず `create-component` スキル（`.agents/skills/create-component/`）の手順で追加する。手作業で他のコンポーネントをコピーしない。

## パッケージ設定の約束事

- ライブラリの `exports` には `@leve-ui/source` 条件（`./src/index.ts`）を先頭に置く。docs / storybook はこの条件で src を直接読むため、ビルドなしで変更が反映される。
- `@builder.io/qwik` は `peerDependencies` に置き、`devDependencies` にも同じバージョンを入れる。
- ビルド設定は `@leve-ui/vite-config` の `defineLibraryConfig` を使い、各パッケージで独自設定を増やさない。
- ライセンスは MIT（`adr/0016`）。公開パッケージには必ず以下を揃える。
  - `package.json` に `"license": "MIT"`
  - パッケージのフォルダに `LICENSE`（ルートの `LICENSE` のコピー。npm はパッケージのフォルダ内の LICENSE だけを同梱するため）
  - `package.json` の `repository`（`directory` にパッケージのパス）、`homepage`、`bugs`
- ルートの `LICENSE` を変更した場合は、すべての公開パッケージの `LICENSE` も同じ内容に更新する。
