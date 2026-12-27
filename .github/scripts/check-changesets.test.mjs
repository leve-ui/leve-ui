import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { checkChangesets, parseChangesetFrontmatter } from './check-changesets.mjs';

const tempDirs = [];

function createFixture({ versions = {}, changesets = {} }) {
  const root = mkdtempSync(join(tmpdir(), 'leve-changesets-'));
  tempDirs.push(root);

  const writeFile = (rel, content) => {
    const full = join(root, rel);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content);
  };

  for (const [name, version] of Object.entries(versions)) {
    const rel =
      name === '@leve-ui/core'
        ? 'packages/core/package.json'
        : name === '@leve-ui/utils'
          ? 'packages/utils/package.json'
          : `packages/components/${name.replace('@leve-ui/', '')}/package.json`;
    writeFile(rel, JSON.stringify({ name, version }));
  }

  for (const [file, content] of Object.entries(changesets)) {
    writeFile(`.changeset/${file}`, content);
  }

  return root;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('parseChangesetFrontmatter', () => {
  it('parses single-quoted, double-quoted, and unquoted entries', () => {
    const entries = parseChangesetFrontmatter(
      [
        '---',
        '"@leve-ui/avatar": patch',
        "'@leve-ui/core': minor # breaking pre-1.0",
        '@leve-ui/utils: major',
        '---',
        '',
        'Summary here.',
      ].join('\n'),
    );
    assert.deepEqual(entries, [
      { name: '@leve-ui/avatar', bump: 'patch' },
      { name: '@leve-ui/core', bump: 'minor' },
      { name: '@leve-ui/utils', bump: 'major' },
    ]);
  });

  it('returns an empty list when frontmatter is missing', () => {
    assert.deepEqual(parseChangesetFrontmatter('No frontmatter here.'), []);
  });
});

describe('checkChangesets', () => {
  it('passes when component changesets include @leve-ui/core and use patch/minor pre-1.0', () => {
    const root = createFixture({
      versions: {
        '@leve-ui/core': '0.4.1',
        '@leve-ui/avatar': '0.4.0',
        '@leve-ui/utils': '0.4.0',
      },
      changesets: {
        'valid.md':
          '---\n"@leve-ui/avatar": minor\n"@leve-ui/core": minor\n---\n\nBreaking change.\n',
      },
    });

    const result = checkChangesets(root);
    assert.equal(result.fileCount, 1);
    assert.deepEqual(result.violations, []);
  });

  it('rejects component changesets that omit @leve-ui/core', () => {
    const root = createFixture({
      versions: {
        '@leve-ui/core': '0.4.1',
        '@leve-ui/avatar': '0.4.0',
      },
      changesets: {
        'missing-core.md': '---\n"@leve-ui/avatar": patch\n---\n\nFix avatar.\n',
      },
    });

    const result = checkChangesets(root);
    assert.equal(result.violations.length, 1);
    assert.equal(result.violations[0].type, 'missing-core');
  });

  it('rejects major bumps for pre-1.0 packages (adr/0022)', () => {
    const root = createFixture({
      versions: {
        '@leve-ui/core': '0.4.1',
        '@leve-ui/avatar': '0.4.0',
      },
      changesets: {
        'bad-major.md':
          '---\n"@leve-ui/avatar": major\n"@leve-ui/core": major\n---\n\nBreaking change.\n',
      },
    });

    const result = checkChangesets(root);
    assert.equal(result.violations.filter((v) => v.type === 'pre-1-major').length, 2);
  });

  it('rejects major bumps for 0.x prerelease versions', () => {
    const root = createFixture({
      versions: {
        '@leve-ui/core': '0.4.1-beta.1',
        '@leve-ui/utils': '0.4.0',
      },
      changesets: {
        'pre-major.md': '---\n"@leve-ui/core": major\n---\n\nOops.\n',
      },
    });

    const result = checkChangesets(root);
    assert.equal(result.violations.length, 1);
    assert.equal(result.violations[0].type, 'pre-1-major');
  });

  it('allows major bumps once a package is >= 1.0.0', () => {
    const root = createFixture({
      versions: {
        '@leve-ui/core': '1.0.0',
        '@leve-ui/avatar': '1.2.0',
      },
      changesets: {
        'v2.md': '---\n"@leve-ui/avatar": major\n"@leve-ui/core": major\n---\n\nMajor release.\n',
      },
    });

    const result = checkChangesets(root);
    assert.deepEqual(result.violations, []);
  });
});
