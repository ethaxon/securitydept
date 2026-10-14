import { message, object, option, string, withDefault } from "@optique/core";
import { defineCommand } from "@optique/discover";
import {
	ReleaseRefValidationKind,
	runEnsureReleaseTag,
	runValidateReleaseRef,
} from "../lib/release-ref.ts";
import {
	type GithubOutputFormat,
	runReleasePlan,
	runTestsPreflight,
} from "../lib/workflow.ts";
import { enabledFlag, pathOption, stringOption } from "./options.ts";

function normalizeOutputFormat(format: string): GithubOutputFormat {
	return format === "github-output" || format === "json" ? format : "human";
}

export const workflowCommands = [
	defineCommand({
		path: ["workflow", "validate-release-ref"],
		metadata: { brief: message`Validate a release workflow source.` },
		parser: object({
			kind: withDefault(
				option("--kind", string()),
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
			format: withDefault(option("--format", string()), "human"),
			githubOutputPath: pathOption("--github-output-path"),
		}),
		handler: ({ kind, format, ...options }) =>
			runValidateReleaseRef({
				...options,
				kind:
					kind === ReleaseRefValidationKind.Npm ||
					kind === ReleaseRefValidationKind.Crates
						? kind
						: ReleaseRefValidationKind.Release,
				format: format === "github-output" ? format : "human",
			}),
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
			format: withDefault(option("--format", string()), "human"),
			githubOutputPath: pathOption("--github-output-path"),
			repository: stringOption("--repository"),
			githubToken: stringOption("--github-token"),
			runId: stringOption("--run-id"),
			eventName: stringOption("--event-name"),
			eventPath: pathOption("--event-path"),
			ref: stringOption("--ref"),
			sha: stringOption("--sha"),
		}),
		handler: ({ format, reportPath, ...options }) =>
			runTestsPreflight({
				...options,
				reportPath: reportPath ?? "temp/release/tests/report.json",
				format: normalizeOutputFormat(format),
			}),
	}),
	defineCommand({
		path: ["workflow", "release-plan"],
		metadata: { brief: message`Plan release jobs for a workflow source.` },
		parser: object({
			reportPath: pathOption("--report"),
			format: withDefault(option("--format", string()), "human"),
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
		handler: ({ format, reportPath, ...options }) =>
			runReleasePlan({
				...options,
				reportPath: reportPath ?? "temp/release/release-plan.json",
				format: normalizeOutputFormat(format),
			}),
	}),
];
