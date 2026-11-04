# SecurityDept agent guide

Use the user's language in chat and English in code and comments. Be concise. Explain non-obvious decisions, not mechanics. This is the canonical agent guide; keep task progress and review notes out of it.

## Start with the task

- New to the repo: read the [overview](docs/en/000-OVERVIEW.md) and [architecture](docs/en/001-ARCHITECTURE.md). Reusable contracts live in Rust crates and TypeScript SDKs; the Axum server and React WebUI are reference integrations.
- Authentication: check [context ownership and modes](docs/en/020-AUTH_CONTEXT_AND_MODES.md) before moving behavior between host, SDK and server. For errors or client IPs, see [error contracts](docs/en/005-ERROR_SYSTEM_DESIGN.md) or [Real-IP policy](docs/en/006-REALIP.md).
- SDK changes: follow the [SDK guide](docs/en/007-CLIENT_SDK_GUIDE.md#public-api-design-rules). Check consumers, tests, [public surface inventory](sdks/ts/public-surface-inventory.json) and [migrations](docs/en/110-TS_SDK_MIGRATIONS.md) when changing exports or behavior.
- Delivery: see [contributor setup and checks](CONTRIBUTING.md), [release automation](docs/en/008-RELEASE_AUTOMATION.md) and the [roadmap](docs/en/100-ROADMAP.md). Do not stage, commit, tag or publish unless requested. When drafting or reviewing a commit message, follow [Commit messages](CONTRIBUTING.md#commit-messages).

## Tooling and delivery

- Use the project mise environment for Node, pnpm and Rust, e.g. `mise exec -- just lint`. Check `mise current` before relying on results. Never substitute a different host toolchain.
- Node comes from [mise.toml](mise.toml), Rust from [rust-toolchain.toml](rust-toolchain.toml), pnpm only from the root [packageManager](package.json). Keep mise, Turbo and Docker on these sources. Use upstream major refs for GitHub Actions; replace updater-generated SHAs with the matching major.
- Use Just for tasks (`.env` is loaded). Preserve public recipes and forward arguments positionally, not as shell text. `just dev-cli` runs the Rust management CLI; `just repo-cli` or `pnpm dev-cli` runs repository automation.
- Register commands in [scripts/dev-cli.ts](scripts/dev-cli.ts), Optique parsers in [scripts/commands/](scripts/commands/) and operations in [scripts/lib/](scripts/lib/). Node 26 runs ESM TypeScript directly. Keep automation non-interactive; if adding prompts, use `@inquirer/prompts` in the command layer with explicit `--interactive` and `--no-interactive` support.
- Only [release metadata](securitydept-metadata.toml) and the developer CLI own release policy. Use `just release-version-set` and `just release-version-check` for manifests and Cargo path requirements, `just fix-release-metadata` for shared metadata and generated package READMEs. Do not duplicate version or tag logic. Reserve `--allow-dirty` for local blocked crate packaging.
- Accept `X.Y.Z`, `X.Y.Z-alpha.N` or `X.Y.Z-beta.N`. Infer channels: alpha → nightly, beta → rc, stable → latest (also release for containers).
- Format first, then lint, typecheck, build and test affected surfaces. For scripts run `pnpm typecheck:scripts` and `pnpm test:dev-cli`. Report failed or skipped checks explicitly.

## Implementation boundaries

- Prefer mature libraries and existing project primitives. Inline trivial single-use helpers; extract for reuse, clarity or a stable boundary. Prefer classes for stateful implementations with shared methods; keep factories for real composition and host adaptation.
- Inject environment capabilities explicitly. Model absence with `null` or `undefined`; do not silently fall back to ambient globals unless the API documents it. Keep secrets out of logs, traces and examples.
- TypeScript: use project references, bundler resolution and extensionless imports where supported. Use `@standard-schema` contracts. Prefer `as const` objects with derived value unions for string domains and named constants for repeated public or trace vocabulary.
- Public SDK APIs use options objects. Reserve positional second arguments for self-evident cases; when widening, move the whole argument to options. Internal RxJS composition is fine; expose project signal, event stream and cancellation interfaces.
- Keep production SDKs ES2022-compatible. In Node 26 tests prefer lexical `using` / `await using` for owned disposable values. Document exceptions for lifecycle tests. Post-disposal behavior is undefined. Preserve necessary internal cleanup ordering, but never assert or document exact RxJS emission, completion or teardown order as a public contract.
- Follow the existing stack: Rust, Axum, serde, snafu and tracing on the server; Vite, React, TanStack, Tailwind and shadcn/ui in the WebUI. Use two-space YAML and minimal quoting; in Bash use `set -e`, `[[ ]]` and quoted variables.

## Documentation and files

- Update user-facing docs in English and Chinese together. Keep current behavior and plans in guides, history in [CHANGELOG.md](CHANGELOG.md). Do not translate or publish agent instructions. Use `data/` for project data and `temp/` for scratch files. Tracked files must not depend on local iteration notes.
- Edit English convention documents at the root, their translations under `docs/zh/`, and topic guides at matching `docs/<lang>/NNN-TITLE.md` paths. Prefer same-language links and include reciprocal language links at the bottom. Resolve links from the canonical source.
- `docs/en/` aliases are relative symlinks. [docsite/](docsite/) renders the sources at `securitydept.ethaxon.com` with base `/`. When adding pages update the [route list](scripts/lib/documentation-layout.ts) and run `just fix-docsite-symlink`. Use `just check-docs-worktree` while editing, then `just check-docs` (including Git mode 120000) and `just build-docs` before delivery.
