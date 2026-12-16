---
"@leve-ui/menu": patch
"@leve-ui/core": patch
---

Track touch long-press state synchronously via `sync$` in `Menu.ContextTrigger` so rapid touch movement or release before lazy QRLs resume cannot spuriously open the menu or cancel a subsequent long press.
