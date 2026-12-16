---
"@leve-ui/calendar": patch
"@leve-ui/checkbox": patch
"@leve-ui/combobox": patch
"@leve-ui/core": patch
"@leve-ui/date-input": patch
"@leve-ui/radio-group": patch
"@leve-ui/select": patch
"@leve-ui/tabs": patch
"@leve-ui/tags-input": patch
---

Fix WAI-ARIA group attributes, Combobox/Select bugs, Calendar async race, RadioGroup unmount leak, and Tabs ID collisions:

- `@leve-ui/checkbox`, `@leve-ui/date-input`, `@leve-ui/tags-input`: Remove invalid `aria-readonly` and `aria-invalid` attributes from `role="group"` containers while keeping `data-readonly` / `data-invalid` hooks and valid ARIA attributes on descendant interactive controls.
- `@leve-ui/tags-input`: Derive reactive state, ARIA, and data attributes via `useComputed$` on polymorphic `TagsInput.Control` and `TagsInput.Input` so dynamic `Field` state updates propagate to rendered elements.
- `@leve-ui/combobox`: Wire `<form>` reset support via `useFormReset` on `Combobox.HiddenInput` and `reset$` on `Combobox.Root`, preserve consumer `aria-labelledby` on `Combobox.Group`, inherit `disabled` from `Combobox.Root` on `Combobox.Item`, and gate item highlight state on `!isDisabled`.
- `@leve-ui/select`: Inherit `disabled` from `Select.Root` on `Select.Item` and gate item highlight state on `!isDisabled`.
- `@leve-ui/calendar`: Cancel stale async `isDateUnavailable$` tasks on cleanup so older month fetches cannot overwrite current month unavailable dates.
- `@leve-ui/radio-group`: Clean up unmounted `RadioGroup.Item` entries from `context.items` so dynamically removing a checked or first item updates roving `tabIndex` cleanly.
- `@leve-ui/tabs`: Replace non-injective `safeId()` with `itemId()` from `@leve-ui/utils` so values like `"a b"` / `"a-b"` and non-ASCII tab values never collide.
