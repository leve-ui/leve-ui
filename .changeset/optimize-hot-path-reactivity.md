---
"@leve-ui/calendar": patch
"@leve-ui/combobox": patch
"@leve-ui/core": patch
"@leve-ui/number-input": patch
"@leve-ui/radio-group": patch
"@leve-ui/select": patch
"@leve-ui/tabs": patch
"@leve-ui/toggle": patch
"@leve-ui/toggle-group": patch
"@leve-ui/toolbar": patch
"@leve-ui/tree-view": patch
"@leve-ui/utils": patch
---

Optimize hot-path reactivity, DOM scans, and `Intl.NumberFormat` caching across components:

- `@leve-ui/calendar`: Hoist parsed `min`/`max`, range bounds, committed range, and the `unavailableDates` `Set` to `Calendar.Root`; consolidate `Calendar.Cell` state into a single `useStore` + `useTask$`; guard range pointer hover updates in `Calendar.CellTrigger`.
- `@leve-ui/tree-view`, `@leve-ui/radio-group`, `@leve-ui/tabs`, `@leve-ui/toggle-group`, `@leve-ui/toolbar`, `@leve-ui/toggle`, `@leve-ui/utils`: Coalesce DOM-order item sorting into a single microtask per root, compute roving `tabStopValue` / `tabStopId` once per root with incremental registration updates, compute `TreeView` visible items lazily per key branch, replace build-time `isServer` checks in `TreeView.Item` with runtime `getPlatform().isServer`, and skip redundant focus tab-stop scans.
- `@leve-ui/combobox`, `@leve-ui/select`: Replace O(N) list scans for highlight updates and selected text resolution with O(1) ID lookups inside the list container.
- `@leve-ui/number-input`: Cache `Intl.NumberFormat` instances and resolved locale number parts in bounded LRU maps (64 entries) with deterministic option keys.
