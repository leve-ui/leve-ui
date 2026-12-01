import { render as renderQwik } from '@builder.io/qwik';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import type { DocsContextProps, Parameters, RenderContext } from 'storybook/internal/types';
import type { Decorator, Preview, QwikRenderer } from 'storybook-framework-qwik';
import './preview.css';
import {
  applyDocumentTheme,
  getStorybookTheme,
  parseThemePreference,
  readInitialThemePreference,
  readStoredThemePreference,
  resolveThemeMode,
  type ThemePreference,
} from './theme';

let containerSeq = 0;
let currentThemePreference: ThemePreference = readInitialThemePreference();

applyDocumentTheme(resolveThemeMode(currentThemePreference));

const darkMediaQuery =
  typeof window !== 'undefined' ? window.matchMedia?.('(prefers-color-scheme: dark)') : undefined;

darkMediaQuery?.addEventListener('change', () => {
  if (currentThemePreference === 'system') {
    applyDocumentTheme(resolveThemeMode('system'));
  }
});

let cleanupDocsThemeListeners: (() => void) | undefined;

const createThemedDocsRenderer = async () => {
  const { DocsRenderer } = await import('@storybook/addon-docs');
  const inner = new DocsRenderer<QwikRenderer<unknown>>();

  return {
    render: (
      context: DocsContextProps<QwikRenderer<unknown>>,
      docsParameter: Parameters,
      element: HTMLElement,
    ) => {
      cleanupDocsThemeListeners?.();
      cleanupDocsThemeListeners = undefined;

      try {
        const story = context.storyById();
        const storyTheme = context.getStoryContext(story).globals.theme;
        if (storyTheme !== undefined) {
          currentThemePreference = parseThemePreference(storyTheme);
        }
      } catch {
        // Ignore when no primary story is defined (e.g. unattached MDX)
      }

      let renderedMode = resolveThemeMode(currentThemePreference);
      applyDocumentTheme(renderedMode);

      let disposed = false;

      const syncDocsTheme = () => {
        if (disposed) return;
        const nextMode = resolveThemeMode(currentThemePreference);
        if (nextMode === renderedMode) return;
        renderedMode = nextMode;
        applyDocumentTheme(nextMode);
        void inner
          .render(context, { ...docsParameter, theme: getStorybookTheme(nextMode) }, element)
          .catch(() => {});
      };

      const onGlobalsUpdated = ({ globals }: { globals?: Record<string, unknown> }) => {
        if (globals && 'theme' in globals) {
          currentThemePreference = parseThemePreference(globals.theme);
        }
        syncDocsTheme();
      };

      const onMediaChange = () => {
        if (currentThemePreference === 'system') {
          syncDocsTheme();
        }
      };

      context.channel.on(GLOBALS_UPDATED, onGlobalsUpdated);
      darkMediaQuery?.addEventListener('change', onMediaChange);

      cleanupDocsThemeListeners = () => {
        disposed = true;
        context.channel.off(GLOBALS_UPDATED, onGlobalsUpdated);
        darkMediaQuery?.removeEventListener('change', onMediaChange);
      };

      return inner.render(
        context,
        { ...docsParameter, theme: getStorybookTheme(renderedMode) },
        element,
      );
    },
    unmount: (element: HTMLElement) => {
      cleanupDocsThemeListeners?.();
      cleanupDocsThemeListeners = undefined;
      inner.unmount(element);
    },
  };
};

/**
 * Storybook Docs ページでは複数のストーリーが同じドキュメント上に別々の Qwik コンテナとして
 * マウントされる。`q:base` が未設定だと全コンテナの `useId()` が同じ値を返し、`<label for>` や
 * ARIA 参照が先頭ストーリーの要素に解決されてしまう（#271）。
 * 各コンテナに一意な `q:base` を付与して `useId()` のハッシュを分離する。
 * `globals.duplicateIds` が true のときはあえて付与せず、複数コンテナ重複 ID テスト（#167）に使う。
 */
export const renderToCanvas = async (
  { id, storyFn, showMain, storyContext }: RenderContext<QwikRenderer<unknown>>,
  canvasElement: QwikRenderer<unknown>['canvasElement'],
) => {
  const container = document.createElement('div');
  if (!storyContext.globals.duplicateIds) {
    container.setAttribute('q:base', `/#${id}-${++containerSeq}`);
  }
  canvasElement.replaceChildren(container);
  await renderQwik(container, storyFn());
  showMain();
};

const withTheme: Decorator = (Story, { globals }) => {
  currentThemePreference = parseThemePreference(globals.theme);
  applyDocumentTheme(resolveThemeMode(currentThemePreference));
  return Story();
};

/**
 * E2E でフォーカスの出入り（Tab で入る・抜ける、無効な要素を飛ばす）を確かめるため、
 * ストーリーの前後にボタンを置く。demo は docs サイトにも載るので demo には書かず、
 * URL に `&globals=focusGuards:!true` を付けたときだけ有効にする（apps/e2e/tests/story.ts）。
 */
const withFocusGuards: Decorator = (Story, { globals }) => {
  if (!globals.focusGuards) return Story();

  return (
    <>
      <button type="button">Before</button>
      {Story()}
      <button type="button">After</button>
    </>
  );
};

const preview: Preview = {
  // すべてのコンポーネントに Docs ページを自動生成する
  tags: ['autodocs'],
  decorators: [withTheme, withFocusGuards],
  globalTypes: {
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'system', icon: 'browser', title: 'System' },
          { value: 'light', icon: 'sun', title: 'Light' },
          { value: 'dark', icon: 'moon', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { focusGuards: false, duplicateIds: false, theme: readStoredThemePreference() },
  parameters: {
    layout: 'centered',
    backgrounds: { disable: true },
    docs: {
      theme: getStorybookTheme(resolveThemeMode(currentThemePreference)),
      renderer: createThemedDocsRenderer,
    },
  },
};

export default preview;
