import { resolve } from 'node:path';
import { qwikVite } from '@builder.io/qwik/optimizer';
import { defaultClientConditions, defaultServerConditions, mergeConfig } from 'vite';

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toExternal = (deps = {}, { bundleComponents = false } = {}) => {
  const patterns = [];
  for (const dep of Object.keys(deps)) {
    if (dep === '@leve-ui/utils') {
      // Pure DOM/JS root stays external; `@leve-ui/utils/qwik` is bundled into each Qwik package
      patterns.push(/^@leve-ui\/utils$/);
      continue;
    }
    if (bundleComponents && dep.startsWith('@leve-ui/')) {
      continue;
    }
    patterns.push(new RegExp(`^${escapeRegExp(dep)}(/.*)?$`));
  }
  return patterns;
};

const normalizeSlashes = (p) => p.replace(/\\/g, '/');

const stripModuleExtAndQwik = (p) =>
  p
    .split('?')[0]
    .replace(/\.(?:tsx?|mts|mjs|cjs|js)$/i, '')
    .replace(/\.qwik$/i, '');

/**
 * Maps a Rollup chunk to a deterministic path inside `lib/` without any `node_modules/` segments.
 */
function resolveEntryBasePath(chunkInfo, pkgName, fallbackSrcDir) {
  const rawId = chunkInfo.facadeModuleId ? normalizeSlashes(chunkInfo.facadeModuleId) : undefined;
  const fallbackName = stripModuleExtAndQwik(normalizeSlashes(chunkInfo.name ?? 'chunk'));

  if (!rawId || rawId.startsWith('\0')) {
    const clean = fallbackName
      .replace(/^(\.\.\/)+/, '')
      .replace(/^.*node_modules\//, '')
      .replace(/^_virtual\//, '');
    return clean ? `_internal/${clean}` : '_internal/chunk';
  }

  const cleanId = stripModuleExtAndQwik(rawId);
  const pkgShortName = pkgName?.startsWith('@leve-ui/') ? pkgName.slice('@leve-ui/'.length) : null;

  if (pkgName === '@leve-ui/core') {
    const coreMatch = cleanId.match(/(?:^|\/)packages\/core\/(?:src|lib)\/(.+)$/);
    if (coreMatch) return coreMatch[1];
  } else if (pkgName === '@leve-ui/utils') {
    const utilsMatch = cleanId.match(/(?:^|\/)packages\/utils\/(?:src|lib)\/(.+)$/);
    if (utilsMatch) return utilsMatch[1];
  } else if (pkgShortName) {
    const selfRe = new RegExp(
      `(?:^|/)packages/components/${escapeRegExp(pkgShortName)}/(?:src|lib)/(.+)$`,
    );
    const selfMatch = cleanId.match(selfRe);
    if (selfMatch) return selfMatch[1];
  }

  const componentMatch = cleanId.match(/(?:^|\/)packages\/components\/([^/]+)\/(?:src|lib)\/(.+)$/);
  if (componentMatch) {
    return `components/${componentMatch[1]}/${componentMatch[2]}`;
  }

  const utilsMatch = cleanId.match(/(?:^|\/)packages\/utils\/(?:src|lib)\/(.+)$/);
  if (utilsMatch) {
    return `utils/${utilsMatch[1]}`;
  }

  const normalizedSrc = normalizeSlashes(fallbackSrcDir);
  if (cleanId.startsWith(`${normalizedSrc}/`)) {
    return cleanId.slice(normalizedSrc.length + 1);
  }

  const sanitized = cleanId.replace(/^.*node_modules\//, '').replace(/^\/+/, '');
  return `_internal/${sanitized}`;
}

export const SOURCE_CONDITION = '@leve-ui/source';

/** @type {import('./index').defineLibraryConfig} */
export function defineLibraryConfig(pkg, overrides = {}, options = {}) {
  const { bundleComponents = false, isQwikModule = () => true } = options;
  const fallbackSrcDir = resolve(process.cwd(), 'src');

  const outputPlugin = {
    name: 'leve-ui-lib-output',
    apply: 'build',
    outputOptions(outputOpts) {
      const ext = outputOpts.format === 'es' ? 'mjs' : 'cjs';
      return {
        ...outputOpts,
        entryFileNames: (chunkInfo) => {
          const basePath = resolveEntryBasePath(chunkInfo, pkg.name, fallbackSrcDir);
          const needsQwik = isQwikModule(basePath, chunkInfo.facadeModuleId);
          return `${basePath}${needsQwik ? '.qwik' : ''}.${ext}`;
        },
      };
    },
  };

  return mergeConfig(
    {
      resolve: {
        conditions: [SOURCE_CONDITION, ...defaultClientConditions],
      },
      build: {
        target: 'es2020',
        outDir: 'lib',
        emptyOutDir: true,
        lib: {
          entry: './src/index.ts',
          formats: ['es', 'cjs'],
        },
        rollupOptions: {
          output: {
            preserveModules: true,
            preserveModulesRoot: 'src',
          },
          external: [
            /^node:.*/,
            /^@builder\.io\/qwik(\/.*)?$/,
            ...toExternal(pkg.dependencies, { bundleComponents }),
            ...toExternal(pkg.peerDependencies, { bundleComponents }),
          ],
        },
      },
      plugins: [qwikVite(), outputPlugin],
    },
    overrides,
  );
}

/** @type {import('./index').sourceResolveConfig} */
export function sourceResolveConfig() {
  return {
    resolve: {
      conditions: [SOURCE_CONDITION, ...defaultClientConditions],
    },
    ssr: {
      resolve: {
        conditions: [SOURCE_CONDITION, ...defaultServerConditions],
      },
    },
  };
}
