# @leve-ui/color-picker

## 0.1.0

### Minor Changes

- [#297](https://github.com/leve-ui/leve-ui/pull/297) [`009ebe1`](https://github.com/leve-ui/leve-ui/commit/009ebe167d3a827f984b9346c1746a2f0e1c204c) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add the Color Picker component supporting hex, RGB, HSL, and HSB formats, alpha channel, 2D color area, channel sliders, swatches, EyeDropper, Field integration, and native form submission.

### Patch Changes

- [#321](https://github.com/leve-ui/leve-ui/pull/321) [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Fix SSR drag listener leaks and cross-instance drag interference in `Slider` and `ColorPicker`, extract WeakMap-scoped `startPointerDrag`/`stopPointerDrag` with cached geometry and `requestAnimationFrame` coalescing into `@leve-ui/utils`, and consolidate shared numeric precision helpers (`getDecimalPlaces`, `roundToPrecision`, `snapToStep`) across `@leve-ui/slider`, `@leve-ui/color-picker`, and `@leve-ui/number-input`.
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4)]:
  - @leve-ui/utils@0.5.0
