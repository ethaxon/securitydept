import { message, object } from "@optique/core";
import { defineCommand } from "@optique/discover";
import { updateCoreFeatureGates } from "../lib/core-feature-gates.ts";
import { syncDocsiteSymlinks } from "../lib/docsite-symlinks.ts";

export const maintenanceCommands = [
	defineCommand({
		path: ["update-core-feature-gates"],
		metadata: {
			brief: message`Regenerate the Rust core crate feature gates and reexports.`,
		},
		parser: object({}),
		handler: updateCoreFeatureGates,
	}),
	defineCommand({
		path: ["docs", "sync-symlink"],
		metadata: {
			brief: message`Synchronize the Git-compatible docsite symlinks.`,
		},
		parser: object({}),
		handler: () => syncDocsiteSymlinks(),
	}),
];
