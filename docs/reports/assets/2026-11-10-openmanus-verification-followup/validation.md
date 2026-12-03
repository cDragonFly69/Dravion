# OpenManus 续验原始记录

本记录对应 R23／R29 和 OpenManus 实施后的两项验证遗留问题。工作目录为 /var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-openmanus-followup-20261110-mmg1j6bg；下列关键证据已经复制到本目录，临时目录清理后仍可阅读。

## 目录归位

用户回复“这个预览可以清除，可以关闭先”后，对已确认属于原预览的 12 个进程发送 SIGTERM，全部退出，没有使用 SIGKILL。共享 ADB 进程没有停止。原 third_party/openmausbot 通过同文件系统 rename 移到 /Users/dragonfly/codeproject/OpenMausBot。

原仓库提交为 f9c25dd2400c62e7e322c894cef32b5203096cbf，来源为 https://github.com/milind-soni/OpenMausBot.git。移动时跟踪工作区干净；90,456 个目录项的相对路径、inode、模式、大小与 mtime 摘要均为 1d1c1883a696b46ebf566f622dc8fd87e4068321ad30daa6c04375c25ff4040b，根目录 inode 不变。四份许可摘要见 [research-relocation.json](research-relocation.json)。

这是原目录的移动，不是向 Dravion 导入代码。Apache-2.0 核心和 enterprise/ 的单独企业许可均保留，没有补造商业授权。check:licenses 输出为 licenses ok (48 registered sources, 4 restricted, 3 authorized)。

17:24:24 和 17:24:59，新目录由另一个 Codex 进程（父进程 62984）启动新预览，晚于 17:10 的迁移。本轮没有启动或清理这些新进程；原路径没有遗留进程。原授权清理与最终观测分别见 [preview-shutdown.json](preview-shutdown.json) 和 [cleanup-check.json](cleanup-check.json)。

## 文件锁根因与修复

旧 WorkforceDatabase 在赋值 lock 后执行 flock；失败时先 close 再 throw。它的全部属性此时已经初始化，Swift 随后的析构又执行 flock／close。同一编号若已被另一线程的管道复用，就可能关闭别人的资源。MediaCacheLock 有相同模式；KnowledgeStore 原先另有手工异常清理。

新版 RelayFileLock 先用局部 candidate 获取非阻塞独占锁，成功后才初始化 descriptor。失败时对象尚未完成初始化，只关闭局部描述符；成功后由唯一持有对象在析构时 close。调用方保留既有错误分类，文件以 0600 创建，媒体锁继续使用 O_NOFOLLOW，所有锁增加 O_CLOEXEC。复用来源是既有 ParallelWorkspace.swift 的局部描述符获取方式，没有新依赖。

调试前后均使用 WorkforceTests.theStoreHasOneWriterAndRefusesStaleWrites。旧版断点的字段为 db = nil、lock = 7、depth = 0；堆栈来自失败的 init，fcntl(self.lock, F_GETFD) 返回 -1。新断点在 RelayFileLock 析构入口，descriptor = 3，F_GETFD 返回 1，包含 FD_CLOEXEC。新断点对应二进制前后 SHA-256 相同，详见 [filelock-release-trace-binary.json](filelock-release-trace-binary.json)。

旧断点使用仍未重建的旧二进制，但 LLDB 从磁盘显示的是已经修改的源码行；不能把该行号当成旧实现。旧字段和调用栈、[implementation.diff](implementation.diff) 的移除行共同记录旧路径。两次 LLDB 在断点后 quit，退出码 0 仅表示调试命令执行成功，不表示测试运行完成。

首轮压力测试在旧实现上通过，见 [lifetime-tests-before.log](lifetime-tests-before.log)。它不是稳定复现器。最终生命周期用例覆盖三个存储类型的抢锁拒绝与描述符并发使用、成功持有者释放后重开、数据库／知识索引打开失败后的释放，以及媒体锁的符号链接拒绝。每种存储执行 4,000 次拒绝打开，并由四个工作任务各执行 20,000 次独立描述符检查。

## 构建与编译修正

最终 swift build --build-tests 退出 0，用时 4.062 秒。登记的 713 个输入在构建前后相同，见 [native-build-input-check.json](native-build-input-check.json) 与 [native-build-inputs-after.json](native-build-inputs-after.json)。本轮五份文件锁源码及测试在归档时未变化，其他并行开发的变化另列于 [validation-source-check.json](validation-source-check.json)。

构建期间两处编译修正属于本轮：WorkRoutingHost 先计算 decisionIndex，避免同时读写 workRouting 触发 exclusivity error；WorkRoutingScheduler 补 RelayWorkItem 的 task: 参数标签。只记录这两处局部差异，没有把这两个文件内其他会话的开发算成本轮，见 [compilation-fixes.diff](compilation-fixes.diff)。

其余构建阻断来自进行中的 R81：Notch 缺 workDecision 分支、WorkRoutingTests 缺 try、CapabilityHostTests 使用了不匹配的初始化参数。后续源码已经修正，最终构建通过。本轮未修改这些界面或测试文件；失败诊断与各次退出码留在 [build-attempts.json](build-attempts.json)，原始长日志仍在临时工作目录。

## 测试结果

以下数字采用 Swift Testing 或 Vitest 实际结果行，参数化用例按框架的 test 计数，不再把每个参数重复加总。每个测试进程组都设置 60 秒硬上限，全部在限时内退出。

| 检查 | 退出码 | 测试结果 | 进程耗时 |
| --- | --- | --- | --- |
| native-lock-regression | 0 | 51 tests／7 suites | 7.749 秒 |
| native-original-combination | 0 | 201 tests／16 suites | 13.946 秒 |
| repository-verify | 0 | 248 tests／29 files | 24.399 秒 |
| native-full-suite | 1 | 849 tests；5 tests 失败、6 issues | 36.089 秒 |
| native-full-failures-recheck | 1 | 5 tests；1 通过、4 失败、5 issues | 10.118 秒 |

原并发组合与历史崩溃的 command 数组完全相同，见 [original-combination-check.json](original-combination-check.json)。没有用拆组结果替代原组合。根仓库 verify 同时通过边界、来源和类型检查，不再只用独立 npm test 代替完整门禁。

全量的 849 项由 RelayCoreTests 713 项、RelaySessionTests 108 项、WorkBuddyBridgeTests 22 项、RelayBrowserTests 6 项构成。其他三个 target 均通过，RelayCoreTests 的失败如下；原始结果见 [native-full-suite.log](native-full-suite.log)。

| 用例 | 全量现象 | 五项组合复验 |
| --- | --- | --- |
| schedulerUsesExistingRetriesAndKeepsCurrentStepWhileBackgroundIsDeduplicated | 自身 5 秒等待超时 | 3.104 秒通过 |
| deniesHostReadsNetworkForkExecSignalsAndProcessEnvironmentInspection | probe 输出不符合期望 JSON | 仍失败 |
| workProfileCASPersistsAndStaleEmployeeEditorsCannotOverwriteIt | 重载 profile 与当前 profile 不相等 | 仍失败 |
| automaticConversationRoutesOnceAndSummarizesAfterChildFinishes | 自身等待超时 | 仍失败 |
| quickEvaluationRunsFreshDirectoriesAndDoesNotChangeManualProfile | trial 状态与评分断言失败 | 仍失败 |

第一项沿用真实重试延迟，全量失败后在较小组合中通过，不能据此认定时序问题已消失。后四项对应本机另一个正在进行的 R81 工作。本轮未修改其测试断言、关闭保护或加静默 fallback。全量没有再次出现 NSFileHandleOperationException／Bad file descriptor，但本结果不能证明所有并发缺陷已排除。

## 交付边界与复核

本轮是源码修复和续验，没有界面改动或新的安装。正式 App 1.1.0／20261110162856 的主程序摘要仍为 75448fe0c5335163c75fe02924264b32560fff856f25dc9902a1b8419f20e459；该包不包含本轮锁修复。测试、调试使用合成临时数据，没有关闭日常 App 或导出其业务内容。

[recheck.py](recheck.py) 复用上一轮的 run_check，构建后依次运行两组定向、全量原生和完整 verify。失败不会转成成功；它只产生新的临时日志，不改写这份历史证据。脚本自身经过语法与执行计划检查，没有为验证脚本重复运行已完成的整套测试。

本轮差异使用续验开始时保存的 baseline 生成，不使用整个脏工作区的 git diff 作为本轮成果。证据摘要见 [evidence-sha256.json](evidence-sha256.json)，最终链接与内容核对见 [delivery-check.json](delivery-check.json)。上轮报告资产保持原样。
