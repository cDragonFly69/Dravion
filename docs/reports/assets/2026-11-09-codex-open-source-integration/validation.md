# Codex 开源工具接入验证

日期为 2026-11-09，时区 Asia/Shanghai。本记录只说明本轮增量；同一工作区中其他会话的改动予以保留，不计入本轮成果。

## 构建与定向回归

最终源码已通过构建和 6 个 suite 的 88 项定向测试。参数化测试按 Swift Testing 报告的用例数记，不额外累计参数展开数量。测试进程组保留 60 秒硬上限。

| 验证 | 退出码 | 实际输出与耗时 |
| --- | --- | --- |
| `swift build --build-tests` | 0 | 最终构建命令 6.542 秒 |
| `swift test --skip-build --filter 'CodexCLI\|RelayCodex\|WorkforceProgress\|WorkforceTests\|ExecutorCapability\|ProcessIsolation'` | 0 | `Test run with 88 tests in 6 suites passed after 10.779 seconds.`；命令 13.352 秒 |
| `npm run verify` | 0 | 边界、许可、类型检查通过；`Test Files 28 passed (28)`；`Tests 231 passed (231)`；17.19 秒 |

验证前后的 `Sources`、`Tests`、`Smoke` 下 649 个 Swift 文件逐个 SHA-256 一致。仓库检查完成后的增量仅涉及 Swift 代码，不影响根仓库 TypeScript 检查输入。

本轮新增或扩展的核心用例为：

- `nativeToolsAreEnabledWithoutReenablingUnrelatedMCP`：CLI 新建／续接传递同一原生配置，外部 MCP 仍禁用，不指定其他模型。
- `nativeToolConfigurationSurvivesThreadCreationAndResume`：App Server 新建／续接、执行／只读阶段保留原权限和批准策略。
- `plansAndLocalImagesReachTheParentWithoutChangingItsAnswer`：计划和本地图片事件到达，外来线程／轮次过滤，条目去重。
- `nativePlansAndImagesDoNotImplyTheTaskFinished`：计划完成不等于任务完成，配置警告不冒充工具执行失败，能力契约同步。
- `ordinaryMentionsExecuteInTheOriginalConversationWithoutDispatch`、`otherClientsKeepTheirDirectExecutionInstructions`：Codex 普通聊天按要求使用原生协作、遵守禁止委派；不另建 Dravion 任务；其他客户端提示不变。
- `executorCanReceiveChildExitSignals`：启动后的执行器没有屏蔽 SIGCHLD，并实际收到自己启动的工具退出信号；既有管道隔离与取消测试仍通过。

能力表升级为 `relay-adapters/2.7.0`，计划事件从不支持变为有适配证据。固定 JSON 夹具通过既有生成测试刷新，相对本轮基线仅改变版本、计划布尔值和对应证据。首次夹具不一致已修复，最终 88 项回归包括该契约检查。

## 子进程退出信号的根因验证

第四次真实调用中，子 agent 的 `cat marker.txt` 已输出内容，却持续报告命令运行中，最终在 369.922 秒报告失败。进程树中该命令为未回收的子进程。随后的无模型定向测试在原实现上复现 `AssertionError: executor inherited blocked SIGCHLD`，1 项测试失败、2 个断言 issue。

`RelayProcessRunner` 从 Dispatch 后台线程调用 `posix_spawn`，原实现继承该线程的信号屏蔽。现用 `POSIX_SPAWN_SETSIGMASK` 明确设置空屏蔽集，保证执行器可收到其子进程的退出信号；保留进程组、文件描述符隔离、超时与取消语义，不修改权限或增加隐式重试。修复后的上述测试以及其余定向测试通过。

失败原文留在 `/private/tmp/dravion-codex-open-signal-repro.log`；通过原文留在 `/private/tmp/dravion-codex-open-integration-verified-v5.log`。真实工具链是否恢复另以最后一次模型验收结果为准，不把无模型回归通过冒充业务成功。

## 默认原生全量仍未通过

本轮较早源码的默认全量在 60 秒硬上限内退出 1。核心目标登记 567 项／57 个 suite，45.125 秒、5 个 issue。信号修复后的最终源码再次执行默认全量，51.191 秒退出 1；核心目标登记 568 项／57 个 suite，48.000 秒、8 个 issue。两次其他三个目标分别 22、85、5 项通过。

两个原有条件测试跳过：`aDispatchedRunGoesThroughTheRealServer`、`writesTheWorkbenchFixture`。最终全量前后 649 个 Swift 文件哈希一致。

失败用例与现象如下；没有改动这些测试或调度逻辑，也没有放宽超时。

| 用例 | 失败现象 |
| --- | --- |
| `schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks` | 等待 reviewing 状态超时 |
| `realHTTPPagesContainMetadataAndNeverReadSkillBodies` | 本地 HTTP 请求 `NSURLErrorDomain -1001` |
| `completeGoesThroughTestsBeforeTheGoalCompletes` | 最终全量等待 executing 状态超时 |
| `oneMessageResumesAPausedRun` | 最终全量等待 executing 状态超时 |
| `resumingDuringADrainingCallDropsThatCallsWriteback` | 最终全量等待 executing 状态超时 |
| `approvalCreatesARunAndWritesItsIDBack` | 最终全量新增失败，等待 testing 状态超时 |
| `realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState` | 最终全量新增失败，本地 HTTP 请求 `NSURLErrorDomain -1001` |
| `unavailableGroupPausesAfterOneCallWithoutSessionReplacementOrAutomaticResume` | 最终全量新增失败，等待 reviewing 状态超时 |

多项用例与上一轮失败清单重复，但没有在冻结基线中定位根因，不能断言与本轮无关或已证明是环境问题。定向通过不等于默认全量稳定；信号修复也未消除全量并发下的这些超时。

## 真实调用的验证方式

新增 `RelaySmoke codex-native-tools` 使用生产 `RelayProviders`，真实调用官方安装包内的 Codex `0.166.0-alpha.6`，显式选择 `gpt-6-astra`／low。测试只使用新建临时目录与临时 MCP 标记，不修改用户配置或凭据。每轮模型调用限时 420 秒，这不是产品调用时限。

验收要求实际子 agent 读取随机文件标记、父线程等待结果、计划更新、MCP 读取另一随机标记、原生修改并复读 `proof.txt`，然后续接原父会话。通过官方 `thread/read` 核对子会话确实 completed 且最终回复精确匹配标记；只读取本次短会话，不扫描其他会话或读取数据库。

新旧原生协作工具的结束协议不同：有关闭工具时关闭；只提供中断接口的版本确认完成后保持空闲。不能为了满足旧接口名称去中断已完成的子 agent，也不能把 CLI 缺失某个活动事件解释为没有创建子 agent。

此前尝试保留如下事实，不作为最终业务成功：

1. 首次未提供计划工具，模型明确停止，未生成验证文件。固定版本官方配置确认该工具默认关闭，已加入逐调用 `tools.update_plan.enabled=true`。
2. 第二次实际出现计划事件，但触及当时的 180 秒验收上限，子结果、MCP 与文件验证未完成。两条 `error` 条目为旧配置键兼容性警告；未更改用户配置，不能据此判定子 agent 执行失败。
3. 第三次 121.157 秒返回失败：验收硬性要求旧接口的关闭工具，而当前模型只提供中断接口。独立读取本次子会话确认已完成且回复精确匹配标记；原验收因依赖旧事件字段而未认可。现已修正结束要求，并直接核对官方子会话记录。该次 MCP 读取为 0，未生成最终证明文件。
4. 第四次因命令退出状态未返回而失败，MCP 与文件步骤未执行；据此定位并修复上述信号屏蔽继承缺陷。取消诊断前测试已经自然结束，没有向其他进程发送信号。

最终第五次真实 CLI 调用 100.405 秒退出 0，输出 `CODEX_NATIVE_TOOLS_AND_RESUME_PASSED`。随机子结果通过官方记录精确校验，MCP `describe` 实际读取 1 次，文件内容校验和原父会话续接均通过；命令和文件工具均有 completed 事件。结果见 [native-tools-result.json](native-tools-result.json)，已去除用户配置路径，只保留配置警告首行，不保存会话正文、真实凭据或完整工具输出。

此结果证明信号修复后的生产 CLI 路径确实能完成原生工具流程。App Server 的协议夹具通过不替代其真实模型接入；共享桌面服务、本地图片实读、安装版界面及跨子线程用量／取消传播不在本轮已验收范围内。`reported_parent_tokens` 是两轮父调用的客户端报告值，不是完整父子树的独立计费审计。

## 可复核的产物

完整日志留在 `/private/tmp/dravion-codex-open-integration-verified-v5.log`、`/private/tmp/dravion-codex-open-repository-verify.log`、`/private/tmp/dravion-codex-open-full-final.log` 和 `/private/tmp/dravion-codex-open-live-v*.log`，会随临时目录清理。本文件保留必要结论、失败清单和复核口径；长期证据不依赖原始日志仍然存在。

本轮源码摘要与原始日志 SHA-256 见 [artifact-manifest.json](artifact-manifest.json)，关键测试输出摘录见 [test-summary.txt](test-summary.txt)。源码摘要以本轮开始前的工作区快照比较，不将整个 Git 工作区差异归为本轮；此前及并行改动均保留。

没有提交、切分支、推送、发行打包、安装或重启。报告入口为 [Codex 开源工具接入](../../2026-11-09-codex-open-source-integration.md)。
