# Local development entrypoints
dev-webui:
    pnpm dev:webui

dev-docs:
    cd docsite && pnpm run dev

dev-server:
    watchexec --watch apps/server --watch packages --watch config.toml --exts rs,toml -- cargo run --manifest-path apps/server/Cargo.toml

dev-all:
    zellij --layout dev.kdl

# Run the Rust management CLI (credentials and Real-IP tools).
[positional-arguments]
dev-cli *args:
    @cargo run --manifest-path apps/cli/Cargo.toml -- {{recipe_args}}

# Run the repository developer CLI. Use --help to discover commands.
[positional-arguments]
repo-cli *args:
    node scripts/dev-cli.ts {{recipe_args}}
