import { message, object, option, string, withDefault } from "@optique/core";
import { defineCommand } from "@optique/discover";
import {
	runReleaseDispatchDryRun,
	validateReleaseWorkflow,
} from "../lib/actions.ts";
import { enabledFlag, stringOption } from "./options.ts";

const shorthandOptions = new Map([
	["source_ref", "source-ref"],
	["source_sha", "source-sha"],
	["publish_npm", "publish-npm"],
	["publish_crates", "publish-crates"],
	["publish_docker", "publish-docker"],
]);

export function normalizeActionsArgs(args: string[]): string[] {
	if (
		args[0] !== "actions" ||
		args[1] !== "release" ||
		args[2] !== "dispatch"
	) {
		return args;
	}

	return args.map((arg) => {
		const separator = arg.indexOf("=");
		const name =
			separator === -1
				? undefined
				: shorthandOptions.get(arg.slice(0, separator));
		return name === undefined ? arg : `--${name}${arg.slice(separator)}`;
	});
}

export const actionsCommands = [
	defineCommand({
		path: ["actions", "release", "validate"],
		metadata: { brief: message`Validate the release workflow with act.` },
		parser: object({}),
		handler: validateReleaseWorkflow,
	}),
	defineCommand({
		path: ["actions", "release", "dispatch"],
		metadata: { brief: message`Dry-run the release workflow with act.` },
		parser: object({
			dryRun: enabledFlag("--dry-run"),
			sourceRef: withDefault(
				option("--source-ref", string()),
				"refs/heads/release",
			),
			sourceSha: stringOption("--source-sha"),
			publishNpm: withDefault(option("--publish-npm", string()), "false"),
			publishCrates: withDefault(option("--publish-crates", string()), "false"),
			publishDocker: withDefault(option("--publish-docker", string()), "false"),
		}),
		handler: ({ dryRun, ...options }) => {
			if (!dryRun) {
				throw new Error(
					"`just action-release-run` is temporarily disabled because the act-js dependency has been removed. Use `just action-release-dry-run` for now; full local workflow execution will return with pretend-act.",
				);
			}
			runReleaseDispatchDryRun(options);
		},
	}),
];
