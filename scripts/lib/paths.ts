import path from "node:path";

export const ROOT_DIR = path.resolve(import.meta.dirname, "../..");

export function resolveFromRoot(relativePath: string): string {
	return path.resolve(ROOT_DIR, relativePath);
}
