# @leve-ui/utils

## 0.5.0

### Minor Changes

- [#286](https://github.com/leve-ui/leve-ui/pull/286) [`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `@leve-ui/calendar` and `@leve-ui/date-picker` components supporting single and range ISO date selection, WAI-ARIA APG keyboard navigation, locale-aware formatting/parsing, top-layer modal calendar dialog with focus trap, and Field/form integration. Add the zero-dependency calendar bridge context and `trapFocus` option for `openPopoverElement` in `@leve-ui/utils`.

- [#322](https://github.com/leve-ui/leve-ui/pull/322) [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix overlay cleanup leaks, Tooltip keyboard-focus handling, timer/rAF leaks, RTL submenu placement, and `HoverCard` HTML nesting:
  
  - `@leve-ui/utils`: Wrap `dialog.close()` / `dialog.hidePopover()` in `try/catch` with `focusScope.destroy()` and `unlockScroll?.()` in `finally` in `openDialogElement`; track `pointerup` / `pointercancel` on `document` in `openPopoverElement`, clear pending 0ms timers, and strip stale inline positioning styles, CSS variables, and `data-side` / `data-align` after `hidePopover()`; export shared `getDirection` and `isRtl` DOM helpers.
  - `@leve-ui/hover-card`, `@leve-ui/core`: Breaking (pre-1.0) change changing `HoverCard.Root` and `HoverCard.Content` host elements from `<span>` (`PropsOf<'span'>`) to `<div>` (`PropsOf<'div'>`) for valid HTML nesting of block content, and clear pending delay timers on unmount while skipping redundant timers.
  - `@leve-ui/dialog`, `@leve-ui/drawer`, `@leve-ui/popover`, `@leve-ui/menu`, `@leve-ui/tooltip`: Preserve consumer `aria-label`, `aria-labelledby`, `aria-describedby`, and `tabIndex` overrides, add `tabIndex={props.tabIndex ?? -1}` fallback on `Dialog.Content` and `Drawer.Content`.
  - `@leve-ui/tooltip`, `@leve-ui/menu`, `@leve-ui/toast`: Keep `Tooltip` open on pointer leave only for keyboard/programmatic focus (closing properly after pointer clicks and clearing pending timers on unmount), support RTL submenu default placement (`left`) and open/close arrow keys with horizontal scroll prevention in `Menu.SubTrigger` / `Menu.SubContent`, ignore non-primary touches and clear long-press timers on unmount in `MenuContextTrigger`, and cancel pending `requestAnimationFrame` / exit-removal callbacks on unmount in `ToastRoot`.

### Patch Changes

- [#321](https://github.com/leve-ui/leve-ui/pull/321) [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix SSR drag listener leaks and cross-instance drag interference in `Slider` and `ColorPicker`, extract WeakMap-scoped `startPointerDrag`/`stopPointerDrag` with cached geometry and `requestAnimationFrame` coalescing into `@leve-ui/utils`, and consolidate shared numeric precision helpers (`getDecimalPlaces`, `roundToPrecision`, `snapToStep`) across `@leve-ui/slider`, `@leve-ui/color-picker`, and `@leve-ui/number-input`.

- [#332](https://github.com/leve-ui/leve-ui/pull/332) [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix CSS/selector injection, ReDoS, delimiter regex crashes, and unbounded date-range checks across components and utils:
  
  - **CSS injection (`@leve-ui/color-picker`, `@leve-ui/utils`)**: Omit `--leve-color-picker-swatch-color` when `parseColor()` returns `null` in `ColorPicker.Swatch` / `SwatchTrigger`, and reject values containing `;`, `\r`, or `\n` in `withCssVars`.
  - **Unbounded date-range DoS (`@leve-ui/calendar`, `@leve-ui/date-picker`)**: Skip range unavailable checks when `isDateUnavailable$` is omitted, replace full array materialization and `Promise.all` with sequential early-exit iteration (`hasUnavailableDateInRange`), and enforce a maximum span guard (`MAX_DATE_RANGE_DAYS`).
  - **Quadratic ReDoS (`@leve-ui/color-picker`)**: Simplify the color function regex in `parseColor` and cap input length at 256 characters.
  - **Delimiter regex crash/injection (`@leve-ui/tags-input`)**: Switch paste delimiter splitting to alternation so characters like `-` and `^` cannot form unintended character ranges or throw `SyntaxError`.
  - **Selector escaping (`@leve-ui/utils`, `@leve-ui/toolbar`, `@leve-ui/calendar`, `@leve-ui/tour`)**: Export `escapeCssAttrValue` from `@leve-ui/utils`, use it in `getElementByIdInContainer`, toolbar item lookup (scoped to the toolbar root / `q:container`), and `Calendar.Grid` (with `ISO_DATE_RE` validation), and document that string `Tour` step `target` selectors must be developer-controlled.

- [#325](https://github.com/leve-ui/leve-ui/pull/325) [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Optimize hot-path reactivity, DOM scans, and `Intl.NumberFormat` caching across components:
  
  - `@leve-ui/calendar`: Hoist parsed `min`/`max`, range bounds, committed range, and the `unavailableDates` `Set` to `Calendar.Root`; consolidate `Calendar.Cell` state into a single `useStore` + `useTask$`; guard range pointer hover updates in `Calendar.CellTrigger`.
  - `@leve-ui/tree-view`, `@leve-ui/radio-group`, `@leve-ui/tabs`, `@leve-ui/toggle-group`, `@leve-ui/toolbar`, `@leve-ui/toggle`, `@leve-ui/utils`: Coalesce DOM-order item sorting into a single microtask per root, compute roving `tabStopValue` / `tabStopId` once per root with incremental registration updates, compute `TreeView` visible items lazily per key branch, replace build-time `isServer` checks in `TreeView.Item` with runtime `getPlatform().isServer`, and skip redundant focus tab-stop scans.
  - `@leve-ui/combobox`, `@leve-ui/select`: Replace O(N) list scans for highlight updates and selected text resolution with O(1) ID lookups inside the list container.
  - `@leve-ui/number-input`: Cache `Intl.NumberFormat` instances and resolved locale number parts in bounded LRU maps (64 entries) with deterministic option keys.

- [#330](https://github.com/leve-ui/leve-ui/pull/330) [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:
  
  - `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
  - Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
  - Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
  - Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).

## 0.4.0

### Minor Changes

- [#289](https://github.com/leve-ui/leve-ui/pull/289) [`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers ([#287](https://github.com/leve-ui/leve-ui/issues/287)).
  
  - `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
  - `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
  - `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.

## 0.3.1

### Patch Changes

- [#279](https://github.com/leve-ui/leve-ui/pull/279) [`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add a README to the npm package and a one-line summary to the package description.

## 0.3.0

### Minor Changes

- [#227](https://github.com/leve-ui/leve-ui/pull/227) [`6cf65fb`](https://github.com/leve-ui/leve-ui/commit/6cf65fb984cd20265913153b0de385ec33564ada) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Propagate `readOnly` through `Field.Root`, `FieldContext`, and `useFieldControl`, outputting native `readOnly` and `data-readonly` on Field parts.

- [#229](https://github.com/leve-ui/leve-ui/pull/229) [`c73ac1c`](https://github.com/leve-ui/leve-ui/commit/c73ac1c163db3448c5ea2e862a640d44a2f5673b) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `useFormReset` and a `reset$` helper from `useControllableState` in `@leve-ui/utils`, and reset uncontrolled `Switch`, `Checkbox`, and `RadioGroup` controls when their owning `<form>` resets.

### Patch Changes

- [#244](https://github.com/leve-ui/leve-ui/pull/244) [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Point package `homepage` to the leve-ui documentation site.

## 0.2.0

### Minor Changes

- [#165](https://github.com/leve-ui/leve-ui/pull/165) [`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Combobox, a text input with a listbox of suggestions (APG Combobox with list autocomplete). Focus stays in the input and the highlighted option is set with `aria-activedescendant`; you filter the items with `bind:inputValue`. `@leve-ui/utils` adds collection helpers (`getCollectionItems`, `getAdjacentItem`, `isItemDisabled`, `getItemTextValue`) and `itemId`.

- [#150](https://github.com/leve-ui/leve-ui/pull/150) [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Drawer, a non-modal dialog by default with a `modal` option. `@leve-ui/utils` adds `openDialogElement`, shared by Dialog and Drawer.

- [#143](https://github.com/leve-ui/leve-ui/pull/143) [`9bfd4ba`](https://github.com/leve-ui/leve-ui/commit/9bfd4ba224da9f270de85fca848859e316f8eb35) Thanks [@itkyk0926](https://github.com/itkyk0926)! - A disabled `Fieldset.Root` now disables the leve-ui form controls inside it (Checkbox, Switch, Radio Group, Toggle, Toggle Group and Field), like a native `<fieldset disabled>`, including nested fieldsets and the Legend exception.

- [#159](https://github.com/leve-ui/leve-ui/pull/159) [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add submenus (`Menu.Sub`, `Menu.SubTrigger`, `Menu.SubContent`). Tab now closes the whole menu. `openPopoverElement` accepts `initialFocus: false` and an `onOutsidePointerDown` callback.

- [#157](https://github.com/leve-ui/leve-ui/pull/157) [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Menu (items, groups, separators). `@leve-ui/utils` adds menu helpers (`getMenuItems`, `moveMenuFocus`, `getEdgeMenuItem`) and an `initialFocus` option for `openPopoverElement`.

- [#152](https://github.com/leve-ui/leve-ui/pull/152) [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Popover, a non-modal dialog attached to a button and positioned with Floating UI. `@leve-ui/utils` adds `openPopoverElement`, and floating elements now get `right: auto; bottom: auto; margin: 0` so that the browser styles of `[popover]` do not center them.

- [#190](https://github.com/leve-ui/leve-ui/pull/190) [`59c54a5`](https://github.com/leve-ui/leve-ui/commit/59c54a5ad994891ad0b697dd9be8ba9f565fca8d) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `as` prop to `Toolbar.Button` and `Toolbar.Link` to render another element or component (such as Qwik City's `<Link>`), and make `ref` optional in `useToolbarItem`.

- [#149](https://github.com/leve-ui/leve-ui/pull/149) [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Toolbar. Toggle and Toggle Group items inside a Toolbar join its roving tabindex automatically.

### Patch Changes

- [#171](https://github.com/leve-ui/leve-ui/pull/171) [`5bf8520`](https://github.com/leve-ui/leve-ui/commit/5bf852092038a5918039fc6b3b29ba918a4941d4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Trap Option+Tab in modal dialogs and drawers too: it is how Safari users with the default macOS settings move through every item of a page. Ctrl+Tab and Cmd+Tab are still left to the browser and the OS.

- [#163](https://github.com/leve-ui/leve-ui/pull/163) [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `Menu.ContextTrigger` for context menus: right click, Shift+F10, the ContextMenu key or a long press opens the menu at the pointer. `@leve-ui/utils` accepts a virtual anchor in `openPopoverElement`.

- [#169](https://github.com/leve-ui/leve-ui/pull/169) [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Find the trigger and the other parts within the same Qwik container, so popups open next to the right trigger on pages with several containers, where Qwik's `useId()` repeats ids. `@leve-ui/utils` adds `getElementByIdInContainer`, also used by the Dialog and the Drawer.

## 0.1.0

### Minor Changes

- [#79](https://github.com/leve-ui/leve-ui/pull/79) [`12a7cf3`](https://github.com/leve-ui/leve-ui/commit/12a7cf304227d64f1aff0d8f03180a228476f859) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add live region announcer helpers (`announce`, `clearAnnouncer`, `destroyAnnouncer`) for accessible screen reader announcements.

- [#61](https://github.com/leve-ui/leve-ui/pull/61) [`1054c9f`](https://github.com/leve-ui/leve-ui/commit/1054c9faaa5ae1e23d79b56903e6589ea57a79de) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `useControllableState` for components that support both `bind:<state>` and `default<State>`.

- [#80](https://github.com/leve-ui/leve-ui/pull/80) [`58ce06b`](https://github.com/leve-ui/leve-ui/commit/58ce06be270aa65bd5981f7586100774f184e753) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `createDismissableLayer` helper and stack management for closing overlays on Escape, pointer down outside, or focus outside.

- [#63](https://github.com/leve-ui/leve-ui/pull/63) [`8e98698`](https://github.com/leve-ui/leve-ui/commit/8e98698a77b91c1e0cc9e41ac5660cc8af558b6b) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `useFieldProvider`, `useFieldControl` and `useFieldContext` to wire a field's label, description and error message to its control (`id`, `aria-describedby`, `aria-invalid`, `disabled`, `required`).

- [#89](https://github.com/leve-ui/leve-ui/pull/89) [`fc1d77a`](https://github.com/leve-ui/leve-ui/commit/fc1d77aa17b4a4d5bae3c9f2e4fc928c0f518aff) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `startFloating`, `computeFloating`, and `applyFloating` utilities wrapping `@floating-ui/dom` for floating element positioning.

- [#87](https://github.com/leve-ui/leve-ui/pull/87) [`7da83fb`](https://github.com/leve-ui/leve-ui/commit/7da83fb7768f80d378811d458809ea06c36cfe75) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `createFocusScope` and `getTabbableElements` helpers for focus trapping and focus restoration.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `clamp`, `valueToPercent` and `withCssVars` helpers.

- [#62](https://github.com/leve-ui/leve-ui/pull/62) [`1447654`](https://github.com/leve-ui/leve-ui/commit/1447654550ad381184afdb622918e70fa8462f0a) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `moveRovingFocus` and `getRovingIndex` for roving `tabIndex` and arrow-key navigation (orientation, RTL, looping, Home / End, skipping disabled items).

- [#86](https://github.com/leve-ui/leve-ui/pull/86) [`cd1326c`](https://github.com/leve-ui/leve-ui/commit/cd1326c5ae38d66523fdb36c16ca457703e5ce21) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add reference-counted `lockScroll` and `getScrollLockCount` utilities with layout shift compensation for modal overlays.

- [#78](https://github.com/leve-ui/leve-ui/pull/78) [`6aba37a`](https://github.com/leve-ui/leve-ui/commit/6aba37a8d40eab866a333b97ed2c5a7e9ce38b81) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add typeahead navigation utilities (`getTypeaheadIndex`, `isTypeaheadKey`, `moveTypeaheadFocus`, and `resetTypeahead`) for moving focus to items by typing.
