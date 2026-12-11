#!/usr/bin/env node
/**
 * Ensures any changeset touching a component package (@leve-ui/<name>) also
 * includes @leve-ui/core, because component packages are listed in core's
 * devDependencies (not dependencies) and are bundled into core at build time.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const changesetDir = join(ROOT, '.changeset');
const componentsDir = join(ROOT, 'packages/components');

const componentPackages = new Set(
  readdirSync(componentsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `@leve-ui/${d.name}`),
);

const files = existsSync(changesetDir)
  ? readdirSync(changesetDir)
      .filter((f) => f.endsWith('.md') && f !== 'README.md')
      .sort()
  : [];

const violations = [];

for (const file of files) {
  const content = readFileSync(join(changesetDir, file), 'utf8');
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) continue;

  const bumped = new Set();
  for (const line of fmMatch[1].split(/\r?\n/)) {
    const m = line.match(/^\s*['"]?(@leve-ui\/[^'":\s]+)['"]?\s*:/);
    if (m) bumped.add(m[1]);
  }

  const touchedComponents = [...bumped].filter((pkg) => componentPackages.has(pkg));
  if (touchedComponents.length > 0 && !bumped.has('@leve-ui/core')) {
    violations.push({ file, touchedComponents });
  }
}

if (violations.length > 0) {
  console.error('✖ Changeset check failed:\n');
  for (const { file, touchedComponents } of violations) {
    console.error(
      `  - .changeset/${file}: bumps ${touchedComponents.join(', ')} without @leve-ui/core`,
    );
  }
  console.error(
    '\nComponent packages are bundled into @leve-ui/core (and listed in its devDependencies). Add `"@leve-ui/core": patch` (or `minor`) to the changeset.',
  );
  process.exit(1);
}

console.log(`✔ Changeset check passed (${files.length} changeset file(s) checked).`);
