# Lint, formatting, and repo maintenance
lint-rs:
    cargo clippy --workspace --all-features

lint-ts:
    pnpm lint

lint: lint-rs lint-ts

fix-rs:
    cargo clippy --workspace --all-features --fix --allow-dirty

fix-ts:
    pnpm lint-fix

fix-docsite-symlink:
    node scripts/dev-cli.ts docs sync-symlink

# Check local documentation without requiring staged aliases.
check-docs-worktree:
    node docsite/scripts/check-docs.ts --worktree-only

# Verify documentation sources and the Git index before delivery.
check-docs:
    node docsite/scripts/check-docs.ts

fix-release-metadata:
    just release-cli metadata sync

fix: fix-rs fix-ts fix-docsite-symlink fix-release-metadata

# Type checking and client iteration checks
typecheck-sdks:
    pnpm typecheck:sdks

typecheck-webui:
    pnpm typecheck:webui

typecheck:
    pnpm typecheck

verify-client-sdk-iteration:
    pnpm lint-fix
    pnpm verify:ts
    pnpm stage:webui
