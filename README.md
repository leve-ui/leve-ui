<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/logo-light.svg">
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/logo-dark.svg">
    <img src="./.github/assets/logo-dark.svg" alt="leve-ui" width="320">
  </picture>
</h1>

<p align="center">Headless, WAI-ARIA compliant UI components for Qwik. Bring your own styles.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@leve-ui/core"><img src="https://img.shields.io/npm/v/@leve-ui/core.svg" alt="npm version"></a>
  <a href="https://github.com/leve-ui/leve-ui/actions/workflows/ci.yml"><img src="https://github.com/leve-ui/leve-ui/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://leve-ui.dev">Documentation</a> ·
  <a href="https://storybook.leve-ui.dev">Storybook</a> ·
  <a href="https://x.com/leve_ui">X (@leve_ui)</a>
</p>

## Features

- **Accessible** — Every component follows the [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/), including keyboard interaction and focus management, verified by E2E tests.
- **Unstyled** — Components ship no CSS. Each DOM element is a separate part you can style with classes or `data-*` attributes.
- **Install only what you use** — Every component is its own package, so your project only gets the components you install.
- **Built for Qwik & Web Standards** — Resumable, SSR-friendly, written with `component$`, and renders overlays in the browser's native top layer (`<dialog>` and the Popover API).

## Installation

Install everything at once:

```sh
pnpm add @leve-ui/core
```

Or install only the components you need:

```sh
pnpm add @leve-ui/avatar @leve-ui/dialog
```

Both expose the same API. Individual packages keep components you don't use out of your dependencies entirely — handy when you combine leve-ui with another component library. leve-ui requires Qwik 1.x (`@builder.io/qwik`).

## Quick start

```tsx
import { component$ } from '@builder.io/qwik';
import { Avatar } from '@leve-ui/core';

export default component$(() => (
  <Avatar.Root class="avatar">
    <Avatar.Image src="/me.png" alt="Jane Doe" />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
));
```

Every part renders a single element with `data-leve-*` and `data-state` attributes. Style them however you like:

```css
.avatar [data-leve-avatar-fallback] { /* ... */ }
.avatar [data-leve-avatar-image][data-state='loaded'] { /* ... */ }
```

See [Getting started](https://leve-ui.dev/overview/getting-started/) and [Styling](https://leve-ui.dev/overview/styling/) for more.

## Components

leve-ui covers everything from simple parts like Avatar and Separator to overlays (Dialog, Popover, Menu), form controls (Checkbox, Slider, Number Input), and collections (Listbox, Combobox, Select, Tree View). Browse them all, with live examples and API references, at **[leve-ui.dev/components](https://leve-ui.dev/components/)**. The [roadmap](https://leve-ui.dev/overview/roadmap/) lists what's coming next.

## Inspirations

The component API design — composable parts, `data-state` styling hooks, and polymorphic `as` props — is inspired by [Ark UI](https://ark-ui.com/), [Base UI](https://base-ui.com/), and [Radix UI](https://www.radix-ui.com/), built from the ground up for Qwik's resumability and native web platform features.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.

Design decisions are recorded in [`adr/`](./adr/README.md).

## License

[MIT](./LICENSE)
