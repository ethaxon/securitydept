# 贡献 SecurityDept

## 开发入口

先安装 mise 和 Just，Windows 另需 PowerShell 7.4 或更高版本。在仓库根目录运行 `mise install`，再运行 `mise exec -- just setup`，安装工作区依赖、检查 Rust 工作区并独立安装文档站依赖。下文假定已激活 mise；否则在命令前加 `mise exec --`。

- **仓库工具**：`pnpm dev-cli --help` 或 `just repo-cli --help`。发布命令沿用 `just release-cli` 别名，版本与渠道规则见[发布指南](008-RELEASE_AUTOMATION.md)。
- **管理工具**：`just dev-cli --help` 运行 Rust 的 `securitydept-cli`，用于[管理凭据和 Real-IP](002-FEATURES.md#管理-cli)，与仓库工具不同。
- **本地应用**：分别运行 `just dev-server` 和 `just dev-webui`。改动前先确认[认证状态由谁持有](020-AUTH_CONTEXT_AND_MODES.md)；示例应用的路由不是 SDK 契约。

## 按改动选择验证

| 范围 | 本地命令 |
| --- | --- |
| 仓库工具 | `pnpm typecheck:scripts`、`pnpm dev-cli test cli`（等价于 `just test-dev-cli`） |
| SDK、WebUI | `pnpm dev-cli check lint --scope ts`、`pnpm verify:ts`（含仓库工具测试、构建、单测和类型检查） |
| Rust | `pnpm dev-cli check lint --scope rust`、`just unittest-rs`、`just integration-rs` |
| 跨模块 | `just lint`、`pnpm dev-cli check typecheck`，再运行受影响模块的构建和测试 |

`just test-all` 还会运行端到端测试。Rust 端需要 Docker 和 Kubernetes 测试环境；浏览器端先运行 `just setup-playwright`。

## 文档归属

英文 README、贡献指南、变更日志和许可证在仓库根目录编辑。`docs/en/` 中的同名条目是相对软链接，不是副本。中文译文在 `docs/zh/` 编辑；许可证与发布历史沿用英文原文。

主题指南放在 `docs/en/` 和 `docs/zh/`，两种语言使用相同的相对路径，并在文末互链。Markdown 链接和图片以实际编辑的源文件为基准，而不是以站点别名为基准。`docsite/` 保留 VitePress 配置和站点资产，通过软链接发布源文档。新增主题时，同时更新源文档和共享[路由列表](../../scripts/lib/documentation-layout.ts)。

## 文档验证

只改文档时可单独运行 `just setup-docs`。编辑中用 `pnpm dev-cli check docs --worktree-only`（或 `just check-docs-worktree`）检查文件与链接，暂不检查 Git 索引。交付前运行 `just check-docs` 和 `just build-docs`。

`check-docs` 检查磁盘和 Git 索引中的相对软链接、语言覆盖及本地 Markdown 链接。新增或修改指向的别名应以软链接形式加入索引后再检查。`build-docs` 独立构建 VitePress 并检查发布产物；用 `mise exec -- just preview-docs` 本地预览。

## 软链接设置

Windows 上开启开发者模式或使用有软链接权限的账号，并通过 `git clone -c core.symlinks=true <repository-url>` 克隆。仅修改 `core.symlinks` 不会替换现有文本占位文件；先保留本地改动，再恢复受管条目为真正的软链接或重新克隆。不接受 junction 或文本占位文件。

`mise exec -- just fix-docsite-symlink` 可重建缺失或指向错误的别名。命令遇到普通文件或目录会报错而不会删除；检查并妥善移动内容后再修复对应路径。

## 提交信息

提交信息全文使用英文。主题行概括整次提交的目的，不罗列文件或任务。

```text
<type>(<scope>): <purpose of the whole commit>

<what problem this solves and how>
<why these changes belong in one commit>

Changes:
- <type>(<scope>): <what changed and why>
- <type>(<scope>): <what changed and why>

Close #123
```

- `type` 按主要意图选择：`feat`、`fix`、`refactor`、`perf`、`docs`、`test`、`build` 或 `chore`。
- `scope` 指主要模块或领域，例如 `server`、`webui`、`cli`、`dev-cli`、`sdk`、`token-set`、`oidc`、`realip` 或 `release`。没有单一主导范围时省略 `(scope)`。
- 主题行用一句祈使句说明改动结果，不换行，末尾不加句号。
- 主题已经说清意图时省略正文。否则说明要解决的问题、解决方式，以及这些改动为什么属于同一次提交。
- 包含多项独立改动时，必须在 `Changes:` 下逐条列出，即使各项类型相同。每条独立选择类型和范围，说明改了什么、为什么改。只有一项改动时省略整个列表。
- 主题、正文、列表、页脚之间各空一行，省略的部分不留空位。没有关联 issue 或 pull request 时省略页脚。只有确实要关闭关联问题时才使用 `Close #123` 或 `Fixes #123`。

单项改动：

```text
fix(cli): preserve spaces in command arguments
```

多项改动（问题编号仅作示例）：

```text
feat(oidc): let hosts choose a redirect URI for each login

Concurrent logins can start from different routes. The SDK must use
the original redirect URI when exchanging each code, even if callbacks
arrive out of order. The regression test exercises that exact sequence.

Changes:
- feat(token-set): store the redirect URI with each pending state so exchanges use the right URI
- test(sdk): finish callbacks in reverse order to catch state mix-ups

Close #123
```

[English](../../CONTRIBUTING.md) | [中文](CONTRIBUTING.md)
