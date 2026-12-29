# @leve-ui/tags-input

## 0.1.3

### Patch Changes

- [#323](https://github.com/leve-ui/leve-ui/pull/323) [`1e17b5b`](https://github.com/leve-ui/leve-ui/commit/1e17b5b306bfae4de8940bf21b195c17896e4d7e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix WAI-ARIA group attributes, Combobox/Select bugs, Calendar async race, RadioGroup unmount leak, and Tabs ID collisions:
  
  - `@leve-ui/checkbox`, `@leve-ui/date-input`, `@leve-ui/tags-input`: Remove invalid `aria-readonly` and `aria-invalid` attributes from `role="group"` containers while keeping `data-readonly` / `data-invalid` hooks and valid ARIA attributes on descendant interactive controls.
  - `@leve-ui/tags-input`: Derive reactive state, ARIA, and data attributes via `useComputed$` on polymorphic `TagsInput.Control` and `TagsInput.Input` so dynamic `Field` state updates propagate to rendered elements.
  - `@leve-ui/combobox`: Wire `<form>` reset support via `useFormReset` on `Combobox.HiddenInput` and `reset$` on `Combobox.Root`, preserve consumer `aria-labelledby` on `Combobox.Group`, inherit `disabled` from `Combobox.Root` on `Combobox.Item`, and gate item highlight state on `!isDisabled`.
  - `@leve-ui/select`: Inherit `disabled` from `Select.Root` on `Select.Item` and gate item highlight state on `!isDisabled`.
  - `@leve-ui/calendar`: Cancel stale async `isDateUnavailable$` tasks on cleanup so older month fetches cannot overwrite current month unavailable dates.
  - `@leve-ui/radio-group`: Clean up unmounted `RadioGroup.Item` entries from `context.items` so dynamically removing a checked or first item updates roving `tabIndex` cleanly.
  - `@leve-ui/tabs`: Replace non-injective `safeId()` with `itemId()` from `@leve-ui/utils` so values like `"a b"` / `"a-b"` and non-ASCII tab values never collide.

- [#332](https://github.com/leve-ui/leve-ui/pull/332) [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix CSS/selector injection, ReDoS, delimiter regex crashes, and unbounded date-range checks across components and utils:
  
  - **CSS injection (`@leve-ui/color-picker`, `@leve-ui/utils`)**: Omit `--leve-color-picker-swatch-color` when `parseColor()` returns `null` in `ColorPicker.Swatch` / `SwatchTrigger`, and reject values containing `;`, `\r`, or `\n` in `withCssVars`.
  - **Unbounded date-range DoS (`@leve-ui/calendar`, `@leve-ui/date-picker`)**: Skip range unavailable checks when `isDateUnavailable$` is omitted, replace full array materialization and `Promise.all` with sequential early-exit iteration (`hasUnavailableDateInRange`), and enforce a maximum span guard (`MAX_DATE_RANGE_DAYS`).
  - **Quadratic ReDoS (`@leve-ui/color-picker`)**: Simplify the color function regex in `parseColor` and cap input length at 256 characters.
  - **Delimiter regex crash/injection (`@leve-ui/tags-input`)**: Switch paste delimiter splitting to alternation so characters like `-` and `^` cannot form unintended character ranges or throw `SyntaxError`.
  - **Selector escaping (`@leve-ui/utils`, `@leve-ui/toolbar`, `@leve-ui/calendar`, `@leve-ui/tour`)**: Export `escapeCssAttrValue` from `@leve-ui/utils`, use it in `getElementByIdInContainer`, toolbar item lookup (scoped to the toolbar root / `q:container`), and `Calendar.Grid` (with `ISO_DATE_RE` validation), and document that string `Tour` step `target` selectors must be developer-controlled.

- [#330](https://github.com/leve-ui/leve-ui/pull/330) [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:
  
  - `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
  - Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
  - Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
  - Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0

## 0.1.2

### Patch Changes

- [#289](https://github.com/leve-ui/leve-ui/pull/289) [`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers ([#287](https://github.com/leve-ui/leve-ui/issues/287)).
  
  - `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
  - `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
  - `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.
- Updated dependencies [[`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94)]:
  - @leve-ui/utils@0.4.0

## 0.1.1

### Patch Changes

- [#279](https://github.com/leve-ui/leve-ui/pull/279) [`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add a README to the npm package and a one-line summary to the package description.
- Updated dependencies [[`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415)]:
  - @leve-ui/utils@0.3.1

## 0.1.0

### Minor Changes

- [#249](https://github.com/leve-ui/leve-ui/pull/249) [`cb304ac`](https://github.com/leve-ui/leve-ui/commit/cb304ac34e8690db8a80cd219f31665cb925b411) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Run `Combobox.Input`'s internal `keydown` handler before composed `onKeyDown$` handlers and mark handled `Enter`/`Escape` events; support composing `TagsInput.Control` and `TagsInput.Input` with `Combobox` via `as`, add controlled `bind:inputValue` and `allowCustomValue` props, and capture pasted text synchronously on first paste.

- [#239](https://github.com/leve-ui/leve-ui/pull/239) [`cd52a23`](https://github.com/leve-ui/leve-ui/commit/cd52a23b610f9d7b2e3ffee4f916839a606fb333) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `TagsInput` component (`@leve-ui/tags-input`) for entering, editing, and managing lists of tags with keyboard navigation, inline editing, paste splitting, and form/field integration.

### Patch Changes

- [#244](https://github.com/leve-ui/leve-ui/pull/244) [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Point package `homepage` to the leve-ui documentation site.
- Updated dependencies [[`6cf65fb`](https://github.com/leve-ui/leve-ui/commit/6cf65fb984cd20265913153b0de385ec33564ada), [`c73ac1c`](https://github.com/leve-ui/leve-ui/commit/c73ac1c163db3448c5ea2e862a640d44a2f5673b), [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085)]:
  - @leve-ui/utils@0.3.0
