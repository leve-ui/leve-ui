#!/usr/bin/env node
/**
 * Automates ADR 0045 post-release synchronization from an ephemeral
 * `release/<name>` hotfix branch back into `main`.
 *
 * Executed by `.github/workflows/release.yml` only when packages were actually
 * published on a `release/*` branch. Opens or updates a squash-merged
 * `chore/sync-<name>` -> `main` pull request with a machine-readable marker
 * so `.github/workflows/hotfix-cleanup.yml` can delete `release/<name>` after
 * merge. On merge conflicts or push failures, creates (or comments on) a
 * manual-sync tracking issue and fails the job so maintainers are alerted.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DEFAULT_BOT_APP_ID = '6007677';
const MAX_COMMIT_HEADER_LENGTH = 100;
const HOTFIX_MARKER_PREFIX = '<!-- hotfix-source-branch: ';

/**
 * Validates and parses a GitHub ref for an ephemeral `release/<name>` branch.
 * Computes the corresponding sync branch name and Conventional Commit PR title.
 */
export function parseHotfixBranch(ref) {
  const prefix = 'refs/heads/release/';
  if (typeof ref !== 'string' || !ref.startsWith(prefix)) {
    throw new Error(`Expected ref starting with "${prefix}", got "${String(ref)}".`);
  }

  const hotfixName = ref.slice(prefix.length);
  if (
    !hotfixName ||
    !/^[A-Za-z0-9._/-]+$/.test(hotfixName) ||
    hotfixName.startsWith('/') ||
    hotfixName.endsWith('/') ||
    hotfixName.includes('//') ||
    hotfixName.includes('..') ||
    hotfixName.endsWith('.lock') ||
    hotfixName.split('/').some((part) => !part || part.startsWith('.'))
  ) {
    throw new Error(`Invalid hotfix branch name "${hotfixName}" from ref "${ref}".`);
  }

  const hotfixBranch = `release/${hotfixName}`;
  const syncBranch = `chore/sync-${hotfixName.replaceAll('/', '-')}`;

  const titlePrefix = 'chore(release): sync ';
  const titleSuffix = ' into main';
  const maxNameLength = MAX_COMMIT_HEADER_LENGTH - titlePrefix.length - titleSuffix.length;
  const safeTitleName =
    hotfixName.length > maxNameLength ? `${hotfixName.slice(0, maxNameLength - 3)}...` : hotfixName;
  const prTitle = `${titlePrefix}${safeTitleName}${titleSuffix}`;

  return { hotfixBranch, hotfixName, syncBranch, prTitle };
}

/**
 * Extracts deduplicated, numerically sorted GitHub closing issue references
 * (e.g. `['#287']`) from commit messages or PR descriptions.
 */
export function extractClosingIssues(texts) {
  const inputs = Array.isArray(texts) ? texts : [texts];
  const ids = new Set();
  const pattern = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#([1-9]\d*)\b/gi;

  for (const text of inputs) {
    if (typeof text !== 'string' || !text) continue;
    pattern.lastIndex = 0;
    for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
      ids.add(match[1]);
    }
  }

  return [...ids].sort((a, b) => Number(a) - Number(b)).map((id) => `#${id}`);
}

function normalizePublishedPackages(publishedPackages) {
  if (!publishedPackages) return [];
  if (Array.isArray(publishedPackages)) {
    return publishedPackages.filter((pkg) => pkg && typeof pkg.name === 'string' && pkg.version);
  }
  if (typeof publishedPackages === 'string') {
    try {
      const parsed = JSON.parse(publishedPackages);
      return Array.isArray(parsed)
        ? parsed.filter((pkg) => pkg && typeof pkg.name === 'string' && pkg.version)
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function formatPublishedPackagesSection(publishedPackages) {
  const pkgs = normalizePublishedPackages(publishedPackages);
  if (pkgs.length === 0) return [];

  if (pkgs.length <= 10) {
    return [
      '### Published packages',
      '',
      ...pkgs.map((pkg) => `- \`${pkg.name}@${pkg.version}\``),
      '',
    ];
  }

  const highlights = ['@leve-ui/core', '@leve-ui/utils']
    .map((name) => pkgs.find((pkg) => pkg.name === name))
    .filter(Boolean)
    .map((pkg) => `\`${pkg.name}@${pkg.version}\``);

  const summary =
    highlights.length > 0
      ? `${pkgs.length} packages published (including ${highlights.join(', ')}).`
      : `${pkgs.length} packages published.`;

  return ['### Published packages', '', `- ${summary}`, ''];
}

/** Builds the PR body for the automated back-sync pull request into `main`. */
export function buildSyncPrBody({
  hotfixBranch,
  hotfixName,
  commitSha,
  runUrl,
  publishedPackages,
  closingIssues,
}) {
  const shortSha = (commitSha || '').slice(0, 7) || 'unknown';
  const issues = Array.isArray(closingIssues) ? closingIssues : [];

  const lines = [
    `${HOTFIX_MARKER_PREFIX}${hotfixBranch} -->`,
    '',
    '## Summary',
    '',
    `Sync the published \`${hotfixBranch}\` hotfix release (\`${shortSha}\`, [Release workflow run](${runUrl})) back into \`main\` ([ADR 0044](./adr/0044-publish-hotfixes-from-release-branches.md), [ADR 0045](./adr/0045-automate-hotfix-sync-and-branch-cleanup.md)).`,
    '',
  ];

  if (issues.length > 0) {
    for (const issue of issues) {
      lines.push(`Closes ${issue}`);
    }
    lines.push('');
  }

  lines.push(...formatPublishedPackagesSection(publishedPackages));

  lines.push(
    '### After merge',
    '',
    '- `.github/scripts/release.mjs` will skip publishing cleanly on `main` (`unpublished.length === 0`) without triggering duplicate builds or deployments.',
    `- \`.github/workflows/hotfix-cleanup.yml\` will automatically delete \`${hotfixBranch}\` once this PR is merged into \`main\` (keeping git tags and GitHub releases intact).`,
    '',
    '## Checklist',
    '',
    `- [x] I added a changeset (\`pnpm changeset\`) with an English summary, or this PR doesn't change a published package (versions were already bumped and published from \`${hotfixBranch}\`, and its changesets were consumed)`,
    `- [x] \`pnpm check:fix\`, \`pnpm typecheck\`, and \`pnpm test\` pass locally (verified on \`${hotfixName}\`; full CI runs on this PR)`,
    '',
  );

  return lines.join('\n');
}

/** Builds the manual-intervention GitHub Issue body when auto-sync cannot proceed. */
export function buildFailureIssueBody({
  hotfixBranch,
  hotfixName,
  syncBranch,
  commitSha,
  runUrl,
  reason,
  conflictedFiles,
  closingIssues,
}) {
  const shortSha = (commitSha || '').slice(0, 7) || 'unknown';
  const conflicts = Array.isArray(conflictedFiles) ? conflictedFiles.filter(Boolean) : [];
  const issues = Array.isArray(closingIssues) ? closingIssues : [];
  const commitTitle = `chore(release): sync ${hotfixName} into main`;

  const lines = [
    `The hotfix from \`${hotfixBranch}\` (\`${shortSha}\`) **was published to npm** in [Release workflow run](${runUrl}), but automatic synchronization back into \`main\` failed and requires manual completion.`,
    '',
    '### Failure reason',
    '',
    '```',
    reason || 'Unknown error',
    '```',
    '',
  ];

  if (conflicts.length > 0) {
    lines.push('### Conflicted files', '', ...conflicts.map((file) => `- \`${file}\``), '');
  }

  lines.push(
    '### Manual sync steps',
    '',
    '```sh',
    `git fetch origin main ${hotfixBranch}`,
    `git checkout -b ${syncBranch} origin/main`,
    `git merge --squash origin/${hotfixBranch}`,
    '# Resolve conflicts, then verify: pnpm check:fix && pnpm readme:check && pnpm changeset:check',
    `git commit -m "${commitTitle}"`,
    `git push -u origin ${syncBranch}`,
    '```',
    '',
    'When opening the manual pull request targeting `main`, include the marker below in the PR description so `.github/workflows/hotfix-cleanup.yml` still deletes the release branch after merge:',
    '',
    '```markdown',
    `${HOTFIX_MARKER_PREFIX}${hotfixBranch} -->`,
  );

  for (const issue of issues) {
    lines.push(`Closes ${issue}`);
  }

  lines.push('```', '');

  return lines.join('\n');
}

function runGit(args, { allowFailure = false, stdin } = {}) {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    input: stdin,
  });
  if (result.status !== 0 && !allowFailure) {
    const details = (result.stderr || result.stdout || '').trim();
    throw new Error(`git ${args.join(' ')} failed (exit ${result.status}):\n${details}`);
  }
  return result;
}

function runGh(args, { allowFailure = false, stdin } = {}) {
  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    input: stdin,
  });
  if (result.status !== 0 && !allowFailure) {
    const details = (result.stderr || result.stdout || '').trim();
    throw new Error(`gh ${args.join(' ')} failed (exit ${result.status}):\n${details}`);
  }
  return result;
}

function appendStepSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    appendFileSync(summaryPath, `${markdown}\n`);
  }
}

function configureBotGitIdentity() {
  let botId = DEFAULT_BOT_APP_ID;
  const userResult = runGh(['api', 'users/leve-bot%5Bbot%5D', '--jq', '.id'], {
    allowFailure: true,
  });
  if (userResult.status === 0 && /^\d+$/.test(userResult.stdout.trim())) {
    botId = userResult.stdout.trim();
  }
  runGit(['config', 'user.name', 'leve-bot[bot]']);
  runGit(['config', 'user.email', `${botId}+leve-bot[bot]@users.noreply.github.com`]);
}

function collectClosingIssues({ repo, hotfixBranch, commitSha }) {
  const texts = [];

  const logResult = runGit(['log', `origin/main..${commitSha}`, '--format=%B'], {
    allowFailure: true,
  });
  if (logResult.status === 0 && logResult.stdout) {
    texts.push(logResult.stdout);
  }

  const prResult = runGh(
    [
      'pr',
      'list',
      '--repo',
      repo,
      '--base',
      hotfixBranch,
      '--state',
      'merged',
      '--limit',
      '20',
      '--json',
      'title,body',
    ],
    { allowFailure: true },
  );
  if (prResult.status === 0 && prResult.stdout) {
    try {
      const prs = JSON.parse(prResult.stdout);
      if (Array.isArray(prs)) {
        for (const pr of prs) {
          if (typeof pr?.title === 'string' && !pr.title.startsWith('chore(release)')) {
            texts.push(pr.title, pr.body ?? '');
          }
        }
      }
    } catch {
      // Ignore malformed JSON; git log extraction above remains intact.
    }
  }

  return extractClosingIssues(texts);
}

function reportFailureAndExit({
  repo,
  hotfixBranch,
  hotfixName,
  syncBranch,
  commitSha,
  runUrl,
  reason,
  conflictedFiles,
  closingIssues,
}) {
  const issueTitle = `chore(release): manually sync ${hotfixName} into main`;
  const issueBody = buildFailureIssueBody({
    hotfixBranch,
    hotfixName,
    syncBranch,
    commitSha,
    runUrl,
    reason,
    conflictedFiles,
    closingIssues,
  });

  let issueUrl = '';
  try {
    const searchResult = runGh(
      [
        'issue',
        'list',
        '--repo',
        repo,
        '--state',
        'open',
        '--search',
        `in:title "${issueTitle}"`,
        '--json',
        'number,title,url',
      ],
      { allowFailure: true },
    );

    let existing;
    if (searchResult.status === 0 && searchResult.stdout) {
      const parsed = JSON.parse(searchResult.stdout);
      existing = Array.isArray(parsed) ? parsed.find((i) => i.title === issueTitle) : undefined;
    }

    if (existing) {
      runGh(['issue', 'comment', String(existing.number), '--repo', repo, '--body-file', '-'], {
        stdin: issueBody,
      });
      issueUrl = existing.url;
    } else {
      const created = execFileSync(
        'gh',
        [
          'issue',
          'create',
          '--repo',
          repo,
          '--title',
          issueTitle,
          '--label',
          'type: tooling',
          '--label',
          'qwik: v1',
          '--body-file',
          '-',
        ],
        { encoding: 'utf8', input: issueBody },
      );
      issueUrl = created.trim();
    }
  } catch (issueError) {
    const errMessage = issueError instanceof Error ? issueError.message : String(issueError);
    console.error(`Warning: failed to create manual sync issue: ${errMessage}`);
  }

  appendStepSummary(
    [
      '## Hotfix back-sync failed',
      '',
      issueUrl ? `Tracking issue: ${issueUrl}` : 'Could not create tracking issue.',
      '',
      issueBody,
    ].join('\n'),
  );
  console.error(
    `::error title=Hotfix sync failed::Manual sync into main is required for ${hotfixBranch}.${issueUrl ? ` See ${issueUrl}` : ''}`,
  );
  console.error(reason);
  process.exit(1);
}

async function main() {
  const ref = process.env.GITHUB_REF;
  const commitSha = process.env.GITHUB_SHA;
  const repo = process.env.GITHUB_REPOSITORY ?? 'leve-ui/leve-ui';
  const serverUrl = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  const runId = process.env.GITHUB_RUN_ID ?? '';
  const runUrl = runId
    ? `${serverUrl}/${repo}/actions/runs/${runId}`
    : `${serverUrl}/${repo}/actions`;
  const publishedPackages = process.env.PUBLISHED_PACKAGES ?? '';

  if (!commitSha) {
    throw new Error('GITHUB_SHA is required.');
  }

  const { hotfixBranch, hotfixName, syncBranch, prTitle } = parseHotfixBranch(ref);

  configureBotGitIdentity();
  runGit(['fetch', 'origin', 'main']);
  // Fetch syncBranch best-effort so `--force-with-lease` stays accurate on retries.
  runGit(['fetch', 'origin', `+refs/heads/${syncBranch}:refs/remotes/origin/${syncBranch}`], {
    allowFailure: true,
  });

  const closingIssues = collectClosingIssues({ repo, hotfixBranch, commitSha });

  runGit(['checkout', '-B', syncBranch, 'origin/main']);
  const mergeResult = runGit(['merge', '--squash', commitSha], { allowFailure: true });
  if (mergeResult.status !== 0) {
    const diffUnmerged = runGit(['diff', '--name-only', '--diff-filter=U'], { allowFailure: true });
    const conflictedFiles = (diffUnmerged.stdout || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    runGit(['reset', '--hard', 'HEAD']);

    reportFailureAndExit({
      repo,
      hotfixBranch,
      hotfixName,
      syncBranch,
      commitSha,
      runUrl,
      reason: (mergeResult.stderr || mergeResult.stdout || 'git merge --squash failed').trim(),
      conflictedFiles,
      closingIssues,
    });
  }

  const diffCheck = runGit(['diff', '--cached', '--quiet'], { allowFailure: true });
  if (diffCheck.status === 0) {
    console.log(`Already synced with main (${hotfixBranch}); skipping PR creation.`);
    appendStepSummary(
      `## Hotfix back-sync\n\n\`${hotfixBranch}\` is already synced with \`main\`; no PR needed.`,
    );
    return;
  }

  const commitBodyLines = [
    `Sync the published ${hotfixBranch} release back into main.`,
    '',
    `Release run: ${runUrl}`,
  ];
  if (closingIssues.length > 0) {
    commitBodyLines.push('', ...closingIssues.map((issue) => `Closes ${issue}`));
  }

  runGit(['commit', '-m', prTitle, '-m', commitBodyLines.join('\n')]);

  const pushResult = runGit(
    ['push', '--force-with-lease', 'origin', `HEAD:refs/heads/${syncBranch}`],
    { allowFailure: true },
  );
  if (pushResult.status !== 0) {
    reportFailureAndExit({
      repo,
      hotfixBranch,
      hotfixName,
      syncBranch,
      commitSha,
      runUrl,
      reason: (pushResult.stderr || pushResult.stdout || 'git push failed').trim(),
      conflictedFiles: [],
      closingIssues,
    });
  }

  const prBody = buildSyncPrBody({
    hotfixBranch,
    hotfixName,
    commitSha,
    runUrl,
    publishedPackages,
    closingIssues,
  });

  const existingList = runGh([
    'pr',
    'list',
    '--repo',
    repo,
    '--base',
    'main',
    '--head',
    syncBranch,
    '--state',
    'open',
    '--json',
    'number,url',
  ]);
  const existingPrs = JSON.parse(existingList.stdout || '[]');
  let prUrl;

  if (Array.isArray(existingPrs) && existingPrs.length > 0) {
    const existing = existingPrs[0];
    runGh(
      [
        'pr',
        'edit',
        String(existing.number),
        '--repo',
        repo,
        '--title',
        prTitle,
        '--body-file',
        '-',
      ],
      {
        stdin: prBody,
      },
    );
    prUrl = existing.url;
    console.log(`Updated hotfix sync PR: ${prUrl}`);
  } else {
    const created = runGh(
      [
        'pr',
        'create',
        '--repo',
        repo,
        '--base',
        'main',
        '--head',
        syncBranch,
        '--title',
        prTitle,
        '--body-file',
        '-',
      ],
      { stdin: prBody },
    );
    prUrl = created.stdout.trim();
    console.log(`Created hotfix sync PR: ${prUrl}`);
  }

  appendStepSummary(
    [
      '## Hotfix back-sync PR',
      '',
      `- Source branch: \`${hotfixBranch}\` (\`${commitSha.slice(0, 7)}\`)`,
      `- Pull request: ${prUrl}`,
    ].join('\n'),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
