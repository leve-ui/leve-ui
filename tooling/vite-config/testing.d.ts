import type { ViteUserConfig } from 'vitest/config';

export function defineVitestConfig(overrides?: ViteUserConfig): ViteUserConfig;

export interface BrowserTimerStubHost {
  useFakeTimers(): unknown;
  useRealTimers(): unknown;
  stubGlobal(name: string, value: unknown): unknown;
  unstubAllGlobals(): unknown;
}

export interface BrowserTimersHandle {
  scheduledIds: number[];
  clearedIds: number[];
  cleanup(): void;
}

export function installBrowserTimers(vi: BrowserTimerStubHost): BrowserTimersHandle;

export interface DocumentFocusMockOptions {
  /** Attach `doc.defaultView` to `globalThis.window`. */
  patchWindow?: boolean;
  /** Attach `HTMLElement`, `Element`, and `Node` constructors derived from `doc` to `globalThis`. */
  patchElementGlobals?: boolean;
  /** Stub `window.getComputedStyle` when it is missing from the mock DOM view. */
  stubComputedStyle?: boolean;
  /** Proxy `el.style` so CSS custom properties (`--*`) work on Qwik's mock DOM. */
  proxyCustomProperties?: boolean;
}

export interface DocumentFocusMockHandle {
  getActiveElement(): HTMLElement | null;
  setActiveElement(el: HTMLElement | null): void;
  resetActiveElement(): void;
  restore(): void;
}

export function installDocumentFocusMock(
  doc: Document,
  options?: DocumentFocusMockOptions,
): DocumentFocusMockHandle;

export interface KeyDownOptions {
  shiftKey?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isComposing?: boolean;
}

export function dispatchKeyDown(
  doc: Document,
  target: EventTarget,
  key: string,
  options?: KeyDownOptions,
): KeyboardEvent;
