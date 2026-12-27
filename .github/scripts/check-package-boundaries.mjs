#!/usr/bin/env node
/**
 * Verifies packaging boundaries across @leve-ui/utils, @leve-ui/core, and all
 * @leve-ui/<component> packages so every published Qwik package works zero-config
 * with qwikVite()'s direct-dependency findQwikRoots() scan (#287, adr/0043).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

export function extractModuleSpecifiers(code) {
  const specs = [];
  const patterns = [
    /(?:^|[;\s])(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?(['"])([^'"]+)\1/gm,
    /\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g,
    /\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g,
  ];
  for (const re of patterns) {
    for (const match of code.matchAll(re)) {
      specs.push(match[2]);
    }
  }
  return specs;
}

/** Returns the package name for a bare module specifier, or null for relative/builtin/virtual specs. */
export function getBarePackageName(specifier) {
  if (
    !specifier ||
    specifier.startsWith('./') ||
    specifier.startsWith('../') ||
    specifier.startsWith('/') ||
    specifier.startsWith('#') ||
    specifier.startsWith('node:') ||
    specifier.startsWith('virtual:') ||
    isBuiltin(specifier)
  ) {
    return null;
  }
  if (specifier.startsWith('@')) {
    const parts = specifier.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split('/')[0];
}

function unquoteYamlScalar(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed.replace(/\s+#.*$/, '').trim();
}

/** Minimal parser for pnpm-workspace.yaml catalog / catalogs sections (no external deps). */
export function loadWorkspaceCatalogs(rootDir) {
  const catalogs = { default: {} };
  const workspacePath = join(rootDir, 'pnpm-workspace.yaml');
  if (!existsSync(workspacePath)) return catalogs;

  const lines = readFileSync(workspacePath, 'utf8').split(/\r?\n/);
  let section = null;
  let activeCatalog = null;

  for (const line of lines) {
    if (/^\s*($|#)/.test(line)) continue;

    // Top-level key
    if (/^[^\s#]/.test(line)) {
      const m = line.match(/^([A-Za-z0-9_-]+):\s*(?:#.*)?$/);
      if (m?.[1] === 'catalog') {
        section = 'catalog';
        activeCatalog = 'default';
      } else if (m?.[1] === 'catalogs') {
        section = 'catalogs';
        activeCatalog = null;
      } else {
        section = null;
        activeCatalog = null;
      }
      continue;
    }

    if (section === 'catalog') {
      const kv = line.match(/^\s{2}(.+?):\s+(.+)$/);
      if (kv) {
        catalogs.default[unquoteYamlScalar(kv[1])] = unquoteYamlScalar(kv[2]);
      }
      continue;
    }

    if (section === 'catalogs') {
      const nameMatch = line.match(/^\s{2}([A-Za-z0-9_.-]+):\s*(?:#.*)?$/);
      if (nameMatch) {
        activeCatalog = nameMatch[1];
        catalogs[activeCatalog] ??= {};
        continue;
      }
      const kv = line.match(/^\s{4}(.+?):\s+(.+)$/);
      if (kv && activeCatalog) {
        catalogs[activeCatalog][unquoteYamlScalar(kv[1])] = unquoteYamlScalar(kv[2]);
      }
    }
  }

  return catalogs;
}

/** Resolves pnpm catalog: specifiers to concrete semver ranges. */
export function resolveDependencySpec(depName, rawSpec, catalogs) {
  if (typeof rawSpec !== 'string') return null;
  if (!rawSpec.startsWith('catalog:')) return rawSpec;
  const catalogName = rawSpec.slice('catalog:'.length).trim() || 'default';
  const entry = catalogs?.[catalogName]?.[depName];
  return entry ?? null;
}

const INF = [Number.POSITIVE_INFINITY, 0, 0];

function parseVersionTuple(v) {
  const m = v.trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareTuples(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function parseSingleBound(range) {
  const s = range.trim();
  if (!s) return null;

  const exact = parseVersionTuple(s);
  if (exact) {
    return { min: exact, max: [exact[0], exact[1], exact[2] + 1], maxInclusive: false };
  }

  if (s.startsWith('^')) {
    const v = parseVersionTuple(s.slice(1));
    if (!v) return null;
    if (v[0] > 0) return { min: v, max: [v[0] + 1, 0, 0], maxInclusive: false };
    if (v[1] > 0) return { min: v, max: [0, v[1] + 1, 0], maxInclusive: false };
    return { min: v, max: [0, 0, v[2] + 1], maxInclusive: false };
  }

  if (s.startsWith('~')) {
    const v = parseVersionTuple(s.slice(1));
    if (!v) return null;
    return { min: v, max: [v[0], v[1] + 1, 0], maxInclusive: false };
  }

  const gteLt = s.match(/^>=\s*(\d+\.\d+\.\d+)\s+<\s*(\d+\.\d+\.\d+)$/);
  if (gteLt) {
    const min = parseVersionTuple(gteLt[1]);
    const max = parseVersionTuple(gteLt[2]);
    if (!min || !max) return null;
    return { min, max, maxInclusive: false };
  }

  if (s.startsWith('>=')) {
    const min = parseVersionTuple(s.slice(2));
    if (!min) return null;
    return { min, max: INF, maxInclusive: false };
  }

  return null;
}

/**
 * Returns true when every version permitted by `coreSpec` satisfies `componentSpec`
 * (after resolving any `catalog:` references).
 */
export function areRangesCompatible(depName, coreRawSpec, componentRawSpec, catalogs = {}) {
  const coreSpec = resolveDependencySpec(depName, coreRawSpec, catalogs);
  const componentSpec = resolveDependencySpec(depName, componentRawSpec, catalogs);
  if (!coreSpec || !componentSpec) return false;
  if (coreSpec === componentSpec) return true;
  if (componentSpec === '*') return coreSpec !== '*';
  if (coreSpec === '*') return false;

  const coreInterval = parseSingleBound(coreSpec);
  const compInterval = parseSingleBound(componentSpec);
  if (!coreInterval || !compInterval) return false;

  return (
    compareTuples(coreInterval.min, compInterval.min) >= 0 &&
    compareTuples(coreInterval.max, compInterval.max) <= 0
  );
}

/** Runs all packaging boundary checks against `rootDir` and returns an array of error strings. */
export function checkPackageBoundaries(rootDir = DEFAULT_ROOT) {
  const errors = [];
  const catalogs = loadWorkspaceCatalogs(rootDir);

  // 1. @leve-ui/utils root exports must be pure DOM/JS with zero runtime @builder.io/qwik references
  {
    const utilsDir = join(rootDir, 'packages/utils');
    const pkg = JSON.parse(readFileSync(join(utilsDir, 'package.json'), 'utf8'));
    const dot = pkg.exports?.['.'];
    if (dot?.import !== './lib/index.mjs' || dot?.require !== './lib/index.cjs') {
      errors.push(
        `packages/utils/package.json exports["."] must point to ./lib/index.mjs and ./lib/index.cjs (got ${JSON.stringify(dot)})`,
      );
    }
    if (pkg.qwik !== './lib/qwik.qwik.mjs') {
      errors.push(
        `packages/utils/package.json "qwik" must point to ./lib/qwik.qwik.mjs (got ${pkg.qwik})`,
      );
    }

    const libFiles = walkFiles(join(utilsDir, 'lib'));
    if (libFiles.length === 0) {
      errors.push('packages/utils/lib is empty or missing; run pnpm build first.');
    }
    for (const file of libFiles) {
      const rel = relative(rootDir, file).replace(/\\/g, '/');
      if (rel.includes('/node_modules/')) {
        errors.push(`${rel}: must not contain node_modules/`);
      }
      if (!/\.(mjs|cjs)$/.test(file) || /\.qwik\.(mjs|cjs)$/.test(file)) {
        continue;
      }
      const content = readFileSync(file, 'utf8');
      for (const spec of extractModuleSpecifiers(content)) {
        if (spec === '@builder.io/qwik' || spec.startsWith('@builder.io/qwik/')) {
          errors.push(`${rel}: non-qwik utils module imports "${spec}" at runtime`);
        }
      }
      if (/(?:^|[^\w$])(?:component|useTask|useVisibleTask|useComputed)?\$\s*\(/.test(content)) {
        errors.push(`${rel}: non-qwik utils module contains an untransformed Qwik $() call`);
      }
    }
  }

  // 2. @leve-ui/core and all @leve-ui/<component> packages must emit self-contained .qwik.* files
  //    with every bare specifier declared in dependencies/peerDependencies (and no _internal/ bundling)
  const componentsDir = join(rootDir, 'packages/components');
  const componentNames = existsSync(componentsDir)
    ? readdirSync(componentsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  const qwikPackageDirs = [
    join(rootDir, 'packages/core'),
    ...componentNames.map((name) => join(componentsDir, name)),
  ];

  for (const pkgDir of qwikPackageDirs) {
    const pkgPath = join(pkgDir, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    const declaredRuntimeDeps = new Set([
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.peerDependencies ?? {}),
    ]);
    const isCore = pkgDir === join(rootDir, 'packages/core');

    const libDir = join(pkgDir, 'lib');
    const libFiles = walkFiles(libDir);
    if (libFiles.length === 0) {
      errors.push(`${relative(rootDir, libDir)} is empty or missing; run pnpm build first.`);
      continue;
    }
    for (const file of libFiles) {
      const rel = relative(rootDir, file).replace(/\\/g, '/');
      if (rel.includes('/node_modules/')) {
        errors.push(`${rel}: must not contain node_modules/`);
      }
      if (isCore && rel.includes('/_internal/')) {
        errors.push(
          `${rel}: silent bundling into packages/core/lib/_internal/ is forbidden; declare the dependency in packages/core/package.json instead`,
        );
      }
      if (!/\.qwik\.(mjs|cjs)$/.test(file)) {
        errors.push(`${rel}: Qwik package output must end with .qwik.mjs or .qwik.cjs`);
        continue;
      }
      const content = readFileSync(file, 'utf8');
      for (const spec of extractModuleSpecifiers(content)) {
        if (spec.startsWith('@leve-ui/') && spec !== '@leve-ui/utils') {
          errors.push(
            `${rel}: runtime import "${spec}" is forbidden (only pure-JS "@leve-ui/utils" may be imported externally)`,
          );
          continue;
        }
        const barePkg = getBarePackageName(spec);
        if (barePkg && !declaredRuntimeDeps.has(barePkg)) {
          errors.push(
            `${rel}: bare runtime import "${spec}" (package "${barePkg}") is not declared in ${relative(rootDir, pkgPath).replace(/\\/g, '/')} dependencies or peerDependencies`,
          );
        }
      }
    }
  }

  // 3. @leve-ui/core lib-types must be self-contained (no @leve-ui/<component> external refs)
  {
    const coreTypesDir = join(rootDir, 'packages/core/lib-types');
    if (!existsSync(join(coreTypesDir, 'index.d.ts'))) {
      errors.push('packages/core/lib-types/index.d.ts is missing.');
    } else {
      for (const file of walkFiles(coreTypesDir)) {
        if (!file.endsWith('.d.ts')) continue;
        const rel = relative(rootDir, file).replace(/\\/g, '/');
        const content = readFileSync(file, 'utf8');
        for (const spec of extractModuleSpecifiers(content)) {
          if (
            spec.startsWith('@leve-ui/') &&
            spec !== '@leve-ui/utils' &&
            spec !== '@leve-ui/utils/qwik'
          ) {
            errors.push(`${rel}: declaration must not reference external "${spec}"`);
          }
        }
      }
    }
  }

  // 4. @leve-ui/core dependencies must not list individual component packages,
  //    and must declare every third-party runtime dep used by components with a compatible range
  {
    const corePkg = JSON.parse(readFileSync(join(rootDir, 'packages/core/package.json'), 'utf8'));
    const coreDeps = corePkg.dependencies ?? {};

    for (const dep of Object.keys(coreDeps)) {
      if (dep.startsWith('@leve-ui/') && dep !== '@leve-ui/utils') {
        errors.push(
          `packages/core/package.json: "${dep}" belongs in devDependencies (components are bundled into @leve-ui/core)`,
        );
      }
    }

    for (const name of componentNames) {
      const compPkgPath = join(componentsDir, name, 'package.json');
      if (!existsSync(compPkgPath)) continue;
      const compPkg = JSON.parse(readFileSync(compPkgPath, 'utf8'));
      for (const [dep, compSpec] of Object.entries(compPkg.dependencies ?? {})) {
        if (dep.startsWith('@leve-ui/')) continue;
        const coreSpec = coreDeps[dep];
        if (!coreSpec) {
          errors.push(
            `packages/core/package.json: missing third-party runtime dependency "${dep}" required by ${compPkg.name} (${compSpec})`,
          );
          continue;
        }
        if (!areRangesCompatible(dep, coreSpec, compSpec, catalogs)) {
          const resolvedCore = resolveDependencySpec(dep, coreSpec, catalogs) ?? coreSpec;
          const resolvedComp = resolveDependencySpec(dep, compSpec, catalogs) ?? compSpec;
          errors.push(
            `packages/core/package.json: dependency "${dep}" range "${coreSpec}" (resolved "${resolvedCore}") is not compatible with ${compPkg.name} "${compSpec}" (resolved "${resolvedComp}")`,
          );
        }
      }
    }
  }

  return { errors, qwikPackageCount: qwikPackageDirs.length };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { errors, qwikPackageCount } = checkPackageBoundaries(DEFAULT_ROOT);
  if (errors.length > 0) {
    console.error('✖ Package boundary check failed:\n');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `✔ Package boundary checks passed (${qwikPackageCount} Qwik packages + @leve-ui/utils).`,
  );
}
