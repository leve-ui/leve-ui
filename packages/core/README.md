<p align="center">
  <img src="https://raw.githubusercontent.com/leve-ui/leve-ui/main/.github/assets/logo-dark.svg" alt="leve-ui" width="240">
</p>

# @leve-ui/core

Headless, WAI-ARIA compliant UI components for Qwik. Bring your own styles.

This package bundles every leve-ui component while preserving per-part tree-shaking. Implementations live in the individual `@leve-ui/*` packages, so both expose exactly the same API.

[Documentation](https://leve-ui.dev) · [Components](https://leve-ui.dev/components/) · [Storybook](https://storybook.leve-ui.dev) · [GitHub](https://github.com/leve-ui/leve-ui)

## Features

- **Accessible**: every component follows the [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/), including keyboard interaction and focus management.
- **Unstyled**: no CSS is shipped. Each DOM element is a separate part you can style with classes or `data-*` attributes.
- **Built for Qwik**: resumable and SSR-friendly. Overlays render in the browser's native top layer (`<dialog>` and the Popover API).

## Installation

```sh
pnpm add @leve-ui/core
```

Requires Qwik 1.x (`@builder.io/qwik`) as a peer dependency.

## Usage

Components are namespaces of parts:

```tsx
import { component$ } from '@builder.io/qwik';
import { Dialog } from '@leve-ui/core';

export default component$(() => (
  <Dialog.Root>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Content class="dialog">
      <Dialog.Title>Edit profile</Dialog.Title>
      <Dialog.Description>Make changes to your profile.</Dialog.Description>
      <Dialog.Close>Close</Dialog.Close>
    </Dialog.Content>
  </Dialog.Root>
));
```

Style the parts with your own classes, or target their data attributes:

```css
.dialog[data-state='open'] { /* ... */ }
```

See [Getting started](https://leve-ui.dev/overview/getting-started/) and [Styling](https://leve-ui.dev/overview/styling/) for details.

## `@leve-ui/core` or individual packages?

| | `@leve-ui/core` | `@leve-ui/<name>` |
| --- | --- | --- |
| Install | One package for everything | Only the components you use |
| API | Same | Same |
| Bundle size | Same (unused components are tree-shaken) | Same |

Individual packages (for example [`@leve-ui/dialog`](https://www.npmjs.com/package/@leve-ui/dialog)) keep components you don't use out of your dependencies entirely, which helps when you combine leve-ui with another component library.

## License

[MIT](https://github.com/leve-ui/leve-ui/blob/main/LICENSE)
