# 任务群消息响应验证记录

记录日期为 2026-11-06，时区 Asia/Shanghai。所有模型执行回归均使用隔离目录和可控执行器；原生窗口夹具的连接程序为 `/usr/bin/false`，不使用真实模型账户。

## 自动检查

针对性命令为 `swift test --skip-build --no-parallel --filter TaskChat`，测试进程组硬超时 60 秒。先使用完整 Xcode 执行 `swift build --build-tests`，退出 0，16.58 秒。针对性测试退出 0，核心 13 项共 0.450 秒，界面 1 项 0.001 秒。

安装前发现共享工作区的私人管家等代码被其他会话更新，因此再次 `swift build --build-tests`（12.04 秒、退出 0），再以 60 秒进程组硬超时运行 `swift test --skip-build --no-parallel`。最终退出 0：WorkBuddyBridgeTests 14 项、0.014 秒；RelaySessionTests 47 项、0.665 秒；RelayCoreTests 385 项、36 个套件、43.770 秒，其中 2 项既有条件跳过，实际通过 383 项。打包前后核对的 535 个源码与构建配置文件哈希没有变化。最终安装采用并行流程的更新包，独立核验口径见下文。

下列用例均通过，验证实际宿主、数据库、调度器与可控执行器之间的调用结果。

```text
idlePlannerActuallyAnswersWhileExecutorRunsInBoundProject
messagesQueueReuseSessionAndDoNotDuplicateCommands
actualReassignmentsAddCodexAndLetPlannerExecuteWithoutAnotherRun
runningCompletedAndStaleOwnerCannotBeReassigned
stateIsRecheckedAfterAwaitingPreflight
malformedReplyFailsVisiblyAndDoesNotCreateNewTask
policyAndConnectionCapacityKeepTheMessageQueued
restartKeepsInterruptedCallVisibleAndDoesNotReplayIt
invalidRecipientAndPendingQuestionKeepChatEmpty
additionsAndInstructionsAreAppliedOnceToTheExistingRun
shutdownDoesNotStartTheNextQueuedMessage
businessFailureRemainsFailedAfterAddingTaskChatStatus
structuredQuestionIsVisibleAndDoesNotResumePausedRun
taskMessagesAndRepliesAppearOnceInChronologicalOrder
```

此前全量串行检查在 60 秒硬超时内完成，结束于 14:23 前。桥接 14 项通过（0.014 秒），界面 47 项通过（0.783 秒），核心报告 379 项、35 个套件（43.101 秒）；其中真实平台联调 `aDispatchedRunGoesThroughTheRealServer` 和夹具生成 `writesTheWorkbenchFixture` 是既有条件跳过，实际通过 377 项。最后新增的失败标记、结构化提问用例和成员状态统一在最终针对性检查中复核，未把此前全量结果冒充最后源码的全量结果。

`npm run verify` 退出 0，边界、许可、类型检查通过，28 个测试文件、231 项测试通过，16.49 秒。`git diff --check` 退出 0。

调试时的失败也保留口径：全量并发曾暴露同秒入队顺序问题，已改为持久消息序号；既有 Codex CLI 参数化测试并发超时，串行复核通过，没有放宽超时。不能将并发失败日志当作最终通过证据。

完整开发日志原位于 `platforms/desktop/.build/task-chat-build-final.log`、`task-chat-targeted-final.log`、`task-chat-tests-final.log`、`task-chat-tests-installed.log` 和 `/tmp/dravion-task-chat-verify.log`。构建目录已按用户要求清理，不能再把其中路径当作可打开的证据；本文件保留实际观察到的结论行和用例名称，没有拷贝用户数据或运行日志。

## 原生窗口操作

使用原生界面控制接口操作 `Dravion · 界面验证` 窗口，数据目录为 `/tmp/dravion-task-chat-ui/data`。以下为实际无障碍树观察到的关键结果。

先输入“任务群输入回归：请确认收到了这条消息。”并点击发送。消息区出现用户消息和“已送达 Claude · 总调度，等待处理。”；输入框清空，发送按钮禁用。排队区显示“尚未到 Claude · 总调度 所用模型的可用时段。”，后一条显示“正在处理这个任务群的上一条消息”。

随后输入“@WorkBuddy · 工程师 验证发送失败时保留草稿”并点击发送。顶部显示“WorkBuddy · 工程师 的连接不能保证任务讨论只读，请改用支持只读的员工。”；输入框仍保留完整草稿，没有安排 WorkBuddy 调用。原生截图现场核对过，未将它保存为永久 PNG，因此本节属于操作记录，不冒称有对应现场截图文件。

测试草稿已清空，通过 Command-Q 正常退出本轮隔离实例，并用进程检查确认退出。日常应用与另一个会话的私人管家验证实例均未被关闭。期间锁屏由用户解锁后继续，未绕过系统锁定。

## 浅深色渲染

使用 `RelaySmoke ui-fixture /tmp/dravion-task-chat-render-final platforms/desktop/.sidecars claude` 生成隔离数据，再以 `RELAY_RENDER_TASK_CHAT=1` 调用原生夹具渲染入口。两张 1000 × 1120 PNG 均返回 `FIXTURE_RENDERED`，并逐张打开核对消息、回执、结果文字和输入框。

夹具的收件记录由真实 `sendTaskMessage` 生成，员工处理结果是明确写着“界面夹具”的模拟消息；不证明真实模型理解、外部账户可用性或截图中描述的改派已经发生。实际改派、重复投递、状态竞争和失败路径由上面的核心回归证明。

## 最终安装与清理核验

最初准备的 `20261106145655` 包只复制到 `/Applications/.Dravion-task-chat-install.app`。等待期间另一个会话完成重新打包安装，当前正式路径为 `/Applications/Dravion.app`，构建 `20261106162919`，主程序 SHA-256 为 `d25ea9daf8ea6ae821e8fcd8aa04476d7a4d4a6656ae9cdf25f3329c34135d68`。本轮安装保护检查发现正式应用已在运行，因此未覆盖、未中止它。

独立执行 `codesign --verify --deep --strict /Applications/Dravion.app` 退出 0。已安装主程序包含 `taskChatSequence`、`RelayTaskChatActivity`、结构化提问提示和未确认调整提示；关键源码与本轮已验证快照相同。实际窗口显示统一会话页及“补充要求，发送后从失败处继续…”输入框，主程序正常运行。最终核验时已有一个真实任务执行，本轮只读观察，没有发送模型请求或更改该任务。

并行安装与约 8.52 GB 的旧构建清理有独立记录：`docs/reports/assets/2026-11-06-desktop-reinstall-cleanup/cleanup-result.json`。本轮核对暂存包确为 `20261106145655` 后删除，额外清理 248,954,880 字节；新版本与永久报告证据保留。最终源码、图片和应用指纹见同目录 `manifest.json`。

最终目录复核发现 `.build` 在 18:56–18:58 由后续开发重新生成，约 1.4 GB；此时正式应用有真实任务执行，因此保留当前任务缓存，不把它当成此前遗留版本再删一次。旧 `release` 与本轮隐藏暂存包均不存在；原测试日志已经删除，新 `native-tests.log` 不属于本轮证据。
