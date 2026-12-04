# @leve-ui/popover

## 0.1.2

### Patch Changes

- [#279](https://github.com/leve-ui/leve-ui/pull/279) [`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add a README to the npm package and a one-line summary to the package description.
- Updated dependencies [[`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415)]:
  - @leve-ui/utils@0.3.1

## 0.1.1

### Patch Changes

- [#244](https://github.com/leve-ui/leve-ui/pull/244) [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Point package `homepage` to the leve-ui documentation site.
- Updated dependencies [[`6cf65fb`](https://github.com/leve-ui/leve-ui/commit/6cf65fb984cd20265913153b0de385ec33564ada), [`c73ac1c`](https://github.com/leve-ui/leve-ui/commit/c73ac1c163db3448c5ea2e862a640d44a2f5673b), [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085)]:
  - @leve-ui/utils@0.3.0

## 0.1.0

### Minor Changes

- [#187](https://github.com/leve-ui/leve-ui/pull/187) [`3ac3aa3`](https://github.com/leve-ui/leve-ui/commit/3ac3aa3386484c7c2a4df66150b776c51ef9d255) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `as` prop to `Popover.Trigger`, `Popover.Close`, and `Popover.Anchor` to render another element or component while keeping the parts' attributes, ids, and handlers.

- [#152](https://github.com/leve-ui/leve-ui/pull/152) [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Popover, a non-modal dialog attached to a button and positioned with Floating UI. `@leve-ui/utils` adds `openPopoverElement`, and floating elements now get `right: auto; bottom: auto; margin: 0` so that the browser styles of `[popover]` do not center them.

### Patch Changes

- [#169](https://github.com/leve-ui/leve-ui/pull/169) [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Find the trigger and the other parts within the same Qwik container, so popups open next to the right trigger on pages with several containers, where Qwik's `useId()` repeats ids. `@leve-ui/utils` adds `getElementByIdInContainer`, also used by the Dialog and the Drawer.

- [#157](https://github.com/leve-ui/leve-ui/pull/157) [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Move focus into the popover after it is positioned, so that opening it does not scroll the page.
- Updated dependencies [[`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931), [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0), [`9bfd4ba`](https://github.com/leve-ui/leve-ui/commit/9bfd4ba224da9f270de85fca848859e316f8eb35), [`5bf8520`](https://github.com/leve-ui/leve-ui/commit/5bf852092038a5918039fc6b3b29ba918a4941d4), [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe), [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c), [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5), [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0), [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1), [`59c54a5`](https://github.com/leve-ui/leve-ui/commit/59c54a5ad994891ad0b697dd9be8ba9f565fca8d), [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54)]:
  - @leve-ui/utils@0.2.0
