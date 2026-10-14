import { spawnSync } from "node:child_process";
import { ROOT_DIR } from "./paths.ts";
import { runCommand } from "./process.ts";

const releaseWorkflowPath = ".github/workflows/release.yml";

export function validateReleaseWorkflow(): void {
	runCommand("act", ["--validate", "-W", releaseWorkflowPath], {
		cwd: ROOT_DIR,
	});
}

type ReleaseDispatchOptions = {
	sourceRef?: string;
	sourceSha?: string;
	publishNpm?: string;
	publishCrates?: string;
	publishDocker?: string;
};

export function runReleaseDispatchDryRun(
	options: ReleaseDispatchOptions,
): void {
	const resolvedSourceSha = resolveSourceSha(options.sourceSha);
	runCommand(
		"act",
		[
			"workflow_dispatch",
			"-W",
			releaseWorkflowPath,
			"-n",
			...releaseInputArgs(options, resolvedSourceSha),
		],
		{ cwd: ROOT_DIR },
	);
}

function releaseInputArgs(
	options: ReleaseDispatchOptions,
	resolvedSourceSha: string,
): string[] {
	return [
		"--input",
		`source_ref=${normalizeInput(options.sourceRef) ?? "refs/heads/release"}`,
		"--input",
		`source_sha=${resolvedSourceSha}`,
		"--input",
		`publish_npm=${normalizeInput(options.publishNpm) ?? "false"}`,
		"--input",
		`publish_crates=${normalizeInput(options.publishCrates) ?? "false"}`,
		"--input",
		`publish_docker=${normalizeInput(options.publishDocker) ?? "false"}`,
	];
}

function normalizeInput(value: string | undefined): string | undefined {
	const normalized = value?.trim();
	return normalized ? normalized : undefined;
}

function resolveSourceSha(sourceSha: string | undefined): string {
	const normalizedSourceSha = normalizeInput(sourceSha);
	if (normalizedSourceSha) {
		return normalizedSourceSha;
	}

	return readGitStdout(["rev-parse", "HEAD"], ROOT_DIR);
}

function readGitStdout(args: string[], cwd: string): string {
	const result = spawnSync("git", args, {
		cwd,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "inherit"],
	});

	if (result.status !== 0) {
		throw new Error(
			`Command failed: git ${args.join(" ")} (${result.status ?? "unknown"})`,
		);
	}

	const stdout = result.stdout.trim();
	if (!stdout) {
		throw new Error(`git ${args.join(" ")} returned empty output`);
	}

	return stdout;
}
