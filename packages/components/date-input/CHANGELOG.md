# @leve-ui/date-input

## 0.1.0

### Minor Changes

- [#285](https://github.com/leve-ui/leve-ui/pull/285) [`901ca70`](https://github.com/leve-ui/leve-ui/commit/901ca70aeb5901a60309b09198296b3f5256a2b8) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the `DateInput` component (`@leve-ui/date-input`) with locale-ordered `year`, `month`, and `day` spinbutton segments, ISO 8601 string API (`"YYYY-MM-DD"`), `min`/`max` validation, `Field`/`Fieldset` integration, and `HiddenInput` native form support.

### Patch Changes

- [#323](https://github.com/leve-ui/leve-ui/pull/323) [`1e17b5b`](https://github.com/leve-ui/leve-ui/commit/1e17b5b306bfae4de8940bf21b195c17896e4d7e) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix WAI-ARIA group attributes, Combobox/Select bugs, Calendar async race, RadioGroup unmount leak, and Tabs ID collisions:
  
  - `@leve-ui/checkbox`, `@leve-ui/date-input`, `@leve-ui/tags-input`: Remove invalid `aria-readonly` and `aria-invalid` attributes from `role="group"` containers while keeping `data-readonly` / `data-invalid` hooks and valid ARIA attributes on descendant interactive controls.
  - `@leve-ui/tags-input`: Derive reactive state, ARIA, and data attributes via `useComputed$` on polymorphic `TagsInput.Control` and `TagsInput.Input` so dynamic `Field` state updates propagate to rendered elements.
  - `@leve-ui/combobox`: Wire `<form>` reset support via `useFormReset` on `Combobox.HiddenInput` and `reset$` on `Combobox.Root`, preserve consumer `aria-labelledby` on `Combobox.Group`, inherit `disabled` from `Combobox.Root` on `Combobox.Item`, and gate item highlight state on `!isDisabled`.
  - `@leve-ui/select`: Inherit `disabled` from `Select.Root` on `Select.Item` and gate item highlight state on `!isDisabled`.
  - `@leve-ui/calendar`: Cancel stale async `isDateUnavailable$` tasks on cleanup so older month fetches cannot overwrite current month unavailable dates.
  - `@leve-ui/radio-group`: Clean up unmounted `RadioGroup.Item` entries from `context.items` so dynamically removing a checked or first item updates roving `tabIndex` cleanly.
  - `@leve-ui/tabs`: Replace non-injective `safeId()` with `itemId()` from `@leve-ui/utils` so values like `"a b"` / `"a-b"` and non-ASCII tab values never collide.

- [#330](https://github.com/leve-ui/leve-ui/pull/330) [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:
  
  - `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
  - Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
  - Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
  - Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0
