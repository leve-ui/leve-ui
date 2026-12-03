# 0041. Generate package READMEs and list components only on the docs site

- Status: Proposed
- Date: 2026-12-03
- Related: [0021](0021-write-contributor-facing-documents-in-english.md), [0032](0032-author-docs-in-mdx-and-generate-api-reference-from-prop-types.md)

## Context

The root `README.md` had a "Packages" table with one row per component (about 40 rows). [ADR 0021](0021-write-contributor-facing-documents-in-english.md) required every new component to add a row, and the scaffold inserted a placeholder. The same list, with descriptions, live examples, and API references, already exists on the docs site (`https://leve-ui.dev/components/`), so the table duplicated it and made the README long.

At the same time, none of the published packages had a README, so every package page on npm was empty.

## Considered Options

1. **Keep the table in the root README and add no package READMEs** — No new work, but the duplication stays and npm pages stay empty.
2. **Hand-write a README for every package** — Can include examples, but 40+ files would drift from the docs site and from each other.
3. **Remove the table, link to the docs site, and generate minimal package READMEs from `package.json`** — One source per fact: the component list and usage live on the docs site, and the one-line summary lives in `package.json`.

## Decision

- We will not list components in the root `README.md`. It links to `https://leve-ui.dev/components/` instead.
- We will generate `packages/components/<name>/README.md` from the package's `package.json` (`name`, `description`, `homepage`) with `pnpm readme:generate` (`.github/scripts/package-readmes.mjs`). The README contains the summary, installation, a link to the component's docs page, and the license. It is not edited by hand.
- CI runs `pnpm readme:check` and fails when a generated README is out of date.
- `packages/core/README.md` and `packages/utils/README.md` are hand-written, because they describe the whole library and an internal package respectively.
- A component's one-line summary is written in its `package.json` `description` (also shown in npm search). The scaffold leaves a `TODO` there and generates the README.

## Rationale

The docs site is already the place where components are documented, translated, and kept in sync with the source ([ADR 0032](0032-author-docs-in-mdx-and-generate-api-reference-from-prop-types.md)). Repeating the list in the README added a manual step to every new component without giving readers anything the docs don't. Generating package READMEs fills the empty npm pages at no maintenance cost, and keeping them minimal avoids a second copy of usage docs that could drift.

## Consequences

- This replaces the consequence in [ADR 0021](0021-write-contributor-facing-documents-in-english.md) that new components must add a row to the README's package table. The rest of ADR 0021 is unchanged.
- Changing a package's `description` or `homepage` requires `pnpm readme:generate`; CI catches it otherwise.
- Package READMEs reach npm only when the package is published, so adding or changing them needs a changeset.
- The root README no longer shows the component list on GitHub; readers follow the link to the docs site.
