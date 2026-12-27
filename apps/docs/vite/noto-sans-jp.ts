import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';

const VIRTUAL_ID = 'virtual:noto-sans-jp-css';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;
const FONT_SUBDIR = 'assets/noto-sans-jp';
const FONT_FILES_PREFIX = `/${FONT_SUBDIR}/`;
const CSS_FILES = ['@fontsource/noto-sans-jp/400.css', '@fontsource/noto-sans-jp/700.css'];

type FontBundle = {
  cssFileName: string;
  cssHref: string;
  css: string;
  filesDir: string;
  woff2Files: string[];
};

const require = createRequire(import.meta.url);

async function buildFontBundle(): Promise<FontBundle> {
  const chunks: string[] = [];
  const woff2Set = new Set<string>();
  let filesDir = '';

  for (const specifier of CSS_FILES) {
    const cssPath = require.resolve(specifier);
    if (!filesDir) {
      filesDir = join(dirname(cssPath), 'files');
    }
    const raw = await readFile(cssPath, 'utf8');
    // Keep only woff2 sources (supported by all browsers supporting light-dark())
    // and point them at our dedicated asset path so Qwik does not globally
    // inject Noto Sans JP stylesheets or preloads into English pages.
    const transformed = raw.replace(
      /url\(\.\/files\/([^)]+\.woff2)\)\s*format\('woff2'\),\s*url\(\.\/files\/[^)]+\.woff\)\s*format\('woff'\)/g,
      (_, file: string) => {
        woff2Set.add(file);
        return `url(${FONT_FILES_PREFIX}${file}) format('woff2')`;
      },
    );
    chunks.push(transformed);
  }

  const css = chunks.join('\n');
  const hash = createHash('sha256').update(css).digest('hex').slice(0, 8);
  const cssFileName = `assets/noto-sans-jp.${hash}.css`;

  return {
    cssFileName,
    cssHref: `/${cssFileName}`,
    css,
    filesDir,
    woff2Files: [...woff2Set],
  };
}

/**
 * Emits `@fontsource/noto-sans-jp/{400,700}.css` and its woff2 subsets outside
 * Rollup's asset bundle so Qwik's automatic head injection does not include
 * Japanese font rules or preloads on English pages.
 */
export function notoSansJpPlugin(): Plugin {
  let config: ResolvedConfig;
  let bundlePromise: Promise<FontBundle> | undefined;
  function getBundle(): Promise<FontBundle> {
    bundlePromise ??= buildFontBundle();
    return bundlePromise;
  }

  return {
    name: 'leve-docs:noto-sans-jp',
    configResolved(resolved) {
      config = resolved;
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    async load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      const bundle = await getBundle();
      return `export const notoSansJpCssHref = ${JSON.stringify(bundle.cssHref)};`;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (!url) return next();
        const bundle = await getBundle();
        if (url === bundle.cssHref) {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          res.end(bundle.css);
          return;
        }
        if (url.startsWith(FONT_FILES_PREFIX) && url.endsWith('.woff2')) {
          const file = url.slice(FONT_FILES_PREFIX.length);
          if (bundle.woff2Files.includes(file)) {
            const data = await readFile(join(bundle.filesDir, file));
            res.setHeader('Content-Type', 'font/woff2');
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            res.end(data);
            return;
          }
        }
        next();
      });
    },
    async writeBundle(options) {
      if (config.build.ssr || !options.dir) return;
      const bundle = await getBundle();
      const outDir = options.dir;
      const fontOutDir = join(outDir, FONT_SUBDIR);
      await mkdir(fontOutDir, { recursive: true });
      await writeFile(join(outDir, bundle.cssFileName), bundle.css, 'utf8');
      await Promise.all(
        bundle.woff2Files.map(async (file) => {
          const data = await readFile(join(bundle.filesDir, file));
          await writeFile(join(fontOutDir, file), data);
        }),
      );
    },
  };
}
