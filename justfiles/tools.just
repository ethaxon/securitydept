# Generate a Basic Auth hash. Omit the argument for a masked prompt.
[positional-arguments]
hash-password password="":
    @cargo run --manifest-path apps/cli/Cargo.toml -q -- creds hash-password {{if password == "" { "--interactive" } else { "--password " + recipe_args } }}

update-core-feature-gates:
    node scripts/dev-cli.ts update-core-feature-gates
