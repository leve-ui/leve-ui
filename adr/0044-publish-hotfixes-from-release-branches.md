# 0044. Publish hotfixes from ephemeral release branches

- Status: Accepted
- Date: 2026-12-08
- Related: [0018](0018-run-ci-on-pull-requests-and-protect-main-with-rulesets.md), [0019](0019-release-with-changesets-and-npm-trusted-publishing.md), [0022](0022-release-strategy-before-and-after-1-0.md), [0039](0039-deploy-production-docs-and-storybook-on-package-release.md), [0042](0042-verify-trusted-publishing-before-release-and-publish-all-or-nothing.md)

## Context

Under [0022](0022-release-strategy-before-and-after-1-0.md), all development and releasing happen on `main`, and pending changesets accumulate in a single `chore(release): version packages` pull request so all unreleased changes ship together.

This creates a blocker when an urgent bug fix must be published ahead of unreleased work already merged into `main`:

- `main` may contain new features, breaking changes, or new component packages that are not yet ready or bootstrapped on npm ([0020](0020-bootstrap-new-packages-and-keep-individual-packages.md), [0023](0023-skip-publishing-until-all-packages-are-bootstrapped.md)), which blocks the `main` release PR.
- We cannot safely publish only a subset of pending changesets from `main` without shipping or reverting the unreleased code already on `main`.
- Any hotfix workflow still needs to satisfy branch protection and full CI ([0018](0018-run-ci-on-pull-requests-and-protect-main-with-rulesets.md)), npm trusted publishing registered against `.github/workflows/release.yml` ([0019](0019-release-with-changesets-and-npm-trusted-publishing.md), [0042](0042-verify-trusted-publishing-before-release-and-publish-all-or-nothing.md)), and synchronized production Docs and Storybook deployments ([0039](0039-deploy-production-docs-and-storybook-on-package-release.md)).

## Considered Options

1. **Ephemeral `release/*` branches with repository rulesets and `release.yml` support** - Cut a short-lived `release/<name>` branch from the latest published release commit, merge the fix PR and generated Changesets release PR through the same CI and `release.yml` pipeline, sync back to `main`, and delete the branch. Works without re-configuring trusted publishers on 40+ npm packages.
2. **`workflow_dispatch` on `.github/workflows/release.yml` to publish from an arbitrary tag or branch** - Avoids expanding `on.push.branches`, but breaks the PR-reviewed release audit trail and requires manually orchestrating version commits, tags, and Docs/Storybook builds outside `changesets/action`.
3. **A single reusable `hotfix` branch** - Avoids creating and deleting branches, but requires force-pushing between hotfixes (bypassing linear history protection) or carrying stale history across unrelated releases.
4. **Keep `main`-only with no hotfix exception ([0022](0022-release-strategy-before-and-after-1-0.md))** - Simplest, but cannot ship an emergency fix independently once unreleased packages or breaking changes land on `main`.

## Decision

We will adopt ephemeral `release/*` branches as an explicit exception to the `main`-only rule in [0022](0022-release-strategy-before-and-after-1-0.md) (without rewriting [0022](0022-release-strategy-before-and-after-1-0.md)), governed by the following lifecycle:

1. **Create the release base branch**: A maintainer creates `release/<name>` (for example `release/hotfix-287`) from the latest published release commit (the most recent `chore(release): version packages` commit or tag, or the latest hotfix release commit if previous hotfixes have not yet been synced into `main`) and pushes it.
2. **Open and merge the fix PR**: Create a fix branch from `release/<name>`, add the fix and its changeset, and open a PR targeting `release/<name>`. Full CI, Gemini PR Review, and preview deployments run as usual. Squash-merge once green.
3. **Review and merge the release PR**: Pushing to `release/<name>` triggers `.github/workflows/release.yml`, which opens `chore(release): version packages` from `changeset-release/release/<name>` against `release/<name>` and posts `Publish readiness` and `Trusted publishing`. Merge when verified.
4. **Publish and update production sites**: Merging the release PR runs `release.yml` to publish to npm via OIDC (`release.yml`), create git tags and GitHub releases, and invoke `docs-deploy.yml` and `storybook-preview.yml` via `workflow_call` targeting the Cloudflare Pages production branch (`main`).
5. **Sync back to `main` and clean up**: Never merge `main` into `release/<name>` (which would release unreleased `main` changesets onto the hotfix branch). Instead, cut a sync branch from `main` (for example `chore/sync-hotfix-<name>`), run `git merge --squash release/<name>`, open a PR against `main`, squash-merge it, and delete `release/<name>` (git tags preserve release links and history).

To support this safely:

- `.github/workflows/release.yml` runs on pushes to `[main, 'release/*']`, preserving the existing `release.yml` npm trusted publisher configuration across all packages.
- `.github/workflows/ci.yml` runs on pushes to `[main, 'release/*']` and triggers `Publish readiness` whenever a branch starts with `changeset-release/`.
- `.github/workflows/docs-deploy.yml` and `.github/workflows/storybook-preview.yml` set `DEPLOY_BRANCH` to `'main'` when invoked via `workflow_call` from `release.yml`, ensuring production Cloudflare Pages deployments update cleanly and are excluded from `preview-cleanup.yml`.
- `.github/scripts/release.mjs` exits 0 early when `unpublished.length === 0`, avoiding duplicate builds or side effects when creating `release/*` or syncing a hotfix back into `main`.
- GitHub Rulesets protect `release/*` identically to `main`:
  - `Protect release branches` (no bypass actors): requires pull requests with squash merge only, linear history, no force-pushes, and the same required status checks as `main` (with `do_not_enforce_on_create: true`).
  - `Restrict release branch lifecycle` (repository admins may bypass): restricts creation and deletion of `release/*` branches to maintainers so unauthorized actors cannot push release-scoped workflow runs.

## Rationale

- Reusing `.github/workflows/release.yml` keeps npm OIDC trusted publishing ([0019](0019-release-with-changesets-and-npm-trusted-publishing.md), [0042](0042-verify-trusted-publishing-before-release-and-publish-all-or-nothing.md)) working with zero npm setting changes across 40+ packages.
- Matching `main`'s branch ruleset guarantees every hotfix passes Commit messages, Lint, Typecheck, Unit test, Build, Publish readiness, and all three E2E browser matrices before release.
- Squash-merging the finished `release/<name>` branch back via a PR from `main` keeps `main` linear without consuming or colliding with unrelated pending changesets on `main` (Changesets automatically rebases the `main` release PR onto the bumped package versions).
- Using `release/*` naming aligns with the future `release/v1` maintenance branch planned in [0022](0022-release-strategy-before-and-after-1-0.md).

## Consequences

- Contributors and maintainers must never merge `main` into an active `release/*` branch.
- Sequential hotfixes created while a prior hotfix is still in flight must branch from the latest published hotfix commit rather than an older tag or un-synced `main`.
- While a hotfix is published before being synced to `main`, `main`'s production Docs and Storybook temporarily reflect the hotfix release commit SHA until the sync PR lands on `main`.
- Because `main` allows only squash merges, syncing `release/<name>` back to `main` uses a squash-merge sync commit rather than a true merge commit, so the git tags pushed from `release/<name>` point to commits off `main` (standard for Changesets release tags on release branches).

## Revisit When

- Development of 2.0 starts and a long-lived maintenance branch (such as `release/v1`) is introduced, at which point `docs-deploy.yml` and `storybook-preview.yml` must stop overwriting the `main` production deployment when `release.yml` runs on older maintenance branches.
