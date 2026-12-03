# R61 验证记录

本记录区分自动化、离屏渲染和原生交互，不使用真实模型账户作为测试依赖。

## 自动化

最终 `swift build --build-tests` 通过。随后使用 Python 创建独立测试进程组运行 `swift test --skip-build`，60 秒超时会终止整个测试进程组；最终退出 0。四目标汇总为 22、52、427、2，核心目标耗时 31.425 秒；`aDispatchedRunGoesThroughTheRealServer`、`writesTheWorkbenchFixture` 按原配置跳过。

`npm run verify` 退出 0，28 个文件、231 项测试通过，耗时 14.13 秒；包含边界、许可与类型检查。`git diff --check` 通过。摘要保存在同目录 `test-summary.txt`，临时完整日志在 `/tmp/dravion-chat-controls-native-tests.log` 与 `/tmp/dravion-chat-controls-verify.log`，会随临时目录清理。

新增或调整的核心用例覆盖以下行为。

| 用例 | 验证内容 |
| --- | --- |
| completedTaskMentionExecutesInPlaceAndKeepsHistory | 已完成任务明确 @ 以 executor 执行；重复 commandID 只有一次调用；仍为一个 run，原结束时间和成功状态不变 |
| disabledEmployeeBlocksSnapshotSecondSeatAndQueuedMessages | 实时停用挡住历史快照、第二席位和已排队消息；重新启用后才调用 |
| directMessageWaitsForExistingWriterAndHoldsWorkspaceAgainstRuns | 等待已有项目写者，执行期间阻止新的项目任务，完成释放 |
| unconfirmedDirectCallRetainsWorkspaceAcrossRestartUntilConfirmed | 外部执行未确认时保留项目占用；重启恢复占用；明确确认后才继续后续消息 |
| ordinaryMentionsExecuteInTheOriginalConversationWithoutDispatch | 私聊中点名其他员工与常驻群 @ 都直接执行；结果回原会话，没有 run、派发记录或回执任务 |
| ordinaryMessagesRejectDispatchBlocksAndDisabledRecipients | 普通消息拒绝模型派发块；私聊／群聊点名停用员工不调用、不偷换收件人 |
| disabledEmployeeCannotLaunchWithAnEnabledSnapshot | 真实本地 CLI 夹具在停用时没有任何进程调用记录，启用后可以执行 |
| directChatDispatchesARunLedByTheEmployee | 主动“作为任务”仍保持原规划、派发和结果回传 |

测试适配没有放宽生产启用校验：Codex CLI 夹具登记它实际使用的临时员工；知识记忆测试给普通执行消息补上隔离项目。期间一次全量运行的既有 0.4 秒超时用例未观察到 interrupt；该用例单独重跑和最终全量均通过，没有修改该用例。

## 页面证据

八张浅深色截图使用实际 `RelayWorkbenchSessions`、`RelayTaskGroupChat` 与 `RelayWorkbenchPeople`，连接 binaryPath 全为 `/usr/bin/false`。普通会话尺寸 1290×750，矮窗口 1120×640，员工页 1150×720；fixture 中 DeepSeek 停用，@ 候选不含它。输入草稿通过真实 `RelayInputHistoryStore` 保存，避免截图初始化草稿被恢复逻辑覆盖。

浮层高度独立于输入框，列表超出自身最大高度时内部滚动。静止与 @ 状态的发送区保持底部位置。所有 PNG 已解码检查，用户原图独立保存为 before.png；不拷贝应用数据库、凭据或真实调用日志。

## 原生交互与安装

2026-11-07 用户解锁后完成原生交互。原 shell 启动器未能被电脑工具启动，改为临时原生 C 启动器；QA 的 bundle ID 为 `local.dravion.chatcontrolsnative`，程序来自已安装的本次 Release，数据目录独立，使用 `--ui-test`。测试发送仅经过 `claude-cli` 的 `/usr/bin/false`，不使用真实模型账户。该临时启动器不进入产品源码。

实机窗口为 1240×820。输入 @ 后向上弹出候选，Down 选中第二项，Up 回第一项，Return 只填入 `@豆包 · 资料助理`，没有发送。Esc 关闭候选并保留 @；鼠标选择 Codex 工程师正确填入姓名。原始草稿与选择后发送区保持在底部。

员工页将 DeepSeek 从 off 改为 on 后，私聊与 @ 候选立即出现它。在会话成员卡将 Codex 工程师从 on 改为 off 后，其状态变为“已停用”，并立即从候选中移除。正常退出 QA，再以深色重开同一数据目录：DeepSeek 仍启用、Codex 工程师仍停用，@ 草稿保留。两种变化均读取 `state.json` 再次确认。

随后鼠标选择 Claude 总调度，发送“隔离界面验证：在当前会话直接处理。”。界面保持原任务会话，依次显示送达和执行器退出码 1 的明确失败，没有弹新任务表单。发送前后 run ID 仍只有 `ui-question-run` 与 `ui-other-run`，状态均为 `succeeded`，endedAt 分别仍为空与 `2026-11-07T04:34:15Z`。这证明发送路径与历史保留，不证明真实模型处理成功。

实机截图为 `live-light-mention.png`、`live-disabled.png`、`live-dark-restart.png`、`live-direct-failure.png`，从电脑工具原始图像解码后保存为 PNG，未改动界面内容。操作摘要见 `live-interaction.json`。QA 已正常退出，进程检查仅剩日常应用和它的小组件，没有留下调试浏览器。

`python3 Scripts/bundle.py` 成功输出 Release 1.1.0／20261107125256，严格签名复核退出 0，主程序 SHA-256 为 `8404106b0ea1e9a7106dfa4eb369d36dac4add8f29df0fba1bd10f557882f387`。该包还用于八张离屏证据。恢复验证时 `/Applications/Dravion.app` 已是这一构建，因此没有重复替换；本轮再次检查安装文件哈希和严格递归签名，均一致。日常窗口仍选中原已完成会话，未发送草稿为 @，底部显示 0 执行／0 排队／0 等待，三个成员卡启用开关可见；未修改日常员工配置或发送消息。
