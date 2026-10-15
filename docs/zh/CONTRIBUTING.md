# 贡献 SecurityDept

## 文档归属

英文 README、贡献指南、变更日志和许可证在仓库根目录编辑。`docs/en/` 中的同名条目是相对软链接，不是副本。中文译文在 `docs/zh/` 编辑；许可证与发布历史沿用英文原文。

主题指南放在 `docs/en/` 和 `docs/zh/`，两种语言使用相同的相对路径，并在文末互链。Markdown 链接和图片以实际编辑的源文件为基准，而不是以站点别名为基准。`docsite/` 保留 VitePress 配置和站点资产，通过软链接发布源文档。新增主题时，同时更新源文档和共享[路由列表](../../scripts/lib/documentation-layout.ts)。

## 本地检查

在仓库根目录使用项目工具链：

```sh
mise install
mise exec -- just setup-docs
mise exec -- just check-docs
mise exec -- just build-docs
```

`check-docs` 检查磁盘和 Git 索引中的相对软链接、语言覆盖及本地 Markdown 链接。新增或修改指向的别名应以软链接形式加入索引后再检查。`build-docs` 独立构建 VitePress 并检查发布产物；用 `mise exec -- just preview-docs` 本地预览。

## 软链接设置

Windows 上开启开发者模式或使用有软链接权限的账号，并通过 `git clone -c core.symlinks=true <repository-url>` 克隆。仅修改 `core.symlinks` 不会替换现有文本占位文件；先保留本地改动，再恢复受管条目为真正的软链接或重新克隆。不接受 junction 或文本占位文件。

`mise exec -- just fix-docsite-symlink` 可重建缺失或指向错误的别名。命令遇到普通文件或目录会报错而不会删除；检查并妥善移动内容后再修复对应路径。

[English](../../CONTRIBUTING.md) | [中文](CONTRIBUTING.md)
