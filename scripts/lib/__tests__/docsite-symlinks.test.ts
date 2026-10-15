import assert from "node:assert/strict";
import {
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { linkTarget, syncDocsiteSymlinks } from "../docsite-symlinks.ts";
import { docLinks, docPages } from "../documentation-layout.ts";
import { ROOT_DIR } from "../paths.ts";

function fixture(t: TestContext): string {
	const temp = resolve(ROOT_DIR, "temp");
	mkdirSync(temp, { recursive: true });
	const root = mkdtempSync(resolve(temp, "docs-links-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	return root;
}

test("creates relative documentation aliases and repairs a dangling link", (t) => {
	const root = fixture(t);
	for (const name of [
		...new Set(docPages.map((page) => page.source)),
		"assets/icons/icon.png",
	]) {
		const path = resolve(root, name);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, name);
	}
	mkdirSync(resolve(root, "docsite"));
	symlinkSync("../missing.md", resolve(root, "docsite/index.md"), "file");
	syncDocsiteSymlinks(root);
	for (const { path, target } of docLinks) {
		assert.equal(
			readlinkSync(resolve(root, path)).replaceAll("\\", "/"),
			linkTarget(path, target),
		);
	}
	assert.equal(
		readFileSync(resolve(root, "docsite/index.md"), "utf8"),
		"README.md",
	);
	assert.equal(
		readFileSync(resolve(root, "docsite/zh/index.md"), "utf8"),
		"docs/zh/README.md",
	);
});

test("does not overwrite a regular file or a populated directory", (t) => {
	const root = fixture(t);
	const index = resolve(root, "docsite/index.md");
	mkdirSync(dirname(index), { recursive: true });
	writeFileSync(index, "local content");
	assert.throws(
		() => syncDocsiteSymlinks(root),
		/Refusing to replace.*docsite\/index\.md/u,
	);
	assert.equal(readFileSync(index, "utf8"), "local content");
	assert.equal(
		lstatSync(resolve(root, "docs/en/README.md"), { throwIfNoEntry: false }),
		undefined,
	);

	rmSync(index);
	const directory = resolve(root, "docsite/docs");
	mkdirSync(directory);
	const retained = resolve(directory, "note.md");
	writeFileSync(retained, "local content");
	assert.throws(
		() => syncDocsiteSymlinks(root),
		/Refusing to replace.*docsite\/docs/u,
	);
	assert.equal(readFileSync(retained, "utf8"), "local content");
});
