---
"@leve-ui/calendar": patch
"@leve-ui/checkbox": patch
"@leve-ui/clipboard": patch
"@leve-ui/color-picker": patch
"@leve-ui/combobox": patch
"@leve-ui/core": patch
"@leve-ui/date-input": patch
"@leve-ui/date-picker": patch
"@leve-ui/dialog": patch
"@leve-ui/drawer": patch
"@leve-ui/editable": patch
"@leve-ui/field": patch
"@leve-ui/file-upload": patch
"@leve-ui/hover-card": patch
"@leve-ui/menu": patch
"@leve-ui/number-input": patch
"@leve-ui/password-input": patch
"@leve-ui/pin-input": patch
"@leve-ui/popover": patch
"@leve-ui/radio-group": patch
"@leve-ui/rating-group": patch
"@leve-ui/select": patch
"@leve-ui/slider": patch
"@leve-ui/switch": patch
"@leve-ui/tags-input": patch
"@leve-ui/toast": patch
"@leve-ui/toolbar": patch
"@leve-ui/tooltip": patch
"@leve-ui/tour": patch
"@leve-ui/utils": patch
---

Eliminate unnecessary eager `useVisibleTask$` calls to improve Qwik resumability across form resets, top-layer overlays, idle controls, and `Clipboard.Root`:

- `@leve-ui/utils`: return a `document:onReset$` QRL from `useFormReset` (attached directly on `<input>` so Qwik v1 `patchElement` does not drop the listener on re-render), allow plain booleans in `openPopoverElement`, `useToolbarItem`, and `FieldContext.readOnly` (removing constant-boolean `useComputed$` allocations), and add optional `open` on `DatePickerCalendarContext`.
- Overlays (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `Menu`, `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Tour`): handle runtime open/close transitions via `useTask$` guarded by `getPlatform().isServer`, and mount a conditional `*AutoOpen` `useVisibleTask$` helper only when initially open.
- Category-A & default-idle controls (`Clipboard`, `TagsInput`, `Editable`, `DatePicker.Input`, `ColorPicker.ChannelInput`, `ColorPicker.EyeDropperTrigger`, `FileUpload.HiddenInput`, `Toast`, `Calendar`, `Field.Textarea`, `Select.Root`, `Combobox.Input`, `Checkbox.HiddenInput`): replace eager `document-ready` tasks with `useTask$`, `intersection-observer`, or conditional mount-only helpers for non-default initial state.
- Update form reset wiring across all 14 form components (`Checkbox`, `Switch`, `RadioGroup`, `Select`, `Slider`, `RatingGroup`, `DatePicker`, `DateInput`, `PinInput`, `ColorPicker`, `TagsInput`, `FileUpload`, `NumberInput`, `Editable`) and `FieldContext.readOnly` readers (`Checkbox`, `ColorPicker`, `DatePicker`, `Field`, `PasswordInput`).
