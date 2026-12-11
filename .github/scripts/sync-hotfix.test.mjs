import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildFailureIssueBody,
  buildSyncPrBody,
  extractClosingIssues,
  parseHotfixBranch,
} from './sync-hotfix.mjs';

describe('parseHotfixBranch', () => {
  it('parses standard release/hotfix-* refs', () => {
    const parsed = parseHotfixBranch('refs/heads/release/hotfix-287');
    assert.deepEqual(parsed, {
      hotfixBranch: 'release/hotfix-287',
      hotfixName: 'hotfix-287',
      syncBranch: 'chore/sync-hotfix-287',
      prTitle: 'chore(release): sync hotfix-287 into main',
    });
  });

  it('normalizes slashes for nested release branch names', () => {
    const parsed = parseHotfixBranch('refs/heads/release/0.4/fix');
    assert.deepEqual(parsed, {
      hotfixBranch: 'release/0.4/fix',
      hotfixName: '0.4/fix',
      syncBranch: 'chore/sync-0.4-fix',
      prTitle: 'chore(release): sync 0.4/fix into main',
    });
  });

  it('rejects non-release refs and unsafe branch names', () => {
    assert.throws(() => parseHotfixBranch('refs/heads/main'));
    assert.throws(() => parseHotfixBranch('refs/heads/release/'));
    assert.throws(() => parseHotfixBranch('refs/heads/release/../main'));
    assert.throws(() => parseHotfixBranch('refs/heads/release/foo.lock'));
    assert.throws(() => parseHotfixBranch('refs/heads/release/foo bar'));
    assert.throws(() => parseHotfixBranch('refs/heads/release/.hidden'));
  });

  it('truncates long hotfix names so the PR title stays within 100 chars', () => {
    const longName = 'a'.repeat(120);
    const parsed = parseHotfixBranch(`refs/heads/release/${longName}`);
    assert.equal(parsed.prTitle.length, 100);
    assert.ok(parsed.prTitle.startsWith('chore(release): sync '));
    assert.ok(parsed.prTitle.endsWith(' into main'));
  });
});

describe('extractClosingIssues', () => {
  it('extracts, deduplicates, and sorts closing issue references', () => {
    const issues = extractClosingIssues([
      'Fixes #287 and closes #12',
      'Related to #999 (should be ignored without keyword)',
      'RESOLVED #287, fixed #45',
    ]);
    assert.deepEqual(issues, ['#12', '#45', '#287']);
  });

  it('returns an empty array when no closing keywords match', () => {
    assert.deepEqual(extractClosingIssues(['See #123 and ADR 0044', '']), []);
  });
});

describe('buildSyncPrBody', () => {
  it('embeds the hotfix-source-branch marker, closing issues, and package summary', () => {
    const body = buildSyncPrBody({
      hotfixBranch: 'release/hotfix-287',
      hotfixName: 'hotfix-287',
      commitSha: '971f8795c451d6043ed9691f523cc388878f308e',
      runUrl: 'https://github.com/leve-ui/leve-ui/actions/runs/48029267554',
      publishedPackages: JSON.stringify([
        { name: '@leve-ui/core', version: '0.4.1' },
        { name: '@leve-ui/utils', version: '0.4.0' },
      ]),
      closingIssues: ['#287'],
    });

    assert.ok(body.startsWith('<!-- hotfix-source-branch: release/hotfix-287 -->'));
    assert.ok(body.includes('Closes #287'));
    assert.ok(body.includes('971f879'));
    assert.ok(body.includes('https://github.com/leve-ui/leve-ui/actions/runs/48029267554'));
    assert.ok(body.includes('`@leve-ui/core@0.4.1`'));
    assert.ok(body.includes('`@leve-ui/utils@0.4.0`'));
    assert.ok(body.includes('hotfix-cleanup.yml'));
  });

  it('summarizes when more than 10 packages are published', () => {
    const many = Array.from({ length: 12 }, (_, idx) => ({
      name: idx === 0 ? '@leve-ui/core' : `@leve-ui/pkg-${idx}`,
      version: '0.1.1',
    }));
    const body = buildSyncPrBody({
      hotfixBranch: 'release/hotfix-300',
      hotfixName: 'hotfix-300',
      commitSha: 'abcdef1234567',
      runUrl: 'https://github.com/leve-ui/leve-ui/actions/runs/1',
      publishedPackages: many,
      closingIssues: [],
    });

    assert.ok(body.includes('12 packages published (including `@leve-ui/core@0.1.1`).'));
  });
});

describe('buildFailureIssueBody', () => {
  it('lists conflicted files, copy-paste manual commands, and cleanup marker reminder', () => {
    const body = buildFailureIssueBody({
      hotfixBranch: 'release/hotfix-287',
      hotfixName: 'hotfix-287',
      syncBranch: 'chore/sync-hotfix-287',
      commitSha: '971f8795c451d6043ed9691f523cc388878f308e',
      runUrl: 'https://github.com/leve-ui/leve-ui/actions/runs/48029267554',
      reason: 'CONFLICT (content): Merge conflict in adr/README.md',
      conflictedFiles: ['adr/README.md'],
      closingIssues: ['#287'],
    });

    assert.ok(body.includes('was published to npm'));
    assert.ok(body.includes('- `adr/README.md`'));
    assert.ok(body.includes('git merge --squash origin/release/hotfix-287'));
    assert.ok(body.includes('<!-- hotfix-source-branch: release/hotfix-287 -->'));
    assert.ok(body.includes('Closes #287'));
  });
});
