# @leve-ui/menu

## 0.1.4

### Patch Changes

- [#326](https://github.com/leve-ui/leve-ui/pull/326) [`5e6487b`](https://github.com/leve-ui/leve-ui/commit/5e6487b782c3302d3ae92c9739986d40ae071dcb) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Track touch long-press state synchronously via `sync$` in `Menu.ContextTrigger` so rapid touch movement or release before lazy QRLs resume cannot spuriously open the menu or cancel a subsequent long press.

- [#322](https://github.com/leve-ui/leve-ui/pull/322) [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix overlay cleanup leaks, Tooltip keyboard-focus handling, timer/rAF leaks, RTL submenu placement, and `HoverCard` HTML nesting:
  
  - `@leve-ui/utils`: Wrap `dialog.close()` / `dialog.hidePopover()` in `try/catch` with `focusScope.destroy()` and `unlockScroll?.()` in `finally` in `openDialogElement`; track `pointerup` / `pointercancel` on `document` in `openPopoverElement`, clear pending 0ms timers, and strip stale inline positioning styles, CSS variables, and `data-side` / `data-align` after `hidePopover()`; export shared `getDirection` and `isRtl` DOM helpers.
  - `@leve-ui/hover-card`, `@leve-ui/core`: Breaking (pre-1.0) change changing `HoverCard.Root` and `HoverCard.Content` host elements from `<span>` (`PropsOf<'span'>`) to `<div>` (`PropsOf<'div'>`) for valid HTML nesting of block content, and clear pending delay timers on unmount while skipping redundant timers.
  - `@leve-ui/dialog`, `@leve-ui/drawer`, `@leve-ui/popover`, `@leve-ui/menu`, `@leve-ui/tooltip`: Preserve consumer `aria-label`, `aria-labelledby`, `aria-describedby`, and `tabIndex` overrides, add `tabIndex={props.tabIndex ?? -1}` fallback on `Dialog.Content` and `Drawer.Content`.
  - `@leve-ui/tooltip`, `@leve-ui/menu`, `@leve-ui/toast`: Keep `Tooltip` open on pointer leave only for keyboard/programmatic focus (closing properly after pointer clicks and clearing pending timers on unmount), support RTL submenu default placement (`left`) and open/close arrow keys with horizontal scroll prevention in `Menu.SubTrigger` / `Menu.SubContent`, ignore non-primary touches and clear long-press timers on unmount in `MenuContextTrigger`, and cancel pending `requestAnimationFrame` / exit-removal callbacks on unmount in `ToastRoot`.

- [#330](https://github.com/leve-ui/leve-ui/pull/330) [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:
  
  - `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
  - Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
  - Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
  - Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0

## 0.1.3

### Patch Changes

- [#289](https://github.com/leve-ui/leve-ui/pull/289) [`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers ([#287](https://github.com/leve-ui/leve-ui/issues/287)).
  
  - `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
  - `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
  - `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.
- Updated dependencies [[`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94)]:
  - @leve-ui/utils@0.4.0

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

- [#186](https://github.com/leve-ui/leve-ui/pull/186) [`d76b5cd`](https://github.com/leve-ui/leve-ui/commit/d76b5cdfc61a048ac23f0bcc1248322fe43ff180) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `as` prop to `Menu.Item` and `Menu.Trigger` to render another element or component (such as `<a>` or Qwik City's `<Link>`) while keeping the parts' attributes and keyboard interactions.

- [#158](https://github.com/leve-ui/leve-ui/pull/158) [`3b53a7e`](https://github.com/leve-ui/leve-ui/commit/3b53a7edb6942c0ea158ee0f5bd9881893a01ec6) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `Menu.CheckboxItem`, `Menu.RadioGroup`, `Menu.RadioItem` and `Menu.ItemIndicator`.

- [#163](https://github.com/leve-ui/leve-ui/pull/163) [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `Menu.ContextTrigger` for context menus: right click, Shift+F10, the ContextMenu key or a long press opens the menu at the pointer. `@leve-ui/utils` accepts a virtual anchor in `openPopoverElement`.

- [#159](https://github.com/leve-ui/leve-ui/pull/159) [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add submenus (`Menu.Sub`, `Menu.SubTrigger`, `Menu.SubContent`). Tab now closes the whole menu. `openPopoverElement` accepts `initialFocus: false` and an `onOutsidePointerDown` callback.

- [#157](https://github.com/leve-ui/leve-ui/pull/157) [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Menu (items, groups, separators). `@leve-ui/utils` adds menu helpers (`getMenuItems`, `moveMenuFocus`, `getEdgeMenuItem`) and an `initialFocus` option for `openPopoverElement`.

### Patch Changes

- [#169](https://github.com/leve-ui/leve-ui/pull/169) [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Find the trigger and the other parts within the same Qwik container, so popups open next to the right trigger on pages with several containers, where Qwik's `useId()` repeats ids. `@leve-ui/utils` adds `getElementByIdInContainer`, also used by the Dialog and the Drawer.
- Updated dependencies [[`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931), [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0), [`9bfd4ba`](https://github.com/leve-ui/leve-ui/commit/9bfd4ba224da9f270de85fca848859e316f8eb35), [`5bf8520`](https://github.com/leve-ui/leve-ui/commit/5bf852092038a5918039fc6b3b29ba918a4941d4), [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe), [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c), [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5), [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0), [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1), [`59c54a5`](https://github.com/leve-ui/leve-ui/commit/59c54a5ad994891ad0b697dd9be8ba9f565fca8d), [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54)]:
  - @leve-ui/utils@0.2.0
