# Orca Code 工作台原型报告

日期：2026-11-27。范围：R97 的 Code 模式原型，沿用 OT 桌面阶段。

## 1. 一句话结论

原型已在真实 Orca 隔离窗口中运行，能展开项目、打开和编辑代码、搜索、保存并观察外部修改，实际截图见下方。它仍是第一版 Code 模式，数据库和完整 VS Code 能力尚未接入，也没有完成逐像素验收。

## 2. 做完了什么

代码浏览、搜索、保存和外部修改流程已通过 Playwright CDP 在 1440 × 960 的隐藏窗口中实际操作验证，使用独立示例项目、profile 和 HOME。

**打开当前项目。** Orca 标题区新增“打开项目”，按当前项目／工作树和主机身份建立 Code 会话。独立 iframe 使用上游 Workbench 的活动栏、目录树、标签、面包屑、编辑器、缩略图和命令界面，外层标题区继续采用 Orca 的组件与主题。入口位于 `src/renderer/src/components/code-mode/`。

**读取和编辑代码。** 文件协议、项目全文搜索与文件名搜索接到原有 Orca runtime API；工作台安装了 TypeScript、JavaScript、JSON、Markdown、HTML、CSS、Python 和 SQL 的语法资源。保存校验读取时的磁盘内容签名，磁盘变更后拒绝直接覆盖。工作台与协议分别位于 `src/code-workbench/` 和 `src/shared/code-workbench/`。

**返回与观察变化。** 返回 Orca 时保留 iframe，复用现有文件观察器通知工作台，并显示“最近变更”入口。该入口只表示文件发生变化，不把所有变化归因于 Agent。主进程在 Code 模式中将编辑快捷键交回工作台。代码已接入脏文档换项目与关窗保护，本次实机确认了未保存提醒及恢复操作，未单独测试换项目和关窗拦截。

**可重复构建。** 子包独立固定依赖，普通依赖安装会准备工作台，Electron 构建自动生成静态资源。新增 Code 模式的 Orca 文案接入现有中英文目录。测试沿用原有隔离项目、profile、HOME 和隐藏窗口 fixture。

**修复实机暴露的问题。** 统一了 Electron 本地文件页的消息来源处理，修复“正在打开”无法结束；补齐上游 Explorer 与 Working Copy 服务，使目录树和未保存提醒真正生效。取消搜索使用上游取消异常，保留真正超时的错误提示。

## 3. 没做完什么

真实运行效果已有证据，功能范围与完整自动验收仍有以下边界。

**完整自动重放尚未执行。** 单条 golden E2E 的启动再次被自动权限审核超时拦截；这是命令尚未执行，不是测试断言失败。本轮将启动与检查拆开后，成功运行真实 Orca 并通过 CDP 逐项验证。剪贴板、输入法、分屏与完整冲突合并流程未验收。用户无需重复授权；第 6 节保留自动重放入口。

**完整 VS Code 与数据库未接通。** 本次可行性原型没有接入数据库、终端、Git 操作、扩展安装、语言服务器与调试器，也没有实现文件新建／删除／重命名。这些需要真实宿主服务与独立验收，当前不是隐藏的已完成功能。用户已提出数据库需求，本轮没有把它删除，也无需重新确认需求。

**持久化与搜索有明确边界。** 未保存编辑只保留于当前进程；异常退出或重启没有草稿恢复。本机文件名搜索使用 Orca 的多词包含匹配，尚非 VS Code 全部模糊匹配语义。远程主机与 Windows 未实机验证，不能据此给出跨平台可用结论。

**全量检查没有通过。** `npm run verify` 的类型检查、导入边界和原生依赖检查通过，首批 20 个测试文件中 14 个通过、6 个失败；130 项用例中 115 项通过、15 项失败。失败处报告 `listen EPERM: operation not permitted 127.0.0.1`，并出现启动失败后的清理异常；后续批次未运行。

最终增量门禁覆盖 114 个当前变更文件，54 项中 46 项通过、8 项失败，耗时 50.7 秒。格式、lint、类型、变更代码质量和导入边界通过；其余失败来自端口权限、既有静态规则，以及临时索引未跟踪的资源与并发路径。临时预览驱动已移出源码目录后重跑，没有提高基线或改写其他会话代码。[本次门禁摘要](assets/2026-11-27-orca-code-workbench-prototype/check-changed-preview.txt)保留实际结果。

## 4. 证据

下图由真实 Orca 窗口直接截图，显示原生 Workbench 文件树、代码标签、面包屑、语法高亮及缩略图。它不是早期 HTML 草图，也不是图片生成的示意图。

![真实 Code 工作台](assets/2026-11-27-orca-code-workbench-prototype/code-workbench.png)

还可查看[文件快速打开](assets/2026-11-27-orca-code-workbench-prototype/code-quick-open.png)、[全文搜索](assets/2026-11-27-orca-code-workbench-prototype/code-search.png)、[未保存提示](assets/2026-11-27-orca-code-workbench-prototype/code-unsaved.png)、[外部修改同步](assets/2026-11-27-orca-code-workbench-prototype/code-external-change.png)及[保存冲突](assets/2026-11-27-orca-code-workbench-prototype/code-conflict.png)。截图均为 1440 × 960；界面本身不能证明数据库、语言服务器等未接入能力。

| 验证               | 结果及能证明的范围                                               |
| ------------------ | ---------------------------------------------------------------- |
| 路径、消息与保存基线单测 | 3 项通过；覆盖路径边界、文件页消息来源，以及冲突比较不能推进脏文档保存基线 |
| 工作台独立类型检查 | 通过，校验固定版本服务接口和适配层类型                           |
| 桌面类型与导入边界 | `verify` 对应阶段通过，最新主进程／preload／renderer 接口一致    |
| 定向 lint 和本地化 | 通过；中英文新增文案与参数已登记                                 |
| Electron E2E 构建  | 通过，preload 仅导入 Electron；工作台资源 14,604,314 字节        |
| 真实窗口 CDP 操作  | 打开、文件树、快速打开、编辑保存、全文搜索、返回重开、外部修改同步、未保存提醒和冲突保护通过 |
| 单条 golden E2E 重放 | 命令被自动审核超时拦截，未执行；不能记为自动 E2E 通过          |

命令、退出状态、许可证核对与源码摘要保存在[验证记录](assets/2026-11-27-orca-code-workbench-prototype/verification.json)、[来源证据](assets/2026-11-27-orca-code-workbench-prototype/sources.json)和[源码摘要](assets/2026-11-27-orca-code-workbench-prototype/source-hashes.json)。门禁结果见[增量检查摘要](assets/2026-11-27-orca-code-workbench-prototype/check-changed.txt)。长日志位于本机 `/tmp/orca-code-*.log`，随临时目录清理。

CDP 验证直接读取临时项目的磁盘内容：编辑后保存确实写入；外部修改在编辑器内更新；存在未保存草稿时，保存报冲突且磁盘保留外部版本。随后执行真实的“File: Revert File”恢复草稿，未保存提醒消失。测试主进程和连接已关闭，专用 daemon 已定向终止，按预览路径检查没有残留进程。

golden journey 保留同一套用户流程，并在冲突检查后恢复示例文件，避免退出时留下脏文档。专用配置的测试发现已通过，但完整自动重放仍待执行。[本次操作记录](assets/2026-11-27-orca-code-workbench-prototype/preview-verification.json)区分了实机证据、自动重放阻塞和进程清理。

## 6. 怎么自己复核

需要 Node 24、pnpm 12.18.0 和可启动 Electron 的本机终端。以下命令从仓库根执行，使用当前源码构建；测试窗口始终隐藏，不读取用户项目数据或启动真实模型回合。专用配置复用已构建产物，避免测试准备时安装全局开发 CLI。

```sh
pnpm install --frozen-lockfile
pnpm run build:packages
node config/scripts/cli-build/build-cli.mjs
node config/scripts/cli-build/verify-cli-bin.mjs --fix-executable --fix-package-json
pnpm run ensure:electron-runtime
node config/scripts/desktop-build/execution/run-electron-vite-build.mjs --mode e2e
ORCA_BACKGROUND_LAUNCH=1 pnpm exec playwright test \
  --config tests/playwright.code-workbench.config.ts \
  --project electron-headless --workers=1 --reporter=line
```

依赖已安装时可用 `pnpm run setup:code-workbench` 单独准备工作台。自动测试产物生成在 `.cache/code-workbench-e2e/`，fixture 会在结束时关闭本次 Electron 及其子进程。本轮已将关键实机截图复制到本报告 assets 目录，不依赖临时缓存目录查看。

## 7. 参考

本轮没有提交、推送或替换用户安装版，保留现有分支与迁移改动。

- [需求 R97](../requirements.md#r97)与 [OT 阶段完成记录](../milestones/OT-desktop.md#code-workbench-20261127)。
- [技术方案](2026-11-27-orca-vscode-workbench-proposal.md)与[来源登记](../source-provenance.md)。
- [工作台说明](../../src/code-workbench/README.md)、[Orca 宿主](../../src/renderer/src/components/code-mode/CodeModeHost.tsx)和[golden 验收流程](../../tests/e2e/golden-journeys/golden-code-workbench.spec.ts)。
