# @leve-ui/combobox

## 0.2.3

### Patch Changes

- [#327](https://github.com/leve-ui/leve-ui/pull/327) [`cf26220`](https://github.com/leve-ui/leve-ui/commit/cf26220850415b1aeda98143a6a21a2f5df48da8) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Read `Field` / `Fieldset` and `Combobox.Root` `disabled`, `required`, and `invalid` states reactively in `Combobox.Input` via `useFieldControl(props)` and `useComputed$`.

- [#323](https://github.com/leve-ui/leve-ui/pull/323) [`1e17b5b`](https://github.com/leve-ui/leve-ui/commit/1e17b5b306bfae4de8940bf21b195c17896e4d7e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix WAI-ARIA group attributes, Combobox/Select bugs, Calendar async race, RadioGroup unmount leak, and Tabs ID collisions:
  
  - `@leve-ui/checkbox`, `@leve-ui/date-input`, `@leve-ui/tags-input`: Remove invalid `aria-readonly` and `aria-invalid` attributes from `role="group"` containers while keeping `data-readonly` / `data-invalid` hooks and valid ARIA attributes on descendant interactive controls.
  - `@leve-ui/tags-input`: Derive reactive state, ARIA, and data attributes via `useComputed$` on polymorphic `TagsInput.Control` and `TagsInput.Input` so dynamic `Field` state updates propagate to rendered elements.
  - `@leve-ui/combobox`: Wire `<form>` reset support via `useFormReset` on `Combobox.HiddenInput` and `reset$` on `Combobox.Root`, preserve consumer `aria-labelledby` on `Combobox.Group`, inherit `disabled` from `Combobox.Root` on `Combobox.Item`, and gate item highlight state on `!isDisabled`.
  - `@leve-ui/select`: Inherit `disabled` from `Select.Root` on `Select.Item` and gate item highlight state on `!isDisabled`.
  - `@leve-ui/calendar`: Cancel stale async `isDateUnavailable$` tasks on cleanup so older month fetches cannot overwrite current month unavailable dates.
  - `@leve-ui/radio-group`: Clean up unmounted `RadioGroup.Item` entries from `context.items` so dynamically removing a checked or first item updates roving `tabIndex` cleanly.
  - `@leve-ui/tabs`: Replace non-injective `safeId()` with `itemId()` from `@leve-ui/utils` so values like `"a b"` / `"a-b"` and non-ASCII tab values never collide.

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
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0

## 0.2.2

### Patch Changes

- [#289](https://github.com/leve-ui/leve-ui/pull/289) [`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers ([#287](https://github.com/leve-ui/leve-ui/issues/287)).
  
  - `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
  - `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
  - `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.
- Updated dependencies [[`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94)]:
  - @leve-ui/utils@0.4.0

## 0.2.1

### Patch Changes

- [#279](https://github.com/leve-ui/leve-ui/pull/279) [`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add a README to the npm package and a one-line summary to the package description.
- Updated dependencies [[`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415)]:
  - @leve-ui/utils@0.3.1

## 0.2.0

### Minor Changes

- [#246](https://github.com/leve-ui/leve-ui/pull/246) [`afc3c22`](https://github.com/leve-ui/leve-ui/commit/afc3c226aa44c9a42b1aa78051ede227635411d1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `selectionBehavior` (`'replace' | 'clear' | 'preserve'`) to `Combobox.Root`, allow overriding `Combobox.Input` `id` while keeping Trigger/ClearTrigger/Content element lookup working, and run consumer `onKeyDown$` handlers before closing on Enter

### Patch Changes

- [#249](https://github.com/leve-ui/leve-ui/pull/249) [`cb304ac`](https://github.com/leve-ui/leve-ui/commit/cb304ac34e8690db8a80cd219f31665cb925b411) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Run `Combobox.Input`'s internal `keydown` handler before composed `onKeyDown$` handlers and mark handled `Enter`/`Escape` events; support composing `TagsInput.Control` and `TagsInput.Input` with `Combobox` via `as`, add controlled `bind:inputValue` and `allowCustomValue` props, and capture pasted text synchronously on first paste.

- [#244](https://github.com/leve-ui/leve-ui/pull/244) [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Point package `homepage` to the leve-ui documentation site.
- Updated dependencies [[`6cf65fb`](https://github.com/leve-ui/leve-ui/commit/6cf65fb984cd20265913153b0de385ec33564ada), [`c73ac1c`](https://github.com/leve-ui/leve-ui/commit/c73ac1c163db3448c5ea2e862a640d44a2f5673b), [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085)]:
  - @leve-ui/utils@0.3.0

## 0.1.0

### Minor Changes

- [#168](https://github.com/leve-ui/leve-ui/pull/168) [`58bbd91`](https://github.com/leve-ui/leve-ui/commit/58bbd914cbb0b13093f63c60fa9a52af6c3deff3) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `Combobox.ClearTrigger`, the `openOnClick` prop, and a `reason` (`'input'`, `'select'`, `'clear'` or `'blur'`) passed to `onInputValueChange$`, so you can filter only while the user types and show all items when the listbox opens again after a selection.

- [#165](https://github.com/leve-ui/leve-ui/pull/165) [`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Combobox, a text input with a listbox of suggestions (APG Combobox with list autocomplete). Focus stays in the input and the highlighted option is set with `aria-activedescendant`; you filter the items with `bind:inputValue`. `@leve-ui/utils` adds collection helpers (`getCollectionItems`, `getAdjacentItem`, `isItemDisabled`, `getItemTextValue`) and `itemId`.

### Patch Changes

- [#169](https://github.com/leve-ui/leve-ui/pull/169) [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Find the trigger and the other parts within the same Qwik container, so popups open next to the right trigger on pages with several containers, where Qwik's `useId()` repeats ids. `@leve-ui/utils` adds `getElementByIdInContainer`, also used by the Dialog and the Drawer.
- Updated dependencies [[`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931), [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0), [`9bfd4ba`](https://github.com/leve-ui/leve-ui/commit/9bfd4ba224da9f270de85fca848859e316f8eb35), [`5bf8520`](https://github.com/leve-ui/leve-ui/commit/5bf852092038a5918039fc6b3b29ba918a4941d4), [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe), [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c), [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5), [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0), [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1), [`59c54a5`](https://github.com/leve-ui/leve-ui/commit/59c54a5ad994891ad0b697dd9be8ba9f565fca8d), [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54)]:
  - @leve-ui/utils@0.2.0
