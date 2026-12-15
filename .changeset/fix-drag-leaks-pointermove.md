---
'@leve-ui/utils': patch
'@leve-ui/slider': patch
'@leve-ui/color-picker': patch
'@leve-ui/number-input': patch
'@leve-ui/core': patch
---

Fix SSR drag listener leaks and cross-instance drag interference in `Slider` and `ColorPicker`, extract WeakMap-scoped `startPointerDrag`/`stopPointerDrag` with cached geometry and `requestAnimationFrame` coalescing into `@leve-ui/utils`, and consolidate shared numeric precision helpers (`getDecimalPlaces`, `roundToPrecision`, `snapToStep`) across `@leve-ui/slider`, `@leve-ui/color-picker`, and `@leve-ui/number-input`.
