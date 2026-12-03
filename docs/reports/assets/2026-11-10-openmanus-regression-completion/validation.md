# OpenManus 验证遗留的完整记录

日期：2026-11-10。对应 R23／R29、R68／R78／R80；R81 的生产修复来自同工作区并行任务，本记录只核对其集成结果。所有测试使用隔离夹具，没有发送真实模型请求。

## 最终通过的命令与口径

原生构建与测试在 /Users/dragonfly/codeproject/Dravion/platforms/desktop 执行，DEVELOPER_DIR 为 /Applications/Xcode.app/Contents/Developer。仓库验证在 /Users/dragonfly/codeproject/Dravion 执行。每个测试进程组硬限 60 秒，超时会终止整个进程组，构建单独计时。

```sh
swift build --build-tests
swift test --skip-build --filter 'StepGuidance|ConversationRoutingTests|SessionRecoveryTests|RelayNotchPlacementTests|EmployeeSkillsTests|FileLockLifetimeTests'
swift test --skip-build
npm run verify
```

最终构建退出 0，3.703 秒；定向退出 0，10.231 秒；全量退出 0，38.697 秒；仓库验证退出 0，17.010 秒。命令、硬限、实际耗时与日志路径分别在 [构建元数据](native-build.json)、[定向元数据](native-targeted.json)、[全量元数据](native-full.json) 和 [仓库元数据](repository-verify.json)。归档元数据只将 log 改为同目录可读文件名，原生成路径保存在 originalLog。

最终定向按 Swift Testing 输出为 61 项／7 组，其中 RelaySession 15 项／1 组，RelayCore 46 项／6 组。全量为 878 项／102 组，其中 RelayCore 742 项／77 组、RelaySession 108 项／22 组、WorkBuddyBridge 22 项／1 组、RelayBrowser 6 项／2 组。参数化案例不再另加计数，定向属于全量子集。

完整 npm run verify 包括边界检查、来源登记、类型检查和 Vitest 29 文件／248 项。它已在本轮通过，之后本轮只改 Swift 测试与文档，没有为重复计数再跑相同的根测试。

## 上一轮五项失败如何消除

旧失败原文仍在 [上一轮全量日志](../2026-11-10-openmanus-verification-followup/native-full-suite.log) 和 [上一轮复验日志](../2026-11-10-openmanus-verification-followup/native-full-failures-recheck.log)。本轮先用原五个用例的并集复验，5 项通过，4.499 秒，见 [日志](attempts/previous-five-current.log) 与 [准确过滤条件](attempts/previous-five-current.json)。该定向通过之后仍继续执行了全量。

### 步骤重试

schedulerUsesExistingRetriesAndKeepsCurrentStepWhileBackgroundIsDeduplicated 原先用一个 5 秒窗口覆盖三次调用及 1 秒、2 秒两段真实退避。全量并发下该窗口不足以同时包含调度和最终验收。

StepGuidanceTests 现在按首次执行、第一次重试、第二次重试及最终验收分别等待，每阶段仍为 5 秒并使用 ContinuousClock。成功状态、3 次调用、纠偏标记 false／true／false、每次摘要上限和未上报用量的原有断言均保留，生产退避不变。

### 档位持久化

workProfileCASPersistsAndStaleEmployeeEditorsCannotOverwriteIt 原先直接比较内存 Date 与持久化重载后的 Date。RelayJSON 只保留整秒，小数秒会丢失，其他字段相同也会使整对象比较失败。

并行 R81 工作在 WorkRoutingTests 中用相同 RelayJSON 编解码得到持久化精度后的期望对象，继续逐对象比较并验证 revision 为 2。本轮没有另改日期格式或持久化实现。

### 沙箱读取宿主进程信息

deniesHostReadsNetworkForkExecSignalsAndProcessEnvironmentInspection 发现 KERN_PROCARGS2 可以穿过普通 sysctl-read 策略读取宿主 argv／environment。R81 的 RelayEvaluationSandbox 和 RelayBenchmarkVerifier 显式拒绝 SYS_sysctl、SYS_sysctlbyname、SYS_ptrace、SYS_proc_info，原进程信息探针现通过。

独立的 [R81 验收器记录快照](r81-verifier-validation.json) 保存了安全回归原因与源码摘要。探针没有把宿主数据字节输出到日志，本轮也没有读取或归档这些数据。

### 自动协作派单

automaticConversationRoutesOnceAndSummarizesAfterChildFinishes 的夹具曾把 effort 设为空字符串。当前配置校验会拒绝该配置，所以宿主正确停在人工决定，测试却继续等协作者调用。

R81 已将 CapabilityHostTests 的夹具改用明确的 default，保留原允许名单、配置有效性和派单检查。测试仍验证只派一次、子调用结束后汇总和原会话顺序，没有放宽产品准入。

### 快评目录

quickEvaluationRunsFreshDirectoriesAndDoesNotChangeManualProfile 遇到 Foundation 将 /private/var 表示为 /var；验收器的逐段无符号链接检查因此拒绝宿主准备的目录，六题均未进入正常验收。

R81 在宿主移交与沙箱配置处统一使用 RelayEvaluationSandbox.canonicalDirectory，以 realpath 得到实际路径。候选目录和候选文件的无符号链接、安全校验仍保留；本轮原用例和最终全量均通过。

## 全量中新暴露的同步与清理问题

这部分只修改现有测试夹具，没有改应用界面、调度器、沙箱或文件锁生产实现。相对本轮开始前的五文件差异完整保存在 [implementation.diff](implementation.diff)，前后摘要在 [source-sha256.json](source-sha256.json)。

ConversationRoutingTests 的 routesToDeepSeekThenResumesOriginalSessionBeforeNextMessage 原先将负责人派单、协作者执行、原线程汇总、下一条消息及最终回写压在一个 5 秒窗口中。现在逐阶段等待，每阶段仍 5 秒，原权限、分支、会话和调用顺序断言保持。

SessionRecoveryTests 的 rejectedEncryptedHistoryGetsOneFreshAttemptAndKeepsTheConversation 在 group 为 true 时，最终回写超过了整个恢复链共用的 3 秒窗口。夹具现分别等每次预期调用及最终回写，每阶段仍 3 秒；超时直接抛出含调用数和运行数的异常，不继续读取未完成状态制造衍生断言失败。关闭恢复、已有活动、未确认调用和重启限次等用例保持。

RelayNotchPlacementTests 的 holdingTheHeaderCancelsPendingHoverAndDoesNotReopenWhileDragging 在全量下睡眠 50 毫秒后，展开任务尚未获得主 actor 调度。它现在复用相邻用例的实际展开状态等待，最多 1 秒；按住和拖动时不得展开的原断言及取消逻辑保持。

EmployeeSkillsTests 的 manualSkillSurvivesRestartWithoutChangingFactsOrPermissions 有一次在清理中触发空值解包，导致整个 RelayCore 测试进程以信号 5 退出。restart 在抛错前已将 host 置空，defer close 又无条件调用 host.shutdown，覆盖了原始错误。close 现允许无宿主，并清除测试回调引用，原 restart 继续 throws。

那次崩溃没有保留下最初的重启异常正文，因此不能推断它是锁冲突或数据库损坏。保留错误的清理修正后，两次未经筛选的全量均通过；这证明本轮实际回归结果，不代表用一次通过证明所有异步时序永远不会失败。

## 所有尝试均保留

下表按本轮实际顺序列出，早期结果针对当时共享工作区。期间并行 R81 工作新增了两项原生测试，数量从 876 变为最终 878；本轮没有删除测试或通过筛选缩小完整回归。

| 日志 | 结果 | 进程耗时 |
| --- | --- | --- |
| [current-build](attempts/current-build.log) | 当前代码构建通过 | 6.854 秒 |
| [previous-five-current](attempts/previous-five-current.log) | 原五项通过 | 4.499 秒 |
| [full-current](attempts/full-current.log) | 步骤与协作等待超时 | 37.128 秒 |
| [fixed-build](attempts/fixed-build.log) | 两处等待修正后构建通过 | 6.908 秒 |
| [fixed-targeted](attempts/fixed-targeted.log) | 64 项／7 组通过 | 29.467 秒 |
| [fixed-full-native](attempts/fixed-full-native.log) | 悬停和会话恢复等待失败 | 38.223 秒 |
| [final-build](attempts/final-build.log) | 后两处同步修正后构建通过 | 6.682 秒 |
| [final-targeted](attempts/final-targeted.log) | 47 项／5 组通过 | 9.617 秒 |
| [final-full-native](attempts/final-full-native.log) | 员工技能测试清理崩溃 | 9.576 秒 |
| [restart-diagnostic-build](attempts/restart-diagnostic-build.log) | 清理修正后构建通过 | 7.217 秒 |
| [restart-diagnostic-full](attempts/restart-diagnostic-full.log) | 878 项通过 | 40.849 秒 |
| [最终构建](native-build.log) | 构建通过，登记输入稳定 | 3.703 秒 |
| [最终定向](native-targeted.log) | 61 项／7 组通过 | 10.231 秒 |
| [最终全量](native-full.log) | 878 项／102 组通过 | 38.697 秒 |
| [完整仓库](repository-verify.log) | 29 文件／248 项及各检查通过 | 17.010 秒 |

第一次全量通过后的源码核对发现，相对先前登记的快照，另有四个 Codex 连接器及测试文件已变化。因此重新登记输入、构建并验证最终代码；不是重复运行后丢弃失败记录。上述失败日志全部保留，没有把 849／876 项的旧快照结果记为最终 878 项的结果。

## 源码、安装与退出状态

[verified-source-inputs.json](verified-source-inputs.json) 记录最终构建前的 718 个 Swift／清单文件摘要。[validation-source-check.json](validation-source-check.json) 确认构建期间及定向、全量期间均未变化；本轮五个测试文件另有独立基线摘要，避免把并行改动计为本轮编写。

归档时并行 R81 工作又有后续修改，包括新增 Swift 文件。[delivery-source-check.json](delivery-source-check.json) 记录核对时的完整变化名单及前后摘要；本轮五个修改文件仍与验证版本相同。最终通过结论限于构建时的登记快照，后续 R81 修改由其自己的验收记录负责。

当前安装版本 1.1.0／20261110180240，由并行 R81 工作安装。[本轮只读安装快照](installed-version.json) 与 [R81 安装记录快照](r81-installed-build.json) 的主程序摘要一致，严格深度验签退出 0，nm 与 swift-demangle 确认有公共文件锁的初始化和析构符号。本轮没有重新打包、安装或重启该应用。

历史 OpenManus 实施和文件锁续验的证据保持原摘要。本轮测试进程均已结束，没有启动手动浏览器或真实模型测试；其他会话的正式应用、快测与 OpenMausBot 预览保持。最终链接、源码及历史证据检查见 [delivery-check.json](delivery-check.json)，本目录校验见 [evidence-sha256.json](evidence-sha256.json)。
