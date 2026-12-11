#!/usr/bin/env node
/**
 * Verifies packaging boundaries across @leve-ui/utils, @leve-ui/core, and all
 * @leve-ui/<component> packages so every published Qwik package works zero-config
 * with qwikVite()'s direct-dependency findQwikRoots() scan (#287, adr/0043).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const errors = [];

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

function extractModuleSpecifiers(code) {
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

// 1. @leve-ui/utils root exports must be pure DOM/JS with zero runtime @builder.io/qwik references
{
  const utilsDir = join(ROOT, 'packages/utils');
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
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (rel.includes('/node_modules/')) {
      errors.push(`${rel}: must not contain node_modules/`);
    }
    if (!/\.(mjs|cjs)$/.test(file) || /\.qwik\.(mjs|cjs)$/.test(file)) {
      continue;
    }
    const content = readFileSync(file, 'utf8');
    const specs = extractModuleSpecifiers(content);
    for (const spec of specs) {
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
const componentsDir = join(ROOT, 'packages/components');
const componentNames = readdirSync(componentsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const qwikPackageDirs = [
  join(ROOT, 'packages/core'),
  ...componentNames.map((name) => join(componentsDir, name)),
];

for (const pkgDir of qwikPackageDirs) {
  const libDir = join(pkgDir, 'lib');
  const libFiles = walkFiles(libDir);
  if (libFiles.length === 0) {
    errors.push(`${relative(ROOT, libDir)} is empty or missing; run pnpm build first.`);
    continue;
  }
  for (const file of libFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (rel.includes('/node_modules/')) {
      errors.push(`${rel}: must not contain node_modules/`);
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
      }
    }
  }
}

// 3. @leve-ui/core lib-types must be self-contained (no @leve-ui/<component> external refs)
{
  const coreTypesDir = join(ROOT, 'packages/core/lib-types');
  if (!existsSync(join(coreTypesDir, 'index.d.ts'))) {
    errors.push('packages/core/lib-types/index.d.ts is missing.');
  } else {
    for (const file of walkFiles(coreTypesDir)) {
      if (!file.endsWith('.d.ts')) continue;
      const rel = relative(ROOT, file).replace(/\\/g, '/');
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

// 4. @leve-ui/core dependencies must not list individual component packages
{
  const corePkg = JSON.parse(readFileSync(join(ROOT, 'packages/core/package.json'), 'utf8'));
  for (const dep of Object.keys(corePkg.dependencies ?? {})) {
    if (dep.startsWith('@leve-ui/') && dep !== '@leve-ui/utils') {
      errors.push(
        `packages/core/package.json: "${dep}" belongs in devDependencies (components are bundled into @leve-ui/core)`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error('✖ Package boundary check failed:\n');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `✔ Package boundary checks passed (${qwikPackageDirs.length} Qwik packages + @leve-ui/utils).`,
);
