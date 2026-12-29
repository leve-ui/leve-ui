# @leve-ui/color-picker

## 0.1.0

### Minor Changes

- [#297](https://github.com/leve-ui/leve-ui/pull/297) [`009ebe1`](https://github.com/leve-ui/leve-ui/commit/009ebe167d3a827f984b9346c1746a2f0e1c204c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Color Picker component supporting hex, RGB, HSL, and HSB formats, alpha channel, 2D color area, channel sliders, swatches, EyeDropper, Field integration, and native form submission.

### Patch Changes

- [#321](https://github.com/leve-ui/leve-ui/pull/321) [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix SSR drag listener leaks and cross-instance drag interference in `Slider` and `ColorPicker`, extract WeakMap-scoped `startPointerDrag`/`stopPointerDrag` with cached geometry and `requestAnimationFrame` coalescing into `@leve-ui/utils`, and consolidate shared numeric precision helpers (`getDecimalPlaces`, `roundToPrecision`, `snapToStep`) across `@leve-ui/slider`, `@leve-ui/color-picker`, and `@leve-ui/number-input`.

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
