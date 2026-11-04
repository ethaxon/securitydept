import {
	argument,
	choice,
	message,
	object,
	option,
	string,
	withDefault,
} from "@optique/core";
import { defineCommand } from "@optique/discover";
import { runCratesPublish } from "../lib/crates-release.ts";
import { runDockerPublish } from "../lib/docker-release.ts";
import { runMetadataSync } from "../lib/metadata-sync.ts";
import { runNpmPublish } from "../lib/npm-release.ts";
import {
	ensureVersionConsistency,
	setWorkspaceVersion,
} from "../lib/version.ts";
import {
	enabledFlag,
	outputFormatOption,
	pathOption,
	stringOption,
} from "./options.ts";

export const releaseCommands = [
	defineCommand({
		path: ["version", "set"],
		metadata: { brief: message`Set the workspace release version.` },
		parser: object({ version: argument(string({ metavar: "VERSION" })) }),
		handler: ({ version }) => setWorkspaceVersion(version),
	}),
	defineCommand({
		path: ["version", "check"],
		metadata: { brief: message`Check the workspace release version.` },
		parser: object({}),
		handler: ensureVersionConsistency,
	}),
	defineCommand({
		path: ["metadata", "sync"],
		metadata: { brief: message`Synchronize publishable package metadata.` },
		parser: object({
			scope: withDefault(
				option("--scope", choice(["all", "rust", "npm"])),
				"all",
			),
		}),
		handler: runMetadataSync,
	}),
	defineCommand({
		path: ["npm", "publish"],
		metadata: { brief: message`Pack or publish the TypeScript SDKs.` },
		parser: object({
			mode: withDefault(
				option("--mode", choice(["dry-run", "publish"])),
				"dry-run",
			),
			tag: stringOption("--tag"),
			provenance: enabledFlag("--provenance"),
			packDestination: pathOption("--pack-destination"),
			reportPath: pathOption("--report"),
		}),
		handler: runNpmPublish,
	}),
	defineCommand({
		path: ["crates", "publish"],
		metadata: { brief: message`Package or publish the Rust crates.` },
		parser: object({
			mode: withDefault(
				option("--mode", choice(["package", "publish"])),
				"package",
			),
			allowBlocked: enabledFlag("--allow-blocked"),
			allowDirty: enabledFlag("--allow-dirty"),
			reportPath: pathOption("--report"),
		}),
		handler: runCratesPublish,
	}),
	defineCommand({
		path: ["docker", "publish"],
		metadata: { brief: message`Calculate Docker release tags and labels.` },
		parser: object({
			ref: stringOption("--ref"),
			sha: stringOption("--sha"),
			image: stringOption("--image"),
			revision: stringOption("--revision"),
			sourceUrl: stringOption("--source-url"),
			format: outputFormatOption,
			githubOutputPath: pathOption("--github-output-path"),
		}),
		handler: runDockerPublish,
	}),
];
