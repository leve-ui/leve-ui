---
'@leve-ui/core': patch
'@leve-ui/scroll-area': patch
'@leve-ui/tour': patch
---

Decompose `ScrollArea` and `Tour` overlay utilities to eliminate scroll, drag, and resize layout thrashing.

- Split `scroll-area-utils.ts` into `scroll-area-math.ts` (pure metrics) and `scroll-area-runtime.ts` (per-axis runtime state).
- Cache track padding, minimum thumb size, cross size, and writing direction on resize; batch scroll and pointer drag updates with `requestAnimationFrame`; skip duplicate measurements triggered by drag-induced native scroll events.
- Consolidate `ScrollArea` `useVisibleTask$` calls from multiple `document-ready` tasks down to a single `intersection-observer` task on `ScrollArea.Root` and remove initial `ResizeObserver` teardown/recreate churn.
- Split `tour-overlay.ts` into `tour-geometry.ts`, `tour-target.ts`, and focused helpers inside `tour-overlay.ts`.
- Avoid read-write-read layout thrashing and duplicate spotlight sync on step mount in `Tour`, skip rewriting unchanged inline styles, and throttle centered-step `window` resize updates with `requestAnimationFrame`.
