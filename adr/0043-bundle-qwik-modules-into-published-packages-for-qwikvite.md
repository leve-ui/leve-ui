# 0043. Bundle Qwik modules into published packages for qwikVite

- Status: Accepted
- Date: 2026-12-07
- Related: [0005](0005-source-condition-for-development.md), [0020](0020-bootstrap-new-packages-and-keep-individual-packages.md), [0025](0025-rename-the-all-in-one-package-to-leve-ui-core.md)

## Context

`qwikVite()` (Qwik v1) discovers third-party Qwik libraries through `findQwikRoots()`, which only scans the consumer's direct `dependencies` and `devDependencies` for a `"qwik"` field and adds those package names to `ssr.noExternal`, `optimizeDeps.exclude`, and `resolve.dedupe`. It does not traverse transitive dependencies.

Previously, leve-ui published:

- `@leve-ui/core` as a re-export barrel (`export * from '@leve-ui/<name>'`) depending on all individual `@leve-ui/<name>` packages at runtime.
- All individual `@leve-ui/<name>` packages depending on `@leve-ui/utils` at runtime, where `@leve-ui/utils` contained both pure DOM helpers and Qwik macro hooks (`component$`, `$`, `useComputed$`, `useTask$`, `useVisibleTask$`).

Under pnpm's strict `node_modules` layout (and in Vite dev SSR, client `optimizeDeps` pre-bundling, or Node SSR builds without `ssr.noExternal: true`), installing only `@leve-ui/core` — or installing an individual `@leve-ui/<name>` package alone — leaves transitive Qwik dependencies externalized in Node SSR and eligible for client pre-bundling. Because library builds emit `.qwik.mjs` with untransformed `$()` calls (to be transformed by the consumer's `qwikVite()`), loading a transitive `.qwik.mjs` package outside `qwikVite()` executes untransformed `component$` / `$` calls and creates duplicate `@builder.io/qwik` runtime instances, causing components to render empty comment fragments (`<!--qv-->`) or drop host elements (#287).

## Considered Options

1. **Bundle Qwik modules per part into `@leve-ui/core` and split `@leve-ui/utils` into pure DOM root + inlined `./qwik` (Option 1a)** — Source code stays in `packages/components/<name>/src/` and `packages/core/src/index.ts` remains re-exports only, while build outputs package Qwik modules directly into the consumer's direct dependency without `node_modules/` paths. Pure DOM utilities stay shared in `@leve-ui/utils` with zero `@builder.io/qwik` runtime imports.
2. **Inline all of `@leve-ui/utils` into every package and drop `@leve-ui/utils` as a runtime dependency (Option 1b)** — Removes `@leve-ui/utils` from consumer installs entirely, but duplicates ~50 KB of DOM utilities (`dismissable-layer`, `focus-scope`, `floating`, etc.) across every individual package, loses Changesets automatic bumping of components when `utils` changes, and requires bundling `utils` types into all 40 packages.
3. **Ship a consumer Vite plugin helper and document `ssr.noExternal` / `optimizeDeps.exclude` setup** — Avoids build changes, but breaks zero-config installation; forgetting the plugin silently renders empty DOM without an error message.
4. **Wait for an upstream fix in `@builder.io/qwik` to traverse transitive Qwik packages** — Does not help consumers pinned to existing Qwik v1 releases and has no guaranteed timeline.
5. **Merge all components into a single package with subpath exports** — Contradicts [ADR 0020](0020-bootstrap-new-packages-and-keep-individual-packages.md) by making every component importable even when consumers only want a subset.

## Decision

We will adopt Option 1a so every published Qwik package (`@leve-ui/core` and every `@leve-ui/<name>`) has **zero** transitive runtime dependencies that import `@builder.io/qwik`:

- **`@leve-ui/utils`**: Split exports into:
  - Root `.` (`./lib/index.mjs`, `./lib/index.cjs`): pure DOM/JS utilities only, with zero runtime `@builder.io/qwik` imports or `$()` calls.
  - Subpath `./qwik` (`./src/qwik.ts`, built to `./lib/qwik.qwik.mjs` / `./lib/qwik.qwik.cjs` with `"qwik": "./lib/qwik.qwik.mjs"` in `package.json` for monorepo Vitest suites): Qwik-dependent hooks (`controllable-state`, `field`, `fieldset`, `form-reset`, `toolbar`).
  - Back module-level browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis[Symbol.for(...)]` keys (only read/written when `isBrowser` is true) so nested overlays and scroll locks stay shared even if multiple versions of `@leve-ui/utils` are present.
- **Individual `@leve-ui/<name>` packages**: Import Qwik hooks from `@leve-ui/utils/qwik`. In `defineLibraryConfig`, externalize exact `/^@leve-ui\/utils$/` only, resolve and bundle `@leve-ui/utils/qwik` directly into each package under `lib/utils/*.qwik.{mjs,cjs}` via `@leve-ui/source`, and keep `@leve-ui/utils` in `dependencies` so pure DOM helpers stay shared and type references resolve.
- **`@leve-ui/core`**:
  - Move individual `@leve-ui/<name>` packages from `dependencies` to `devDependencies` (keeping `@leve-ui/utils` in `dependencies`) so installing `@leve-ui/core` does not pull 40 unused component packages.
  - Keep `packages/core/src/index.ts` as source re-exports only, and bundle all component and `@leve-ui/utils/qwik` `.qwik.{mjs,cjs}` modules into `packages/core/lib/components/<name>/` and `packages/core/lib/utils/` using `preserveModules` with deterministic `entryFileNames` (no `node_modules/` segments). Preserving per-part `.qwik.mjs` modules keeps production tree-shaking intact.
  - Generate self-contained declarations in `packages/core/lib-types/` via `packages/core/scripts/build-types.mjs` by copying each component's `lib-types/` and re-exporting them from `lib-types/index.d.ts`.
- **CI Safeguards**: Enforce output purity and boundary invariants with `pnpm package:check-boundaries`, and require any changeset touching a component package to also include `@leve-ui/core` via `pnpm changeset:check` (since `devDependencies` do not trigger automatic Changesets bumps).

We will not bundle `@leve-ui/core` into a single `index.qwik.mjs` file, because Qwik `mode: 'lib'` does not emit `/*#__PURE__*/` annotations around `component$()`, which would defeat tree-shaking in consumer production builds.

## Rationale

- Zero-config compatibility in Vite dev SSR, Vite client pre-bundling, and Node production SSR for both `@leve-ui/core` and individual `@leve-ui/<name>` packages under pnpm, npm, and yarn.
- Preserves the single source of truth in `packages/components/<name>/src/` and `@leve-ui/source` HMR in docs and Storybook ([ADR 0005](0005-source-condition-for-development.md)), as well as individual package installs ([ADR 0020](0020-bootstrap-new-packages-and-keep-individual-packages.md)) and `@leve-ui/core` naming ([ADR 0025](0025-rename-the-all-in-one-package-to-leve-ui-core.md)).
- Keeping pure DOM utilities external in `@leve-ui/utils` avoids duplicating ~50 KB of DOM code per component and preserves automatic Changesets propagation from `@leve-ui/utils` to all components and `@leve-ui/core`.

## Consequences

- Contributors modifying a component package must include `@leve-ui/core` in their changeset (enforced in CI by `pnpm changeset:check`), because `@leve-ui/<name>` entries live in `@leve-ui/core`'s `devDependencies`.
- Component code using Qwik hooks from utils (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) must import them from `@leve-ui/utils/qwik`, not `@leve-ui/utils`.
- `packages/utils/src/index.ts` must never import `@builder.io/qwik` at runtime (enforced in CI by `pnpm package:check-boundaries`).
- `apps/docs` and `scaffold.mjs` must treat `devDependencies` (excluding tooling packages) rather than `dependencies` as the list of component packages in `@leve-ui/core`.

## Revisit When

- Adopting Qwik v2 or an upstream Qwik v1 Vite plugin update where `findQwikRoots()` (or equivalent) discovers transitive Qwik dependencies reliably under pnpm without consumer configuration.
