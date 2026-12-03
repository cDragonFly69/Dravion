# 群聊与会话合并（第二期 A）

日期：2026-11-06
范围：R29、R30、R38；外层侧栏“会话”、统一会话页、旧入口兼容、夹具与数据不丢测试

## 1. 一句话结论

第二期 A 已经能用：外层侧栏用“会话”替换“群聊”，私聊、常驻群和项目任务进入同一个三栏页面，旧入口仍能跳到对应会话，消息、任务、事件和附件没有迁移。第二期 B 的进行中子任务立即移交还没有开始。

## 2. 做完了什么

外层侧栏现在按“工作台、会话、员工、后台工作、自动化、业务模块、收件箱、知识库”排列，和合并前相比只把“群聊”换成了“会话”，员工和其他入口的顺序、样式不变。`RelayNav.primary` 的对应位置是 `.work(.sessions)`，侧栏只出现一个会话入口。

会话页是 `platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchSessions.swift` 里的三栏组合。左栏约 260pt，由 `RelaySessionSidebarView` 按私聊、常驻群、项目任务三组列出；中间复用员工页抽出的 `RelayDirectChatView`、群聊页抽出的 `RelayChannelConversationView` 和原有的 `RelayTaskGroupChat`；右栏约 320pt，项目任务显示轨迹和成员卡，私聊与常驻群显示成员卡和“这次对话没有任务轨迹”。

项目任务中间栏顶部有“群聊 · 过程”切换。群聊继续用 `RelayTaskGroupChat`，过程用 `RelayRunThread(showsTrajectory: false)` 保留原来的对话、状态、置顶目标、分工改派、问题卡、未确认调用卡、输入框和复制按钮。页面同一时间只有一个 `RelayTrajectoryPanel`，单独打开过程页时行为不变。

员工页保留工作、交付、设置三个标签，“私聊”按钮改为跳到会话页并选中这位员工。项目任务既可以从外层“项目”的任务行进入，也出现在会话页左栏的“项目任务”组，两条路落到同一个选择。

用户确认采用设计稿第 7 节的三项推荐：会话替换外层群聊；项目任务保留外层项目入口并进入会话页左栏；打开会话页恢复上次选择，没有记录时选第一个常驻群。员工页没有并进会话页，继续负责工作、交付和设置。

选择状态只在视图层和 `UserDefaults` 的 `workbench.session.selection`，不写进 `state.json`。旧的 `RelaySection.thread`、`.work(.channels)`、`channelID`、`taskRunID` 保留为兼容输入，设置后进入会话页的对应选择，不会停在空白页。

旧入口逐项落到这里：

| 旧入口 | 位置 | 新落点 |
| --- | --- | --- |
| 外层“群聊” | `platforms/desktop/Sources/Relay/RelayApp.swift:361` | 原位改为 `.work(.sessions)` |
| 任务会话 | `platforms/desktop/Sources/Relay/RelayApp.swift:207` | 写任务选择并进入会话页 |
| 群聊/任务群选择 | `platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchShared.swift:72`、`:73` | 进入 `.sessions` |
| 派任务面板 | `platforms/desktop/Sources/Relay/RelayDispatchComposer.swift:104`、`:109` | 员工落私聊、群落常驻群 |
| 员工页“私聊” | `platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchPeople.swift:124` | 跳会话页并选中员工 |
| 项目任务行 | `platforms/desktop/Sources/Relay/RelayRootView.swift:957` | 走 `openThread` 进入会话页 |
| 确认浮窗“查看/打开会话” | `platforms/desktop/Sources/Relay/RelayAttention.swift:73`、`:95` | 走 `openThread` |
| 刘海员工/群目标 | `platforms/desktop/Sources/Relay/Notch/RelayNotchController.swift:232`、`:233` | 私聊或常驻群 |
| 交付页“回到会话” | `platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchInboxDelivery.swift:146` | 打开对应常驻群 |
| UI 深链 `RELAY_UI_SECTION=chat` | `platforms/desktop/Sources/Relay/RelayApp.swift:184` | 会话页任务选择 |


`platforms/desktop/AGENTS.md` 已把侧栏顺序、团队群聊、双层导航和项目任务几条写成现状，并标注 2026-11-06 用户确认及设计稿第 7 节推荐项。`docs/decisions.md` 新增 ADR-044，写明这次合并改变了 R30／ADR-036 的边界、取舍和回退办法；模型时段、席位、纸飞机等其他确认规则没有改。

数据不丢的原因不是“测试跑过了”，而是这次只改视图和导航：消息、任务、事件、附件仍按原路径读写，选择器只把旧的 `channelID`／`taskRunID` 解释成同一个选择，没有新增 `state.json` 字段，也没有写迁移脚本。`SessionMergeDataTests` 在隔离临时目录写入私聊消息、常驻群消息、带移交事件和附件的任务，经过选择器和旧字段转换后，断言消息条数、事件条数、附件路径和任务状态前后一致，旧字段解析到同一会话。

## 3. 没做完什么

第二期 B 还没做。进行中的子任务不能立即移交，定时移交也还没实现；当前运行中的改派仍会返回“这项子任务正在执行，等它结束或先暂停任务再改派”。下一步是第二期 B，先做进行中子任务立即移交，再做定时移交。

第一期遗留的两个真实 DeepSeek 会话验证仍然没有完成。DeepSeek Harness 在写 `~/.dsh/profiles/headless/cordis.yml` 时返回 EPERM，早于登录和模型请求；上一期的调度器探针 `modelCalls` 为 0，不能当成真实会话。需要用户允许 DSH 写这个配置，或提供可用的隔离 profile，才能继续。

打包后的会话页截图和纸飞机图都是隔离数据目录里的离屏夹具，不是真实运行。纸飞机图是 760×320 的任务群状态条图层固定帧，不是整页三栏截图；它使用真实 `handoffFrom` 事件和同一个 `RelayHandoffPlaneLayer`，但不能证明真实动画时序。

默认的 `Scripts/test.py` 在当前沙箱里仍会被 SwiftPM manifest 的 `sandbox-exec: sandbox_apply: Operation not permitted` 拦住，退出码 1，实际运行 0 项测试。显式设置 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 后通过；这个开关不改变默认命令。

## 4. 证据

| 证据 | 性质 | 链接 |
| --- | --- | --- |
| 默认 test.py 原样输出 | 被沙箱拦住，退出 1，0 项测试 | [test-output.txt](assets/2026-11-06-session-merge/test-output.txt) |
| 默认 test.py 构建日志 | 原始报错 | [test-build.log](assets/2026-11-06-session-merge/test-build.log) |
| 显式开关 test.py 输出 | 退出 0 | [test-output-opt-in.txt](assets/2026-11-06-session-merge/test-output-opt-in.txt) |
| 显式开关测试日志 | 379 项、35 套件、2 skipped、377 通过、0 失败 | [test-build-opt-in.log](assets/2026-11-06-session-merge/test-build-opt-in.log) |
| 测试口径说明 | 默认与开关分开记录 | [TEST-NOTES.md](assets/2026-11-06-session-merge/TEST-NOTES.md) |
| 数据不丢测试 | 1 个用例通过 | [data-loss-test.txt](assets/2026-11-06-session-merge/fixtures/data-loss-test.txt) |
| 会话页夹具 | 私聊、常驻群、任务群聊与过程 | [fixtures/NOTES.md](assets/2026-11-06-session-merge/fixtures/NOTES.md) |
| 打包后私聊截图 | 夹具，浅色与深色 | [light](assets/2026-11-06-session-merge/packaged/light-session-direct.png)、[dark](assets/2026-11-06-session-merge/packaged/dark-session-direct.png) |
| 打包后常驻群截图 | 夹具，浅色与深色 | [light](assets/2026-11-06-session-merge/packaged/light-session-channel.png)、[dark](assets/2026-11-06-session-merge/packaged/dark-session-channel.png) |
| 打包后任务群聊截图 | 夹具，浅色与深色 | [light](assets/2026-11-06-session-merge/packaged/light-session-task-chat.png)、[dark](assets/2026-11-06-session-merge/packaged/dark-session-task-chat.png) |
| 打包后任务过程截图 | 夹具，浅色与深色 | [light](assets/2026-11-06-session-merge/packaged/light-session-task-process.png)、[dark](assets/2026-11-06-session-merge/packaged/dark-session-task-process.png) |
| 纸飞机固定帧 | 夹具，不是真实运行 | [light-handoff-plane-flight.png](assets/2026-11-06-session-merge/packaged/light-handoff-plane-flight.png) |
| 截图清单与标注 | 每张标为夹具 | [manifest.json](assets/2026-11-06-session-merge/packaged/manifest.json) |
| 打包输出 | 原始 bundle 日志 | [bundle-output.txt](assets/2026-11-06-session-merge/bundle-output.txt) |
| 打包信息 | 1.1.0／20261106143754，签名与哈希 | [PACKAGE.txt](assets/2026-11-06-session-merge/packaged/PACKAGE.txt) |
| 签名校验 | 严格校验退出 0 | [codesign-verify.txt](assets/2026-11-06-session-merge/packaged/codesign-verify.txt) |
| 截图说明 | 渲染命令与夹具性质 | [packaged/NOTES.md](assets/2026-11-06-session-merge/packaged/NOTES.md) |

默认测试实际运行 0 项；显式开关下 379 项、35 个套件，2 项 skipped，377 项通过，0 项失败，退出码 0。打包版本 1.1.0、构建号 20261106143754，`codesign --verify --deep --strict` 退出 0；`/Applications/Dravion.app` 构建号仍是 20261105204010，没有安装、替换或发布。

## 5. 怎么自己复核

先看测试原始输出和汇总：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
DRAVION_SWIFTPM_DISABLE_SANDBOX=1 python3 Scripts/test.py
```

然后检查签名和构建号：

```sh
cd platforms/desktop
codesign --verify --deep --strict --verbose=2 release/Dravion.app
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' release/Dravion.app/Contents/Info.plist
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
```

要重渲会话页，先建隔离数据目录，再用打包后的应用离屏渲染：

```sh
swift build --product RelaySmoke
D=$(mktemp -d /tmp/dravion-session-check.XXXXXX)
"$(swift build --show-bin-path)/RelaySmoke" ui-fixture "$D" .sidecars none
REPO=$(cd ../.. && pwd)
RELAY_DATA_DIR="$D/data" \
RELAY_RENDER_DIR="$REPO/docs/reports/assets/2026-11-06-session-merge/packaged" \
RELAY_RENDER_SESSIONS=1 \
  release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
```

纸飞机固定帧用同一份隔离数据，把 `RELAY_RENDER_SESSIONS=1` 换成 `RELAY_RENDER_PLANE=1`。这些命令只生成夹具，不读取日常数据，也不调用模型。

## 6. 参考

设计文档：[群聊与会话合并设计](../design/2026-11-06-chat-session-merge.md)。界面规则：[platforms/desktop/AGENTS.md](../../platforms/desktop/AGENTS.md)。决策：[ADR-044](../decisions.md)。选择器：`platforms/desktop/Sources/RelayCore/RelaySessionSelection.swift`。会话页：`platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchSessions.swift`。左栏：`platforms/desktop/Sources/Relay/SessionMergeDesignSidebar.swift`。测试：`platforms/desktop/Tests/RelayCoreTests/SessionMergeDataTests.swift`。

D 和 E 里程碑的完成记录已追加第二期 A 条目。下一阶段是第二期 B，进行中子任务立即移交。
