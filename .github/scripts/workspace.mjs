// Shared helpers for release scripts.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Returns public (non-private) workspace packages: { name, version, dir, pkg }. */
export function publicPackages() {
  const list = JSON.parse(
    execFileSync('pnpm', ['ls', '-r', '--depth', '-1', '--json'], { encoding: 'utf8' }),
  );
  return list
    .filter((p) => !p.private)
    .map((p) => {
      const pkg = JSON.parse(readFileSync(join(p.path, 'package.json'), 'utf8'));
      return { name: p.name, version: p.version, dir: p.path, pkg };
    });
}

/** Whether the package name exists on the npm registry. */
export function existsOnNpm(name) {
  const result = spawnSync('npm', ['view', name, 'name', '--json'], { encoding: 'utf8' });
  if (result.status === 0) return true;
  if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) return false;
  throw new Error(`Failed to query npm for ${name}:\n${result.stderr}`);
}

/** Whether this exact version of the package is on the npm registry. */
export function versionOnNpm(name, version) {
  const result = spawnSync('npm', ['view', `${name}@${version}`, 'version', '--json'], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) return false;
    throw new Error(`Failed to query npm for ${name}@${version}:\n${result.stderr}`);
  }
  // An unknown version of an existing package prints nothing instead of failing.
  return result.stdout.trim() !== '';
}

/** Sorts packages so that internal dependencies come first. */
export function sortByDependencies(packages) {
  const byName = new Map(packages.map((p) => [p.name, p]));
  const sorted = [];
  const visited = new Set();
  const visit = (p) => {
    if (visited.has(p.name)) return;
    visited.add(p.name);
    const deps = { ...p.pkg.dependencies, ...p.pkg.peerDependencies };
    for (const dep of Object.keys(deps)) {
      const internal = byName.get(dep);
      if (internal) visit(internal);
    }
    sorted.push(p);
  };
  for (const p of packages) visit(p);
  return sorted;
}

const REGISTRY = 'https://registry.npmjs.org';

/** Requests a GitHub Actions OIDC token for the npm registry (needs `id-token: write`). */
async function requestIdToken() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = process.env;
  if (!url || !token) {
    throw new Error('No OIDC token available. The job needs "permissions: id-token: write".');
  }
  const requestUrl = new URL(url);
  requestUrl.searchParams.set('audience', `npm:${new URL(REGISTRY).hostname}`);
  const response = await fetch(requestUrl, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  });
  const value = response.ok ? (await response.json()).value : undefined;
  if (!value) throw new Error(`Failed to get an OIDC token from GitHub (HTTP ${response.status}).`);
  return value;
}

/**
 * Returns the packages that this workflow cannot publish with npm trusted publishing:
 * [{ name, reason }].
 *
 * Exchanges the workflow's OIDC token for a short-lived npm token per package, the same
 * request `npm publish` makes (npm/cli lib/utils/oidc.js). Nothing is published. The
 * exchange fails when the package has no trusted publisher for this repository and
 * workflow file, or when the trusted publisher is no longer valid (adr/0042).
 */
export async function findUntrustedPackages(names) {
  const untrusted = [];
  for (const name of names) {
    try {
      // A fresh ID token per package, as `npm publish` does.
      const idToken = await requestIdToken();
      const response = await fetch(
        `${REGISTRY}/-/npm/v1/oidc/token/exchange/package/${name.replace('/', '%2f')}`,
        {
          method: 'POST',
          headers: { Accept: 'application/json', Authorization: `Bearer ${idToken}` },
        },
      );
      const body = await response.text();
      let json;
      try {
        json = JSON.parse(body);
      } catch {}
      if (response.ok && json?.token) continue;
      const message = json?.message ?? json?.error ?? '';
      untrusted.push({ name, reason: `HTTP ${response.status}${message ? `: ${message}` : ''}` });
    } catch (error) {
      untrusted.push({ name, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return untrusted;
}

/** Markdown that explains how to fix packages returned by findUntrustedPackages(). */
export function untrustedPackagesHelp(untrusted, repository = process.env.GITHUB_REPOSITORY) {
  const [owner, repo] = (repository ?? 'leve-ui/leve-ui').split('/');
  return [
    'The Release workflow cannot publish these packages with npm trusted publishing:',
    '',
    ...untrusted.map((p) => `- \`${p.name}\` (${p.reason})`),
    '',
    'A maintainer must open each package on npmjs.com, go to **Settings → Trusted Publisher**, and register (or re-register) this publisher:',
    '',
    '| Field | Value |',
    '| --- | --- |',
    '| Publisher | GitHub Actions |',
    `| Organization or user | \`${owner}\` |`,
    `| Repository | \`${repo}\` |`,
    '| Workflow filename | `release.yml` |',
    '| Environment name | (empty) |',
    '',
    'Then re-run the latest Release workflow run on the release branch (`main` or `release/*`).',
  ].join('\n');
}
