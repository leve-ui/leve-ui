# 0045. Automate hotfix back-sync PR and branch cleanup

- Status: Accepted
- Date: 2026-12-08
- Related: [0018](0018-run-ci-on-pull-requests-and-protect-main-with-rulesets.md), [0019](0019-release-with-changesets-and-npm-trusted-publishing.md), [0044](0044-publish-hotfixes-from-release-branches.md)

## Context

In [0044](0044-publish-hotfixes-from-release-branches.md), publishing a hotfix from an ephemeral `release/<name>` branch still required manual steps afterward: creating a `chore/sync-<name>` branch from `main`, running `git merge --squash release/<name>`, preserving issue-closing keywords, opening a PR targeting `main`, and deleting `release/<name>` once merged.

Automating those post-release steps avoids repetitive manual work while preserving two invariants:

- `main` must remain protected ([0018](0018-run-ci-on-pull-requests-and-protect-main-with-rulesets.md)): every sync lands through a CI-checked PR reviewed by a maintainer, never by bypassing branch protection.
- `release/*` must stay protected against unauthorized creation, deletion, or unreviewed pushes while allowing automation to clean up finished hotfix branches safely.

## Considered Options

1. **GitHub Actions `sync-hotfix` job in `release.yml` + `hotfix-cleanup.yml` workflow + least-privilege `release/*` deletion ruleset** - Reuse `leve-bot` in `release.yml` after `published == 'true'` to open `chore/sync-<name>` -> `main`, fall back to a GitHub Issue with copy-paste commands if squash-merging or pushing fails, and delete `release/<name>` only when a marked PR merges into `main`.
2. **Keep post-release sync and branch deletion manual** - Simple, but creates friction and invites forgetting to sync `main` or delete stale `release/*` branches.
3. **Auto-merge the sync PR without waiting for maintainer review** - Removes even the merge click, but weakens human oversight on `main` when a hotfix bumps 40+ packages or touches workflow files.

## Decision

We will automate post-hotfix synchronization and branch cleanup across three pieces while preserving [0044](0044-publish-hotfixes-from-release-branches.md)'s human-reviewed squash-merge into `main`:

- **Automated back-sync PR (`sync-hotfix` job in `.github/workflows/release.yml` + `.github/scripts/sync-hotfix.mjs`)**:
  - Runs only when `needs.release.outputs.published == 'true' && startsWith(github.ref, 'refs/heads/release/')`.
  - Uses the `leve-bot` GitHub App token so the created PR triggers full CI on `main` (per [0019](0019-release-with-changesets-and-npm-trusted-publishing.md)).
  - Checks out `origin/main` into `chore/sync-<name>`, runs `git merge --squash` of the published commit, carries forward closing issue references (`Closes #...`) extracted from hotfix commits and merged non-release PRs, and opens or updates a PR targeting `main` titled `chore(release): sync <name> into main`.
  - Embeds a machine-readable marker (`<!-- hotfix-source-branch: release/<name> -->`) in the PR body.
  - If `git merge --squash` hits conflicts or `git push` fails, creates (or comments on) an open tracking issue titled `chore(release): manually sync <name> into main` (labels `type: tooling`, `qwik: v1`) containing conflicted files and copy-paste resolution commands, and fails the job so maintainers are notified immediately.
- **Automated branch deletion (`.github/workflows/hotfix-cleanup.yml`)**:
  - Triggers on `pull_request: { types: [closed], branches: [main] }` when the PR was merged, came from the same repository, and contains the `<!-- hotfix-source-branch: release/<name> -->` marker.
  - Validates the extracted branch name and deletes `refs/heads/release/<name>` using `leve-bot` (treating already-deleted branches as idempotent success), while git tags and GitHub releases remain intact.
- **Least-privilege ruleset split on `refs/heads/release/*`**:
  - Split the single lifecycle ruleset from [0044](0044-publish-hotfixes-from-release-branches.md) into `Restrict release branch creation` (Repository Admin bypass only) and `Restrict release branch deletion` (Repository Admin + `leve-bot` GitHub App ID `6007677`), while keeping `Protect release branches` with zero bypass actors.

## Rationale

- Keeping `main` syncs behind a `chore/sync-*` PR ensures every hotfix back-sync passes full CI and maintainer review before landing on `main`.
- Splitting `creation` and `deletion` rulesets grants `leve-bot` only the narrow ability to delete finished `release/*` branches when triggered on `main`, without letting any automation open unauthorized `release/*` branches or skip `Protect release branches`.
- Falling back to a structured issue on merge conflicts ensures an already-published npm release never silently disappears from `main`.

## Consequences

- Maintainers only need to merge the generated release PR on `release/<name>` and then merge the automatically created `chore/sync-<name>` PR into `main`; manual git commands are needed only if `main` has conflicting changes.
- Because `sync-hotfix` uses `leve-bot` (`Actions: read`, `Contents: write`, `Issues: write`, `Pull requests: write`), a hotfix that modifies `.github/workflows/*.yml` cannot be pushed automatically unless `Workflows: Read and write` is granted to `leve-bot`; when not granted, the job creates the manual-sync issue cleanly.

## Revisit When

- Development of 2.0 starts and a long-lived maintenance branch (such as `release/v1`) is introduced, at which point auto-sync and auto-cleanup should be scoped strictly to `release/hotfix-*` so maintenance branches are neither synced back to 2.0 `main` nor deleted.
