# @leve-ui/core

## 0.5.0

### Minor Changes

- [#286](https://github.com/leve-ui/leve-ui/pull/286) [`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `@leve-ui/calendar` and `@leve-ui/date-picker` components supporting single and range ISO date selection, WAI-ARIA APG keyboard navigation, locale-aware formatting/parsing, top-layer modal calendar dialog with focus trap, and Field/form integration. Add the zero-dependency calendar bridge context and `trapFocus` option for `openPopoverElement` in `@leve-ui/utils`.

- [#297](https://github.com/leve-ui/leve-ui/pull/297) [`009ebe1`](https://github.com/leve-ui/leve-ui/commit/009ebe167d3a827f984b9346c1746a2f0e1c204c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Color Picker component supporting hex, RGB, HSL, and HSB formats, alpha channel, 2D color area, channel sliders, swatches, EyeDropper, Field integration, and native form submission.

- [#285](https://github.com/leve-ui/leve-ui/pull/285) [`901ca70`](https://github.com/leve-ui/leve-ui/commit/901ca70aeb5901a60309b09198296b3f5256a2b8) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `DateInput` component (`@leve-ui/date-input`) with locale-ordered `year`, `month`, and `day` spinbutton segments, ISO 8601 string API (`"YYYY-MM-DD"`), `min`/`max` validation, `Field`/`Fieldset` integration, and `HiddenInput` native form support.

- [#322](https://github.com/leve-ui/leve-ui/pull/322) [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix overlay cleanup leaks, Tooltip keyboard-focus handling, timer/rAF leaks, RTL submenu placement, and `HoverCard` HTML nesting:
  
  - `@leve-ui/utils`: Wrap `dialog.close()` / `dialog.hidePopover()` in `try/catch` with `focusScope.destroy()` and `unlockScroll?.()` in `finally` in `openDialogElement`; track `pointerup` / `pointercancel` on `document` in `openPopoverElement`, clear pending 0ms timers, and strip stale inline positioning styles, CSS variables, and `data-side` / `data-align` after `hidePopover()`; export shared `getDirection` and `isRtl` DOM helpers.
  - `@leve-ui/hover-card`, `@leve-ui/core`: Breaking (pre-1.0) change changing `HoverCard.Root` and `HoverCard.Content` host elements from `<span>` (`PropsOf<'span'>`) to `<div>` (`PropsOf<'div'>`) for valid HTML nesting of block content, and clear pending delay timers on unmount while skipping redundant timers.
  - `@leve-ui/dialog`, `@leve-ui/drawer`, `@leve-ui/popover`, `@leve-ui/menu`, `@leve-ui/tooltip`: Preserve consumer `aria-label`, `aria-labelledby`, `aria-describedby`, and `tabIndex` overrides, add `tabIndex={props.tabIndex ?? -1}` fallback on `Dialog.Content` and `Drawer.Content`.
  - `@leve-ui/tooltip`, `@leve-ui/menu`, `@leve-ui/toast`: Keep `Tooltip` open on pointer leave only for keyboard/programmatic focus (closing properly after pointer clicks and clearing pending timers on unmount), support RTL submenu default placement (`left`) and open/close arrow keys with horizontal scroll prevention in `Menu.SubTrigger` / `Menu.SubContent`, ignore non-primary touches and clear long-press timers on unmount in `MenuContextTrigger`, and cancel pending `requestAnimationFrame` / exit-removal callbacks on unmount in `ToastRoot`.

- [#298](https://github.com/leve-ui/leve-ui/pull/298) [`1fe07cd`](https://github.com/leve-ui/leve-ui/commit/1fe07cd3467c903973efe70179559bea579f84e1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `ScrollArea` component with custom styleable vertical and horizontal scrollbars, pointer dragging, track click jumping, `ResizeObserver` sizing, visibility modes (`hover`, `scroll`, `auto`, `always`), `onReachEdge$` / `edgeThreshold` edge detection, and RTL support.

- [#296](https://github.com/leve-ui/leve-ui/pull/296) [`36460d9`](https://github.com/leve-ui/leve-ui/commit/36460d9232a54df85d188beedcd2b571775f1b2b) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `Tour` component (`@leve-ui/tour`) for guided product onboarding with top-layer `Backdrop` spotlight cutouts, `Spotlight` frames, Floating UI anchored and centered `Content` dialogs, `Arrow`, `Progress`, and `useTour()` hook.

### Patch Changes

- [#327](https://github.com/leve-ui/leve-ui/pull/327) [`cf26220`](https://github.com/leve-ui/leve-ui/commit/cf26220850415b1aeda98143a6a21a2f5df48da8) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Use runtime `getPlatform().isServer` instead of build-time `isServer` in `Avatar.Root` so `onStatusChange$` fires in browsers and Vitest `createDOM()` while remaining skipped during SSR, and track `props.src` on the reactive props proxy in `Avatar.Image` so dynamic `src` updates reset loading status.

- [#327](https://github.com/leve-ui/leve-ui/pull/327) [`cf26220`](https://github.com/leve-ui/leve-ui/commit/cf26220850415b1aeda98143a6a21a2f5df48da8) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Read `Field` / `Fieldset` and `Combobox.Root` `disabled`, `required`, and `invalid` states reactively in `Combobox.Input` via `useFieldControl(props)` and `useComputed$`.

- [#323](https://github.com/leve-ui/leve-ui/pull/323) [`1e17b5b`](https://github.com/leve-ui/leve-ui/commit/1e17b5b306bfae4de8940bf21b195c17896e4d7e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix WAI-ARIA group attributes, Combobox/Select bugs, Calendar async race, RadioGroup unmount leak, and Tabs ID collisions:
  
  - `@leve-ui/checkbox`, `@leve-ui/date-input`, `@leve-ui/tags-input`: Remove invalid `aria-readonly` and `aria-invalid` attributes from `role="group"` containers while keeping `data-readonly` / `data-invalid` hooks and valid ARIA attributes on descendant interactive controls.
  - `@leve-ui/tags-input`: Derive reactive state, ARIA, and data attributes via `useComputed$` on polymorphic `TagsInput.Control` and `TagsInput.Input` so dynamic `Field` state updates propagate to rendered elements.
  - `@leve-ui/combobox`: Wire `<form>` reset support via `useFormReset` on `Combobox.HiddenInput` and `reset$` on `Combobox.Root`, preserve consumer `aria-labelledby` on `Combobox.Group`, inherit `disabled` from `Combobox.Root` on `Combobox.Item`, and gate item highlight state on `!isDisabled`.
  - `@leve-ui/select`: Inherit `disabled` from `Select.Root` on `Select.Item` and gate item highlight state on `!isDisabled`.
  - `@leve-ui/calendar`: Cancel stale async `isDateUnavailable$` tasks on cleanup so older month fetches cannot overwrite current month unavailable dates.
  - `@leve-ui/radio-group`: Clean up unmounted `RadioGroup.Item` entries from `context.items` so dynamically removing a checked or first item updates roving `tabIndex` cleanly.
  - `@leve-ui/tabs`: Replace non-injective `safeId()` with `itemId()` from `@leve-ui/utils` so values like `"a b"` / `"a-b"` and non-ASCII tab values never collide.

- [#321](https://github.com/leve-ui/leve-ui/pull/321) [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix SSR drag listener leaks and cross-instance drag interference in `Slider` and `ColorPicker`, extract WeakMap-scoped `startPointerDrag`/`stopPointerDrag` with cached geometry and `requestAnimationFrame` coalescing into `@leve-ui/utils`, and consolidate shared numeric precision helpers (`getDecimalPlaces`, `roundToPrecision`, `snapToStep`) across `@leve-ui/slider`, `@leve-ui/color-picker`, and `@leve-ui/number-input`.

- [#326](https://github.com/leve-ui/leve-ui/pull/326) [`5e6487b`](https://github.com/leve-ui/leve-ui/commit/5e6487b782c3302d3ae92c9739986d40ae071dcb) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Skip blur-commit in `Editable.Input` when focus moves to a native reset control (`button[type="reset"]` or `input[type="reset"]`) of the same form, preventing a blur-commit race that could swallow form resets in Firefox or fire spurious `onValueCommit$` callbacks.

- [#326](https://github.com/leve-ui/leve-ui/pull/326) [`5e6487b`](https://github.com/leve-ui/leve-ui/commit/5e6487b782c3302d3ae92c9739986d40ae071dcb) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Track touch long-press state synchronously via `sync$` in `Menu.ContextTrigger` so rapid touch movement or release before lazy QRLs resume cannot spuriously open the menu or cancel a subsequent long press.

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

- [#328](https://github.com/leve-ui/leve-ui/pull/328) [`294a863`](https://github.com/leve-ui/leve-ui/commit/294a8638ac2ebc61e76ebdd44c429cbf6a70fd46) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Decompose `ScrollArea` and `Tour` overlay utilities to eliminate scroll, drag, and resize layout thrashing.
  
  - Split `scroll-area-utils.ts` into `scroll-area-math.ts` (pure metrics) and `scroll-area-runtime.ts` (per-axis runtime state).
  - Cache track padding, minimum thumb size, cross size, and writing direction on resize; batch scroll and pointer drag updates with `requestAnimationFrame`; skip duplicate measurements triggered by drag-induced native scroll events.
  - Consolidate `ScrollArea` `useVisibleTask$` calls from multiple `document-ready` tasks down to a single `intersection-observer` task on `ScrollArea.Root` and remove initial `ResizeObserver` teardown/recreate churn.
  - Split `tour-overlay.ts` into `tour-geometry.ts`, `tour-target.ts`, and focused helpers inside `tour-overlay.ts`.
  - Avoid read-write-read layout thrashing and duplicate spotlight sync on step mount in `Tour`, skip rewriting unchanged inline styles, and throttle centered-step `window` resize updates with `requestAnimationFrame`.

- [#330](https://github.com/leve-ui/leve-ui/pull/330) [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:
  
  - `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
  - Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
  - Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
  - Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0

## 0.4.1

### Patch Changes

- [#289](https://github.com/leve-ui/leve-ui/pull/289) [`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Bundle Qwik-dependent modules directly into published packages so `@leve-ui/core` and individual `@leve-ui/*` component packages work zero-config in Vite dev SSR, client pre-bundling (`optimizeDeps`), and Node SSR under pnpm and other package managers ([#287](https://github.com/leve-ui/leve-ui/issues/287)).
  
  - `@leve-ui/utils`: split Qwik hooks (`useControllableState`, `useField*`, `useFieldsetContext`, `useFormReset`, `useToolbar*`) into the internal `@leve-ui/utils/qwik` subpath so the root `@leve-ui/utils` entry has zero runtime `@builder.io/qwik` imports, and back browser singletons (`dismissable-layer`, `focus-scope`, `scroll-lock`, `announcer`, `typeahead`) with `globalThis` symbols.
  - `@leve-ui/core`: bundle component `.qwik.mjs`/`.qwik.cjs` modules (preserving per-part module boundaries for tree-shaking) and self-contained `.d.ts` declarations directly into `@leve-ui/core`, moving individual `@leve-ui/*` packages to `devDependencies`.
  - `@leve-ui/*` component packages: inline Qwik hooks from `@leve-ui/utils/qwik` at build time while keeping runtime imports of pure DOM/JS utilities from `@leve-ui/utils`, eliminating transitive `@builder.io/qwik` runtime dependencies.
- Updated dependencies [[`851c982`](https://github.com/leve-ui/leve-ui/commit/851c982d8eb513036c94b0b208fc1e3a0e995d94)]:
  - @leve-ui/utils@0.4.0

## 0.4.0

### Minor Changes

- [#266](https://github.com/leve-ui/leve-ui/pull/266) [`2d400ec`](https://github.com/leve-ui/leve-ui/commit/2d400ec493af392571d816bfa5cf33558fd7563a) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `getValue$` prop to `Clipboard.Root` for lazy/DOM value resolution and keep `value` reactive across prop updates.

- [#256](https://github.com/leve-ui/leve-ui/pull/256) [`c0cffbd`](https://github.com/leve-ui/leve-ui/commit/c0cffbd199cf6ccdb8d3d068ee8a5aa12efbc632) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Listbox component (`@leve-ui/listbox`) following the WAI-ARIA APG Listbox pattern with single and multiple selection, option groups, typeahead, range selection, and `aria-activedescendant` focus management.

- [#258](https://github.com/leve-ui/leve-ui/pull/258) [`9b4e203`](https://github.com/leve-ui/leve-ui/commit/9b4e2033910288a718465350a2654e4b651203e2) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `@leve-ui/select` component and re-export it from `@leve-ui/core`

- [#255](https://github.com/leve-ui/leve-ui/pull/255) [`4aa77db`](https://github.com/leve-ui/leve-ui/commit/4aa77db09d153aa08460fe43863b6c42b769a5e3) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Steps component (`@leve-ui/steps`) for multi-step workflows with linear mode, vertical orientation, and controlled state support.

- [#257](https://github.com/leve-ui/leve-ui/pull/257) [`aad2521`](https://github.com/leve-ui/leve-ui/commit/aad25215e2c5baa354a564f3399f20b6ebd3d775) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Tree View component (`@leve-ui/tree-view`) following the WAI-ARIA APG Tree View pattern with roving tabindex, single/multiple selection, controlled/uncontrolled expansion, and keyboard navigation.

### Patch Changes

- [#279](https://github.com/leve-ui/leve-ui/pull/279) [`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add a README to the npm package and a one-line summary to the package description.
- Updated dependencies [[`a683aa6`](https://github.com/leve-ui/leve-ui/commit/a683aa60d2e2f3e765453cad4424e2e06aa5c415), [`2d400ec`](https://github.com/leve-ui/leve-ui/commit/2d400ec493af392571d816bfa5cf33558fd7563a), [`c0cffbd`](https://github.com/leve-ui/leve-ui/commit/c0cffbd199cf6ccdb8d3d068ee8a5aa12efbc632), [`9b4e203`](https://github.com/leve-ui/leve-ui/commit/9b4e2033910288a718465350a2654e4b651203e2), [`4aa77db`](https://github.com/leve-ui/leve-ui/commit/4aa77db09d153aa08460fe43863b6c42b769a5e3), [`aad2521`](https://github.com/leve-ui/leve-ui/commit/aad25215e2c5baa354a564f3399f20b6ebd3d775), [`8f0a733`](https://github.com/leve-ui/leve-ui/commit/8f0a73385afb281f8b414246c9a1dd8007c83ff8)]:
  - @leve-ui/accordion@0.1.3
  - @leve-ui/alert@0.2.2
  - @leve-ui/avatar@0.1.3
  - @leve-ui/breadcrumb@0.2.2
  - @leve-ui/checkbox@0.3.1
  - @leve-ui/clipboard@0.2.0
  - @leve-ui/collapsible@0.1.3
  - @leve-ui/combobox@0.2.1
  - @leve-ui/dialog@0.1.2
  - @leve-ui/drawer@0.1.2
  - @leve-ui/editable@0.1.1
  - @leve-ui/field@0.3.1
  - @leve-ui/fieldset@0.2.2
  - @leve-ui/file-upload@0.1.1
  - @leve-ui/hover-card@0.1.2
  - @leve-ui/label@0.1.3
  - @leve-ui/listbox@0.1.0
  - @leve-ui/menu@0.1.2
  - @leve-ui/meter@0.1.3
  - @leve-ui/number-input@0.1.1
  - @leve-ui/pagination@0.1.1
  - @leve-ui/password-input@0.1.1
  - @leve-ui/pin-input@0.1.1
  - @leve-ui/popover@0.1.2
  - @leve-ui/progress@0.1.3
  - @leve-ui/radio-group@0.3.1
  - @leve-ui/rating-group@0.1.1
  - @leve-ui/select@0.1.0
  - @leve-ui/separator@0.1.3
  - @leve-ui/slider@0.1.1
  - @leve-ui/steps@0.1.0
  - @leve-ui/switch@0.3.1
  - @leve-ui/tabs@0.2.2
  - @leve-ui/tags-input@0.1.1
  - @leve-ui/toast@0.1.2
  - @leve-ui/toggle@0.2.2
  - @leve-ui/toggle-group@0.2.2
  - @leve-ui/toolbar@0.1.2
  - @leve-ui/tooltip@0.1.2
  - @leve-ui/tree-view@0.1.0

## 0.3.0

### Minor Changes

- [#232](https://github.com/leve-ui/leve-ui/pull/232) [`9485658`](https://github.com/leve-ui/leve-ui/commit/94856588c6ff491de7a616edc3059fea47f97807) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `Clipboard` component (`Root`, `Trigger`, `Indicator`, `Input`) with live region copy announcements, timed `copied` state reset, and a `document.execCommand('copy')` fallback.

- [#241](https://github.com/leve-ui/leve-ui/pull/241) [`2dcfcb7`](https://github.com/leve-ui/leve-ui/commit/2dcfcb76d0693abb6440a96ac92997fcbab930c9) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `Editable` component (`@leve-ui/editable`) with preview/edit modes, keyboard shortcuts, multiline support, form reset integration, and Field integration.

- [#242](https://github.com/leve-ui/leve-ui/pull/242) [`baca58f`](https://github.com/leve-ui/leve-ui/commit/baca58fb4f749bc63c27f1db59afeff5781a426e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the File Upload component (`@leve-ui/file-upload`) with drag-and-drop, file validation, screen reader announcements, and native form submission support.

- [#235](https://github.com/leve-ui/leve-ui/pull/235) [`7b9b7c9`](https://github.com/leve-ui/leve-ui/commit/7b9b7c9e0e76dffbb15abb597fc3fb0671ed75bc) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `NumberInput` component (`@leve-ui/number-input`) with WAI-ARIA spinbutton support, keyboard stepping, locale-aware `Intl.NumberFormat` formatting and parsing, Field/Fieldset integration, and form reset support.

- [#238](https://github.com/leve-ui/leve-ui/pull/238) [`247a63d`](https://github.com/leve-ui/leve-ui/commit/247a63df0497a2eaeb338382f89448ef236c41de) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `Pagination` component (`Root`, `List`, `Item`, `PrevTrigger`, `NextTrigger`, `Ellipsis`) and `getPaginationRange` helper.

- [#231](https://github.com/leve-ui/leve-ui/pull/231) [`d3097bc`](https://github.com/leve-ui/leve-ui/commit/d3097bc0968c992b67d62b923c2e536e80bf7a76) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Password Input component

- [#237](https://github.com/leve-ui/leve-ui/pull/237) [`df86269`](https://github.com/leve-ui/leve-ui/commit/df86269d2d16e0d0578f7c7fd22459f826b631db) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `PinInput` component (`@leve-ui/pin-input` and re-export from `@leve-ui/core`).

- [#236](https://github.com/leve-ui/leve-ui/pull/236) [`d471e1a`](https://github.com/leve-ui/leve-ui/commit/d471e1a5e5a995d6c4259c852e93adac40ca7af4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `RatingGroup` component (`@leve-ui/rating-group`) and re-export it from `@leve-ui/core`.

- [#240](https://github.com/leve-ui/leve-ui/pull/240) [`dde7dbd`](https://github.com/leve-ui/leve-ui/commit/dde7dbd44e82ff42c3fc08eb9fbb1c5730f95217) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Slider component (`@leve-ui/slider`) with single-thumb and multi-thumb support, keyboard navigation, pointer dragging, Field integration, and native form submission.

- [#239](https://github.com/leve-ui/leve-ui/pull/239) [`cd52a23`](https://github.com/leve-ui/leve-ui/commit/cd52a23b610f9d7b2e3ffee4f916839a606fb333) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `TagsInput` component (`@leve-ui/tags-input`) for entering, editing, and managing lists of tags with keyboard navigation, inline editing, paste splitting, and form/field integration.

### Patch Changes

- [#244](https://github.com/leve-ui/leve-ui/pull/244) [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Point package `homepage` to the leve-ui documentation site.
- Updated dependencies [[`eb6677a`](https://github.com/leve-ui/leve-ui/commit/eb6677ab3df312ea6e5e917a1baf9578eb4663db), [`9485658`](https://github.com/leve-ui/leve-ui/commit/94856588c6ff491de7a616edc3059fea47f97807), [`afc3c22`](https://github.com/leve-ui/leve-ui/commit/afc3c226aa44c9a42b1aa78051ede227635411d1), [`2dcfcb7`](https://github.com/leve-ui/leve-ui/commit/2dcfcb76d0693abb6440a96ac92997fcbab930c9), [`50c9a38`](https://github.com/leve-ui/leve-ui/commit/50c9a38ac69d3e3efdd87aecea9f9ce816d00fc4), [`6cf65fb`](https://github.com/leve-ui/leve-ui/commit/6cf65fb984cd20265913153b0de385ec33564ada), [`baca58f`](https://github.com/leve-ui/leve-ui/commit/baca58fb4f749bc63c27f1db59afeff5781a426e), [`c73ac1c`](https://github.com/leve-ui/leve-ui/commit/c73ac1c163db3448c5ea2e862a640d44a2f5673b), [`7b9b7c9`](https://github.com/leve-ui/leve-ui/commit/7b9b7c9e0e76dffbb15abb597fc3fb0671ed75bc), [`1ab9b32`](https://github.com/leve-ui/leve-ui/commit/1ab9b3295c1988b25d3b9a05263434c05250af0f), [`247a63d`](https://github.com/leve-ui/leve-ui/commit/247a63df0497a2eaeb338382f89448ef236c41de), [`d3097bc`](https://github.com/leve-ui/leve-ui/commit/d3097bc0968c992b67d62b923c2e536e80bf7a76), [`3437aa1`](https://github.com/leve-ui/leve-ui/commit/3437aa10bc5a146851ae8efdf1485d9b81c187a3), [`df86269`](https://github.com/leve-ui/leve-ui/commit/df86269d2d16e0d0578f7c7fd22459f826b631db), [`d471e1a`](https://github.com/leve-ui/leve-ui/commit/d471e1a5e5a995d6c4259c852e93adac40ca7af4), [`dde7dbd`](https://github.com/leve-ui/leve-ui/commit/dde7dbd44e82ff42c3fc08eb9fbb1c5730f95217), [`cb304ac`](https://github.com/leve-ui/leve-ui/commit/cb304ac34e8690db8a80cd219f31665cb925b411), [`cd52a23`](https://github.com/leve-ui/leve-ui/commit/cd52a23b610f9d7b2e3ffee4f916839a606fb333), [`5968301`](https://github.com/leve-ui/leve-ui/commit/596830120bf561c66273d07567ffbfa3ff087085)]:
  - @leve-ui/checkbox@0.3.0
  - @leve-ui/clipboard@0.1.0
  - @leve-ui/combobox@0.2.0
  - @leve-ui/editable@0.1.0
  - @leve-ui/field@0.3.0
  - @leve-ui/file-upload@0.1.0
  - @leve-ui/switch@0.3.0
  - @leve-ui/radio-group@0.3.0
  - @leve-ui/number-input@0.1.0
  - @leve-ui/pagination@0.1.0
  - @leve-ui/password-input@0.1.0
  - @leve-ui/pin-input@0.1.0
  - @leve-ui/rating-group@0.1.0
  - @leve-ui/slider@0.1.0
  - @leve-ui/tags-input@0.1.0
  - @leve-ui/accordion@0.1.2
  - @leve-ui/alert@0.2.1
  - @leve-ui/avatar@0.1.2
  - @leve-ui/breadcrumb@0.2.1
  - @leve-ui/collapsible@0.1.2
  - @leve-ui/dialog@0.1.1
  - @leve-ui/drawer@0.1.1
  - @leve-ui/fieldset@0.2.1
  - @leve-ui/hover-card@0.1.1
  - @leve-ui/label@0.1.2
  - @leve-ui/menu@0.1.1
  - @leve-ui/meter@0.1.2
  - @leve-ui/popover@0.1.1
  - @leve-ui/progress@0.1.2
  - @leve-ui/separator@0.1.2
  - @leve-ui/tabs@0.2.1
  - @leve-ui/toast@0.1.1
  - @leve-ui/toggle@0.2.1
  - @leve-ui/toggle-group@0.2.1
  - @leve-ui/toolbar@0.1.1
  - @leve-ui/tooltip@0.1.1

## 0.2.0

### Minor Changes

- [#165](https://github.com/leve-ui/leve-ui/pull/165) [`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Combobox, a text input with a listbox of suggestions (APG Combobox with list autocomplete). Focus stays in the input and the highlighted option is set with `aria-activedescendant`; you filter the items with `bind:inputValue`. `@leve-ui/utils` adds collection helpers (`getCollectionItems`, `getAdjacentItem`, `isItemDisabled`, `getItemTextValue`) and `itemId`.

- [#144](https://github.com/leve-ui/leve-ui/pull/144) [`3bed535`](https://github.com/leve-ui/leve-ui/commit/3bed5357ab81df6de1440f2f574bb05a94375c5c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Dialog, a modal dialog rendered in place with the native `<dialog>` and `showModal()`.

- [#150](https://github.com/leve-ui/leve-ui/pull/150) [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Drawer, a non-modal dialog by default with a `modal` option. `@leve-ui/utils` adds `openDialogElement`, shared by Dialog and Drawer.

- [#155](https://github.com/leve-ui/leve-ui/pull/155) [`1911bbd`](https://github.com/leve-ui/leve-ui/commit/1911bbdd33d1822b96938f47a86a8a071ddaad7d) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Hover Card, a preview of a link shown on hover and focus, kept open while the pointer is on it.

- [#157](https://github.com/leve-ui/leve-ui/pull/157) [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Menu (items, groups, separators). `@leve-ui/utils` adds menu helpers (`getMenuItems`, `moveMenuFocus`, `getEdgeMenuItem`) and an `initialFocus` option for `openPopoverElement`.

- [#152](https://github.com/leve-ui/leve-ui/pull/152) [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Popover, a non-modal dialog attached to a button and positioned with Floating UI. `@leve-ui/utils` adds `openPopoverElement`, and floating elements now get `right: auto; bottom: auto; margin: 0` so that the browser styles of `[popover]` do not center them.

- [#164](https://github.com/leve-ui/leve-ui/pull/164) [`9a498fb`](https://github.com/leve-ui/leve-ui/commit/9a498fb28edeabbcad8a631502d709206ff3594e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Toast: `Toast.Provider` and `useToaster()` add toasts from code, and you render them with `Toast.Region`, `Toast.List` and `Toast.Root`. Toasts are announced, pause while hovered or focused, close with Escape or a swipe, and output CSS variables to stack them.

- [#149](https://github.com/leve-ui/leve-ui/pull/149) [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Toolbar. Toggle and Toggle Group items inside a Toolbar join its roving tabindex automatically.

- [#154](https://github.com/leve-ui/leve-ui/pull/154) [`16cec10`](https://github.com/leve-ui/leve-ui/commit/16cec10bda853964d1cc1170852a06351d8c4492) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Tooltip, shown on hover and focus with delays, and kept open while the pointer is on it (WCAG 1.4.13).

### Patch Changes

- Updated dependencies [[`b8b29fd`](https://github.com/leve-ui/leve-ui/commit/b8b29fd5fac9daa75a71273ce83418231565d933), [`38a6c5d`](https://github.com/leve-ui/leve-ui/commit/38a6c5d29b03d1384f49d0c82c7a52def3b521f3), [`4124c5d`](https://github.com/leve-ui/leve-ui/commit/4124c5d3733dcd1b091212c06d3c4a7ec334b9ce), [`257c89d`](https://github.com/leve-ui/leve-ui/commit/257c89da2a77bf9eb9947c2a414e25fc40ad4605), [`58bbd91`](https://github.com/leve-ui/leve-ui/commit/58bbd914cbb0b13093f63c60fa9a52af6c3deff3), [`5a6fb91`](https://github.com/leve-ui/leve-ui/commit/5a6fb91a80ad868a052e3081317cd23317d8a931), [`75e584f`](https://github.com/leve-ui/leve-ui/commit/75e584f8048992600cf9766dcac9bc08c3e2bcc8), [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0), [`3bed535`](https://github.com/leve-ui/leve-ui/commit/3bed5357ab81df6de1440f2f574bb05a94375c5c), [`3a66949`](https://github.com/leve-ui/leve-ui/commit/3a669493859898ec6943ba7801eef73d4cb398c8), [`f3b3785`](https://github.com/leve-ui/leve-ui/commit/f3b3785b72c1bfa380be0fc0b0a811ee08a93692), [`ce76481`](https://github.com/leve-ui/leve-ui/commit/ce76481181ce8e4e2fe636a9c4ae82fe19187ce0), [`af679ad`](https://github.com/leve-ui/leve-ui/commit/af679ad335486d02f8b843af366e1f459305164d), [`9bfd4ba`](https://github.com/leve-ui/leve-ui/commit/9bfd4ba224da9f270de85fca848859e316f8eb35), [`4e54577`](https://github.com/leve-ui/leve-ui/commit/4e545775444269053e00bfd5634458f80ebe901e), [`1911bbd`](https://github.com/leve-ui/leve-ui/commit/1911bbdd33d1822b96938f47a86a8a071ddaad7d), [`d76b5cd`](https://github.com/leve-ui/leve-ui/commit/d76b5cdfc61a048ac23f0bcc1248322fe43ff180), [`3b53a7e`](https://github.com/leve-ui/leve-ui/commit/3b53a7edb6942c0ea158ee0f5bd9881893a01ec6), [`21fb936`](https://github.com/leve-ui/leve-ui/commit/21fb936b3d407862659a41b783c535c84a2549fe), [`e1e28cf`](https://github.com/leve-ui/leve-ui/commit/e1e28cfcd73185fed95e9eaa48f137294028892c), [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5), [`c5a6f68`](https://github.com/leve-ui/leve-ui/commit/c5a6f687097eafb90b39f259a2c83c556d30feb0), [`3ac3aa3`](https://github.com/leve-ui/leve-ui/commit/3ac3aa3386484c7c2a4df66150b776c51ef9d255), [`de0c5ec`](https://github.com/leve-ui/leve-ui/commit/de0c5ecd8b448f61bc06cbe8d132a2b9c0063eb5), [`b856cce`](https://github.com/leve-ui/leve-ui/commit/b856cce6e21a5362965885b4a2844f775c5c61f1), [`58b4ed0`](https://github.com/leve-ui/leve-ui/commit/58b4ed06f32c3b5a2e9251fb79a3eee60d979d57), [`1ca6893`](https://github.com/leve-ui/leve-ui/commit/1ca6893e256d5e66669c0e835a7209d6c9479581), [`ced7a06`](https://github.com/leve-ui/leve-ui/commit/ced7a0611c6bd675b190715061e3fff645887037), [`9a498fb`](https://github.com/leve-ui/leve-ui/commit/9a498fb28edeabbcad8a631502d709206ff3594e), [`59c54a5`](https://github.com/leve-ui/leve-ui/commit/59c54a5ad994891ad0b697dd9be8ba9f565fca8d), [`2236905`](https://github.com/leve-ui/leve-ui/commit/22369057d7f8b67952fecfa8edef0d820762dd54), [`1911bbd`](https://github.com/leve-ui/leve-ui/commit/1911bbdd33d1822b96938f47a86a8a071ddaad7d), [`8239b99`](https://github.com/leve-ui/leve-ui/commit/8239b99240cbd590c5a9164481cdbd71690d41ef), [`16cec10`](https://github.com/leve-ui/leve-ui/commit/16cec10bda853964d1cc1170852a06351d8c4492)]:
  - @leve-ui/accordion@0.1.1
  - @leve-ui/alert@0.2.0
  - @leve-ui/breadcrumb@0.2.0
  - @leve-ui/checkbox@0.2.0
  - @leve-ui/combobox@0.1.0
  - @leve-ui/dialog@0.1.0
  - @leve-ui/avatar@0.1.1
  - @leve-ui/collapsible@0.1.1
  - @leve-ui/field@0.2.0
  - @leve-ui/meter@0.1.1
  - @leve-ui/progress@0.1.1
  - @leve-ui/radio-group@0.2.0
  - @leve-ui/separator@0.1.1
  - @leve-ui/switch@0.2.0
  - @leve-ui/tabs@0.2.0
  - @leve-ui/toggle@0.2.0
  - @leve-ui/toggle-group@0.2.0
  - @leve-ui/drawer@0.1.0
  - @leve-ui/fieldset@0.2.0
  - @leve-ui/hover-card@0.1.0
  - @leve-ui/menu@0.1.0
  - @leve-ui/popover@0.1.0
  - @leve-ui/tooltip@0.1.0
  - @leve-ui/toast@0.1.0
  - @leve-ui/toolbar@0.1.0
  - @leve-ui/label@0.1.1

## 0.1.0

### Minor Changes

- [#81](https://github.com/leve-ui/leve-ui/pull/81) [`fd47e9c`](https://github.com/leve-ui/leve-ui/commit/fd47e9ca5527f5766bece1013df9fe89e08f6ddd) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Accordion component with WAI-ARIA APG compliant single and multiple selection, collapsible mode, and keyboard navigation.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Alert component.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Breadcrumb component.

- [#70](https://github.com/leve-ui/leve-ui/pull/70) [`639dfd7`](https://github.com/leve-ui/leve-ui/commit/639dfd7a92b2a8fb5a2e2bb0457a290155221260) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Checkbox component supporting checked, unchecked, and indeterminate states with Control, Indicator, Label, and HiddenInput parts

- [#71](https://github.com/leve-ui/leve-ui/pull/71) [`4397784`](https://github.com/leve-ui/leve-ui/commit/4397784f21d7b4abae4a4c3481a848bbef9740e4) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Collapsible component that can be expanded or collapsed.

- [#66](https://github.com/leve-ui/leve-ui/pull/66) [`811bf82`](https://github.com/leve-ui/leve-ui/commit/811bf82826841fda0ac9cc7ba0c5b1697d94206d) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Field component that wires label, description and error message to form controls

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Fieldset component.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Label component.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Meter component.

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Progress component.

- [#72](https://github.com/leve-ui/leve-ui/pull/72) [`4f9409b`](https://github.com/leve-ui/leve-ui/commit/4f9409b3a6cfd2715050309e004e913fba9e2946) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add RadioGroup component for mutually exclusive option selection with roving tabindex support

- [#59](https://github.com/leve-ui/leve-ui/pull/59) [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Separator component.

- [#69](https://github.com/leve-ui/leve-ui/pull/69) [`1e64e1c`](https://github.com/leve-ui/leve-ui/commit/1e64e1c580ad69d69cf3dba5da1da16e9b0cfe5a) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Switch component that toggles a setting on or off, with a Label part and form submission through a HiddenInput part

- [#73](https://github.com/leve-ui/leve-ui/pull/73) [`11f3e63`](https://github.com/leve-ui/leve-ui/commit/11f3e63ac89557a6a5ed7251f05244ee9889f4cb) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Tabs component with WAI-ARIA APG compliant roving focus, horizontal and vertical orientation, and automatic and manual activation modes

- [#82](https://github.com/leve-ui/leve-ui/pull/82) [`f065491`](https://github.com/leve-ui/leve-ui/commit/f0654914876c6c50a192e3b90000a959b12dbc4f) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add ToggleGroup component for single and multiple selection with roving focus support

- [#64](https://github.com/leve-ui/leve-ui/pull/64) [`3bfa7cf`](https://github.com/leve-ui/leve-ui/commit/3bfa7cfa694cf3651b1af18acc3518a31c9aeeb1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add Toggle component.

### Patch Changes

- Updated dependencies [[`fd47e9c`](https://github.com/leve-ui/leve-ui/commit/fd47e9ca5527f5766bece1013df9fe89e08f6ddd), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`c65fd00`](https://github.com/leve-ui/leve-ui/commit/c65fd000848764e543ce457a6e48357cfee377bb), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`639dfd7`](https://github.com/leve-ui/leve-ui/commit/639dfd7a92b2a8fb5a2e2bb0457a290155221260), [`4397784`](https://github.com/leve-ui/leve-ui/commit/4397784f21d7b4abae4a4c3481a848bbef9740e4), [`811bf82`](https://github.com/leve-ui/leve-ui/commit/811bf82826841fda0ac9cc7ba0c5b1697d94206d), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`4f9409b`](https://github.com/leve-ui/leve-ui/commit/4f9409b3a6cfd2715050309e004e913fba9e2946), [`c6f1710`](https://github.com/leve-ui/leve-ui/commit/c6f1710cd187cfdfe5947e821da7d138a84775ce), [`1e64e1c`](https://github.com/leve-ui/leve-ui/commit/1e64e1c580ad69d69cf3dba5da1da16e9b0cfe5a), [`11f3e63`](https://github.com/leve-ui/leve-ui/commit/11f3e63ac89557a6a5ed7251f05244ee9889f4cb), [`f065491`](https://github.com/leve-ui/leve-ui/commit/f0654914876c6c50a192e3b90000a959b12dbc4f), [`3bfa7cf`](https://github.com/leve-ui/leve-ui/commit/3bfa7cfa694cf3651b1af18acc3518a31c9aeeb1)]:
  - @leve-ui/accordion@0.1.0
  - @leve-ui/alert@0.1.0
  - @leve-ui/avatar@0.1.0
  - @leve-ui/breadcrumb@0.1.0
  - @leve-ui/checkbox@0.1.0
  - @leve-ui/collapsible@0.1.0
  - @leve-ui/field@0.1.0
  - @leve-ui/fieldset@0.1.0
  - @leve-ui/label@0.1.0
  - @leve-ui/meter@0.1.0
  - @leve-ui/progress@0.1.0
  - @leve-ui/radio-group@0.1.0
  - @leve-ui/separator@0.1.0
  - @leve-ui/switch@0.1.0
  - @leve-ui/tabs@0.1.0
  - @leve-ui/toggle-group@0.1.0
  - @leve-ui/toggle@0.1.0
