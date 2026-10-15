import {
	lstatSync,
	mkdirSync,
	readlinkSync,
	realpathSync,
	symlinkSync,
	unlinkSync,
} from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { docLinks } from "./documentation-layout.ts";
import { ROOT_DIR } from "./paths.ts";

export function linkTarget(path: string, target: string): string {
	return relative(dirname(path), target).split("\\").join("/");
}

export function syncDocsiteSymlinks(rootDir = ROOT_DIR): void {
	const root = realpathSync(rootDir);
	const changes = docLinks.filter(({ path, target }) => {
		const absolute = resolve(root, path);
		const stat = lstatSync(absolute, { throwIfNoEntry: false });
		if (!stat) {
			return true;
		}
		if (!stat.isSymbolicLink()) {
			throw new Error(
				`Refusing to replace a file or directory at ${path}; move it before syncing.`,
			);
		}
		return (
			readlinkSync(absolute).replaceAll("\\", "/") !== linkTarget(path, target)
		);
	});

	for (const { path, target, type } of changes) {
		const absolute = resolve(root, path);
		const source = realpathSync(resolve(root, target));
		const sourceRelative = relative(root, source);
		if (sourceRelative.startsWith("..") || isAbsolute(sourceRelative)) {
			throw new Error(
				`Link source leaves the repository: ${path} -> ${target}`,
			);
		}
		const parent = dirname(absolute);
		mkdirSync(parent, { recursive: true });
		if (realpathSync(parent) !== parent) {
			throw new Error(`Managed link parent is not a real directory: ${path}`);
		}
		if (lstatSync(absolute, { throwIfNoEntry: false })?.isSymbolicLink()) {
			unlinkSync(absolute);
		}
		const relativeTarget = linkTarget(path, target);
		symlinkSync(relativeTarget, absolute, type);
		console.log(`linked ${path} -> ${relativeTarget}`);
	}
	console.log(
		`Documentation symlinks: ${changes.length} updated, ${docLinks.length - changes.length} unchanged.`,
	);
}
