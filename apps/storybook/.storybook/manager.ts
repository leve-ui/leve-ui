import { GLOBALS_UPDATED, SET_GLOBALS, UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/manager-api';
import {
  applyDocumentTheme,
  getStorybookTheme,
  parseThemePreference,
  readInitialThemePreference,
  resolveThemeMode,
  type ThemePreference,
  writeStoredThemePreference,
} from './theme';

const initialPreference = readInitialThemePreference();
const initialMode = resolveThemeMode(initialPreference);

applyDocumentTheme(initialMode);

addons.setConfig({
  theme: getStorybookTheme(initialMode),
});

addons.register('leve-ui/theme', (api) => {
  let currentPreference = initialPreference;
  let currentMode = initialMode;

  const syncTheme = (preference: ThemePreference) => {
    currentPreference = preference;
    const nextMode = resolveThemeMode(preference);
    if (nextMode !== currentMode) {
      currentMode = nextMode;
      applyDocumentTheme(nextMode);
      api.setOptions({ theme: getStorybookTheme(nextMode) });
    }
  };

  api.on(UPDATE_GLOBALS, ({ globals }: { globals?: Record<string, unknown> }) => {
    if (globals && 'theme' in globals) {
      const preference = parseThemePreference(globals.theme);
      writeStoredThemePreference(preference);
      syncTheme(preference);
    }
  });

  const handlePreviewGlobals = ({ globals }: { globals?: Record<string, unknown> }) => {
    if (globals && 'theme' in globals) {
      syncTheme(parseThemePreference(globals.theme));
    }
  };

  api.on(SET_GLOBALS, handlePreviewGlobals);
  api.on(GLOBALS_UPDATED, handlePreviewGlobals);

  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (currentPreference === 'system') {
      syncTheme('system');
    }
  });
});
