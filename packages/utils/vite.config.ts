import { defineLibraryConfig } from '@leve-ui/vite-config';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

const QWIK_MODULES = new Set([
  'qwik',
  'calendar-bridge',
  'controllable-state',
  'field',
  'fieldset',
  'form-reset',
  'toolbar',
]);

export default defineConfig(
  defineLibraryConfig(
    pkg,
    {
      build: {
        lib: {
          entry: {
            index: './src/index.ts',
            qwik: './src/qwik.ts',
          },
        },
      },
    },
    {
      isQwikModule: (entryName) => QWIK_MODULES.has(entryName),
    },
  ),
);
