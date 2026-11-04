# Release automation and version control
alias release-cli := repo-cli

[positional-arguments]
release-version-set version:
    node scripts/dev-cli.ts version set {{recipe_args}}

release-version-check:
    just release-cli version check

release-npm-dry-run: lint-ts build-sdks typecheck-sdks unittest-ts
    just release-cli npm publish --mode=dry-run --report=temp/release/npm/dry-run-report.json

release-npm-publish: lint-ts build-sdks typecheck-sdks unittest-ts
    just release-cli npm publish --mode=publish --provenance --report=temp/release/npm/publish-report.json

release-crates-package: lint-rs unittest-rs integration-rs
    just release-cli crates publish --mode=package --report=temp/release/crates/package-report.json

release-crates-package-blocked: lint-rs unittest-rs integration-rs
    just release-cli crates publish --mode=package --allow-blocked --allow-dirty --report=temp/release/crates/blocked-package-report.json

release-crates-publish: lint-rs unittest-rs integration-rs
    just release-cli crates publish --mode=publish --report=temp/release/crates/publish-report.json

[positional-arguments]
release-docker-metadata ref: lint build typecheck unittest integration
    node scripts/dev-cli.ts docker publish --ref {{recipe_args}}

[positional-arguments]
action-cli *args:
    node scripts/dev-cli.ts actions {{recipe_args}}

action-release-validate:
    just action-cli release validate

[positional-arguments]
action-release-dry-run *args:
    node scripts/dev-cli.ts actions release dispatch --dry-run {{recipe_args}}

[positional-arguments]
action-release-run *args:
    node scripts/dev-cli.ts actions release dispatch {{recipe_args}}
