---
"@leve-ui/editable": patch
"@leve-ui/core": patch
---

Skip blur-commit in `Editable.Input` when focus moves to a native reset control (`button[type="reset"]` or `input[type="reset"]`) of the same form, preventing a blur-commit race that could swallow form resets in Firefox or fire spurious `onValueCommit$` callbacks.
