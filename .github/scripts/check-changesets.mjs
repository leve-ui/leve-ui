#!/usr/bin/env node
/**
 * Validates changeset files against repository release policies:
 * 1. Any changeset touching a component package (@leve-ui/<name>) must also
 *    include @leve-ui/core, because component packages are listed in core's
 *    devDependencies and bundled into core at build time (adr/0043).
 * 2. No `major` version bumps are allowed while packages are pre-1.0 (0.x),
 *    because Changesets jumps 0.x straight to 1.0.0 on `major` (adr/0022).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Parses `{ name, bump }` entries from a changeset file's YAML frontmatter. */
export function parseChangesetFrontmatter(content) {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) return [];

  const entries = [];
  for (const line of fmMatch[1].split(/\r?\n/)) {
    const trimmed = line.replace(/\s+#.*$/, '').trim();
    if (!trimmed) continue;
    const m = trimmed.match(
      /^['"]?(@leve-ui\/[^'":\s]+)['"]?\s*:\s*['"]?(patch|minor|major)['"]?$/,
    );
    if (m) {
      entries.push({ name: m[1], bump: m[2] });
    }
  }
  return entries;
}

/** Loads current version strings for all workspace packages under `packages/`. */
export function loadWorkspaceVersions(rootDir) {
  const versions = new Map();
  const candidates = [join(rootDir, 'packages/core'), join(rootDir, 'packages/utils')];
  const componentsDir = join(rootDir, 'packages/components');
  if (existsSync(componentsDir)) {
    for (const entry of readdirSync(componentsDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        candidates.push(join(componentsDir, entry.name));
      }
    }
  }
  for (const dir of candidates) {
    const pkgPath = join(dir, 'package.json');
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (pkg.name && typeof pkg.version === 'string') {
      versions.set(pkg.name, pkg.version);
    }
  }
  return versions;
}

function isPre1Version(version) {
  const m = version.match(/^(\d+)\./);
  return m ? Number(m[1]) < 1 : false;
}

/** Validates all changesets in `rootDir/.changeset/` and returns `{ fileCount, violations }`. */
export function checkChangesets(rootDir = DEFAULT_ROOT) {
  const changesetDir = join(rootDir, '.changeset');
  const componentsDir = join(rootDir, 'packages/components');

  const componentPackages = new Set(
    existsSync(componentsDir)
      ? readdirSync(componentsDir, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => `@leve-ui/${d.name}`)
      : [],
  );

  const versions = loadWorkspaceVersions(rootDir);

  const files = existsSync(changesetDir)
    ? readdirSync(changesetDir)
        .filter((f) => f.endsWith('.md') && f !== 'README.md')
        .sort()
    : [];

  const violations = [];

  for (const file of files) {
    const content = readFileSync(join(changesetDir, file), 'utf8');
    const entries = parseChangesetFrontmatter(content);
    if (entries.length === 0) continue;

    const bumped = new Set(entries.map((e) => e.name));
    const touchedComponents = [...bumped].filter((pkg) => componentPackages.has(pkg));
    if (touchedComponents.length > 0 && !bumped.has('@leve-ui/core')) {
      violations.push({
        type: 'missing-core',
        file,
        touchedComponents,
        message: `.changeset/${file}: bumps ${touchedComponents.join(', ')} without @leve-ui/core`,
      });
    }

    for (const { name, bump } of entries) {
      if (bump !== 'major') continue;
      const version = versions.get(name);
      if (version && isPre1Version(version)) {
        violations.push({
          type: 'pre-1-major',
          file,
          packageName: name,
          version,
          message: `.changeset/${file}: uses "major" bump for pre-1.0 package ${name} (currently ${version}); use "minor" for breaking changes until 1.0 (adr/0022)`,
        });
      }
    }
  }

  return { fileCount: files.length, violations };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { fileCount, violations } = checkChangesets(DEFAULT_ROOT);
  if (violations.length > 0) {
    console.error('✖ Changeset check failed:\n');
    for (const violation of violations) {
      console.error(`  - ${violation.message}`);
    }
    if (violations.some((v) => v.type === 'missing-core')) {
      console.error(
        '\nComponent packages are bundled into @leve-ui/core (and listed in its devDependencies). Add `"@leve-ui/core": patch` (or `minor`) to the changeset.',
      );
    }
    if (violations.some((v) => v.type === 'pre-1-major')) {
      console.error(
        '\nPre-1.0 packages must not use `major` bumps (adr/0022). Change `major` to `minor` for breaking changes.',
      );
    }
    process.exit(1);
  }
  console.log(`✔ Changeset check passed (${fileCount} changeset file(s) checked).`);
}
