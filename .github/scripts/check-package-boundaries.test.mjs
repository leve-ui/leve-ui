import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import {
  areRangesCompatible,
  checkPackageBoundaries,
  getBarePackageName,
  loadWorkspaceCatalogs,
  resolveDependencySpec,
} from './check-package-boundaries.mjs';

const tempDirs = [];

function createFixture({
  workspaceYaml = '',
  utilsPkg,
  utilsLib = {
    'index.mjs': 'export const helper = () => 1;\n',
    'index.cjs': 'exports.helper = () => 1;\n',
  },
  corePkg,
  coreLib = {
    'index.qwik.mjs':
      "import { component$ } from '@builder.io/qwik';\nexport const X = component$(() => null);\n",
  },
  coreTypes = { 'index.d.ts': 'export type X = string;\n' },
  components = {},
} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'leve-boundaries-'));
  tempDirs.push(root);

  const writeFile = (rel, content) => {
    const full = join(root, rel);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content);
  };

  if (workspaceYaml) writeFile('pnpm-workspace.yaml', workspaceYaml);

  writeFile(
    'packages/utils/package.json',
    JSON.stringify(
      utilsPkg ?? {
        name: '@leve-ui/utils',
        version: '0.1.0',
        qwik: './lib/qwik.qwik.mjs',
        exports: { '.': { import: './lib/index.mjs', require: './lib/index.cjs' } },
      },
    ),
  );
  for (const [name, content] of Object.entries(utilsLib)) {
    writeFile(`packages/utils/lib/${name}`, content);
  }

  writeFile(
    'packages/core/package.json',
    JSON.stringify(
      corePkg ?? {
        name: '@leve-ui/core',
        version: '0.1.0',
        dependencies: { '@leve-ui/utils': 'workspace:*' },
        peerDependencies: { '@builder.io/qwik': '^1.20.4' },
      },
    ),
  );
  for (const [name, content] of Object.entries(coreLib)) {
    writeFile(`packages/core/lib/${name}`, content);
  }
  for (const [name, content] of Object.entries(coreTypes)) {
    writeFile(`packages/core/lib-types/${name}`, content);
  }

  for (const [compName, comp] of Object.entries(components)) {
    writeFile(
      `packages/components/${compName}/package.json`,
      JSON.stringify(
        comp.pkg ?? {
          name: `@leve-ui/${compName}`,
          version: '0.1.0',
          dependencies: { '@leve-ui/utils': 'workspace:*' },
          peerDependencies: { '@builder.io/qwik': '^1.20.4' },
        },
      ),
    );
    const lib = comp.lib ?? {
      'index.qwik.mjs':
        "import { component$ } from '@builder.io/qwik';\nexport const C = component$(() => null);\n",
    };
    for (const [name, content] of Object.entries(lib)) {
      writeFile(`packages/components/${compName}/lib/${name}`, content);
    }
  }

  return root;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('getBarePackageName', () => {
  it('extracts scoped and unscoped package names', () => {
    assert.equal(getBarePackageName('@internationalized/date'), '@internationalized/date');
    assert.equal(getBarePackageName('@builder.io/qwik/jsx-runtime'), '@builder.io/qwik');
    assert.equal(getBarePackageName('lodash-es/debounce'), 'lodash-es');
    assert.equal(getBarePackageName('date-fns'), 'date-fns');
  });

  it('ignores relative, absolute, virtual, and builtin specifiers', () => {
    assert.equal(getBarePackageName('./local'), null);
    assert.equal(getBarePackageName('../parent'), null);
    assert.equal(getBarePackageName('/abs'), null);
    assert.equal(getBarePackageName('node:fs'), null);
    assert.equal(getBarePackageName('path'), null);
    assert.equal(getBarePackageName('#internal'), null);
    assert.equal(getBarePackageName('virtual:qwik'), null);
  });
});

describe('loadWorkspaceCatalogs and areRangesCompatible', () => {
  it('parses default and named pnpm catalogs', () => {
    const root = createFixture({
      workspaceYaml: [
        'packages:',
        '  - "packages/*"',
        'catalog:',
        '  "@internationalized/date": ^3.12.4',
        '  vite: ^7.3.8 # comment',
        'catalogs:',
        '  peer:',
        '    "@builder.io/qwik": ^1.20.4',
      ].join('\n'),
    });
    const catalogs = loadWorkspaceCatalogs(root);
    assert.equal(resolveDependencySpec('@internationalized/date', 'catalog:', catalogs), '^3.12.4');
    assert.equal(resolveDependencySpec('vite', 'catalog:', catalogs), '^7.3.8');
    assert.equal(resolveDependencySpec('@builder.io/qwik', 'catalog:peer', catalogs), '^1.20.4');
    assert.equal(resolveDependencySpec('missing', 'catalog:', catalogs), null);
  });

  it('validates semver compatibility including catalog references', () => {
    const catalogs = {
      default: { '@internationalized/date': '^3.12.4' },
    };
    assert.equal(
      areRangesCompatible('@internationalized/date', 'catalog:', '^3.12.4', catalogs),
      true,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '^3.12.5', '^3.12.4', catalogs),
      true,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '3.12.4', '^3.12.4', catalogs),
      true,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '~3.12.4', '^3.12.4', catalogs),
      true,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '^3.12.0', '^3.12.4', catalogs),
      false,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '^4.0.0', '^3.12.4', catalogs),
      false,
    );
    assert.equal(
      areRangesCompatible('@internationalized/date', '^3.12.4', '~3.12.4', catalogs),
      false,
    );
    assert.equal(areRangesCompatible('@internationalized/date', '*', '^3.12.4', catalogs), false);
  });
});

describe('checkPackageBoundaries', () => {
  it('passes for a valid workspace fixture using catalog references', () => {
    const root = createFixture({
      workspaceYaml: [
        'catalog:',
        '  "@internationalized/date": ^3.12.4',
        'catalogs:',
        '  peer:',
        '    "@builder.io/qwik": ^1.20.4',
      ].join('\n'),
      corePkg: {
        name: '@leve-ui/core',
        version: '0.1.0',
        dependencies: {
          '@internationalized/date': 'catalog:',
          '@leve-ui/utils': 'workspace:*',
        },
        peerDependencies: { '@builder.io/qwik': 'catalog:peer' },
      },
      coreLib: {
        'index.qwik.mjs':
          "import { component$ } from '@builder.io/qwik';\nimport { parseDate } from '@internationalized/date';\nexport const X = component$(() => parseDate('2026-01-01'));\n",
      },
      components: {
        calendar: {
          pkg: {
            name: '@leve-ui/calendar',
            version: '0.1.0',
            dependencies: {
              '@internationalized/date': 'catalog:',
              '@leve-ui/utils': 'workspace:*',
            },
            peerDependencies: { '@builder.io/qwik': 'catalog:peer' },
          },
          lib: {
            'index.qwik.mjs':
              "import { parseDate } from '@internationalized/date';\nimport { helper } from '@leve-ui/utils';\nexport { parseDate, helper };\n",
          },
        },
      },
    });

    const { errors } = checkPackageBoundaries(root);
    assert.deepEqual(errors, []);
  });

  it('flags missing third-party component dependency in @leve-ui/core', () => {
    const root = createFixture({
      components: {
        calendar: {
          pkg: {
            name: '@leve-ui/calendar',
            version: '0.1.0',
            dependencies: {
              '@internationalized/date': '^3.12.4',
              '@leve-ui/utils': 'workspace:*',
            },
            peerDependencies: { '@builder.io/qwik': '^1.20.4' },
          },
        },
      },
    });

    const { errors } = checkPackageBoundaries(root);
    assert.ok(
      errors.some((e) =>
        e.includes('missing third-party runtime dependency "@internationalized/date"'),
      ),
    );
  });

  it('flags incompatible third-party dependency range in @leve-ui/core', () => {
    const root = createFixture({
      corePkg: {
        name: '@leve-ui/core',
        version: '0.1.0',
        dependencies: {
          '@internationalized/date': '^3.11.0',
          '@leve-ui/utils': 'workspace:*',
        },
        peerDependencies: { '@builder.io/qwik': '^1.20.4' },
      },
      components: {
        calendar: {
          pkg: {
            name: '@leve-ui/calendar',
            version: '0.1.0',
            dependencies: {
              '@internationalized/date': '^3.12.4',
              '@leve-ui/utils': 'workspace:*',
            },
            peerDependencies: { '@builder.io/qwik': '^1.20.4' },
          },
        },
      },
    });

    const { errors } = checkPackageBoundaries(root);
    assert.ok(errors.some((e) => e.includes('is not compatible with @leve-ui/calendar')));
  });

  it('flags undeclared bare imports in emitted .qwik.* modules', () => {
    const root = createFixture({
      components: {
        demo: {
          lib: {
            'index.qwik.mjs':
              "import { something } from 'undeclared-pkg/sub';\nexport { something };\n",
          },
        },
      },
    });

    const { errors } = checkPackageBoundaries(root);
    assert.ok(
      errors.some(
        (e) =>
          e.includes('bare runtime import "undeclared-pkg/sub"') &&
          e.includes('package "undeclared-pkg"'),
      ),
    );
  });

  it('forbids silent bundling into packages/core/lib/_internal/', () => {
    const root = createFixture({
      coreLib: {
        'index.qwik.mjs': "import { x } from './_internal/dep.qwik.mjs';\nexport { x };\n",
        '_internal/dep.qwik.mjs': 'export const x = 1;\n',
      },
    });

    const { errors } = checkPackageBoundaries(root);
    assert.ok(errors.some((e) => e.includes('packages/core/lib/_internal/')));
  });
});
