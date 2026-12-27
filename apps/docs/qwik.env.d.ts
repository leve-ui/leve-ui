// This file can be used to add references for global types like `vite/client`.

// Add global `vite/client` types. For more info, see: https://vitejs.dev/guide/features#client-types
/// <reference types="vite/client" />

// Source files highlighted with shiki at build time (vite/highlight.ts)
declare module '*?highlight' {
  const html: string;
  export default html;
}

// Route-scoped Noto Sans JP stylesheet emitted by vite/noto-sans-jp.ts
declare module 'virtual:noto-sans-jp-css' {
  export const notoSansJpCssHref: string;
}
