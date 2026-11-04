#!/usr/bin/env node

import { message } from "@optique/core";
import { runProgram } from "@optique/discover";
import { actionsCommands, normalizeActionsArgs } from "./commands/actions.ts";
import { kubeCommands } from "./commands/kube.ts";
import { maintenanceCommands } from "./commands/maintenance.ts";
import { qualityCommands } from "./commands/quality.ts";
import { releaseCommands } from "./commands/release.ts";
import { workflowCommands } from "./commands/workflow.ts";
import { loadSecuritydeptMetadata } from "./lib/metadata.ts";

if (import.meta.main) {
	try {
		const version = loadSecuritydeptMetadata().project.version;
		await runProgram({
			metadata: {
				name: "dev-cli",
				version,
				brief: message`SecurityDept contributor and release tooling.`,
			},
			commands: [
				...qualityCommands,
				...releaseCommands,
				...workflowCommands,
				...actionsCommands,
				...kubeCommands,
				...maintenanceCommands,
			],
			args: normalizeActionsArgs(process.argv.slice(2)),
			help: {
				command: true,
				option: { names: ["-h", "--help"] },
				bareGroup: "namespace",
			},
			version: { value: version, option: { names: ["-v", "--version"] } },
			completion: false,
			usageLine: [{ type: "ellipsis" }],
			errorUsage: "command",
			showDefault: true,
		});
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}
