import { execFileSync } from "node:child_process";
import {
	lstatSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	realpathSync,
} from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { createMarkdownRenderer } from "vitepress";
import { linkTarget } from "../../scripts/lib/docsite-symlinks.ts";
import {
	docLinks,
	docLocales,
	docPages,
} from "../../scripts/lib/documentation-layout.ts";
import { ROOT_DIR } from "../../scripts/lib/paths.ts";
import {
	docsiteRoot,
	localMarkdownLink,
	mapMarkdownLinks,
} from "./markdown-links.ts";

function relativePaths(root: string): string[] {
	return readdirSync(root, { recursive: true, encoding: "utf8" }).map((path) =>
		path.split(sep).join("/"),
	);
}

function git(...args: string[]): string {
	return execFileSync("git", args, { cwd: ROOT_DIR, encoding: "utf8" });
}

async function checkSources(worktreeOnly: boolean): Promise<void> {
	const errors: string[] = [];
	const index = worktreeOnly
		? null
		: git("ls-files", "--stage", "-z", "docs", "docsite").split("\0");
	for (const { path, target, type } of docLinks) {
		try {
			const absolute = resolve(ROOT_DIR, path);
			const expected = linkTarget(path, target);
			if (
				!lstatSync(absolute).isSymbolicLink() ||
				readlinkSync(absolute).replaceAll("\\", "/") !== expected
			) {
				throw new Error(`expected a real relative symlink to ${expected}`);
			}
			const destination = realpathSync(absolute);
			const rel = relative(ROOT_DIR, destination);
			if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
				throw new Error("destination leaves the repository");
			}
			const stat = lstatSync(destination);
			if (type === "file" ? !stat.isFile() : !stat.isDirectory()) {
				throw new Error(`destination must be a ${type}`);
			}
			if (!index) {
				continue;
			}
			if (
				!index.some(
					(entry) =>
						entry.startsWith("120000 ") && entry.endsWith(` 0\t${path}`),
				)
			) {
				throw new Error("Git index must record mode 120000");
			}
			if (git("show", `:${path}`) !== expected) {
				throw new Error(`Git index must record target ${expected}`);
			}
		} catch (error) {
			errors.push(
				`${path}: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	const sources = new Set(docPages.map((page) => page.source));
	for (const locale of docLocales) {
		const root = `docs/${locale}`;
		for (const path of relativePaths(resolve(ROOT_DIR, root))) {
			const full = `${root}/${path}`;
			if (
				path.endsWith(".md") &&
				!sources.has(full) &&
				!docLinks.some((link) => link.path === full)
			) {
				errors.push(`${full}: not declared in the documentation layout`);
			}
		}
	}

	const md = await createMarkdownRenderer(docsiteRoot, { highlight: () => "" });
	const documents = new Map<
		string,
		{ hrefs: string[]; anchors: Set<string> }
	>();
	for (const source of sources) {
		const absolute = resolve(ROOT_DIR, source);
		if (!lstatSync(absolute, { throwIfNoEntry: false })?.isFile()) {
			errors.push(`${source}: missing regular Markdown source`);
			continue;
		}
		const tokens = md.parse(readFileSync(absolute, "utf8"), { path: absolute });
		const hrefs: string[] = [];
		mapMarkdownLinks(tokens, (href) => {
			hrefs.push(href);
			return href;
		});
		const anchors = new Set(
			tokens.flatMap((token) => token.attrGet("id") ?? []),
		);
		documents.set(absolute, { hrefs, anchors });
	}

	for (const [source, { hrefs }] of documents) {
		const targets = new Set<string>();
		const name = relative(ROOT_DIR, source).split(sep).join("/");
		for (const href of hrefs) {
			try {
				const link = localMarkdownLink(source, href);
				if (!link) {
					continue;
				}
				const target = realpathSync(link.target);
				const rel = relative(ROOT_DIR, target);
				if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
					throw new Error("target leaves the repository");
				}
				targets.add(target);
				const fragment = link.suffix.split("#")[1];
				const destination = documents.get(target);
				if (
					fragment &&
					destination &&
					!destination.anchors.has(decodeURIComponent(fragment))
				) {
					throw new Error("fragment does not match a heading");
				}
			} catch (error) {
				errors.push(
					`${name}: ${href}: ${error instanceof Error ? error.message : String(error)}`,
				);
			}
		}
		for (const page of docPages.filter((page) => page.source === name)) {
			const counterpart = docPages.find(
				(item) =>
					item.file ===
					(page.locale === "en" ? `zh/${page.file}` : page.file.slice(3)),
			);
			if (
				counterpart &&
				counterpart.source !== name &&
				!targets.has(resolve(ROOT_DIR, counterpart.source))
			) {
				errors.push(
					`${name}: missing reciprocal language link to ${counterpart.source}`,
				);
			}
		}
	}
	if (errors.length) {
		throw new Error(errors.join("\n"));
	}
	console.log(
		`Checked ${docLinks.length} documentation symlinks and ${documents.size} canonical Markdown sources (${worktreeOnly ? "worktree only" : "worktree and Git index"}).`,
	);
}

function checkOutput(): void {
	const root = resolve(docsiteRoot, ".vitepress/dist");
	const expected = new Set([
		"404.html",
		...docPages.map(({ file }) => file.replace(/\.md$/u, ".html")),
	]);
	for (const path of relativePaths(root)) {
		const stat = lstatSync(resolve(root, path));
		if (stat.isSymbolicLink() || (stat.isFile() && stat.nlink !== 1)) {
			throw new Error(
				`Publication output must not contain symlinks or hard links: ${path}`,
			);
		}
		if (path.endsWith(".html") && !expected.delete(path)) {
			throw new Error(`Unexpected HTML route: ${path}`);
		}
	}
	if (expected.size) {
		throw new Error(`Missing HTML routes: ${[...expected].join(", ")}`);
	}
	if (
		!readFileSync(resolve(root, "icon.png")).equals(
			readFileSync(resolve(ROOT_DIR, "assets/icons/icon.png")),
		)
	) {
		throw new Error("The publication icon differs from its source");
	}
	console.log(
		`Checked ${docPages.length} published document routes and static assets.`,
	);
}

if (process.argv.includes("--output")) {
	checkOutput();
} else {
	await checkSources(process.argv.includes("--worktree-only"));
}
