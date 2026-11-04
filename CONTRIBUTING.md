# Contributing to SecurityDept

## Development entrypoints

Install mise and Just, plus PowerShell 7.4 or later on Windows. From the root, run `mise install` and then `mise exec -- just setup` to install workspace dependencies, check the Rust workspace and install the independent docs dependencies. The commands below assume an activated mise environment; otherwise prefix them with `mise exec --`.

- **Repository automation**: `pnpm dev-cli --help` or `just repo-cli --help`. The `just release-cli` alias remains available. See [release automation](docs/en/008-RELEASE_AUTOMATION.md) for versions and channels.
- **Management CLI**: `just dev-cli --help` runs the Rust `securitydept-cli` for [credentials and Real-IP](docs/en/002-FEATURES.md#management-cli), not repository automation.
- **Local apps**: run `just dev-server` and `just dev-webui` separately. Check [who owns authentication state](docs/en/020-AUTH_CONTEXT_AND_MODES.md) first; reference app routes are not SDK contracts.

## Choose checks by change

| Area | Local commands |
| --- | --- |
| Developer CLI | `pnpm typecheck:scripts` and `pnpm dev-cli test cli` (equivalent to `just test-dev-cli`) |
| SDKs and WebUI | `pnpm dev-cli check lint --scope ts` and `pnpm verify:ts` (CLI tests, builds, unit tests and typechecking) |
| Rust | `pnpm dev-cli check lint --scope rust`, `just unittest-rs` and `just integration-rs` |
| Cross-cutting | `just lint` and `pnpm dev-cli check typecheck`, then build and test the affected modules |

`just test-all` also runs end-to-end suites. Prepare Docker and the Kubernetes test environment for Rust and run `just setup-playwright` for browser tests.

## Documentation ownership

Edit English convention documents such as `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `LICENSE.md` at the repository root. Their same-name entries under `docs/en/` are relative symbolic links, not copies. Edit Chinese translations under [`docs/zh/`](docs/zh/README.md). The license and release history use the original English text.

Keep topic guides as regular files under `docs/en/` and `docs/zh/`, with matching relative paths and reciprocal language links. Resolve Markdown links and images relative to the file you edit, not its site alias. `docsite/` contains VitePress configuration and site assets; its Markdown links expose the source documents. When adding a topic, update the shared [site route list](scripts/lib/documentation-layout.ts) as well as the sources.

## Verify documentation

For docs-only work, install dependencies with `just setup-docs`. While editing, run `pnpm dev-cli check docs --worktree-only` (or `just check-docs-worktree`) to check files and links without inspecting the Git index. Before delivery run `just check-docs` and `just build-docs`.

`check-docs` validates relative symlinks in the filesystem and Git index, locale coverage, and local Markdown links. If you add or retarget an alias, include it in the index as a symlink before running the check. `build-docs` builds VitePress independently of the application and checks the publication output. Use `mise exec -- just preview-docs` to preview the result.

## Symlink setup

On Windows, enable Developer Mode or use an account with symbolic-link privileges, and clone with `git clone -c core.symlinks=true <repository-url>`. Changing `core.symlinks` does not replace existing text placeholders. Preserve local changes and restore the managed entries as real symbolic links or use a fresh checkout. Junctions and text placeholders are not accepted.

`mise exec -- just fix-docsite-symlink` recreates missing or incorrect aliases. It reports and leaves ordinary files or directories untouched; review and move their contents deliberately before repairing a managed path.

## Commit messages

Write the entire message in English. The subject states the purpose of the whole commit, not a list of files or tasks.

```text
<type>(<scope>): <purpose of the whole commit>

<what problem this solves and how>
<why these changes belong in one commit>

Changes:
- <type>(<scope>): <what changed and why>
- <type>(<scope>): <what changed and why>

Close #123
```

- Choose the primary `type`: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `build` or `chore`.
- Name the main component or domain in `scope`, for example `server`, `webui`, `cli`, `dev-cli`, `sdk`, `token-set`, `oidc`, `realip` or `release`. Omit `(scope)` if no single area dominates.
- Write a one-line imperative subject that names the result. Do not end it with a period.
- Omit the body if the subject is sufficient. Otherwise explain the problem, the solution and why the changes belong together.
- For multiple distinct changes, include `Changes:` with one bullet per change, even if all share a type. Choose each bullet's type and scope independently and explain what changed and why. Omit the list for a single change.
- Separate the subject, body, list and footer with one blank line between the sections you use. Omit the footer when there is no related issue or pull request. Use `Close #123` or `Fixes #123` only when the commit resolves the issue.

Single change:

```text
fix(cli): preserve spaces in command arguments
```

Multiple changes (illustrative issue number):

```text
feat(oidc): let hosts choose a redirect URI for each login

Concurrent logins can start from different routes. The SDK must use
the original redirect URI when exchanging each code, even if callbacks
arrive out of order. The regression test exercises that exact sequence.

Changes:
- feat(token-set): store the redirect URI with each pending state so exchanges use the right URI
- test(sdk): finish callbacks in reverse order to catch state mix-ups

Close #123
```

[English](CONTRIBUTING.md) | [中文](docs/zh/CONTRIBUTING.md)
