import { choice, message, object, option, optional } from "@optique/core";
import { defineCommand } from "@optique/discover";
import { runCommand } from "../lib/process.ts";

const LintScope = { Rust: "rust", TypeScript: "ts" } as const;

export const qualityCommands = [
	defineCommand({
		path: ["check", "docs"],
		metadata: {
			brief: message`Check documentation sources, links and Git aliases.`,
		},
		parser: object({
			worktreeOnly: option("--worktree-only", {
				description: message`Skip Git index validation while editing.`,
			}),
		}),
		handler: ({ worktreeOnly }) =>
			runCommand("just", [worktreeOnly ? "check-docs-worktree" : "check-docs"]),
	}),
	defineCommand({
		path: ["check", "lint"],
		metadata: {
			brief: message`Run Clippy and Biome, optionally limited to one language.`,
		},
		parser: object({
			scope: optional(option("--scope", choice(Object.values(LintScope)))),
		}),
		handler: ({ scope }) =>
			runCommand("just", [
				scope === LintScope.Rust
					? "lint-rs"
					: scope === LintScope.TypeScript
						? "lint-ts"
						: "lint",
			]),
	}),
	defineCommand({
		path: ["check", "typecheck"],
		metadata: {
			brief: message`Typecheck the SDKs, WebUI and repository scripts.`,
		},
		parser: object({}),
		handler: () => runCommand("just", ["typecheck"]),
	}),
	defineCommand({
		path: ["test", "cli"],
		metadata: { brief: message`Run the developer CLI tests.` },
		parser: object({}),
		handler: () => runCommand("just", ["test-dev-cli"]),
	}),
];
