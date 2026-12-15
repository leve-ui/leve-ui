---
"@leve-ui/utils": minor
"@leve-ui/dialog": patch
"@leve-ui/drawer": patch
"@leve-ui/popover": patch
"@leve-ui/tooltip": patch
"@leve-ui/hover-card": minor
"@leve-ui/menu": patch
"@leve-ui/toast": patch
"@leve-ui/core": minor
---

Fix overlay cleanup leaks, Tooltip keyboard-focus handling, timer/rAF leaks, RTL submenu placement, and `HoverCard` HTML nesting:

- `@leve-ui/utils`: Wrap `dialog.close()` / `dialog.hidePopover()` in `try/catch` with `focusScope.destroy()` and `unlockScroll?.()` in `finally` in `openDialogElement`; track `pointerup` / `pointercancel` on `document` in `openPopoverElement`, clear pending 0ms timers, and strip stale inline positioning styles, CSS variables, and `data-side` / `data-align` after `hidePopover()`; export shared `getDirection` and `isRtl` DOM helpers.
- `@leve-ui/hover-card`, `@leve-ui/core`: Breaking (pre-1.0) change changing `HoverCard.Root` and `HoverCard.Content` host elements from `<span>` (`PropsOf<'span'>`) to `<div>` (`PropsOf<'div'>`) for valid HTML nesting of block content, and clear pending delay timers on unmount while skipping redundant timers.
- `@leve-ui/dialog`, `@leve-ui/drawer`, `@leve-ui/popover`, `@leve-ui/menu`, `@leve-ui/tooltip`: Preserve consumer `aria-label`, `aria-labelledby`, `aria-describedby`, and `tabIndex` overrides, add `tabIndex={props.tabIndex ?? -1}` fallback on `Dialog.Content` and `Drawer.Content`.
- `@leve-ui/tooltip`, `@leve-ui/menu`, `@leve-ui/toast`: Keep `Tooltip` open on pointer leave only for keyboard/programmatic focus (closing properly after pointer clicks and clearing pending timers on unmount), support RTL submenu default placement (`left`) and open/close arrow keys with horizontal scroll prevention in `Menu.SubTrigger` / `Menu.SubContent`, ignore non-primary touches and clear long-press timers on unmount in `MenuContextTrigger`, and cancel pending `requestAnimationFrame` / exit-removal callbacks on unmount in `ToastRoot`.
