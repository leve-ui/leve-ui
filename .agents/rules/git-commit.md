---
trigger: always_on
description: 英語・Conventional Commits のコミットメッセージ、ブランチ・PR・リリースの運用ルール
---

# Git コミット・ブランチ・PR・リリース

コミットメッセージは **英語** で書き、commitlint（`@commitlint/config-conventional` ベース、設定は `commitlint.config.ts`）に従う（`adr/0017`）。コミットはユーザーに頼まれたときだけ行う。

## 形式

```
<type>(<scope>): <subject>

<body（任意）>

<footer（任意）>
```

- **header・body ともに英語で書く。** 日本語などの非 ASCII 文字を含むと commitlint で拒否される。
- subject は命令形で、小文字で始める（`add ...`、`fix ...`。`Added` や `Add` は不可）。末尾にピリオドを付けない。header 全体で 100 文字以内。
- body には「何を」より「なぜ」を書く。
- 1 コミット 1 目的。複数のパッケージにまたがる無関係な変更は分ける。
- 破壊的変更は type の後に `!` を付け（例: `feat(avatar)!:`）、footer に `BREAKING CHANGE: <内容>` を書く。

## type

| type       | 用途                                   |
| ---------- | -------------------------------------- |
| `feat`     | 機能追加                               |
| `fix`      | バグ修正                               |
| `docs`     | ドキュメントのみの変更                 |
| `style`    | 動作に影響しない書式の変更             |
| `refactor` | 機能追加・バグ修正を伴わないコード変更 |
| `perf`     | パフォーマンス改善                     |
| `test`     | テストの追加・修正                     |
| `build`    | ビルド設定・依存関係の変更             |
| `ci`       | CI 設定の変更                          |
| `chore`    | その他の雑務                           |
| `revert`   | コミットの取り消し                     |

## scope

scope は必須ではないが、付ける場合は以下のいずれかにする（`commitlint.config.ts` がディレクトリから自動生成する）。

- コンポーネント: `packages/components/` 配下のディレクトリ名（例: `avatar`）
- パッケージ: `core`（`@leve-ui/core`）、`utils`
- アプリ: `docs`、`storybook`、`e2e`
- tooling: `tsconfig`、`vite-config`
- その他: `repo`（ルート設定）、`deps`（依存関係）、`release`（リリース）、`ai`（AGENTS.md・`.agents/`・`.claude/`）、`adr`（`adr/`）

## 例

```
feat(avatar): add delayMs to Fallback
fix(utils): treat 0 as falsy in dataAttr
test(avatar): add E2E for image load failure
build(deps): bump vite to 7.3.8
docs(ai): add component architecture rules
docs(adr): add 0018 and accept 0011
```

## ブランチと PR

`main` はブランチ保護されており、直接 push できない（`adr/0018`）。

- 作業は `main` から切ったブランチで行う。ブランチ名は `<type>/<short-description>`（例: `feat/dialog`、`fix/avatar-ssr-state`）。
- PR を作り、CI（Commit messages / Lint / Typecheck / Unit test / Build / E2E (Chromium) / E2E (WebKit) / E2E (Firefox) / Publish readiness）がすべて通ってからマージする。PR の本文は `.github/pull_request_template.md` に沿って書く。
- PR を作成したら **Gemini PR Review の結果を待ち、指摘内容を確認して対応する**（妥当な指摘は修正し、ADR や仕様に沿った意図的な実装であればその旨をユーザーに報告する）。ただし、フォーク PR、ドラフト PR、リリース PR（`chore(release)` で始まるタイトル）、翻訳 PR（`chore(docs): update translations`）では自動レビューは走らない。同じリポジトリ内の PR であればコラボレーター（`OWNER` / `MEMBER` / `COLLABORATOR`）が `/review` とコメントして手動実行できるが、自動レビュー対象外の PR やレビュー結果が届かない場合は待たずに進める。
- マージは squash merge のみ。**PR のタイトルがそのまま `main` のコミットメッセージになる**ため、PR タイトルも commitlint の形式（英語）で書く。CI で検証される。
- PR の説明文は日本語でもよい。

## リリース（Changesets）

npm への公開は GitHub Actions が行う（`.github/workflows/release.yml`、`adr/0019`）。**手元から `npm publish` / `pnpm publish` / `changeset publish` を実行してはならない**（新しいパッケージの初回公開を除く。下記参照）。

1. 公開パッケージ（`packages/**`）を変更する PR には、`pnpm changeset` で作った changeset を含める。changeset の要約は **英語** で書く（CHANGELOG にそのまま載るため）。**コンポーネントパッケージ（`@leve-ui/<name>`）を changeset に含める場合は、`@leve-ui/core` も必ず含める**（コンポーネントが `core` の `devDependencies` に置かれビルド時に内包されるため、CI の `pnpm changeset:check` で検証される）。
2. PR が `main` にマージされると、Release ワークフローが `chore(release): version packages` という PR（リリース PR）を作成・更新する。リリース PR には、未リリースの changeset がすべて溜まっていく。
3. リリース PR をマージすると、Release ワークフローが npm に公開し、git タグと GitHub Release を作る。**リリース PR をマージするかどうか（＝いつリリースするか）はユーザーが決める。** AI エージェントはリリース PR をマージしない。
4. `changeset version` の結果（バージョン番号や CHANGELOG）を手で書き換えない。
5. 通常の開発は `main` だけで行い、定常的なリリース用ブランチ（`beta`・`v1` など）は作らない（`adr/0022`）。`main` の未リリース変更を巻き込まずに緊急修正を先行公開する場合に限り、一時的な `release/*` ブランチから Hotfix をリリースできる（`adr/0044`。下記参照）。

### changeset のバージョンの上げ方（1.0 まで）

**1.0 までは `major` を使ってはならない。** Changesets では、0.x のパッケージに `major` を付けると `1.0.0` に上がってしまう（`adr/0022`）。

| 変更の種類 | 1.0 まで（0.x） | 1.0 以降 |
|---|---|---|
| 破壊的変更 | `minor` | `major` |
| 機能追加 | `minor` または `patch` | `minor` |
| バグ修正 | `patch` | `patch` |

- 1.0 のリリースはユーザーが決める。その前に Changesets のプレリリースモード（`changeset pre enter beta`）で `1.0.0-beta.x` を出す。
- `.changeset/` に `major` の changeset を見つけた場合（Contributor の PR のレビュー時など）は、`minor` に直すよう指摘する。

### 新しいパッケージの初回公開

npm の Trusted Publishing は、npm 上に存在するパッケージにしか設定できない（`adr/0020`）。新しいパッケージは、`main` にマージした後、**リリース PR をマージする前に**、**ユーザーが** `pnpm package:bootstrap @leve-ui/<name>` を実行する。AI エージェントはこのコマンドや公開を代行せず、ユーザーに依頼する。

リリース PR では「Publish readiness」チェックが、npm に存在しない公開パッケージがないかを確認する。失敗している場合はユーザーに bootstrap を依頼する。

bootstrap の後で Trusted Publisher が使えなくなることもある。リリース PR が更新されるたびに、Release ワークフローが全パッケージを OIDC で公開できるかを確かめ、リリース PR に「Trusted publishing」チェックとして結果を出す（`adr/0042`。必須チェックではない）。失敗している場合は、ユーザーに npmjs.com の **Settings → Trusted Publisher** で、挙がったパッケージの登録を直してもらい（GitHub Actions / `leve-ui` / `leve-ui` / `release.yml` / environment は空）、その後 `main` の最新の Release ワークフローをやり直す。公開の直前にも同じ確認をし、1 つでも公開できないパッケージがあれば何も公開せずに失敗する。

npm に存在しない公開パッケージがある間は、Release ワークフローは公開をスキップして成功扱いで終わり、警告を表示する（`adr/0023`）。これは異常ではない。

### Hotfix リリース（`release/*`）

`main` に未リリースの機能や未 bootstrap パッケージがあり、緊急の修正だけを前回の公開状態から先行公開したい場合は、一時的な `release/<name>` ブランチを使用する（`adr/0044`）。`release/*` ブランチにも `main` と同等のブランチ保護と CI が適用される。

1. **ベースブランチ作成**: メンテナーが最新の公開コミット（直前の `chore(release): version packages` コミット／タグ、または直前の Hotfix 公開コミット）から `release/<name>`（例: `release/hotfix-287`）を作成して push する。
2. **修正 PR のマージ**: `release/<name>` から `fix/...` ブランチを切り、修正と changeset を含めて `release/<name>` 宛の PR を作成し、CI とレビューを通過後に squash merge する。
3. **リリース PR のマージ・公開**: 自動生成された `changeset-release/release/<name>` PR をメンテナーが squash merge すると、`release.yml` が npm 公開・git タグ・GitHub Release 作成および本番 Docs / Storybook の更新を行う。
4. **`main` への自動バックポートとブランチ削除**: **`main` を `release/<name>` にマージしてはならない**（未リリース changeset の誤公開を防ぐため）。公開成功後に `release.yml` の `sync-hotfix` ジョブが自動で `chore/sync-<name>` → `main` の同期 PR を作成するため、CI 通過後にメンテナーが squash merge すると `hotfix-cleanup.yml` が `release/<name>` を自動削除する（`adr/0045`）。コンフリクト等で自動同期できない場合は手順付き Issue が起票されるため、手動で `git merge --squash release/<name>` して `main` 宛 PR を作成する。

## コミット時に自動で行われること（lefthook）

`pnpm install` 時に git フックが設置され、コミットのたびに以下が実行される（設定は `lefthook.yml`、`adr/0015`）。

- `pre-commit`: ステージしたファイルに `biome check --write` を実行し、自動修正したものを再ステージする。自動修正できないエラーがあればコミットは中止される。
- `commit-msg`: commitlint でメッセージを検証する。違反していればコミットは中止される。

フックで止められた場合は、原因を直してからコミットし直す。**`--no-verify` でフックを回避してはならない。**

## コミット前の確認

- フックでは型チェックとテストは行われないため、コミットの前に `pnpm typecheck` と `pnpm test` を通す。
- 公開パッケージ（`packages/**`）を変更した場合は、`pnpm changeset` で変更記録を作り、同じコミットに含める（コンポーネントを含めた場合は `@leve-ui/core` も忘れずに含め、`pnpm changeset:check` を通す）。
- メッセージだけを事前に確かめたい場合は `echo "<message>" | pnpm exec commitlint` を使う。
