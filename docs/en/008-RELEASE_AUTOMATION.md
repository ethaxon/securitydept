# Release Automation

This document is the operational reference for SecurityDept release automation. It expands the short rules in [AGENTS.md](../../AGENTS.md) and defines how local release commands, versioning, and GitHub workflows are expected to behave.

## Scope

Only two checked-in authorities define release behavior:

- [`securitydept-metadata.toml`](../../securitydept-metadata.toml) is the checked-in source of truth for the project version and the set of release-managed manifests.
- [`scripts/dev-cli.ts`](../../scripts/dev-cli.ts) is the only supported entrypoint for version changes, npm publishing, crates publishing, and Docker tag calculation.

`justfile`, pre-commit hooks, and GitHub Actions should call `dev-cli` or `just release-*` recipes. They should not carry a second copy of release-channel or tag-derivation logic.

## Supported Version Shapes

SecurityDept release versions are intentionally restricted to three shapes:

- `X.Y.Z`
- `X.Y.Z-alpha.N`
- `X.Y.Z-beta.N`

Rejected shapes include:

- `-rc.N`
- prerelease identifiers other than `alpha` or `beta`
- extra prerelease segments such as `-beta.1.foo`
- build metadata such as `+build.5`

The repository enforces this through `dev-cli version check` and `dev-cli version set`.

## Channel Mapping

Release channels are inferred from the version, not passed manually.

| Version shape | Stage | npm dist-tag | Docker channel tag |
| --- | --- | --- | --- |
| `X.Y.Z-alpha.N` | early prerelease | `nightly` | `nightly` |
| `X.Y.Z-beta.N` | release-candidate track | `rc` | `rc` |
| `X.Y.Z` | stable | `latest` | `latest`, `release` |

`latest` is the default stable channel; `release` is an additional stable container alias.

## Release CLI Commands

Run `mise exec -- pnpm dev-cli --help` to list commands. The CLI uses Node to run the TypeScript source directly, and all current commands take their inputs from arguments or the environment. `pnpm release` and the existing `just release-*` recipes use the same entrypoint. Run `mise exec -- pnpm test:dev-cli` to verify CLI behavior.

Primary commands:

- `node scripts/dev-cli.ts metadata sync`
- `node scripts/dev-cli.ts version check`
- `node scripts/dev-cli.ts version set X.Y.Z[-alpha.N|-beta.N]`
- `node scripts/dev-cli.ts npm publish --mode=dry-run --report=temp/release/npm/dry-run-report.json`
- `node scripts/dev-cli.ts npm publish --mode=publish --provenance --report=temp/release/npm/publish-report.json`
- `node scripts/dev-cli.ts crates publish --mode=package --report=temp/release/crates/package-report.json`
- `node scripts/dev-cli.ts crates publish --mode=package --allow-blocked --allow-dirty --report=temp/release/crates/blocked-package-report.json`
- `node scripts/dev-cli.ts crates publish --mode=publish --report=temp/release/crates/publish-report.json`
- `node scripts/dev-cli.ts docker publish --ref=refs/tags/vX.Y.Z[-alpha.N|-beta.N]`
- `node scripts/dev-cli.ts workflow tests-preflight --format=github-output`
- `node scripts/dev-cli.ts workflow release-plan --format=github-output`

Behavioral rules:

- `metadata sync` writes shared publish metadata from [`securitydept-metadata.toml`](../../securitydept-metadata.toml) into publishable Rust crates and publishable npm packages, including descriptions, authors, licenses, Rust crate categories, keywords, repository links, and generated package `README.md` documentation pointers. Update the generator when changing generated README content.
- `version set` updates every release-managed `package.json` and `Cargo.toml` listed in [`securitydept-metadata.toml`](../../securitydept-metadata.toml), and syncs the English and Chinese README source badges: npm uses release dist-tags (`latest` for stable, `rc` for beta, `nightly` for alpha), while crates.io prereleases use a version-pinned static badge because crates.io has no dist-tag channel.
- `version set` writes `~X.Y.Z[-alpha.N|-beta.N]` for internal `path` dependencies between publishable Rust crates. `version check` verifies these requirements. Neither updates `Cargo.lock`.
- `npm publish` infers the dist-tag from the version unless an explicit override is passed.
- `npm publish` disables pnpm Git branch checks automatically in GitHub Actions tag workflows, so detached release-tag checkouts do not fail on `publish-branch` enforcement.
- `npm publish --mode=publish` queries the npm registry first and skips any package version that is already published, so rerunning after a partial publish only continues with the remaining packages.
- `npm publish --report=...` writes the package publish/skip result set used by both local release recipes and GitHub Actions artifacts.
- npm package tarball manifest cleanup is owned by the root [`/.pnpmfile.cjs`](../../.pnpmfile.cjs) `hooks.beforePacking` hook rather than ad hoc release-script file rewriting. This hook rewrites `@securitydept/*` `workspace:` version specifiers to the package version that is being published, strips monorepo-only `monorepo-tsc` export conditions from all published packages, and strips Angular-only publish-time fields such as root-only `files` and `devDependencies`.
- Angular SDK packages must publish from the package root with `publishConfig.directory = "dist"`; do not run `pnpm pack` or `pnpm publish` directly inside `dist`, because that loses workspace resolution context before `beforePacking` can sanitize the manifest.
- the GitHub Actions npm publish job uses npm trusted publishing via GitHub OIDC and does not inject a long-lived `NPM_TOKEN`; both the workflow and the local publish entrypoint now pass `--provenance` explicitly so provenance does not depend on implicit defaults.
- `crates publish --allow-dirty` exists only for local blocked packaging loops where the working tree is intentionally dirty; it is not part of CI publish flows.
- the default `crates publish --mode=package` gate packages all publishable workspace crates in one `cargo package --workspace` invocation. This is required for prerelease internal dependencies, because Cargo verifies later crates against the temporary packaged registry instead of looking only at crates.io for versions that have not been published yet.
- `crates publish --mode=package` and `crates publish --mode=publish` use Cargo's default package/publish verification behavior. They do not pass `--release`; the verification compile therefore uses the dev/debug target directory and `crates-release` restores the Tests workflow debug cache read-only, not the Docker release-profile cache.
- `crates publish --mode=publish` queries crates.io before each crate upload and skips versions that are already present, so rerunning after a partial publish does not fail on duplicate uploads.
- `temp/release/crates/package-report.json` is reserved for the real package gate without `--allow-blocked` and without `--allow-dirty`; blocked diagnostics must write to a separate report such as `temp/release/crates/blocked-package-report.json`.
- the GitHub Actions crates publish job uses crates.io trusted publishing by exchanging the GitHub OIDC token through `rust-lang/crates-io-auth-action@v1`, then passes the short-lived token to `cargo publish`; it does not read a repository-stored `CARGO_REGISTRY_TOKEN` secret.
- `docker publish` is the authoritative Docker tag planner and can emit human-readable output, JSON, or GitHub Actions outputs.

## Just Recipes

The root `justfile` imports topic modules from `justfiles/*.just` so local entrypoints remain predictable while the file stays readable:

- bootstrap and environment setup
- local development
- build tasks
- lint and maintenance
- release automation
- tests and verification
- utilities

Imported recipes still execute from the root justfile working directory. Complex cross-platform behavior belongs in TypeScript CLIs or library modules, not in large shell blocks inside the just recipes.

The release block intentionally avoids explicit prerelease tags. The current version already carries the stage, so commands such as `just release-npm-dry-run` and `just release-npm-publish` should infer the correct channel automatically.

Rust Kubernetes e2e helpers are routed through `scripts/dev-cli.ts kube ...`, backed by `scripts/lib/kube-test-resources.ts` and `scripts/lib/kube-test-runner.ts`. The CLI uses Dockerode for Docker resource management, applies `securitydept.test=true` labels to SecurityDept-owned local test resources, and provides:

- `just ensure-kube-test-helper`
- `just e2e-rs`
- `just e2e-rs-hot`
- `just e2e-rs-isolated`
- `just clean-kube-test-artifacts`
- `just clean-kube-test-images`

## GitHub Actions Rules

Release-related workflows must follow these rules:

- active workflow entrypoints are limited to `.github/workflows/docs.yml`, `.github/workflows/tests.yml`, and `.github/workflows/release.yml`.
- `tests.yml` owns repository verification. It runs on `main`, `release`, `v*.*.*` tags, pull requests to `main`, and manual dispatch. It writes `tests-workflow-report` so release runs can be audited against the source SHA they depend on. After every successful `release` branch push run, `tests.yml` dispatches `.github/workflows/release.yml` through `workflow_dispatch` with explicit source ref/SHA and publish toggles.
- `release.yml` is the only release/build/publish entrypoint. It starts through `workflow_dispatch` only.
- Background: crates.io trusted publishing does not support the `workflow_run` trigger event, so the automated path must dispatch `release.yml` after a successful `tests.yml` run instead of requesting OIDC from `workflow_run`.
- `release.yml` owns the source publish gate: it resolves the source with `dev-cli workflow release-plan`, runs `dev-cli version check`, compares the checked-in version to the expected tag, and verifies tag or `release` branch source lineage before any publish job can run.
- `release` branch publish is the primary automated path. Its expected tag policy is `create-after-publish`: `release-plan` and `validate-release-ref` report the expected tag status, a missing expected tag is allowed before publish, and an existing expected tag must already point to the selected source SHA or the release fails before publishing.
- After all selected publish jobs succeed, the `release-tag` job creates and pushes the expected `vX.Y.Z[-alpha.N|-beta.N]` tag for `release` branch sources. On the release branch path, the tag is the release result and audit anchor; auditing or retrying a tag or another source requires manually dispatching `release.yml` and passing the same release gate.
- `workflow_dispatch` on `release.yml` may publish only when the selected source passes the same release gate; manual toggles choose whether npm, crates, and Docker publish jobs run.
- Local `act` runs are detected by `dev-cli workflow release-plan` through `ACT=true` or `SECURITYDEPT_LOCAL_ACTIONS=true` and emit `local_run=true`. npm uses `--mode=dry-run`, crates stop at the package gate, and Docker builds and loads only `linux/amd64` as `securitydept-runtime:local`. The runner must present a Linux x86-64 environment and support artifact transfer between jobs. There is no registry login, push, or manifest publication.
- Local `act` release source validation keeps version/tag shape checks but avoids remote `origin/release` fetches. Real GitHub runs still enforce release-branch reachability against `origin/release` before publishing.
- real npm OIDC publish runs in the `npm-release` job inside `release.yml` with the `npm-release` environment. npm trusted publisher configuration must therefore bind publishable packages to `.github/workflows/release.yml` and `npm-release`.
- `npm-release` is the only job that may request npm `id-token: write`; it builds the TypeScript SDK packages from the validated source and publishes with `dev-cli npm publish --mode=publish --provenance --report=...`.
- crates publish uses `dev-cli crates publish`; package gates must not use `--allow-blocked`, publish jobs keep `--allow-dirty` and `--allow-blocked` out, and `rust-lang/crates-io-auth-action@v1` enables crates.io trusted publishing.
- real crates.io OIDC publish runs in the `crates-release` job inside `release.yml` with the `crates-io-release` environment. crates.io trusted publisher configuration must bind publishable crates to `.github/workflows/release.yml` and `crates-io-release`.
- `crates-release` is the only job that may request crates.io `id-token: write`; it runs `crates publish --mode=package`, exchanges GitHub OIDC through `rust-lang/crates-io-auth-action@v1`, then runs `crates publish --mode=publish`. Package and publish reports are uploaded separately.
- After the release gate, `docker-webui` builds static assets once while `docker-rust` builds `securitydept-server` and `securitydept-cli` natively on Ubuntu 24.04 amd64 and arm64. `docker-platform` downloads the corresponding binaries and shared WebUI, stages them under `temp/release-runtime/`, and assembles `Dockerfile.runtime`. Each platform pushes only by digest and smoke-tests both binaries and the WebUI before handing off the digest.
- `docker-release` publishes a multi-platform manifest only after both platform jobs succeed. `dev-cli docker publish` still owns tags and labels. For `refs/heads/release`, it uses `refs/tags/<expected-tag>` so version, channel, and immutable `sha-*` tags all point to the same two-platform manifest. `docker-publish-report` contains the publish plan, platform digests, and manifest metadata, not a duplicate of the build artifacts.
- Both runtime images use Debian Trixie slim. `Dockerfile.runtime` copies artifacts only; the root `Dockerfile` is a source-build fallback. Its build stages use mise for Rust (from `rust-toolchain.toml`), Node (from `mise.toml`), pnpm (from root `package.json`), and `cargo-chef` (from `mise.docker.toml`). The final images do not contain the build toolchains.
- standalone npm, crates, Docker, and common-CI workflows are not active release entrypoints. Reintroducing one requires updating this document and moving trusted-publisher bindings deliberately.

## Cache And Artifact Rules

- pnpm and Rust setup/cache behavior is owned by repo-local composite actions under `.github/actions/`.
- pnpm cache modes are explicit: `read-write`, `read-only`, and `none`. The stable restore key is `pnpm-store-${runner.os}-${hashFiles(lockfile)}`; only one job in a workflow topology may be the read-write owner for that key.
- Turborepo owns the JS/TS build and test task graph. TypeScript project references and `tsc -b` own source typechecking and its `dist-tsc` outputs. tsdown package declarations use the shared `scripts/tooling/sdk-declarations.ts` configuration to resolve dependency `dist` exports, without the source-only `monorepo-tsc` condition or project references; Turbo builds/restores these dependencies first. Packaging must not depend on a preceding typecheck or local `dist-tsc` files. The npm-release job checks built declaration contracts before publishing. GitHub Actions persists `.turbo` separately for test, npm-release, and WebUI-release scopes; no remote cache credentials are required.
- Rust cache modes are also explicit. A job that uses the shared key as `read-write` must be the only writer in that topology; downstream jobs use `read-only` restore or artifacts.
- Rust shared keys are stable lane/profile scopes such as `securitydept-rust-${runner.os}-pr-mainline-debug`, `securitydept-rust-${runner.os}-mainline-debug`, and `securitydept-rust-${runner.os}-release`. Do not embed `hashFiles(...)` manually in workflow `shared-key` values; `Swatinem/rust-cache` already adds its own Rust-environment hash for Cargo manifests, lockfiles, toolchains, and relevant env vars, and it can restore from previous lockfile versions.
- Rust cache ownership is split by profile and workflow source:

	| Cache key profile | Read-write owner | Consumers | Notes |
	| --- | --- | --- | --- |
	| `securitydept-rust-${runner.os}-${cache_scope}-debug` | the Tests workflow `rust-debug-cache-prime` job | clippy, Rust tests, E2E prebuild, and `release.yml` `crates-release` read-only restore | `cache_scope` uses bounded shared lanes such as `pr-mainline` and `mainline`, rather than one key per PR/branch |
	| `securitydept-rust-${runner.os}-${cache_scope}-release` in `release.yml` | `docker-rust` amd64 | native amd64 runtime binaries | preserves the existing release cache scope |
	| `securitydept-rust-${runner.os}-${cache_scope}-release-arm64` in `release.yml` | `docker-rust` arm64 | native arm64 runtime binaries | independent from amd64 |

	Jobs outside the listed owner restore read-only or do not touch the key.

- Docker buildx cache is scoped to runtime image layers per platform (`docker-runtime-amd64` and `docker-runtime-arm64`). Packaging jobs consume artifacts and do not install Rust or Node or restore compiler caches.

## Local Workflow

In an activated mise environment, run these steps first if changing versions. Substitute the target version for `X.Y.Z`:

```bash
just release-version-set X.Y.Z
cargo check --workspace --all-features
just release-version-check
git diff -- Cargo.lock
```

Review the lockfile for unrelated dependency changes and move the pending entries into the matching section of the root `CHANGELOG.md`. Version synchronization does not tag or publish. Before publishing, run:

1. `just fix-release-metadata`
2. `just release-version-check`
3. `just release-npm-dry-run`
4. `just release-crates-package`
5. `just release-docker-metadata vX.Y.Z`

For local workflow simulation, prefer the `just` wrappers around `dev-cli actions release`: `just action-release-validate` and `just action-release-dry-run`. `just action-release-run` is temporarily disabled while the project replaces the removed act-js integration with the planned local workflow runner. Release publish jobs must still use local dry-run/package/build paths for local simulation and must not push to npm, crates.io, or GHCR.

Example validation commands:

```bash
just action-release-validate
just action-release-dry-run
```

The action recipes accept both CLI-style flags such as `--publish-npm=false` and just-friendly shorthand such as `publish_npm=false`.
Publish toggles default to `false`, matching `release.yml` manual dispatch defaults; opt in per channel when local package/build simulation is needed.

`act -n` does not execute `release-plan`, so jobs whose `if` condition depends on `needs.release-plan.outputs.*` may not expand in dry-run mode. Full local workflow execution is intentionally unavailable until the replacement local runner is integrated.

## Maintenance Expectations

When release rules change:

- update `dev-cli` first
- update workflows, `justfile`, and `justfiles/*.just` to call into that logic instead of duplicating it
- update this document and the summary rule in [AGENTS.md](../../AGENTS.md)

Do not add new release channels, ad hoc workflow-only tag rules, or manual per-command dist-tag flags without updating the shared release policy.

---

[English](008-RELEASE_AUTOMATION.md) | [中文](../zh/008-RELEASE_AUTOMATION.md)
