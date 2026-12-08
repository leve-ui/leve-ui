import type { UserConfig } from 'vite';

export interface LibraryPackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

export interface LibraryBuildOptions {
  /**
   * `@leve-ui/*` コンポーネント群をこのパッケージの出力にバンドル内包するかどうか（`@leve-ui/core` 用）。
   * `@leve-ui/utils` のルート（純粋 DOM/JS）は引き続き external のまま維持されます。
   */
  bundleComponents?: boolean;
  /**
   * 出力ファイルに `.qwik.mjs` / `.qwik.cjs` 拡張子を付けるかどうかを判定する述語。
   * 既定値は常に `true` です。
   */
  isQwikModule?: (entryName: string, facadeModuleId?: string) => boolean;
}

/**
 * Qwik ライブラリパッケージ共通の Vite 設定を生成します。
 * `@leve-ui/utils` のルートおよび peerDependencies 等は external にし、
 * `@leve-ui/utils/qwik`（および `bundleComponents` 指定時はコンポーネント群）をモジュール分割内包します。
 */
export function defineLibraryConfig(
  pkg: LibraryPackageJson,
  overrides?: UserConfig,
  options?: LibraryBuildOptions,
): UserConfig;

/**
 * アプリ（docs / storybook）で workspace パッケージを src から直接解決するための設定。
 */
export const SOURCE_CONDITION: '@leve-ui/source';
export function sourceResolveConfig(): Pick<UserConfig, 'resolve' | 'ssr'>;
