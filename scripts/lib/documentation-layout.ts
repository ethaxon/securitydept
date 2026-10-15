export const docLocales = ["en", "zh"] as const;
export type DocLocale = (typeof docLocales)[number];

export const docTopics = [
	["000-OVERVIEW", "Overview", "概览"],
	["001-ARCHITECTURE", "Architecture", "架构"],
	["002-FEATURES", "Features", "能力矩阵"],
	["005-ERROR_SYSTEM_DESIGN", "Error System Design", "错误系统设计"],
	["006-REALIP", "Real-IP", "Real-IP"],
	["007-CLIENT_SDK_GUIDE", "Client SDK Guide", "Client SDK 指南"],
	["008-RELEASE_AUTOMATION", "Release Automation", "发布自动化"],
	["020-AUTH_CONTEXT_AND_MODES", "Auth Context and Modes", "认证上下文与模式"],
	["021-REFERENCE-APP-OUTPOSTS", "Outposts Calibration", "Outposts 参考应用"],
	["100-ROADMAP", "Roadmap", "路线图"],
	["110-TS_SDK_MIGRATIONS", "TS SDK Migrations", "TS SDK 迁移记录"],
] as const;

const conventionDocs = [
	["README.md", "index.md", "translated"],
	["CONTRIBUTING.md", "contributing.md", "translated"],
	["LICENSE.md", "license.md", "shared"],
	["CHANGELOG.md", "changelog.md", "english"],
] as const;

export const conventionPages = conventionDocs.flatMap(
	([name, file, coverage]) =>
		docLocales
			.filter((locale) => locale === "en" || coverage !== "english")
			.map((locale) => ({
				locale,
				file: locale === "en" ? file : `zh/${file}`,
				source:
					locale === "zh" && coverage === "translated"
						? `docs/zh/${name}`
						: name,
				target: `docs/${locale === "zh" && coverage === "translated" ? "zh" : "en"}/${name}`,
			})),
);

export const docPages = [
	...conventionPages,
	...docLocales.flatMap((locale) =>
		docTopics.map(([slug]) => ({
			locale,
			file: `${locale === "en" ? "" : "zh/"}docs/${slug}.md`,
			source: `docs/${locale}/${slug}.md`,
		})),
	),
];

type DocLink = { path: string; target: string; type: "file" | "dir" };

export const docLinks: readonly DocLink[] = [
	...conventionDocs.map(
		([name]): DocLink => ({
			path: `docs/en/${name}`,
			target: name,
			type: "file",
		}),
	),
	...conventionPages.map(
		({ file, target }): DocLink => ({
			path: `docsite/${file}`,
			target,
			type: "file",
		}),
	),
	{ path: "docsite/docs", target: "docs/en", type: "dir" },
	{ path: "docsite/zh/docs", target: "docs/zh", type: "dir" },
	{
		path: "docsite/public/icon.png",
		target: "assets/icons/icon.png",
		type: "file",
	},
];

export const duplicateDocPages = [
	...conventionDocs.map(([name]) => `docs/${name}`),
	...conventionDocs.flatMap(([name, , coverage]) =>
		coverage === "translated" ? [`zh/docs/${name}`] : [],
	),
];

export function docRoute(file: string): string {
	return `/${file.replace(/(^|\/)index\.md$/u, "$1").replace(/\.md$/u, "")}`;
}
