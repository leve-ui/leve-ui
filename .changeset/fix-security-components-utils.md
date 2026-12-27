---
'@leve-ui/calendar': patch
'@leve-ui/color-picker': patch
'@leve-ui/core': patch
'@leve-ui/date-picker': patch
'@leve-ui/tags-input': patch
'@leve-ui/toolbar': patch
'@leve-ui/tour': patch
'@leve-ui/utils': patch
---

Fix CSS/selector injection, ReDoS, delimiter regex crashes, and unbounded date-range checks across components and utils:

- **CSS injection (`@leve-ui/color-picker`, `@leve-ui/utils`)**: Omit `--leve-color-picker-swatch-color` when `parseColor()` returns `null` in `ColorPicker.Swatch` / `SwatchTrigger`, and reject values containing `;`, `\r`, or `\n` in `withCssVars`.
- **Unbounded date-range DoS (`@leve-ui/calendar`, `@leve-ui/date-picker`)**: Skip range unavailable checks when `isDateUnavailable$` is omitted, replace full array materialization and `Promise.all` with sequential early-exit iteration (`hasUnavailableDateInRange`), and enforce a maximum span guard (`MAX_DATE_RANGE_DAYS`).
- **Quadratic ReDoS (`@leve-ui/color-picker`)**: Simplify the color function regex in `parseColor` and cap input length at 256 characters.
- **Delimiter regex crash/injection (`@leve-ui/tags-input`)**: Switch paste delimiter splitting to alternation so characters like `-` and `^` cannot form unintended character ranges or throw `SyntaxError`.
- **Selector escaping (`@leve-ui/utils`, `@leve-ui/toolbar`, `@leve-ui/calendar`, `@leve-ui/tour`)**: Export `escapeCssAttrValue` from `@leve-ui/utils`, use it in `getElementByIdInContainer`, toolbar item lookup (scoped to the toolbar root / `q:container`), and `Calendar.Grid` (with `ISO_DATE_RE` validation), and document that string `Tour` step `target` selectors must be developer-controlled.
