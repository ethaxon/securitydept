# Contributing to SecurityDept

## Documentation ownership

Edit English convention documents such as `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `LICENSE.md` at the repository root. Their same-name entries under `docs/en/` are relative symbolic links, not copies. Edit Chinese translations under [`docs/zh/`](docs/zh/README.md). The license and release history use the original English text.

Keep topic guides as regular files under `docs/en/` and `docs/zh/`, with matching relative paths and reciprocal language links. Resolve Markdown links and images relative to the file you edit, not its site alias. `docsite/` contains VitePress configuration and site assets; its Markdown links expose the source documents. When adding a topic, update the shared [site route list](scripts/lib/documentation-layout.ts) as well as the sources.

## Verify changes

Use the repository toolchain and run these commands from the root:

```sh
mise install
mise exec -- just setup-docs
mise exec -- just check-docs
mise exec -- just build-docs
```

`check-docs` validates relative symlinks in the filesystem and Git index, locale coverage, and local Markdown links. If you add or retarget an alias, include it in the index as a symlink before running the check. `build-docs` builds VitePress independently of the application and checks the publication output. Use `mise exec -- just preview-docs` to preview the result.

## Symlink setup

On Windows, enable Developer Mode or use an account with symbolic-link privileges, and clone with `git clone -c core.symlinks=true <repository-url>`. Changing `core.symlinks` does not replace existing text placeholders. Preserve local changes and restore the managed entries as real symbolic links or use a fresh checkout. Junctions and text placeholders are not accepted.

`mise exec -- just fix-docsite-symlink` recreates missing or incorrect aliases. It reports and leaves ordinary files or directories untouched; review and move their contents deliberately before repairing a managed path.

[English](CONTRIBUTING.md) | [中文](docs/zh/CONTRIBUTING.md)
