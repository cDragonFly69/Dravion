# U 文档右侧工作区报告

日期：2026-11-25。范围：R29／R65／R82／R96，文档预览与会话侧栏。

## 1. 一句话结论

文档已改为从紧凑来源卡展开的右侧工作区，图片继续居中。标签、目录、源码切换和分栏拖动已通过真实桌面窗口与签名包验证，新版已安装并打开，原聊天与配置数据保持一致。

## 2. 做完了什么

**来源与文档。** 收起内容时显示小型“更改／来源”卡片，点击文件展开正文。文档与聊天共用背景，顶部提供文件标签、精简路径、源码切换、下载和文件目录；长路径可查看完整提示，不挤占工具条。来源卡可展开全部已登记来源。

**切换与关闭。** 重复打开同一文件只激活原标签，关闭选择邻近文件，最后一个关闭后回到来源。文件目录可折叠、筛选；分栏支持鼠标拖动与键盘调整。切到浏览器再回来保留文档查看状态和聊天草稿，切换会话清空旧文件。

**图片与变更。** 图片仍使用原居中预览。文本、Markdown、PDF 和真实文件变更进入右侧工作区，历史阶段副本保持独立；差异的复制、增删行数和原读取权限保留。窄聊天的变更卡标题与操作分行，避免逐字挤成竖排。

本轮复用现有菜单、分栏、图片对话框、Markdown 和授权文件读取，没有引入新的运行依赖。原“打开”占位链接会在系统浏览器中缺少宿主授权，已移除；用户可通过实际下载入口取得文件。

## 3. 验证边界

视觉参照来自用户提供的前三张图，并按用户最后确认保留居中图片。工具不允许直接操控 Codex；Muyu 当前空会话不能完整演示文档交互，因此本轮不声称已验证两款应用的所有交互或逐像素一致。无需用户补操作；参考图已保存在仓内，便于对照。

本轮窗口测试使用隔离 fixture，实际读取文件、运行本地项目测试及 PTY，没有调用在线模型，没有用合成内容证明模型能力。Windows 实机未在本轮验证。

## 4. 证据

代码检查和桌面窗口分开记录。以下文件均保存在仓内，不依赖临时构建目录。

| 检查 | 结果与证据 |
| --- | --- |
| 文件标签、授权预览与生命周期 | [69 项专项测试通过](assets/2026-11-25-content-workspace/workspace-tests-final.json) |
| 类型与构建 | [类型检查](assets/2026-11-25-content-workspace/desktop-typecheck-final.json)、[桌面构建](assets/2026-11-25-content-workspace/desktop-build-final.json)通过 |
| 整仓验证 | [1,952 项通过、10 项跳过](assets/2026-11-25-content-workspace/repository-verified.json)，31.315 秒 |
| 文档真实窗口 | [标签、目录、拖动、浅深色与窄窗](assets/2026-11-25-content-workspace/window-final/workspace-checks.json)通过 |
| 原侧栏功能 | [浏览器、真实 PTY、翻译开关与草稿](assets/2026-11-25-content-workspace/right-panel/result.json)通过 |
| 聊天内文件 | [中文排版、文本与 PDF 真实内容、重载](assets/2026-11-25-content-workspace/markdown-layout/result.json)通过 |
| 工作资料 | [手动与自动两批实际写入、测试、暂停恢复和阶段资料](assets/2026-11-25-content-workspace/long-task/result.json)通过 |
| 生成物与历史 | [真实 PDF、同名文件更新、跨会话隔离与历史重开](assets/2026-11-25-content-workspace/artifacts-final/result.json)通过 |
| 文件差异 | [真实快照、复制、重命名、中文路径、历史与群聊](assets/2026-11-25-content-workspace/turn-changes-responsive/result.json)通过 |
| 签名包文档交互 | [包内实际窗口](assets/2026-11-25-content-workspace/packaged/result.json)通过，25.069 秒 |
| 签名包原侧栏 | [浏览器、终端、翻译与草稿](assets/2026-11-25-content-workspace/packaged-right-panel/result.json)通过，17.929 秒 |
| 安装后复验 | [实际安装版文档工作区](assets/2026-11-25-content-workspace/installed/result.json)通过，19.260 秒 |

首次整仓检查因新增文件导致架构清单过期，使用既有生成脚本更新清单后通过，未跳过校验。首次窗口脚本的模拟尺寸与真实窗口不一致、减少动态效果浮点值断言过严，以及旧“生成文件”入口失效的记录均保留；后续按实际窗口和新入口重验。

签名包为 `0.1.0 / 20261125223705`，构建用时 137.977 秒。4,290 个输入的构建前后摘要一致，严格签名校验通过；完整构建号、ASAR／原生宿主摘要见[构建记录](assets/2026-11-25-content-workspace/package/build.json)。本机开发签名未进行公网发行公证。

安装已通过原脚本完成。安装前后 390 条消息、175 条分工以及配置、知识库、附件摘要一致，没有活动或未确认调用；新应用和原生宿主正常运行，未携带调试参数。旧应用保留为可恢复副本，额外构建副本已清理，详见[安装记录](assets/2026-11-25-content-workspace/installation.json)。

最终独立核对固定安装版签名、文件摘要、源码输入及每轮调试进程、端口和临时目录，结果见[交付复核](assets/2026-11-25-content-workspace/delivery-review.json)。这项检查不关闭用户正常运行的应用。

下面是修复后的真实 Electron 窗口截图；内容是隔离测试文件。右侧深色背景与聊天一致，浅色来源卡保持紧凑。

![深色文档工作区](assets/2026-11-25-content-workspace/packaged/document-dark.png)

![浅色来源卡片](assets/2026-11-25-content-workspace/packaged/sources-light.png)

![图片仍居中](assets/2026-11-25-content-workspace/packaged/image-centered-light.png)

原始参照可查看[文档布局](assets/2026-11-25-content-workspace/reference-document.png)、[来源卡片](assets/2026-11-25-content-workspace/reference-sources.png)和[修改前界面](assets/2026-11-25-content-workspace/reference-before.png)。

## 5. 怎么自己复核

在本机打开 Dravion，展开会话右上角侧栏，点击来源中的文档。确认标签可切换关闭，源码与正文可切换，目录可筛选，分栏可拖动；关闭最后一个标签回到来源。点击图片时应出现居中预览。

自动复核需要已安装仓库依赖、构建后的桌面宿主和可用的 macOS 桌面会话。执行以下命令，新建唯一的证据目录，测试结束会清理本轮窗口、端口和临时数据：

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts preview-workspace artifact-preview artifact-thread right-panel computer-panel-resize chat-markdown turn-changes tool-images
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py --root "$PWD" --app /Applications/Dravion.app --suite content-workspace --output "$PWD/docs/reports/assets/2026-11-25-content-workspace/recheck-$(date +%Y%m%d-%H%M%S)"
```

## 6. 参考

需求与完成记录分别见[需求追踪](../requirements.md#content-workspace-20261125)和[U 完成记录](../milestones/U-universal-desktop.md#content-workspace-20261125)。[来源登记](../source-provenance.md)说明复用边界，[上游补丁记录](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)保留原始出处。

实现集中在 `apps/desktop-client/renderer/preview-workspace-state.ts`、`preview-workspace.tsx`、`right-panel.tsx` 与现有文件预览组件。保留工作区已有改动，未提交或推送。
