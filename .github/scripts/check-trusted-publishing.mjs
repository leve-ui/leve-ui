#!/usr/bin/env node
/**
 * Checks that the Release workflow can publish every public package with npm
 * trusted publishing, and reports the result as a "Trusted publishing" check
 * run on the release PR (adr/0042). Nothing is published.
 *
 * Runs in the Release workflow on every push to main that opens or updates the
 * release PR, so the result is fresh right before the release PR is merged.
 * Packages that are not on npm yet are skipped here; "Publish readiness"
 * reports them (adr/0020).
 *
 * Usage (GitHub Actions only, needs `id-token: write`, and GH_TOKEN with
 * `checks: write` for --report-pr):
 *   node .github/scripts/check-trusted-publishing.mjs                 # exit 1 on failure
 *   node .github/scripts/check-trusted-publishing.mjs --report-pr 123 # post a check run on PR #123
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import {
  existsOnNpm,
  findUntrustedPackages,
  publicPackages,
  untrustedPackagesHelp,
} from './workspace.mjs';

const CHECK_NAME = 'Trusted publishing';

const args = process.argv.slice(2);
const reportIndex = args.indexOf('--report-pr');
const pr = reportIndex === -1 ? undefined : args[reportIndex + 1];
if (reportIndex !== -1 && !pr) {
  console.error('✖ --report-pr needs a pull request number.');
  process.exit(1);
}

if (!process.env.GITHUB_ACTIONS) {
  console.log('Skipped: trusted publishing can only be checked in GitHub Actions.');
  process.exit(0);
}

const names = publicPackages()
  .filter((p) => existsOnNpm(p.name))
  .map((p) => p.name);
const untrusted = await findUntrustedPackages(names);
const ok = untrusted.length === 0;

const title = ok
  ? `All ${names.length} packages can be published`
  : `${untrusted.length} package(s) cannot be published`;
const summary = ok
  ? `The Release workflow can publish all ${names.length} public packages on npm with trusted publishing.`
  : untrustedPackagesHelp(untrusted);

console.log(ok ? `✔ ${title}.` : `✖ ${title}.\n\n${summary}`);
if (!ok) {
  console.log(`::warning title=${CHECK_NAME}::${title}: ${untrusted.map((p) => p.name).join(' ')}`);
}
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${CHECK_NAME}\n\n${summary}\n`);
}

if (pr) {
  const repo = process.env.GITHUB_REPOSITORY;
  const headSha = execFileSync(
    'gh',
    ['pr', 'view', pr, '--json', 'headRefOid', '-q', '.headRefOid'],
    {
      encoding: 'utf8',
    },
  ).trim();
  execFileSync(
    'gh',
    [
      'api',
      '--method',
      'POST',
      `repos/${repo}/check-runs`,
      '-f',
      `name=${CHECK_NAME}`,
      '-f',
      `head_sha=${headSha}`,
      '-f',
      'status=completed',
      '-f',
      `conclusion=${ok ? 'success' : 'failure'}`,
      '-f',
      `details_url=${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`,
      '-f',
      `output[title]=${title}`,
      '-f',
      `output[summary]=${summary}`,
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  console.log(`Reported "${CHECK_NAME}" on #${pr} (${headSha}).`);
  // The check run on the release PR is the signal; keep the push to main green.
  process.exit(0);
}

process.exit(ok ? 0 : 1);
