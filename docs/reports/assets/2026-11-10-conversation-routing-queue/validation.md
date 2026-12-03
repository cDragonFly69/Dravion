# R80 完整验证记录

本记录对应 2026-11-10 的会话 route、员工全局暂停与输入框消息队列。最终验收使用 build 20261110145137；带 final 前缀的构建、测试和截图是最终版本，早期无 final 前缀的记录保留作过程证据，不能替代最终结果。

## 代码与范围

最初实现集中在 ConversationRouting、ConversationQueue、EmployeePause、WorkforceHost、TaskChat、CapabilityDiscovery、Scheduler 和共用会话组件。本次续接发现私聊将固定员工名传给全部消息行，改为按 message.authorID 调用宿主姓名解析；既有切换测试只适配构造参数，见 [差异](continuation-author-fix.diff) 和 [源码 SHA-256](source-sha256.json)。

没有创建分支或工作树，没有提交或推送，保留大量先前已有工作。代码差异检查通过，最终 909 个登记构建输入在安装前未变化，见 [输入清单](final-build-inputs.json) 和 [预检](install-preflight.json)。

## 自动验证

最终命令与进程时间分别保存在 JSON；完整用例名称和原始结果保存在 TXT。Swift 测试以已构建产物执行，单个测试进程组硬限 60 秒。

- [原生构建](final-build-result.json)：swift build --build-tests，退出 0，5.830 秒。
- [最终定向](final-targeted-result.json)：界面 15 项／4 组、核心 95 项／8 组，退出 0，14.450 秒；[用例原文](final-targeted-results.txt)。
- [调度回归](scheduler-result.json)：ScenarioTests、ParallelWorkspaceTests、ParallelSchedulerTests、DutyTests 共 20 项，退出 0，10.322 秒；[用例原文](scheduler-results.txt)。这轮之后未修改调度代码。
- [仓库验证](final-repository-result.json)：npm run verify，边界、许可、类型检查通过，29 文件／242 项通过，退出 0，17.430 秒；[原文](final-repository-results.txt)。

关键路由用例包括 userInstructionAuthorizesOnlyExplicitAffirmativeRecipient、routesToDeepSeekThenResumesOriginalSessionBeforeNextMessage、collaboratorFailureStillProducesOneBoundedSummary、disabledOrRestrictedEmployeeCannotExpandRoutingAuthority 和 routeMCPLeaseAdvertisesOnlyScopedToolAndRevokesAtStop。它们覆盖授权、先释放再执行、失败汇总、工具权限与租约撤销。

全局暂停用例包括 pausePreservesAllEmployeeConversationsQueueOrderAndOriginalSession、composerPauseFollowsMentionedRecipientWhileHeaderControlsNamedEmployee、pausingOneEmployeeCancelsOnlyTheirCallAndOtherStepsContinue、resumingOtherEmployeeCompletesIndependentStepsWithoutResumingPeerOrUserPause、livePauseOverridesSnapshotAndDoesNotResumeUnrelatedUserPause 及 unconfirmedExternalProjectCallKeepsEmployeePausedAndProjectLocked。它们覆盖多会话、实际收件人、项目独立步骤、实时配置与未确认调用保护。

界面状态用例包括 runningEmptyComposerPausesWhileTextAndAttachmentsCanStillQueue、stoppingCannotBeRequestedTwiceButAcceptsAnotherMessage、disabledSendingDoesNotDisablePauseAndCannotSubmitExistingDraft 和 waitingForCollaboratorsRetainsPauseAndIdleBlankComposerCannotSend。实际键盘与点击另由下节原生窗口验证。

原生全量未重跑，以上结果不消除其他原生测试此前的环境或时序限制。复核使用 [recheck.py](recheck.py)，新结果写入新建临时目录，不覆盖本次证据；该辅助脚本完成语法检查，未为生成报告再次重复整轮测试。

## 发行与安装

python3 Scripts/bundle.py 退出 0，耗时 212.322 秒，版本 1.1.0／20261110145137。[发行记录](final-bundle-result.json)、[候选包](final-candidate.json)、[打包输出摘录](final-bundle-output.txt) 和 [签名结果](installed-signature.txt) 均已归档。

发行与安装主程序 SHA-256 为 38b251c8e24fbc13dfcf8241657c2eac01984a8b22383c12b0c6be6e7975c9f4。发行、浅色 QA、深色 QA 的 __TEXT,__text SHA-256 均为 ef453e515aeb5a498b30f93fdda9524a4753a3f8d3608ef3b1a6cff784597ded，证明重签名未改变该机器代码节。

旧 build 20261110095658／PID 98978 正常退出，新版安装于 /Applications/Dravion.app，PID 201 已启动。旧应用保留在 /Users/dragonfly/Library/Application Support/DravionBackups/20261110-conversation-routing-queue/Dravion.app，具体记录见 [installation.json](installation.json)。

## 原生操作与持久状态

环境为 macOS 27.2（26B123）、Xcode 27.2（27B52）。浅色 1240×820、深色 1020×700，均从最终发行包派生的原生应用验收；所有消息与执行器为明确隔离夹具，没有向真实模型发送任务。

截图工具返回 JPEG 字节，归档时已将最初误用的 png 后缀改为 jpg，原始捕获字节未改变、未重新压缩；文件对应与摘要见 [截图格式记录](screenshot-format.json)。

[界面检查](ui-checks.json) 包含浅色 8 项、深色 7 项：空回车不暂停、有输入切发送、发送清稿入队、移除未开始消息、暂停确认前禁用、原请求保留且不可移除、继续、实际协作者姓名、等待汇总与最终队列消失。浅色另外实测暂停期间仍能输入排队。

可控执行器的第 1 次调用被暂停取消，第 2 次继续原请求，第 3 次由 DeepSeek 协作，第 4 次回原线程汇总，第 5、6 次依次执行后续消息。每次放行前检查当前调用存在、下一调用尚未开始；两组最终均只有一个 routeParentID、一个 routeSummaryFor，汇总 threadID 等于原请求，原请求 attempts 为 2，全部 callState 回到 idle。

浅色最终为 5 completed、2 cancelled、0 failed；两个 cancelled 均为移除的未开始消息，暂停取消不另建 assignment。深色最终为 5 completed、1 cancelled、0 failed。详见 [浅色状态](final-light-execution-checks.json)、[深色状态](final-dark-execution-checks.json)、[浅色执行事件](final-light-executor.txt) 与 [深色执行事件](final-dark-executor.txt)。

正式应用只检查控件与数据摘要，4 项 [正式控件检查](installed-ui-checks.json) 全部通过。没有保存正式聊天截图或原始辅助功能树，没有写入测试消息或点击正式员工的暂停／继续。

## 数据保持与核验边界

旧版退出前为 164 条消息、47 项委派、29 项任务，47 项 callState 全为 idle，没有排队或未确认调用。退出前后的消息、委派、对象、任务和设置摘要相等，只有输入历史文件字节摘要发生变化；旧版 shutdown 会 flushAll，未保存退出前文件内容，不能证明这次变化仅为 JSON 字段顺序。

因此另在旧版退出后、替换应用前建立 [内容基线](before-replacement.json)。正式新版启动后，消息、委派、任务内容摘要和 23 份输入历史内容摘要保持一致；输入历史文件字节摘要不同，但 JSON 内容归一化摘要一致。归一化只排序对象 key 和确实为集合的 weekdays，其他数组顺序保留。

连接配置与 employee 档案摘要在启动后变化。应用启动存在模型列表发现及员工记忆同步写回，但旧基线只有整体摘要，无法据此认定具体变化字段或原因；不声称所有设置完全一致，也没有通过覆盖配置消除差异。原始数量与摘要见 [退出前](before-install.json)、[退出后](after-old-quit.json)、[安装后](after-install.json) 及 [比较结果](data-comparison.json)。仓库未复制数据库、聊天内容或记忆正文。

## 失败尝试与处理

新增过 routedRepliesDisplayTheirOwnAuthorsInTheOriginalConversation 测试，测试进程内的辅助功能读取器能读取 AppKit 正文，但不能读取 SwiftUI 姓名，因此该新断言失败。诊断原文见 [失败结果](author-diagnostic-result.json) 与 [失败输出](author-diagnostic-results.txt)。该不适用的新测试已撤回，既有测试断言不变；姓名改用最终发行包窗口的真实辅助功能树和截图核验，见 [深色作者证据](final-dark-route-author-ax.txt)。

首次绑定深色 QA 时，截图工具返回 ScreenCaptureKit -3811；重绑同一 bundle 与重置会话仍失败。关闭旧 QA 后改用独立深色 QA bundle，机器代码核对一致，截图恢复；这是验收工具会话恢复，没有修改产品运行路径。

深色第 6 次执行器刚打印 FINISHED 时，立即读取持久状态曾因宿主尚未完成落盘而触发 allCallsIdle 断言。此前三次放行顺序断言均通过；随后独立只读检查确认预期终态、唯一汇总与全部 idle，没有重放调用或修改产品代码。该观察边界记录在 [深色状态证据](final-dark-execution-checks.json)。

## 清理与证据完整性

本次 QA PID 41670、58984、74004、83615、86723 均已退出，正式新版继续运行；没有启动调试浏览器，见 [清理记录](qa-cleanup.json)。[证据校验表](evidence-sha256.json) 覆盖本目录交付文件，报告只引用永久证据。

完整构建日志和中间夹具位于本机临时目录 /var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-conversation-queue-20261110-kbc2z8b8；早期调度日志位于 /tmp/dravion-route-queue-20261110。它们可随临时或构建目录清理，不作为唯一证据。
