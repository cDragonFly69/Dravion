# 思考与加载中的光带文字

日期：2026-11-07。范围：R30（桌面端交互），延续 21st.dev 交互优化。

## 1. 一句话结论

你给的 ShiningText 效果已经用到桌面端所有“agent 在思考、回复、执行”和“带文字的加载中”提示上。新版已经装好并在运行，构建号 20261107225438。

## 2. 做了什么

你给的组件是 React 加 motion 写的，桌面端是 SwiftUI，所以照着效果用原生代码重写，没有引入任何依赖。改的是原来就有的扫光文字组件 `RelayShimmerLabel`，各处调用它，以后新加的思考提示也会自动是这个样子。

效果和参考一致：
- 文字平时是偏淡的颜色，每 2 秒有一道较宽的亮带从左到右匀速扫过，两次之间有一段停顿；
- 亮带在深色模式下亮到白色，浅色模式下亮到墨色，这样两种背景下都看得见；
- 系统开了“减弱动态效果”或“降低透明度”时，只显示静止的淡色文字。

换上光带文字的地方如下。原来“转圈 + 文字”的位置，转圈去掉了，因为光带本身就表示正在进行：

| 位置 | 显示的文字 |
| --- | --- |
| 群聊与私聊底部 | “员工名：正在思考…”或实时进展 |
| 任务群聊 | “员工名 正在回复” |
| 任务页员工卡片 | 员工回复或执行时的当前动态 |
| Bot 回复卡片 | “正在回复” |
| 任务过程（展开的步骤） | 本轮摘要和“正在处理…” |
| 底部活动栏 | 员工正在做的子任务 |
| 任务看板与里程碑 | “员工 正在执行阶段”、正在执行的子任务标题 |
| 流程图 | “正在拆解…”“正在检查…” |
| 任务调用标签、平台任务 | 调用状态、“正在执行平台任务…” |
| 加载提示 | 读取会话记录、整理会话记录、打开知识库、读取本机版本、读取用量记录 |

没有文字的小转圈没有改，比如按钮里的刷新、任务列表行首的图标，光带需要文字才能显示。

## 3. 没做完什么

截图是离屏渲染的，光带位置是固定在几个时刻摆出来的。真实的扫动节奏需要你在有员工正在回复时看一眼，比如在群聊里 @ 一个员工发条消息。

改动都还没有提交。

## 4. 证据

全量原生测试通过：435 项（43 组）加 2 项，`Scripts/test.py` 退出码 0。新版 `codesign --verify --deep --strict` 通过，主程序 SHA-256 为 `c33c83bb36073ebbfc130d5fc0c5ec0c9b0a967ee8eedcd956288be8c467d36a`。它替换了另一个会话装的 20261107222725，`/Applications` 下仍只有 `Dravion.app` 一个应用。

截图上排是三条真实场景的文字，下排是同一句“正在思考…”在光带位于左、中、右三个时刻的样子：

| 外观 | 完整效果 | 减弱效果 |
| --- | --- | --- |
| 浅色 | ![](assets/2026-11-07-shining-text-thinking/light-shining.png) | ![](assets/2026-11-07-shining-text-thinking/light-shining-reduced.png) |
| 深色 | ![](assets/2026-11-07-shining-text-thinking/dark-shining.png) | ![](assets/2026-11-07-shining-text-thinking/dark-shining-reduced.png) |

## 5. 用户怎么自己复核

在真实应用里看三处就够：
- 在群聊里 @ 一个员工发消息，看底部“员工名：正在思考…”是否有亮带扫过，旁边不再有转圈；
- 打开一个正在执行的任务，看任务过程和底部活动栏的文字；
- 在系统设置的“辅助功能 › 显示”里打开“减弱动态效果”，确认文字变成静止。

离屏截图命令（在 `platforms/desktop` 下执行）：

```sh
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay && swift build --product RelaySmoke
D="$(mktemp -d /tmp/dravion-shine.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$D" .sidecars codex-cli
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_EFFECTS=1 .build/debug/Relay --ui-test --render-fixture
open "$D/shots"
```

## 6. 参考

- 组件：`platforms/desktop/Sources/Relay/RelayInteractionEffects.swift` 的 `RelayShimmerLabel`；`RelayRunBoard.swift` 的 `RelayShimmerText` 现在只是转调它
- 调用处：`WorkbenchShared.swift`、`RelayTeamView.swift`、`RelayAssistantView.swift`、`RelayRunThread.swift`、`RelayActivityBar.swift`、`Flow/RelayFlowCanvas.swift`、`RelayPlatformRunnerCard.swift`、`RelaySessionDetail.swift`、`WorkbenchSessions.swift`、`Knowledge/RelayKnowledgeView.swift`、`RelayClientUpdates.swift`、`RelayUsageSpend.swift`
- 截图模式：`RelayFixtureRenderer.swift` 的效果页
- 规则：`platforms/desktop/AGENTS.md` 界面规范第 9 条；来源登记：`docs/source-provenance.md`
