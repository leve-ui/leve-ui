# 0042. Verify trusted publishing before release and publish all or nothing

- Status: Accepted
- Date: 2026-12-05
- Related: [0019](0019-release-with-changesets-and-npm-trusted-publishing.md), [0020](0020-bootstrap-new-packages-and-keep-individual-packages.md), [0023](0023-skip-publishing-until-all-packages-are-bootstrapped.md)

## Context

Merging the release PR on 2026-12-04 published 37 packages, but four new packages (`listbox`, `select`, `steps`, `tree-view`) failed with `ENEEDAUTH`. `@leve-ui/core@0.4.0` depends on them, so `changeset publish` skipped it too. Docs and Storybook were not deployed. The four packages had been bootstrapped ([0020](0020-bootstrap-new-packages-and-keep-individual-packages.md)) days earlier, but their trusted publishers were no longer valid when the release PR was merged. Re-registering the trusted publishers and re-running the workflow published the rest.

The existing guards did not catch this:

- "Publish readiness" and `release.mjs` ([0023](0023-skip-publishing-until-all-packages-are-bootstrapped.md)) only check that each package exists on npm.
- Checking the trusted publisher when bootstrapping is not enough either: the release PR can be merged long after bootstrapping, and the publisher can become invalid in between.

What matters is whether the Release workflow can authenticate at the time it publishes. The workflow can test this without publishing anything: `npm publish` exchanges the workflow's OIDC token for a short-lived npm token (`POST /-/npm/v1/oidc/token/exchange/package/<name>`), and that exchange fails when the package has no valid trusted publisher for this repository and workflow file.

## Considered Options

1. **Check the trusted publisher when bootstrapping** — Simple, but cannot detect a publisher that becomes invalid before the release PR is merged.
2. **Check from the release PR's CI (`ci.yml`)** — Runs on the PR itself, but the OIDC token would come from `ci.yml`, which is not the registered trusted publisher, so the exchange would fail for every package.
3. **Check from the Release workflow, on every update of the release PR and right before publishing** — The OIDC token comes from `release.yml`, exactly as when publishing. The result is reported on the release PR, and publishing stops entirely if a package cannot be published.

## Decision

We will check trusted publishing from the Release workflow (`release.yml`) at two points, by exchanging its OIDC token for each package. Nothing is published by the check.

- **When the release PR is opened or updated** (every push to `main` with pending changesets), `.github/scripts/check-trusted-publishing.mjs` checks every public package that exists on npm and posts a **"Trusted publishing"** check run on the release PR's head commit with the GitHub App token. A failure lists the packages and the trusted publisher values to register. The Release workflow itself stays green.
- **Right before publishing**, `release.mjs` checks every package whose current version is not on npm yet. If any of them cannot be published, it publishes nothing, fails the workflow, and lists the packages to fix. After fixing them, re-running the workflow publishes everything.

We will not make "Trusted publishing" a required status check. It is posted only on the release PR, and a required check that never reports would block every other PR.

## Rationale

- The check uses the same workflow file and the same token exchange as publishing, so it does not depend on how or why a trusted publisher became invalid.
- Re-checking on every update of the release PR keeps the result close to the time of merging.
- All-or-nothing publishing avoids partial releases, where some packages are published and their dependents (such as `@leve-ui/core`) are not.
- Option 2 cannot authenticate, and option 1 does not cover the gap between bootstrapping and merging.

## Consequences

- The GitHub App used by the Release workflow needs the **Checks: write** permission.
- The check only runs when the release PR is updated. A trusted publisher that becomes invalid after the last update is caught by the check before publishing, which then publishes nothing.
- To re-run the "Trusted publishing" check after fixing npm, re-run the latest Release workflow run on `main`. The "Re-run" button of the check run itself does nothing, because no workflow handles that event.
- Each check adds one OIDC token request and one token exchange per package to the Release workflow.
- If npm changes the token exchange endpoint, the check fails for every package. `findUntrustedPackages()` in `.github/scripts/workspace.mjs` follows `lib/utils/oidc.js` of the npm CLI.

## Revisit When

- npm offers an API to read a package's trusted publishers with the workflow's own credentials, or scope-wide trusted publishers.
- The "Trusted publishing" check should become required (for example, if checks can be required only for the release PR branch).
