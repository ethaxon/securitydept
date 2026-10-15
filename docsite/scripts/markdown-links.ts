import { realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { type MarkdownRenderer } from "vitepress";
import {
	type DocLocale,
	docPages,
	docRoute,
} from "../../scripts/lib/documentation-layout.ts";
import { ROOT_DIR } from "../../scripts/lib/paths.ts";

export const repositoryUrl = "https://github.com/ethaxon/securitydept";
export const docsiteRoot = resolve(ROOT_DIR, "docsite");

type Token = ReturnType<MarkdownRenderer["parse"]>[number];

export function mapMarkdownLinks(
	tokens: Token[],
	map: (href: string) => string,
): void {
	for (const token of tokens) {
		const attr =
			token.type === "link_open"
				? "href"
				: token.type === "image"
					? "src"
					: null;
		if (attr) {
			const href = token.attrGet(attr);
			if (href) {
				token.attrSet(attr, map(href));
			}
		}
		if (token.type === "html_block" || token.type === "html_inline") {
			token.content = token.content.replace(
				/\b(href|src)=(['"])([^'"]+)\2/gu,
				(_attr, name, quote, href) => `${name}=${quote}${map(href)}${quote}`,
			);
		}
		if (token.children) {
			mapMarkdownLinks(token.children, map);
		}
	}
}

export function localMarkdownLink(source: string, href: string) {
	if (!href || href.startsWith("/") || /^[a-z][a-z0-9+.-]*:/iu.test(href)) {
		return null;
	}
	const suffixStart = href.search(/[?#]/u);
	const path = suffixStart === -1 ? href : href.slice(0, suffixStart);
	const suffix = suffixStart === -1 ? "" : href.slice(suffixStart);
	return {
		target: path ? resolve(dirname(source), decodeURIComponent(path)) : source,
		suffix,
	};
}

export function rewriteDocHref(
	source: string,
	locale: DocLocale,
	href: string,
): string {
	const link = localMarkdownLink(source, href);
	if (!link || href.startsWith("#") || href.startsWith("?")) {
		return href;
	}
	const canonical = realpathSync(link.target);
	const repoPath = relative(ROOT_DIR, canonical).split(sep).join("/");
	if (repoPath === ".." || repoPath.startsWith("../") || isAbsolute(repoPath)) {
		throw new Error(`Link leaves the repository: ${source} -> ${href}`);
	}
	const candidates = docPages.filter((page) => page.source === repoPath);
	const page =
		candidates.find((item) => item.locale === locale) ?? candidates[0];
	if (page) {
		return `${docRoute(page.file)}${link.suffix}`;
	}
	if (repoPath === "assets/icons/icon.png") {
		return `/icon.png${link.suffix}`;
	}
	return `${repositoryUrl}/blob/main/${encodeURI(repoPath)}${link.suffix}`;
}

export function configureMarkdownLinks(md: MarkdownRenderer): void {
	md.core.ruler.push("securitydept-source-links", (state) => {
		const file = state.env.relativePath;
		const page = docPages.find((item) => item.file === file);
		if (page) {
			const source = resolve(ROOT_DIR, page.source);
			mapMarkdownLinks(state.tokens, (href) =>
				rewriteDocHref(source, page.locale, href),
			);
		}
	});
}
