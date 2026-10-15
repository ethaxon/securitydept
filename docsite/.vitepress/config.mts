import { defineConfig } from "vitepress";
import {
	type DocLocale,
	docTopics,
	duplicateDocPages,
} from "../../scripts/lib/documentation-layout.ts";
import {
	configureMarkdownLinks,
	repositoryUrl,
} from "../scripts/markdown-links.ts";

function buildSidebar(prefix: string, locale: DocLocale, title: string) {
	return [
		{
			text: title,
			items: docTopics.map(([slug, en, zh]) => ({
				text: locale === "en" ? en : zh,
				link: `${prefix}/${slug}`,
			})),
		},
	];
}

export default defineConfig({
	title: "SecurityDept",
	description:
		"Layered authentication and authorization crates, SDKs, and reference applications.",
	base: "/",
	cleanUrls: true,
	lastUpdated: true,
	srcExclude: duplicateDocPages,
	vite: {
		resolve: { preserveSymlinks: true },
	},
	themeConfig: {
		logo: "/icon.png",
		search: { provider: "local" },
		socialLinks: [{ icon: "github", link: repositoryUrl }],
		footer: {
			message: "MIT License.",
			copyright: "Copyright (c) 2026 Exthaxon",
		},
	},
	locales: {
		root: {
			label: "English",
			lang: "en",
			themeConfig: {
				nav: [
					{ text: "Home", link: "/" },
					{ text: "Docs", link: "/docs/000-OVERVIEW", activeMatch: "^/docs/" },
					{ text: "Contributing", link: "/contributing" },
					{ text: "Changelog", link: "/changelog" },
					{ text: "License", link: "/license" },
				],
				sidebar: { "/docs/": buildSidebar("/docs", "en", "English Docs") },
			},
		},
		zh: {
			label: "中文",
			lang: "zh-CN",
			link: "/zh/",
			themeConfig: {
				nav: [
					{ text: "首页", link: "/zh/" },
					{
						text: "文档",
						link: "/zh/docs/000-OVERVIEW",
						activeMatch: "^/zh/docs/",
					},
					{ text: "贡献指南", link: "/zh/contributing" },
					{ text: "变更日志（英文）", link: "/changelog" },
					{ text: "许可证", link: "/zh/license" },
				],
				sidebar: { "/zh/docs/": buildSidebar("/zh/docs", "zh", "中文文档") },
				outlineTitle: "本页内容",
				darkModeSwitchLabel: "外观",
				returnToTopLabel: "返回顶部",
				sidebarMenuLabel: "菜单",
				docFooter: { prev: "上一页", next: "下一页" },
				lastUpdatedText: "最后更新于",
			},
		},
	},
	markdown: { config: configureMarkdownLinks },
});
