import type { ThemeVars } from 'storybook/theming';
import { create } from 'storybook/theming/create';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'leve-ui-storybook-theme';

const FONT_BASE =
  '"Roboto", "Noto Sans JP", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_CODE = '"Roboto Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const sharedBrand = {
  brandTitle: 'leve-ui',
  brandUrl: 'https://leve-ui.dev',
  brandTarget: '_blank',
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  appBorderRadius: 6,
  inputBorderRadius: 6,
} as const;

export const lightTheme: ThemeVars = create({
  base: 'light',
  ...sharedBrand,
  brandImage: './logo-dark.svg',
  colorPrimary: '#009DFD',
  colorSecondary: '#006CE9',
  appBg: '#F8FAFC',
  appContentBg: '#FFFFFF',
  appHoverBg: '#DAF0FF',
  appPreviewBg: '#FFFFFF',
  appBorderColor: '#E2E8F0',
  textColor: '#0F172A',
  textInverseColor: '#FFFFFF',
  textMutedColor: '#475569',
  barTextColor: '#475569',
  barHoverColor: '#006CE9',
  barSelectedColor: '#006CE9',
  barBg: '#FFFFFF',
  buttonBg: '#F8FAFC',
  buttonBorder: '#E2E8F0',
  booleanBg: '#F1F5F9',
  booleanSelectedBg: '#FFFFFF',
  inputBg: '#FFFFFF',
  inputBorder: '#E2E8F0',
  inputTextColor: '#0F172A',
});

export const darkTheme: ThemeVars = create({
  base: 'dark',
  ...sharedBrand,
  brandImage: './logo-light.svg',
  colorPrimary: '#AC7EF4',
  colorSecondary: '#009DFD',
  appBg: '#1B2045',
  appContentBg: '#151934',
  appHoverBg: '#252C5A',
  appPreviewBg: '#151934',
  appBorderColor: 'rgba(255, 255, 255, 0.12)',
  textColor: '#FFFFFF',
  textInverseColor: '#151934',
  textMutedColor: '#C9DDF0',
  barTextColor: '#C9DDF0',
  barHoverColor: '#4CB8FF',
  barSelectedColor: '#4CB8FF',
  barBg: '#151934',
  buttonBg: '#1B2045',
  buttonBorder: 'rgba(255, 255, 255, 0.12)',
  booleanBg: '#1B2045',
  booleanSelectedBg: '#252C5A',
  inputBg: '#10132A',
  inputBorder: 'rgba(255, 255, 255, 0.12)',
  inputTextColor: '#FFFFFF',
});

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function parseThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : 'system';
}

export function getStorybookTheme(mode: ResolvedTheme): ThemeVars {
  return mode === 'dark' ? darkTheme : lightTheme;
}

export function resolveThemeMode(preference: ThemePreference): ResolvedTheme {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function readUrlThemePreference(): ThemePreference | undefined {
  if (typeof window === 'undefined') return undefined;
  const globalsParam = new URLSearchParams(window.location.search).get('globals');
  if (!globalsParam) return undefined;

  for (const entry of globalsParam.split(';')) {
    const [key, value] = entry.split(':');
    if (key === 'theme' && isThemePreference(value)) {
      return value;
    }
  }

  return undefined;
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

export function writeStoredThemePreference(preference: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage errors (e.g. restricted iframe or private mode)
  }
}

export function readInitialThemePreference(): ThemePreference {
  return readUrlThemePreference() ?? readStoredThemePreference();
}

export function applyDocumentTheme(mode: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
}
