---
"@leve-ui/utils": minor
"@leve-ui/core": patch
"@leve-ui/accordion": patch
"@leve-ui/alert": patch
"@leve-ui/avatar": patch
"@leve-ui/breadcrumb": patch
"@leve-ui/checkbox": patch
"@leve-ui/clipboard": patch
"@leve-ui/collapsible": patch
"@leve-ui/combobox": patch
"@leve-ui/dialog": patch
"@leve-ui/drawer": patch
"@leve-ui/editable": patch
"@leve-ui/field": patch
"@leve-ui/fieldset": patch
"@leve-ui/file-upload": patch
"@leve-ui/hover-card": patch
"@leve-ui/label": patch
"@leve-ui/listbox": patch
"@leve-ui/menu": patch
"@leve-ui/meter": patch
"@leve-ui/number-input": patch
"@leve-ui/pagination": patch
"@leve-ui/password-input": patch
"@leve-ui/pin-input": patch
"@leve-ui/popover": patch
"@leve-ui/progress": patch
"@leve-ui/radio-group": patch
"@leve-ui/rating-group": patch
"@leve-ui/select": patch
"@leve-ui/separator": patch
"@leve-ui/slider": patch
"@leve-ui/steps": patch
"@leve-ui/switch": patch
"@leve-ui/tabs": patch
"@leve-ui/tags-input": patch
"@leve-ui/toast": patch
"@leve-ui/toggle": patch
"@leve-ui/toggle-group": patch
"@leve-ui/toolbar": patch
"@leve-ui/tooltip": patch
"@leve-ui/tree-view": patch
---

Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers (#287).

- `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
- `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
- `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.
