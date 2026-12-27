---
"@leve-ui/avatar": patch
"@leve-ui/core": patch
---

Use runtime `getPlatform().isServer` instead of build-time `isServer` in `Avatar.Root` so `onStatusChange$` fires in browsers and Vitest `createDOM()` while remaining skipped during SSR, and track `props.src` on the reactive props proxy in `Avatar.Image` so dynamic `src` updates reset loading status.
