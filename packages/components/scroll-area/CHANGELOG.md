# @leve-ui/scroll-area

## 0.1.0

### Minor Changes

- [#298](https://github.com/leve-ui/leve-ui/pull/298) [`1fe07cd`](https://github.com/leve-ui/leve-ui/commit/1fe07cd3467c903973efe70179559bea579f84e1) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Add `ScrollArea` component with custom styleable vertical and horizontal scrollbars, pointer dragging, track click jumping, `ResizeObserver` sizing, visibility modes (`hover`, `scroll`, `auto`, `always`), `onReachEdge$` / `edgeThreshold` edge detection, and RTL support.

### Patch Changes

- [#328](https://github.com/leve-ui/leve-ui/pull/328) [`294a863`](https://github.com/leve-ui/leve-ui/commit/294a8638ac2ebc61e76ebdd44c429cbf6a70fd46) Thanks [@itkyk0926](https://github.com/itkyk0926)! - Decompose `ScrollArea` and `Tour` overlay utilities to eliminate scroll, drag, and resize layout thrashing.
  
  - Split `scroll-area-utils.ts` into `scroll-area-math.ts` (pure metrics) and `scroll-area-runtime.ts` (per-axis runtime state).
  - Cache track padding, minimum thumb size, cross size, and writing direction on resize; batch scroll and pointer drag updates with `requestAnimationFrame`; skip duplicate measurements triggered by drag-induced native scroll events.
  - Consolidate `ScrollArea` `useVisibleTask$` calls from multiple `document-ready` tasks down to a single `intersection-observer` task on `ScrollArea.Root` and remove initial `ResizeObserver` teardown/recreate churn.
  - Split `tour-overlay.ts` into `tour-geometry.ts`, `tour-target.ts`, and focused helpers inside `tour-overlay.ts`.
  - Avoid read-write-read layout thrashing and duplicate spotlight sync on step mount in `Tour`, skip rewriting unchanged inline styles, and throttle centered-step `window` resize updates with `requestAnimationFrame`.
- Updated dependencies [[`e03fc18`](https://github.com/leve-ui/leve-ui/commit/e03fc1840047869e8f3ce089f71d7f45c596b7f4), [`dec647e`](https://github.com/leve-ui/leve-ui/commit/dec647ea4f8c99bdf404bbaff52178bb102f0cfa), [`294a29a`](https://github.com/leve-ui/leve-ui/commit/294a29a734557fee05fe6be30e80275df0eb2f30), [`334af85`](https://github.com/leve-ui/leve-ui/commit/334af852651ff5f7019db52406c361ee78261431), [`8bdda9f`](https://github.com/leve-ui/leve-ui/commit/8bdda9fc0e3e13129f14fe4c4e64f252357864c4), [`8d3bd6c`](https://github.com/leve-ui/leve-ui/commit/8d3bd6c163f13b9712461af4171a08f02b88f723)]:
  - @leve-ui/utils@0.5.0
