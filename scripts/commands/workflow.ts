import {
	choice,
	message,
	object,
	option,
	string,
	withDefault,
} from "@optique/core";
import { defineCommand } from "@optique/discover";
import {
	ReleaseRefValidationKind,
	runEnsureReleaseTag,
	runValidateReleaseRef,
} from "../lib/release-ref.ts";
import { runReleasePlan, runTestsPreflight } from "../lib/workflow.ts";
import {
	enabledFlag,
	outputFormatOption,
	pathOption,
	stringOption,
} from "./options.ts";

export const workflowCommands = [
	defineCommand({
		path: ["workflow", "validate-release-ref"],
		metadata: { brief: message`Validate a release workflow source.` },
		parser: object({
			kind: withDefault(
				option("--kind", choice(Object.values(ReleaseRefValidationKind))),
				ReleaseRefValidationKind.Release,
			),
			mode: withDefault(option("--mode", string()), "publish"),
			publishMode: withDefault(option("--publish-mode", string()), "publish"),
			ref: stringOption("--ref"),
			refName: stringOption("--ref-name"),
			sha: stringOption("--sha"),
			releaseBranch: withDefault(
				option("--release-branch", string()),
				"release",
			),
			format: withDefault(
				option("--format", choice(["human", "github-output"])),
				"human",
			),
			githubOutputPath: pathOption("--github-output-path"),
		}),
		handler: runValidateReleaseRef,
	}),
	defineCommand({
		path: ["workflow", "ensure-release-tag"],
		metadata: { brief: message`Create or verify the planned release tag.` },
		parser: object({
			ref: stringOption("--ref"),
			refName: stringOption("--ref-name"),
			sha: stringOption("--sha"),
			releaseBranch: withDefault(
				option("--release-branch", string()),
				"release",
			),
			push: enabledFlag("--push"),
		}),
		handler: runEnsureReleaseTag,
	}),
	defineCommand({
		path: ["workflow", "tests-preflight"],
		metadata: {
			brief: message`Determine which tests to run for a workflow source.`,
		},
		parser: object({
			workflowFile: withDefault(
				option("--workflow-file", string()),
				"tests.yml",
			),
			reportPath: pathOption("--report"),
			format: outputFormatOption,
			githubOutputPath: pathOption("--github-output-path"),
			repository: stringOption("--repository"),
			githubToken: stringOption("--github-token"),
			runId: stringOption("--run-id"),
			eventName: stringOption("--event-name"),
			eventPath: pathOption("--event-path"),
			ref: stringOption("--ref"),
			sha: stringOption("--sha"),
		}),
		handler: ({ reportPath, ...options }) =>
			runTestsPreflight({
				...options,
				reportPath: reportPath ?? "temp/release/tests/report.json",
			}),
	}),
	defineCommand({
		path: ["workflow", "release-plan"],
		metadata: { brief: message`Plan release jobs for a workflow source.` },
		parser: object({
			reportPath: pathOption("--report"),
			format: outputFormatOption,
			githubOutputPath: pathOption("--github-output-path"),
			eventName: stringOption("--event-name"),
			eventPath: pathOption("--event-path"),
			sourceRef: stringOption("--source-ref"),
			sourceSha: stringOption("--source-sha"),
			publishNpm: withDefault(option("--publish-npm", string()), "auto"),
			publishCrates: withDefault(option("--publish-crates", string()), "auto"),
			publishDocker: withDefault(option("--publish-docker", string()), "auto"),
			localRun: withDefault(option("--local-run", string()), "auto"),
			releaseBranch: withDefault(
				option("--release-branch", string()),
				"release",
			),
		}),
		handler: ({ reportPath, ...options }) =>
			runReleasePlan({
				...options,
				reportPath: reportPath ?? "temp/release/release-plan.json",
			}),
	}),
];
