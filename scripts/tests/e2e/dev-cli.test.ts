import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { type TestContext, test } from "node:test";
import { fileURLToPath } from "node:url";
import { ROOT_DIR } from "../../lib/paths.ts";

const cli = new URL("../../dev-cli.ts", import.meta.url);

function run(args: string[], cwd = ROOT_DIR, env = process.env) {
	return spawnSync(process.execPath, args, {
		cwd,
		env,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
		timeout: 10_000,
	});
}

function tempDirectory(context: TestContext): string {
	const directory = mkdtempSync(path.join(tmpdir(), "securitydept-dev-cli-"));
	context.after(() => rmSync(directory, { force: true, recursive: true }));
	return directory;
}

test("import leaves arguments, output, and exit status alone", () => {
	const result = run([
		"--input-type=module",
		"--eval",
		`
			import assert from "node:assert/strict";
			const args = process.argv.slice();
			process.exitCode = 7;
			await import(${JSON.stringify(cli.href)});
			assert.deepEqual(process.argv, args);
		`,
		"--",
		"version",
		"set",
	]);
	assert.equal(result.status, 7, result.stderr);
	assert.equal(result.stdout, "");
	assert.equal(result.stderr, "");
});

test("root and command help expose the registered paths", () => {
	const help = run([fileURLToPath(cli), "--help"]);
	assert.equal(help.status, 0, help.stderr);
	for (const command of [
		"version set",
		"workflow release-plan",
		"actions release dispatch",
		"kube run-e2e-rs",
		"update-core-feature-gates",
		"docs sync-symlink",
	]) {
		assert.ok(help.stdout.includes(command), command);
	}

	const kubeHelp = run([fileURLToPath(cli), "kube", "run-e2e-rs", "--help"]);
	assert.equal(kubeHelp.status, 0, kubeHelp.stderr);
	assert.match(kubeHelp.stdout, /--reuse-clusters/);
});

test("a missing positional value fails with closed stdin", () => {
	const result = run([fileURLToPath(cli), "version", "set"]);
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /Expected a `VERSION`/);
});

test("workflow preflight preserves GitHub output and caller-relative report paths", (context) => {
	const cwd = tempDirectory(context);
	const sha = "a".repeat(40);
	const reportPath = "local report.json";
	const githubOutputPath = "github output.txt";
	const result = run(
		[
			fileURLToPath(cli),
			"workflow",
			"tests-preflight",
			"--event-name=workflow_dispatch",
			"--ref=refs/heads/main",
			`--sha=${sha}`,
			`--report=${reportPath}`,
			`--github-output-path=${githubOutputPath}`,
			"--format=github-output",
		],
		cwd,
	);
	assert.equal(result.status, 0, result.stderr);
	const report = JSON.parse(readFileSync(path.join(cwd, reportPath), "utf8"));
	assert.equal(report.sourceSha, sha);
	assert.equal(report.runTests, true);
	const output = readFileSync(path.join(cwd, githubOutputPath), "utf8");
	assert.match(output, /^run_tests=true$/m);
	assert.ok(output.includes(`source_sha=${sha}`));
});

test("actions dry-run forwards legacy inputs to act", {
	skip: process.platform === "win32",
}, (context) => {
	const cwd = tempDirectory(context);
	writeFileSync(
		path.join(cwd, "act"),
		"#!/usr/bin/env node\nconsole.log(JSON.stringify(process.argv.slice(2)));\n",
		{ mode: 0o755 },
	);
	const sha = "b".repeat(40);
	const result = run(
		[
			fileURLToPath(cli),
			"actions",
			"release",
			"dispatch",
			"--dry-run",
			"source_ref=refs/heads/dev",
			`source_sha=${sha}`,
			"publish_docker=true",
		],
		cwd,
		{
			...process.env,
			PATH: `${cwd}${path.delimiter}${process.env.PATH ?? ""}`,
		},
	);
	assert.equal(result.status, 0, result.stderr);
	assert.deepEqual(JSON.parse(result.stdout), [
		"workflow_dispatch",
		"-W",
		".github/workflows/release.yml",
		"-n",
		"--input",
		"source_ref=refs/heads/dev",
		"--input",
		`source_sha=${sha}`,
		"--input",
		"publish_npm=false",
		"--input",
		"publish_crates=false",
		"--input",
		"publish_docker=true",
	]);
});

test("actions dispatch without dry-run retains the disabled exit status", () => {
	const result = run([fileURLToPath(cli), "actions", "release", "dispatch"]);
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /action-release-run` is temporarily disabled/);
});
