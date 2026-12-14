---
"@leve-ui/utils": patch
"@leve-ui/dialog": patch
"@leve-ui/drawer": patch
"@leve-ui/popover": patch
"@leve-ui/tooltip": patch
"@leve-ui/hover-card": patch
"@leve-ui/menu": patch
"@leve-ui/toast": patch
"@leve-ui/core": patch
---

Fix overlay cleanup leaks, Tooltip keyboard-focus dismissal, timer/rAF leaks, and consumer ARIA/`tabIndex` overrides:

- `@leve-ui/utils`: Wrap `dialog.close()` / `dialog.hidePopover()` in `try/catch` with `focusScope.destroy()` and `unlockScroll?.()` in `finally` in `openDialogElement`; reset `triggerPressed` on `pointercancel`, clear pending 0ms timers, and strip stale inline positioning styles, CSS variables, and `data-side` / `data-align` attributes on close in `openPopoverElement`.
- `@leve-ui/dialog`, `@leve-ui/drawer`, `@leve-ui/popover`, `@leve-ui/menu`, `@leve-ui/tooltip`: Preserve consumer `aria-label`, `aria-labelledby`, `aria-describedby`, and `tabIndex` overrides, add `tabIndex={props.tabIndex ?? -1}` fallback on `Dialog.Content` and `Drawer.Content`, and support RTL open/close arrow keys in `Menu.SubTrigger` / `Menu.SubContent`.
- `@leve-ui/tooltip`, `@leve-ui/hover-card`, `@leve-ui/menu`, `@leve-ui/toast`: Keep `Tooltip` open while focused on pointer leave, clear pending timers on unmount in `TooltipRoot`, `HoverCardRoot`, and `MenuContextTrigger` (and cancel prior touch timers on multi-touch), change `HoverCard.Content` host element from `<span>` to `<div>`, and cancel pending `requestAnimationFrame` / exit-removal callbacks on unmount in `ToastRoot`.
