#!/usr/bin/env node
/**
 * Generates README.md for every component package from its package.json.
 *
 * npm shows the README on the package page. Component READMEs are kept minimal
 * and point to the docs site, which is the single source for usage and API
 * details. `@leve-ui/core` and `@leve-ui/utils` have hand-written READMEs.
 *
 * Usage:
 *   node .github/scripts/package-readmes.mjs           # write READMEs
 *   node .github/scripts/package-readmes.mjs --check   # fail if any README is out of date
 *   node .github/scripts/package-readmes.mjs <name>    # only packages/components/<name>
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const COMPONENTS = join(ROOT, 'packages/components');
const REPO = 'https://github.com/leve-ui/leve-ui';
const LOGO_URL =
  'https://raw.githubusercontent.com/leve-ui/leve-ui/main/.github/assets/logo-dark.svg';

const args = process.argv.slice(2);
const check = args.includes('--check');
const only = args.filter((a) => !a.startsWith('--'));

/** Builds the README for a component package. */
function renderReadme(pkg) {
  return `<!-- Generated from package.json by .github/scripts/package-readmes.mjs. Do not edit. -->

<p align="center">
  <img src="${LOGO_URL}" alt="leve-ui" width="240">
</p>

# ${pkg.name}

${pkg.description}

Part of [leve-ui](https://leve-ui.dev). It ships no CSS: style each part with classes or \`data-*\` attributes.

## Installation

\`\`\`sh
pnpm add ${pkg.name}
\`\`\`

This component is also included in [\`@leve-ui/core\`](https://www.npmjs.com/package/@leve-ui/core), which bundles every component.

## Documentation

Usage, examples, and the API reference: ${pkg.homepage}

## License

[MIT](${REPO}/blob/main/LICENSE)
`;
}

const names =
  only.length > 0
    ? only
    : readdirSync(COMPONENTS, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort();
const stale = [];

for (const name of names) {
  const pkgPath = join(COMPONENTS, name, 'package.json');
  if (!existsSync(pkgPath)) {
    console.error(`✖ ${relative(ROOT, pkgPath)} does not exist`);
    process.exit(1);
  }
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const readmePath = join(COMPONENTS, name, 'README.md');
  const expected = renderReadme(pkg);
  const actual = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : null;
  if (actual === expected) continue;
  if (check) {
    stale.push(relative(ROOT, readmePath));
  } else {
    writeFileSync(readmePath, expected);
    console.log(`  ~ ${relative(ROOT, readmePath)}`);
  }
}

if (check) {
  if (stale.length > 0) {
    console.error('✖ These READMEs are out of date with package.json:\n');
    for (const p of stale) console.error(`  - ${p}`);
    console.error('\nRun `pnpm readme:generate` and commit the result.');
    process.exit(1);
  }
  console.log('✔ Component READMEs are up to date.');
}
