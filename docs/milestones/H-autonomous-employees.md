# H 自主员工：场景评测、启动对账、工具白名单、目标续跑与值班倡议

- 状态：**H0–H4 已完成（2026-11-02）；H5 原草案已被 ADR-060 的实施方案替代（2026-11-10）**。H0 的四个场景、H1 的九个对账与 epoch、H2 的十一个工具白名单、H3 的九个目标控制器、H4 的八个值班倡议测试通过；原生全量 206 项通过是 2026-11-02 的历史结果，不代表本次验证。
- 平台：原生桌面端（`platforms/desktop`），本机权威域；平台侧（Temporal、`apps/`、`packages/`）不在本阶段范围。
- 覆盖需求：R43–R47；能力来源 R19（长期员工）、R22（后台工作流与定时）、R37（指向性任务）；R29 现有功能回归。
- 决策：ADR-040（EvoFlow 只做设计参考；不引入 LangGraph；`<completed>` 自报须配硬判定）。
- 输入：[EvoFlow 调研](../research/evoflow-2026-11-02.md)（H0–H4）；[OpenManus 调研](../research/openmanus-2026-11-10.md)（H5）；来源登记 `docs/source-provenance.md` 的 REF-EVOFLOW 条目。
- 执行：总调度写本文档，DeepSeek 按 H0 到 H4 的顺序串行编码。几期都会改到 `Scheduler.swift`、`Models.swift` 和测试文件，所以不并行。

<a id="long-task-batches-20261120"></a>

## 2026-11-20 长程批次与恢复计划完成记录

本批细化 R19／R23／R24／R29／R46／R78，依据 ADR-071，在原 RelayScheduler 增加可选长程模式。沿用 H3 的停止、提问、预算和完成边界，使用原里程碑而非再叠加 Goal 循环；普通任务默认不变，没有新增监督模型或定时轮询模型。

原生 `longTask` 为可选字段，任务与 SessionKey 旧数据可解码。自动／人工确认共用跨批转换，仅允许真实测试退出码零且原验收通过；跨批清除阶段证据并采用任务／批次会话身份，批内续接。预算只能明确增加正分钟数，席位占用、未知调用与用户暂停不被推进覆盖。执行计划来自同一 run，生成阶段快照和有界上下文，目标及未完成事项不足预算时明确拒绝。

最终定向命令为 `python3 platforms/desktop/Scripts/test.py --filter 'LongTaskTests|ScenarioTests' --locked --log .build/long-task-tests-focused-final.log`，19 项通过，完整[原生证据](../reports/assets/2026-11-20-long-task-batches/checks/native-final.log)永久保存。主要用例为 `automaticCompletesTwoTestedBatchesAndCapturesPlan`、`nativeSessionsResumeWithinBatchAndStayFreshAcrossBatchesForEveryStage`、`missingTestEvidenceCannotBeReplacedByPassedModelReviews`、`budgetAtBoundaryRequiresAnExplicitPositiveExtension`、`userPauseAndUnknownExecutionAreNotOverwritten`、`planProjectionAndBoundedHandoffPreserveRequirements` 与 `dispatchUsesOriginalUserInstructionAndNeverModelDeclarations`。

TypeScript 工作区实现及桌面 smoke 在 [DSH 完成记录](DSH-local-first.md#long-task-batches-20261120)登记。旧 SwiftUI 两项滚动测试独立复验失败，未混同为本批通过；真实模型数小时执行、Windows／Linux 实机未验收。正式包与安装状态见[用户报告](../reports/2026-11-20-long-task-batches.md)，不据本次增量提高 H 阶段其他未验收能力。

## 2026-11-10 完成记录：H5 原草案替代关系

用户确认后的三项机制已按 R68／R78／R80 与 ADR-060 实施：每次宿主调用带不超过 500 估算 tokens 的五字段摘要；同一作用域连续三次完整结果重复且无新证据时，只在已有下一次调用附一次纠偏；工具失败分类保留证据且不自动重试。实现复用现有调度与观察，不新增原草案的开关、RelayNextStepHint、RelayRepetition 或 RelayToolObservation。

下文 H5 的旧方案和 HAC23–HAC25 保留为历史设计，均已替代，不作为待实施项或本次通过断言。本次原生分组 218 项、仓库单测 248 项通过，完整 verify 来源阻断与原生并发组合崩溃仍保留；Release 20261110162856 已安装。完整证据见 [实施报告](../reports/2026-11-10-openmanus-step-guidance.md) 与 [验证记录](../reports/assets/2026-11-10-openmanus-step-guidance/validation.md)，H0–H4 其他验收限制保持原记录。

## 1. 目标

Dravion 的员工现在是“被派活才动”：有工作时段、候补和记忆，但不会自己上班；重启后进行中的任务一律挂起等人；员工干一半停下要人再推一把。本阶段把 EvoFlow 调研 §4 的五件事落到桌面端，让员工能在有边界的前提下自己往前走。

五个目标按依赖顺序排列，先打底再加自主能力：

1. **H0 场景评测（R43）**：把四条跨模块不变量写成可跑的场景测试，后面四期都靠它兜底。
2. **H1 启动对账（R44）**：重启后能救的 run 有界自动重试，不能救的挂起并写清原因；run 带 epoch，旧执行的迟到回写被丢弃。
3. **H2 工具白名单（R45）**：每名员工可限定可用工具，调用前校验，在员工设置页配置。
4. **H3 目标续跑（R46）**：一个 run 可以挂一个目标，每步结束后控制器只在四个出口里选一个，并且不能绕过既有 verified 收口。
5. **H4 值班倡议（R47）**：员工按心跳时间表上班，只产出倡议；倡议按自主档位走审批，超时自动拒绝，批准后才建 run。

H0–H4 的新行为默认关闭或保持旧语义：没有配置白名单、目标或心跳的员工和任务，行为与现在完全一样。步骤摘要采用上面的 ADR-060 实施记录。

## 2. 方案

方案逐条对照调研 §3 的差距表和 §4 的五项建议，只借语义，按 Dravion 已有的调度器和数据模型重新实现。下表前五行来自 EvoFlow（H0–H4）；后三行保留 [OpenManus 调研](../research/openmanus-2026-11-10.md) 对应的 H5 原草案，已由上面的 ADR-060 实施记录替代。

| 调研条目 | EvoFlow 做法 | Dravion 方案 | 阶段 |
| --- | --- | --- | --- |
| §4④ 场景化评测 | `eval/scenarios` 58 个文件，名字即断言 | 只抄“清单”：四条不变量各一个 Swift Testing 场景，用真实 `RelayScheduler` | H0 |
| §4③ 启动对账 | reconciler 重读 DB、僵尸判定、有界重试、`runner_epoch` | 在现有启动恢复后加一次对账；重试计数持久化；`RelayRun.epoch` 挡旧回写 | H1 |
| §4⑤ 工具白名单 | `worker_tool_allowlist.py`，账本一等字段 | `RelayRole.toolAllowlist`；能强制的客户端传参，不能强制的拒绝或明确标注 | H2 |
| §4② Goal 续跑 | 五个出口含 `suppressed`；规划模型生成续跑指令；step 0 不认 | 四个出口；插话抑制作为判定输入而不是第五个出口；续跑指令走已有规划调用；complete 之后仍进 verified 流程 | H3 |
| §4① 员工值班 | 岗位合同、心跳、倡议、决策门、角色记忆 | `RelayRole` 值班字段、`RelayInitiative`；心跳挂在 `RelayWorkforceHost.tick`；审批复用 `RelayAttention` 与收件箱；记忆沿用现有员工笔记 | H4 |
| OpenManus §6 其一：每轮追加下一步提示 | `ToolCallAgent.think()` 把 `next_step_prompt` 作为**新的 user 消息**追加到记忆末尾，不写进 system | 同一条语义，但做成按 run 开关的一段「下一步提示」，只在该 run 的目标模式或第 2 步之后启用，长度有上限，附在本次调用 prompt 的固定段落里，不改 system prompt | H5 |
| OpenManus §6 其二：重复检测与提示纠偏 | 最近一条 assistant 消息与更早内容完全相同、计数超过阈值，就往下一步提示前插「换策略」 | 同一 run 同一角色连续两次产出（去空白后）完全相同，注入一次「换策略」提示并记一条 status 事件；仍重复则交给既有 `maxSteps` 与 verified 收口，不新增出口 | H5 |
| OpenManus §6 其三：工具结果与错误的统一观察 | `ToolResult` 四字段可合并；工具异常转成 `Error: …` 的观察继续下一轮，不抛控制流 | 统一 `RelayToolObservation`（成功文本、错误码、是否可重试、摘要长度上限），错误进上下文但不吞「不可重试」语义，与既有 `capabilityRefusal`、失败事件对齐 | H5 |

以下几点明确不照搬，理由见调研 §5 和 ADR-040：

- 不引入 LangGraph 或任何图运行时。执行权威仍是 `RelayScheduler`（本机任务）和 `RelayWorkforceHost`（本机后台工作），不新增第三个调度器、定时器或模型通道。
- 不信任模型自报完成。`<completed>` 只算一条信号，必须同时满足硬判定；最终收口仍是测试、质检、复审这条既有链路。
- 不做倡议的第四类资产、代码索引、LSP 池和 Tauri 界面，也不做 EvoFlow 的飞书审批与 30 分钟升级通知；超时只做自动拒绝。
- 不拷贝 EvoFlow 任何代码。实现者不得打开其源码照抄结构或命名，只按本文档的契约写。
- 不照搬 OpenManus 的编排与运行方式：不引入「计划列表 + 单 Agent 逐条执行」的 Flow、不引入默认关闭的 Docker 沙箱、不引入无持久化的进程内状态，也不按名字挑执行者。只取调研 §6 那三条落在既有调度器与数据模型上的小机制。

## 3. 数据契约

所有新字段都必须能解码旧数据。Swift 合成的 `Codable` 遇到缺键时，非可选属性即使写了默认值也会解码失败，所以新字段一律声明为可选值，再用计算属性给出默认值（现有 `RelayRole.standIns`、`RelayRun.cachedInputTokens` 就是这种写法）。每个新字段都要有一条“旧 JSON 能解码”的单测。

### 3.1 RelayRole 新增字段（`Sources/RelayCore/Models.swift:121`）

| 字段 | 类型 | 缺省含义 | 阶段 |
| --- | --- | --- | --- |
| `toolAllowlist` | `[String]?` | nil 或空数组表示不限制 | H2 |
| `autonomyLevel` | `RelayAutonomyLevel?`，枚举 `fullAuto`／`approvalForRisky`／`approvalForAll` | nil 按 `approvalForAll` | H4 |
| `kpi` | `[String]?` | nil 按空数组 | H4 |
| `heartbeat` | `String?`，iCal RRULE | nil 表示不值班 | H4 |
| `maxInitiativesPerCycle` | `Int?` | nil 按 1，取值 1–5 | H4 |

RRULE 至少支持 `FREQ=HOURLY` 和 `FREQ=DAILY` 加 `INTERVAL`，可选 `BYHOUR`、`BYMINUTE`；不认识的键让解析失败并在设置页提示，不静默忽略。时区沿用该员工 `workHours.timeZone`，没有则用系统时区。

### 3.2 RelayRun 新增字段（`Sources/RelayCore/Models.swift:462`）

| 字段 | 类型 | 说明 | 阶段 |
| --- | --- | --- | --- |
| `epoch` | `Int?`，缺省 0 | 每次 `resume`、启动对账自动重试时加 1；执行回写带发起时的 epoch，不一致即丢弃 | H1 |
| `autoRetries` | `Int?`，缺省 0 | 启动对账已自动重试的次数，持久化，避免每次重启都重试 | H1 |
| `goal` | `RelayGoal?` | nil 表示普通任务，行为不变 | H3 |
| `initiativeID` | `String?` | 由倡议批准而建的 run，指回倡议 | H4 |

执行记录 `RelayEvent` 也带可选的 `epoch`（旧记录没有这一项）；事件、任务结果和状态写入都按发起时的 epoch 校验，过期就丢弃并写一条 status 说明。

### 3.3 RelayGoal 与 RelayGoalDecision（H3，新文件 `Sources/RelayCore/Goal/RelayGoal.swift`）

`RelayGoal` 挂在 `RelayRun.goal` 上，随 run 一起持久化，不另开存储。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `goalText` | `String` | 目标原文 |
| `step` | `Int` | 已完成的执行步数，从 0 起 |
| `maxSteps` | `Int` | 缺省 20，可在派任务时设置，上限 50 |
| `state` | 枚举 `active`／`paused`／`waitingUser`／`completed`／`cleared` | `completed` 只在 verified 收口成功后写入 |
| `lastDecision` | `RelayGoalDecision?` | 上一步的出口与理由 |
| `userSteeredAt` | `Date?` | 用户最近一次追加指令的时间 |
| `runID` | `String` | 所属 run |

`RelayGoalDecision` 只有四个出口：`complete`、`waitUser`、`pause`、`continue`，各带一条中文理由；`continue` 另带下一步指令文本，`waitUser` 另带要问用户的问题。

### 3.4 RelayInitiative（H4，新文件 `Sources/RelayCore/Workforce/Initiative.swift`）

倡议是员工值班的产物，一条倡议对应零到多个 run。它存在 `WorkforceDatabase` 里，kind 为 `initiative`，写入走现有 `put(_:_:_:expectedRevision:)` 的修订号校验。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id`、`employeeID` | `String` | 发起员工 |
| `title`、`rationale`、`expectedOutcome` | `String` | 标题、理由、预期结果 |
| `actionType` | `String` | H4 只支持 `task`（建一个调度任务），其他值在解析时拒绝 |
| `riskLevel` | 枚举 `low`／`medium`／`high` | 员工自评，用于审批分流 |
| `projectID` | `String?` | 目标项目；不存在时按 R37 的规则处理 |
| `status` | 见下 | 初始 `proposed` |
| `runIDs` | `[String]` | 批准后建出的 run |
| `createdAt`、`decidedAt`、`deadline`、`reason` | 时间与说明 | `deadline` 缺省创建后 2 小时，可配 |
| `occurrence` | `String` | `员工ID:心跳时刻`，同一心跳时刻只产出一批，防重复 |

状态机的合法迁移只有下面这些，由纯函数 `RelayInitiative.transition(_:to:)` 判定，非法迁移抛错且不写库：

- `proposed` 可以到 `pendingApproval`（需要审批），也可以直接到 `approved`（无需审批）。
- `pendingApproval` 可以到 `approved`、`rejected`、`timeoutRejected`。
- `approved` 到 `executing`（`RelayScheduler.create` 成功并写回 runID 之后）。
- `executing` 到 `completed` 或 `failed`，取决于 run 的终态。
- `rejected`、`timeoutRejected`、`completed`、`failed` 是终态。

审批分流规则：`approvalForAll` 一律审批；`approvalForRisky` 对 `medium`、`high` 审批，`low` 直接批准；`fullAuto` 直接批准。

## 4. 代码落点

下表的路径都是在当前工作区核对过的位置，行号以 2026-11-02 的代码为准，实施时以实际代码为准。

| 阶段 | 文件 | 现状与改动 |
| --- | --- | --- |
| H0 | `platforms/desktop/Tests/RelayCoreTests/ScenarioTests.swift`（新建） | 套件名 “Relay scenarios”；夹具先复用 `RelayCoreTests.swift`、`WorkforceTests.swift` 里的临时 store 与假连接器，不另造一套 |
| H0 | `platforms/desktop/Sources/RelayCore/Scheduler.swift` | 只在场景暴露真实缺陷时做最小修复 |
| H1 | `platforms/desktop/Sources/RelayCore/Persistence.swift:113–140` | 启动恢复：把工作中和排队的 run 标为 `interrupted`，running 子任务置 `paused`，暂停中的追加“请手动恢复”。对账在这一步之后进行 |
| H1 | `platforms/desktop/Sources/RelayCore/Scheduler.swift:759–774`（`shutdown`）、`162`（`resume`）、`775`（`tick`） | 退出时的中断标记保持；对账入口放在调度器启动后第一次 `tick` 之前；`resume` 与自动重试都递增 epoch |
| H1 | `platforms/desktop/Sources/RelayCore/Models.swift:462` | `RelayRun.epoch`、`autoRetries` |
| H2 | `platforms/desktop/Sources/RelayCore/Providers.swift:349–351` | Claude 与 WorkBuddy 路径已拼出 `--tools` 和 `--allowedTools`，与白名单取交集即可强制 |
| H2 | `platforms/desktop/Sources/RelayCore/Providers.swift:363–375` | Codex 只有沙箱档位，不能逐项限制工具，见 §5 H2 |
| H2 | `platforms/desktop/Sources/RelayCore/Connectors.swift`、`CodexConnector.swift` | 其他连接器（DeepSeek Harness、OpenCode、直连 App）先查各自能力，再决定强制、降级或拒绝 |
| H2、H4 | `platforms/desktop/Sources/Relay/RelayForms.swift:487`（`RelayRoleEditor`）、`Sources/Relay/WorkforceUI/WorkbenchPeople.swift` | 员工设置页新增分组 |
| H3 | `platforms/desktop/Sources/RelayCore/Goal/RelayGoal.swift`（新建）、`Scheduler.swift` 执行阶段收尾处 | 判定纯函数与接入点；续跑指令写入 `RelayRun.instructions` |
| H3 | `platforms/desktop/Sources/Relay/RelayRunThread.swift`、`RelayDispatchComposer.swift` | 会话页显示目标步数与上一出口；派任务面板的“高级”里可开目标模式 |
| H4 | `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift:445`（`tick`）、`:58–66`（`ticker`） | 心跳挂在现有 `tick` 里，不新建定时器 |
| H4 | `platforms/desktop/Sources/RelayCore/Workforce/WorkforceDatabase.swift`、`TaskDispatch.swift` | 倡议持久化；倡议输出块解析参照 `TaskDispatch.swift` 的 `<dravion-task>` 写法 |
| H4 | `platforms/desktop/Sources/Relay/RelayAttention.swift`、`RelayInbox.swift`、`WorkforceUI/WorkbenchInboxDelivery.swift` | 审批卡片与收件箱动作；`RelayAttention` 现在按 run 判定，需加一类不依附 run 的倡议卡片，样式复用现有卡片 |
| H4 | `platforms/desktop/Sources/RelayCore/Scheduler.swift:90`（`create`） | 批准后建 run 的唯一入口 |
| H2–H4 | `platforms/desktop/Smoke/RelayUIFixture.swift`、`Sources/Relay/RelayFixtureRenderer.swift` | 夹具补员工白名单、值班配置、目标 run 与待审倡议，用于浅色和深色截图 |
| H5 原草案（已替代） | 原拟新增 `RelayNextStepHint`、`RelayRepetition`、`RelayToolObservation` 与调度开关 | 不再新增；当前实现使用 `Executor/RelayStepBrief.swift`、`Workforce/WorkforceActivity.swift`、现有 Scheduler／WorkforceHost 调用记录及 `apps/tool-gateway/src/tool-outcome.ts`，详见 ADR-060 实施报告 |

## 5. 分期、任务与退出条件

五期严格串行，每期退出条件全部满足、`Scripts/test.py` 实际运行并记录后才开始下一期。每期都必须保持此前各期的测试通过。

### H0 跨模块场景测试（R43）

这一期只写测试，用真实的 `RelayScheduler` 加临时目录 store 和现有假连接器，把四条不变量各写成一个场景。测试名就是断言，失败时一眼能看出哪条不变量被破坏。

任务：

1. 新建 `ScenarioTests.swift`，套件 “Relay scenarios”。
2. 场景“任务暂停时不派发新子任务”：run 进入 `paused` 后推进调度，断言没有新的子任务进入 running，假连接器没有收到新调用。
3. 场景“同一员工不会同时跑两条 run”：两条 run 都只有同一名员工可用，断言任一时刻该员工只有一个调用在进行。
4. 场景“子任务失败后下游子任务不启动”：有依赖关系的子任务链里上游失败，断言下游保持未开始。
5. 场景“重试或续做后下游解锁并继续”：接上一场景，重试上游成功后断言下游开始并完成。
6. 场景暴露真实缺陷时，在 RelayCore 做最小修复，完成记录写清改了什么、为什么。

退出条件：四个场景存在且通过；`Scripts/test.py` 实际运行，完成记录写明总数、失败数、耗时和日志摘录。

### H1 启动对账与 run epoch（R44）

这一期把“重启一律挂起”改成“能救的救一次”。对账在现有启动恢复之后执行，现有的中断标记和“请手动恢复”文案仍是起点，对账只把其中可救的那部分自动续上。

任务：

1. `RelayRun` 增加 `epoch`、`autoRetries`，旧数据缺省 0。
2. 启动对账：对因 `.interrupted` 原因中断、或状态仍为工作中、且没有活动子进程的 run，判断能否自动救。
3. 能救的条件：`autoRetries` 小于上限（缺省 1，最多 2）；没有待回答的问题（`pendingQuestion` 为空、暂停原因不是 `awaitingUser`）；不是 `externalTurnUnconfirmed`（ADR-028 要求用户在原客户端确认停止）；项目没有被其他 run 占用；员工当前在岗且模型在可用时段。满足时 `autoRetries` 加 1、`epoch` 加 1，走现有 `resume` 路径。
4. 不能救的挂起：保持 `interrupted` 或 `paused`，在 `pause.message` 写清具体原因，例如“已自动重试 1 次仍未完成，请检查项目后手动恢复”“项目正被另一个任务使用”“等待你回答问题”。
5. epoch 校验：执行回写（事件、调用结果、状态）带发起时的 epoch，store 写入前比对，不一致就丢弃，并记一条 status 事件说明丢弃了哪个旧执行的回写。
6. 不改界面；暂停文案若在界面上显示，只复用现有展示。

退出条件：旧 JSON 解码、对账后重试、到上限后挂起并写原因、`externalTurnUnconfirmed` 不重试、旧 epoch 回写被丢弃，各有单测且通过；H0 场景仍通过；`Scripts/test.py` 结果照实记录。

### H2 员工级工具白名单（R45）

这一期让“只做审查的员工”成为可能。白名单在调用前生效，能强制就强制，不能强制就明说，绝不显示成已经限制。

任务：

1. `RelayRole.toolAllowlist`，nil 或空表示不限制。
2. Claude 与 WorkBuddy：把 `Providers.swift:349` 现有的工具列表与白名单取交集，结果同时用于 `--tools` 和 `--allowedTools`；`AskUserQuestion`、`Skill` 是否保留随白名单决定。交集为空时拒绝派发并说明原因。
3. Codex：没有逐项限制。白名单不含 `Edit`、`Write`、`Bash` 时降为 `read-only` 沙箱；其余情况在设置页和派发事件里标注“该客户端无法逐项强制，仅能限制为只读”。
4. 其他连接器：先查能力；不支持的，派发前若任务需要白名单外的写能力则拒绝，否则标注“无法强制”。
5. 员工设置页新增“工具权限”分组，复用现有勾选控件，列出常用工具并显示该员工所用客户端能否强制。
6. 夹具补一名带白名单的员工，生成员工设置页浅色和深色截图。

退出条件：字段解码、交集与参数生成、Codex 降级与标注、交集为空时拒绝，各有单测且通过；员工设置页浅色和深色截图已复制进报告 assets；`Scripts/test.py` 结果照实记录。

### H3 RelayGoal 与续跑控制器（R46）

这一期解决“员工干一半停了要人推”。目标模式是派任务时的可选项，默认关闭；开启后每个执行步结束时由控制器判定下一步，判完成也只是进入既有的测试、质检、复审，不会直接标成成功。

任务：

1. 新增 `RelayGoal`、`RelayGoalDecision` 和纯函数判定 `RelayGoalController.decide(goal:reply:verification:userSteered:)`。输入是本步回复、当前步数、测试或 verified 结果、用户是否插话，输出四个出口之一。
2. 硬规则写在纯函数里：第 0 步出现 `<completed>` 不认，按 `continue` 或 `waitUser` 处理；步数达到 `maxSteps` 时不再 `continue`，转为 `waitUser`（说明已到上限）；用户在本步期间追加过指令时不合成续跑，以用户指令为下一步。
3. 出口映射：`complete` 让 run 进入现有测试、质检、复审链路，失败时按现有返工处理且步数继续累计；`waitUser` 走现有提问暂停（`awaitingUser`）；`pause` 用 `.user` 暂停原因并写明理由；`continue` 把下一步指令追加到 `RelayRun.instructions`，走 `RelayScheduler` 已有路径。
4. 需要模型生成续跑指令时，复用现有规划员工的调用通道，遵守模型时段规则和预算；不新建模型通道。规划员工不可用时转为 `pause` 并写原因。
5. 会话页按界面规范最小化显示“目标 · 第 N/M 步 · 上一出口”；派任务面板在“高级”里开启目标模式并设置步数上限。
6. 有界面改动时生成浅色和深色截图。

退出条件：四个出口、第 0 步不认、步数上限、插话抑制、complete 仍须 verified 才能成功，各有单测且通过；未开启目标模式的 run 行为不变有回归测试；有界面改动时截图已复制进 assets；`Scripts/test.py` 结果照实记录。

### H4 员工值班与倡议（R47）

这一期让员工按时间表自己上班。心跳只负责“想”，产出的是倡议；真正开跑必须经过审批分流，且只能通过 `RelayScheduler.create`。

任务：

1. `RelayRole` 增加 `autonomyLevel`、`kpi`、`heartbeat`、`maxInitiativesPerCycle`；RRULE 解析与下次触发时间计算写成纯函数。
2. 新增 `RelayInitiative` 与状态迁移纯函数，持久化在 `WorkforceDatabase`。
3. 心跳：在 `RelayWorkforceHost.tick` 里检查各员工下次触发时间，到点且员工在岗、模型在可用时段、预算未超时，用该员工的调用通道跑一轮“感知、思考、决策”。输入包括 KPI、工作笔记与记忆、近期 run 摘要。不满足条件时跳过本次并记录原因，不排队补跑。
4. 员工以 `<dravion-initiative>{…}</dravion-initiative>` 块输出倡议，解析参照 `TaskDispatch.swift`；只取前 `maxInitiativesPerCycle` 条，同一 `occurrence` 不重复产出。心跳本身不建 run。
5. 审批：需要审批的倡议进入 `pendingApproval`，出现在“需要你确认”卡片和收件箱动作里，可批准或驳回；`tick` 检查截止时间，超时转 `timeoutRejected`。
6. 批准（或无需审批）后调用 `RelayScheduler.create`，该员工任总调度，把 runID 写回倡议并转 `executing`；run 终态为成功时倡议转 `completed`，否则转 `failed`。
7. 员工设置页新增“值班”分组：自主档位、KPI、心跳规则（显示下次触发时间或解析错误）、每轮上限。
8. 夹具补一名值班员工和一条待审倡议，生成员工设置页与倡议审批卡片的浅色和深色截图。

退出条件：字段解码、RRULE 解析与下次触发、状态机非法迁移被拒、超时转 `timeoutRejected`、审批分流、批准后建 run 并回写 runID，各有单测且通过；“心跳只产出倡议且遵守每轮上限”有场景测试；截图已复制进 assets；`Scripts/test.py` 结果照实记录。

### H5 三条轻量机制原草案（已被 ADR-060 替代）

以下任务和退出条件仅保留 2026-11-10 原草案，不能据此新增开关或回退当前实现。原拟把 OpenManus 调研 §6 的三项机制接到现有调度器上，提示默认关闭；用户确认后的实现与本次验证以上面的 ADR-060 完成记录为准。

任务：

1. 下一步提示：新增纯函数，输入 run、步骤序号与开关，输出一段不超过 400 字的提示；只在开关打开、且该 run 已有目标模式或处在第 2 步之后时产出。它作为本次调用 prompt 的固定段落，**不写进 system prompt、不进上下文预算的必需档**，被省略时要在 `RelayContextPacket` 里留下省略项。
2. 重复检测：同一次 run 内，同一角色连续两条产出按「去首尾空白 + 空白折叠」后逐字相等，就判定为重复；第一次重复注入一次「观察到重复，换一个策略重做这一步」的提示并记一条 `status` 事件，计数写进 run。第二次仍然重复不注入，交给既有 `maxSteps` 与 verified 收口——不新增出口、不改 goal 语义。
3. 统一观察：新增 `RelayToolObservation`（`text`、`code`、`retryable`、字节上限），工具失败一律转成「错误码 + 一句人话 + 是否可重试」的观察文本进入下一次调用；不可重试的错误在事件里保留原错误码，不被当成可重试重发。
4. 设置页：调度设置加一个默认关闭的开关与说明，写明它费 token 且只影响调用提示，不影响完成判定。

退出条件：三条各有单测（提示在开关关闭时不出现、达到序号条件才出现、超长被截断；重复判定在空白差异下仍算重复、不重复时不注入；观察文本含错误码且不可重试者不被重试）；开关关闭时既有回归全过；`Scripts/test.py` 实际运行并记录。

**明确不做**：不引入 OpenManus 的 Flow、沙箱与内存状态；不为提示新增模型调用；不把重复检测做成熔断替代品。

## 6. 验收矩阵

每条验收对应一个需求、一个阶段和一项可查的证据。测试名为建议名，实施时可以调整，但完成记录里必须写出实际测试名。

HAC01–HAC22 在 2026-11-02 的全量运行中通过；截图是离屏渲染，真实点击和真实模型心跳仍未验收。HAC23–HAC25 是已被 ADR-060 替代的 H5 原草案断言，不作为本次通过项；当前验证见本页同日完成记录。

| 编号 | 需求 | 阶段 | 验收内容 | 证据 |
| --- | --- | --- | --- | --- |
| HAC01 | R43 | H0 | 任务暂停时不派发新子任务 | `ScenarioTests.aPausedRunDispatchesNoNewSubtasks`，通过 |
| HAC02 | R43 | H0 | 同一员工不会同时跑两条 run | `ScenarioTests.oneEmployeeNeverRunsTwoRunsAtOnce`，通过 |
| HAC03 | R43 | H0 | 子任务失败后下游子任务不启动 | `ScenarioTests.aFailedSubtaskStopsDownstreamSubtasks`，通过 |
| HAC04 | R43 | H0 | 重试或续做后下游解锁并继续 | `ScenarioTests.retryingAnUpstreamStepUnlocksTheDownstreamChain`，通过 |
| HAC05 | R44 | H1 | 旧 run JSON 无 `epoch`、`autoRetries` 时解码为 0 | `ReconcileTests.oldRunJSONDecodesWithoutEpochOrRetryCount`，通过 |
| HAC06 | R44 | H1 | 可救的中断 run 启动后自动重试一次，计数持久化，再次重启不重复重试 | `interruptedRunIsRetriedOnceAndCompletes`、`autoRetryCountPersistsAndTheNextLaunchParksAtTheLimit`，通过 |
| HAC07 | R44 | H1 | 到上限或不满足条件的 run 挂起，`pause.message` 写明具体原因 | 两个 HAC06 测试与 `aProjectConflictParksTheLaterRun`，通过 |
| HAC08 | R44 | H1 | `externalTurnUnconfirmed` 与待回答问题的 run 不自动重试 | `anUnconfirmedExternalTurnIsNotRetried`、`aRunWaitingForAnAnswerIsNotRetried`，通过 |
| HAC09 | R44 | H1 | 旧 epoch 的回写被丢弃并留一条 status 事件 | `staleEpochStateWriteIsDroppedAndLogged`、`staleEpochEventIsDroppedAndLogged`、`resumingDuringADrainingCallDropsThatCallsWriteback`，通过 |
| HAC10 | R45 | H2 | 旧员工 JSON 无 `toolAllowlist` 时解码为不限制 | `ToolAllowlistTests.oldRoleJSONDecodesWithoutToolAllowlist`、`emptyAllowlistKeepsTheOldToolSet`，通过 |
| HAC11 | R45 | H2 | Claude 与 WorkBuddy 参数是现有工具列表与白名单的交集，交集为空拒绝派发 | `claudeGetsTheExactIntersectionAsArguments`、`claudeReadOnlyToolsForcePlanMode`、`unusableExactAllowlistsAreRejected`、`workBuddyCLIUsesTheExactList`，通过 |
| HAC12 | R45 | H2 | Codex 等不能逐项强制的客户端降级为只读或明确标注，不显示成已限制 | `UIOnlyClientsRefuseAList`、`codexDegradesReadOnlyListsToItsSandbox`、`codexMarksListsWithWriteToolsAsNotExact`、`coarseClientsUseTheSameReadOnlyRule`、`nonExecutorStagesStayReadOnly`，通过 |
| HAC13 | R45 | H2 | 员工设置页可配置白名单 | `h2-light-employee-tools.png`、`h2-dark-employee-tools.png`；界面已做，真实点击未验收 |
| HAC14 | R46 | H3 | 四个出口各自按 §5 H3 的映射生效 | `GoalTests.fourExitsAreReachable`、`aLaterSelfReportRequestsTheVerifiedChain`、`failedVerificationContinuesThenPausesWhenItRepeats`，通过 |
| HAC15 | R46 | H3 | 第 0 步 `<completed>` 不认 | `GoalTests.stepZeroCompletionIsNotAccepted`，通过 |
| HAC16 | R46 | H3 | 达到 `maxSteps` 后不再续跑，转等用户 | `maxStepsStopsContinuation`、`maxStepsPausesTheRunForTheUser`，通过 |
| HAC17 | R46 | H3 | 用户插话后不合成续跑 | `GoalTests.userSteeringSuppressesASyntheticInstruction`，通过 |
| HAC18 | R46 | H3 | 判 complete 后仍须通过测试、质检、复审才成功；未开启目标模式的 run 行为不变 | `completeGoesThroughTestsBeforeTheGoalCompletes`、`completeCannotBypassVerifiedAcceptance`；目标模式默认关闭，旧任务路径回归通过；`h3-*-goal-thread.png`、`h3-*-goal-composer.png` |
| HAC19 | R47 | H4 | 值班字段兼容旧数据；RRULE 解析、错误提示与下次触发时间正确 | `DutyTests.oldRoleJSONDecodesWithoutDutyFields`、`rruleParsesAndComputesTheNextTrigger`，通过 |
| HAC20 | R47 | H4 | 倡议状态机拒绝非法迁移，超时转 `timeoutRejected` | `initiativeStateMachineRejectsIllegalMoves`、`overdueApprovalBecomesTimeoutRejected`，通过 |
| HAC21 | R47 | H4 | 心跳挂在 `RelayWorkforceHost.tick`，只产出倡议、遵守每轮上限、同一心跳不重复 | `heartbeatOnlyProducesInitiativesWithinTheLimit`，通过 |
| HAC22 | R47 | H4 | 审批分流正确；批准后经 `RelayScheduler.create` 建 run 并回写 runID；审批卡片与设置页可用 | `approvalRoutingFollowsTheAutonomyLevel`、`fullAutoStartsTheRunWithoutApproval`、`approvalCreatesARunAndWritesItsIDBack`，通过；`h4-light-duty-settings.png`、`h4-dark-duty-settings.png`、`h4-light-initiative.png`、`h4-dark-initiative.png`；真实点击未验收 |
| HAC23 | R46 | H5 原草案 | 下一步提示只在开关打开且达到序号条件时出现，作为独立段落、不进 system prompt；超长截断；被预算省略时留省略项 | 已替代，当前为每次宿主调用的五字段摘要；见 ADR-060 |
| HAC24 | R43、R46 | H5 原草案 | 同一 run 同一角色连续两条产出（忽略空白差异）完全相同即判定重复，只注入一次「换策略」提示并记事件；第二次重复交给既有出口，不新增完成路径 | 已替代，当前为连续三次完整结果且无新证据；见 ADR-060 |
| HAC25 | R45 增补 | H5 原草案 | 工具失败统一为「错误码 + 人话 + 是否可重试」的观察进入下次调用；不可重试错误保留原错误码且不被重发 | 已替代，当前失败分类均禁止自动重试；见 ADR-060 |

## 7. 验证命令

每期结束都在本机运行下面这条命令，它会先构建再在 60 秒内跑完全部原生测试，日志写到 `platforms/desktop/.build/native-tests.log`。

```bash
cd platforms/desktop && DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

截图用现有夹具离屏渲染：`RelaySmoke ui-fixture` 生成夹具数据，再用 `--ui-test --render-fixture` 渲染浅色和深色页面，也可以直接调用自动化脚本 `screenshot-check`。离屏渲染只证明布局，颜色和真实点击需另行在真实窗口核对。

## 8. 执行约束

这些约束对 DeepSeek 和后续任何执行者都适用，违反任一条即视为该期未完成。

- 只改 `platforms/desktop`，外加本文件的完成记录、报告和报告 assets；不改 `apps/`、`packages/`、`platforms/admin`、`platforms/model-gateway`。
- 遵守 `platforms/desktop/AGENTS.md`，尤其是“界面规范”和“模型时段规则”；新控件复用现有组件，不引入新配色或新样式体系。
- 界面改动必须补浅色和深色截图，复制进报告 assets，不引用 `.build/`、`.dravion/` 里的文件当证据。
- 没运行的测试不写成通过，失败就写失败并附日志摘录；`swift build` 在沙箱里可能假装成功但不落盘，需核对产物时间（见 D 文档 2026-11-01 提醒）。
- 不拷贝 EvoFlow 任何代码（ADR-040）。
- 保留工作区已有的未提交修改；不提交、不切分支、不推送、不删除他人文件。

## 9. 报告约定

H 阶段只出一份报告，每期结束时追加对应内容，H 收尾时定稿。报告写法按 `docs/reporting.md` 和 `docs/reports/_template.md`。

- 报告：`docs/reports/2026-11-02-h-autonomous-employees.md`
- 证据：`docs/reports/assets/2026-11-02-h-autonomous-employees/`（截图、测试日志摘要）
- 收尾时把报告加入 `docs/milestones/README.md` 的完成报告索引，并更新 H 行状态。

## 10. 完成记录

每期完成后在对应小节写：实际改动的文件、实际测试名、`Scripts/test.py` 的总数、失败数和耗时、日志摘录、截图路径、未验证项。没有完成的小节保持“未开始”。

### H0 跨模块场景测试

已完成（2026-11-02）。

**改动。** 新建 `platforms/desktop/Tests/RelayCoreTests/ScenarioTests.swift`，套件名 `Relay scenarios`。为了让场景复用现有夹具而不是另造一套，把 `RelayCoreTests.swift` 里的 `TestWorkspace`、`TestExecutor` 从 `private` 改为模块内可见；`Rig` 保持 `private`，因为 `WorkforceTests.swift` 已有同名类型，改可见会重名。新文件里的 `ScenarioRig` 只负责临时 store、项目登记和等待，假执行器与假工作区都用现有实现。`RelayCore` 生产代码没有改动，四个场景在现有调度器上直接通过，没有暴露需要修复的缺陷。

**四个场景与结果。**

| 验收 | 实际测试名 | 断言 | 结果 |
| --- | --- | --- | --- |
| HAC01 | `aPausedRunDispatchesNoNewSubtasks` | 第一步执行中暂停，第二步保持 `pending`，假执行器没有收到第二步调用 | 通过，0.375 秒 |
| HAC02 | `oneEmployeeNeverRunsTwoRunsAtOnce` | 两个不同项目的 run 都要同一名员工，并发峰值 1，两个 run 都完成 | 通过，0.650 秒 |
| HAC03 | `aFailedSubtaskStopsDownstreamSubtasks` | 上游失败后 run 为 `failed`，中游、下游都保持 `pending`，都没有被派发 | 通过，0.373 秒 |
| HAC04 | `retryingAnUpstreamStepUnlocksTheDownstreamChain` | 从失败处继续后上游重试成功，中游、下游依次执行，三个子任务都完成，规划只调用一次 | 通过，0.474 秒 |

**验证。** 第一次按文档命令运行 `cd platforms/desktop && DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py`，在 `swift build --build-tests` 阶段失败：`sandbox-exec: sandbox_apply: Operation not permitted`。这是本会话运行时自身已套文件沙箱、SwiftPM 再套一层 `sandbox-exec` 被拒，不是代码或测试失败。随后用同样的脚本、同样的测试代码运行，只在 `PATH` 前放一个临时 `swift` 包装，给 `build`／`test` 追加 `--disable-sandbox` 绕开嵌套沙箱；脚本本身没有改。结果为 `Test run with 169 tests in 12 suites passed after 22.423 seconds`，`Build complete!`，退出码 0；`Relay scenarios` 套件 1.874 秒通过。完整日志摘要在 `docs/reports/assets/2026-11-02-h-autonomous-employees/h0-test-summary.log`，原始日志在 `platforms/desktop/.build/native-tests.log`。

**界面。** 本轮没有界面改动，不需要浅色／深色截图。

**未验证。** 没有在真实任务里制造暂停、失败和续做来观察运行中的调用；四个场景用的是假执行器，证明调度器的决策，不证明真实客户端进程在暂停边界上的行为。

### H1 启动对账与 run epoch

已完成（2026-11-02）。

**改动。** `RelayRun` 增加可选的 `epoch`、`autoRetries`（缺省按 0），`RelayEvent` 增加可选的 `epoch`，旧状态文件和旧事件照常解码。`RelayStore.updateRun` 和 `appendEvent` 接受期望 epoch，不一致就写一条 status 记录并抛出 `RelayStaleWrite`，不覆盖当前尝试。`RelayScheduler` 在 `start()` 的第一次 tick 之前执行一次 `reconcileAtLaunch()`；worker 用 task-local 携带发起 epoch，控制操作（暂停、恢复、换人）不会被当成过期回写。

**对账规则。** 只处理 `interrupted`（暂停原因为 `interrupted`）或仍在工作中的 run，且没有活动 worker。等待用户回答、外部调用未确认、项目已被别的未结束 run 占用、下一角色不在岗或模型不在可用时段，都会挂起并在 `pause.message` 写清原因。可救的 run 自动重试一次（`autoRetryLimit = 1`），`autoRetries` 和 `epoch` 同时加一并持久化；下次启动看到计数已到上限就只挂起，不再重试。项目冲突按创建时间先到先得，同一项目只救一个。`resume`、自动恢复、`continueFailed` 和启动对账都会推进 epoch。

**九个测试与结果。**

| 验收 | 实际测试名 | 断言 | 结果 |
| --- | --- | --- | --- |
| HAC05 | `oldRunJSONDecodesWithoutEpochOrRetryCount` | 去掉两个键的旧 run JSON 解码为 0 | 通过，0.077 秒 |
| HAC06 | `interruptedRunIsRetriedOnceAndCompletes` | 中断 run 对账后变成 queued、计数 1、epoch 1，并实际执行完成 | 通过，0.322 秒 |
| HAC06 | `autoRetryCountPersistsAndTheNextLaunchParksAtTheLimit` | 重新打开状态文件后计数仍是 1，第二次启动只挂起并写原因 | 通过，0.008 秒 |
| HAC08 | `anUnconfirmedExternalTurnIsNotRetried` | 外部调用未确认结束时挂起、推进原因，不自动重试 | 通过，0.016 秒 |
| HAC08 | `aRunWaitingForAnAnswerIsNotRetried` | 有待回答问题时不自动重试，原因写明等待回答 | 通过，0.003 秒 |
| HAC07 | `aProjectConflictParksTheLaterRun` | 同一项目的两个中断 run 只救较早的一个，较晚的挂起并写项目占用 | 通过，0.009 秒 |
| HAC09 | `resumingDuringADrainingCallDropsThatCallsWriteback` | 暂停并恢复时旧调用仍返回，它的回写被丢弃且日志有说明，新调用完成 | 通过，0.065 秒 |
| HAC09 | `staleEpochStateWriteIsDroppedAndLogged` | 旧 epoch 的状态回写被丢弃，状态不变，留一条 status | 通过，0.132 秒 |
| HAC09 | `staleEpochEventIsDroppedAndLogged` | 旧 epoch 的事件不落库，只留一条丢弃说明 | 通过，0.004 秒 |

**验证。** 与 H0 相同，本会话的嵌套文件沙箱拒绝 SwiftPM 的 `sandbox-exec`，第一次直接运行脚本在构建阶段报 `sandbox_apply: Operation not permitted`；随后用同一脚本、同一测试代码，仅在临时 `PATH` 中给 `swift build`／`test` 追加 `--disable-sandbox`，脚本未改。结果为 `Test run with 178 tests in 13 suites passed after 23.015 seconds`，退出码 0；H0 的 `Relay scenarios` 套件 2.365 秒通过，H1 的 `Relay startup reconciliation` 套件 0.523 秒通过。日志摘要：`docs/reports/assets/2026-11-02-h-autonomous-employees/h1-test-summary.log`。

**界面。** 无界面改动；挂起原因沿用现有暂停文案展示，没有新增页面或截图。

**未验证。** 没有真的结束进程再启动应用，也没有用真实 Claude Code／Codex 进程验证崩溃时的半条调用；测试用重新打开同一个状态目录模拟重启，证明对账逻辑和持久化，不证明客户端进程在退出瞬间的行为。

### H2 员工级工具白名单

已完成（2026-11-02）。

**改动。** `RelayRole` 增加可选的 `toolAllowlist`，nil 或空数组表示不限制，旧员工 JSON 照常解码。新文件 `Sources/RelayCore/ToolAllowlist.swift` 统一定义可勾选工具、每个客户端能强制到什么程度、参数生成和错误文案。`RelayStore.saveRole` 与 `RelayProviders.preflight` 在保存和派发前校验；`execute` 按实际步骤再校验一次。

**各客户端怎么执行。**

| 客户端 | 行为 |
| --- | --- |
| Claude Code、WorkBuddy 命令行 | 把该职责默认工具与白名单取交集，交集同时用于 `--tools` 和 `--allowedTools`；交集为空拒绝派发。没有写工具时强制 `plan` 只读模式。 |
| Codex | 没有逐项参数。白名单不含 `Edit`、`Write`、`Bash` 时把 App 与命令行的沙箱都降为 `read-only`；含写工具时保持可写，并在执行记录写“无法逐项强制，不是唯一可用工具”。 |
| DeepSeek Harness、OpenCode／API | 同样只有只读/可写开关，按同一条规则降级并写明；不假装逐项限制。 |
| WorkBuddy App、豆包 App | 通过界面操作，没有工具开关；设置白名单会被拒绝保存和派发，并说明改用命令行客户端或取消限制。 |

**界面。** `RelayRoleEditor` 的“文件权限”下新增“工具权限”：一个“工具限制”菜单（不限制／只允许选定工具）、按连接能力列出的工具勾选，以及“已选：…”摘要和该客户端能否强制的说明。勾选最后一个工具时不允许取消，要取消限制用菜单切回“不限制”。样式沿用现有 `Form`、`Picker` 和 `caption`，没有新增配色。

**十一个测试与结果。**

| 验收 | 实际测试名 | 断言 | 结果 |
| --- | --- | --- | --- |
| HAC10 | `oldRoleJSONDecodesWithoutToolAllowlist` | 去掉 `toolAllowlist` 的旧员工 JSON 解码为不限制 | 通过，0.008 秒 |
| HAC10 | `emptyAllowlistKeepsTheOldToolSet` | nil／空数组保持原工具集，Claude 参数默认值不变 | 通过，0.001 秒 |
| HAC11 | `claudeGetsTheExactIntersectionAsArguments` | `--tools`／`--allowedTools` 使用交集 `Read,Edit,AskUserQuestion` | 通过，0.001 秒 |
| HAC11 | `claudeReadOnlyToolsForcePlanMode` | 只勾读工具时强制只读，交集为 `Read,Grep` | 通过，0.001 秒 |
| HAC11 | `unusableExactAllowlistsAreRejected` | 客户端没有的工具、与步骤无交集、未知工具都被拒绝 | 通过，0.001 秒 |
| HAC11 | `workBuddyCLIUsesTheExactList` | WorkBuddy 命令行支持 `ViewImage`，交集准确 | 通过，0.001 秒 |
| HAC12 | `UIOnlyClientsRefuseAList` | WorkBuddy App、豆包拒绝白名单，设置页不出选项 | 通过，0.001 秒 |
| HAC12 | `codexDegradesReadOnlyListsToItsSandbox` | 只勾读工具时降为只读并标注无法逐项强制 | 通过，0.001 秒 |
| HAC12 | `codexMarksListsWithWriteToolsAsNotExact` | 含写工具时保持可写并明确标注不是唯一工具 | 通过，0.001 秒 |
| HAC12 | `coarseClientsUseTheSameReadOnlyRule` | DeepSeek Harness、OpenCode 使用同一只读/可写规则 | 通过，0.001 秒 |
| HAC12 | `nonExecutorStagesStayReadOnly` | 规划、质检、复审步骤始终只读 | 通过，0.001 秒 |

**验证。** 本会话仍因嵌套文件沙箱不能直接跑 SwiftPM 的 `sandbox-exec`；用同一脚本、同一测试代码，只在临时 `PATH` 中给 `swift build`／`test` 追加 `--disable-sandbox`。结果 `Test run with 189 tests in 14 suites passed after 22.250 seconds`，退出码 0；H2 套件 0.047 秒通过。日志摘要：`docs/reports/assets/2026-11-02-h-autonomous-employees/h2-test-summary.log`。

**截图。** 用 `RelaySmoke ui-fixture` 生成隔离夹具，再用 `--ui-test --render-fixture` 离屏渲染员工设置页的浅色和深色截图：`docs/reports/assets/2026-11-02-h-autonomous-employees/h2-light-employee-tools.png`、`h2-dark-employee-tools.png`。浅色离屏渲染里开关圆点仍画在左侧（本机渲染器的开关失真），选中内容由“已选：Read、Glob、Grep”一行证明；深色里开关显示为开。截图只证明布局和文案，不证明真实点击。

**未验证。** 没有用真实 Claude Code、WorkBuddy 命令行、Codex 调用验证客户端接受生成的参数；参数由纯函数和单测核对。没有在真实窗口点击“工具限制”菜单或勾选工具。

### H3 RelayGoal 与续跑控制器

已完成（2026-11-02）。

**改动。** 新增 `Sources/RelayCore/Goal/RelayGoal.swift`：`RelayGoal`（目标原文、步数、上限、状态、上一出口、用户插话时间、runID）、`RelayGoalDecision`（complete／waitUser／pause／continue 四出口，带理由、下一步指令或问题）和纯函数 `RelayGoalController.decide`。`RelayRun` 新增可选 `goal`，`RelayRunInput` 新增可选 `goalMode`、`goalMaxSteps`，旧任务没有这些字段时行为完全不变。

**控制器规则。** 第 0 步出现 `<completed>` 不认，返回 continue 并要求补完和实际验证；第 1 步及以后才允许 complete。达到 `maxSteps` 返回 waitUser，不再自动续跑；用户追加指令时返回 continue 但不合成指令，直接使用用户的话；连续两次验证失败返回 pause；`.complete` 只表示“进入测试、质检、复审”，不直接写成功。需要续跑指令时使用纯函数里的固定文本，没有新建模型通道。

**调度接入。** 目标模式只在直接分配给一位员工的任务上开启，默认关闭。执行子任务全部完成后，`RelayScheduler.applyGoal` 读取最后一条执行回复并应用判定：continue 把下一步指令写进 `run.instructions`、把任务放回 pending，走原有执行路径；waitUser 写入待回答问题并以 `awaitingUser` 暂停；pause 以 `.user` 暂停并写理由；complete 进入原有 tests → quality → review。只有整条 verified 链路成功，`finish` 才把 goal 写成 `completed`；失败、取消和暂停分别写 paused／cleared／paused。恢复目标时如果已到上限，只追加一步，避免无限自动续跑。

**界面。** 任务会话标题下新增一行“目标 · 第 N/M 步 · 状态 · 上一出口”，只在有 goal 时出现。新建任务表单在目标输入框下新增“目标模式”开关和步数上限；不在直接分配模式时提交会清掉目标模式，避免多人任务误用。样式沿用现有表单、说明文字和状态行，没有新增配色。

**九个测试与结果。**

| 验收 | 实际测试名 | 断言 | 结果 |
| --- | --- | --- | --- |
| HAC14 | `fourExitsAreReachable` | complete、waitUser、pause、continue 四个出口都能到达 | 通过，0.020 秒 |
| HAC15 | `stepZeroCompletionIsNotAccepted` | 第 0 步 `<completed>` 返回 continue，理由写明不认 | 通过，0.091 秒 |
| HAC16 | `maxStepsStopsContinuation` | 到上限返回 waitUser，问题写明上限 | 通过，0.012 秒 |
| HAC17 | `userSteeringSuppressesASyntheticInstruction` | 用户插话后 continue 不带合成指令 | 通过，0.006 秒 |
| HAC14 | `aLaterSelfReportRequestsTheVerifiedChain` | 后续自报完成只进入 verified 链路 | 通过，0.304 秒 |
| HAC14 | `failedVerificationContinuesThenPausesWhenItRepeats` | 单次失败继续修复，连续失败转 pause | 通过，0.027 秒 |
| HAC18 | `completeGoesThroughTestsBeforeTheGoalCompletes` | 第 0 步继续、第 1 步完成、实际测试通过后 goal 才 completed | 通过，0.096 秒 |
| HAC18 | `completeCannotBypassVerifiedAcceptance` | 自报完成后实际测试失败，run 仍 failed、goal 不 completed | 通过，0.447 秒 |
| HAC16 | `maxStepsPausesTheRunForTheUser` | 达到上限后 run 暂停、写入待回答问题，不再调用执行器 | 通过，0.521 秒 |

**验证。** 本会话仍因嵌套文件沙箱不能直接跑 SwiftPM 的 `sandbox-exec`；用同一脚本、同一测试代码，只在临时 `PATH` 中给 `swift build`／`test` 追加 `--disable-sandbox`。结果 `Test run with 198 tests in 15 suites passed after 24.200 seconds`，退出码 0；H3 套件 1.528 秒通过。日志摘要：`docs/reports/assets/2026-11-02-h-autonomous-employees/h3-test-summary.log`。

**截图。** 用 `RelaySmoke ui-fixture` 生成隔离夹具，再用 `--ui-test --render-fixture` 离屏渲染：`h3-light-goal-thread.png`、`h3-dark-goal-thread.png`（会话里的目标行，夹具把任务收口为已完成，所以显示“第 1/8 步 · 已完成 · 上一出口：完成”）、`h3-light-goal-composer.png`、`h3-dark-goal-composer.png`（新建任务表单里的目标模式开关，默认关闭）。截图只证明布局和文案，不证明真实点击。

**未验证。** 没有用真实模型验证它会不会按第 0 步规则继续；没有在真实窗口切换目标模式或点击暂停后的“继续”。续跑指令是固定文本，不是规划模型生成；如果以后需要更贴合上下文的指令，应复用现有规划通道再补测试。

### H4 员工值班与倡议

已完成（2026-11-02）。

**改动。** `RelayRole` 增加可选的 `autonomyLevel`、`kpi`、`heartbeat`、`maxInitiativesPerCycle`；旧员工 JSON 缺这些键时按“每条都问我、无 KPI、不值班、每轮 1 条”处理。新增 `Sources/RelayCore/Workforce/Initiative.swift`：`RelayHeartbeat`（FREQ=HOURLY／DAILY，INTERVAL、BYHOUR、BYMINUTE，未知键报错）、`RelayInitiative`、`RelayInitiativeDraft` 和状态迁移纯函数。保存员工时校验心跳规则。

**心跳。** `RelayWorkforceHost.tick` 里调用 `dutyHeartbeat`，仍然复用原来的 5 秒 ticker，没有新建定时器。每个员工的最后触发时间存在 `WorkforceDatabase` 的 `heartbeat` 对象里；到点且员工在岗、模型在可用时段、连接可以规划、席位能保留时，用该员工的执行通道跑一轮只读思考。提示词包含 KPI、工作笔记和最近任务，要求只输出 `<dravion-initiative>` 块，不建任务、不改文件。结果按 `maxInitiativesPerCycle` 截断，同一个员工同一心跳时刻不重复；没有可做的事就只返回文字。

**审批与建任务。** 心跳只写 `proposed` 倡议；按 `autonomyLevel` 和风险分流：完全自主直接批准，有风险才问的只对 medium／high 进审批，每条都问的全部进 `pendingApproval`。待批倡议出现在收件箱和 `RelayAttention` 的“需要你确认”卡片里，可批准或驳回；`tick` 把超过 2 小时的待批项转成 `timeoutRejected` 并写原因。批准后调用 `RelayScheduler.create`，把 runID 写回倡议并转 `executing`；`tick` 看到 run 结束再把倡议转 `completed` 或 `failed`。计划或建任务失败时走合法迁移记录失败原因，不留下“已执行”的假状态。

**界面。** 员工设置新增“值班”分组：自主程度、KPI、心跳 RRULE（显示下次触发时间或解析错误）、每轮倡议上限。收件箱待处理列表新增倡议卡片，样式复用橙色“需要你确认”标题和现有 `RelayCard`；卡片里的“批准并建任务”是唯一的建任务入口。

**八个测试与结果。**

| 验收 | 实际测试名 | 断言 | 结果 |
| --- | --- | --- | --- |
| HAC19 | `oldRoleJSONDecodesWithoutDutyFields` | 旧员工 JSON 解码为默认自主档位、空 KPI、不值班、每轮 1 条 | 通过，0.095 秒 |
| HAC19 | `rruleParsesAndComputesTheNextTrigger` | HOURLY／DAILY、INTERVAL、BYHOUR／BYMINUTE 的下次时间正确，未知键和越界值报错 | 通过，0.179 秒 |
| HAC20 | `initiativeStateMachineRejectsIllegalMoves` | 合法迁移通过，跳过审批直接执行等非法迁移被拒 | 通过，0.061 秒 |
| HAC20 | `approvalRoutingFollowsTheAutonomyLevel` | 三档自主与低／中／高风险的分流正确 | 通过，0.006 秒 |
| HAC21 | `heartbeatOnlyProducesInitiativesWithinTheLimit` | 通过 `tick` 触发心跳；两条只留一条，状态待批，不建 run，同一心跳不重复 | 通过，0.030 秒 |
| HAC22 | `fullAutoStartsTheRunWithoutApproval` | 完全自主跳过审批但仍走批准→执行→建 run，写回 runID | 通过，0.093 秒 |
| HAC22 | `approvalCreatesARunAndWritesItsIDBack` | 批准后建 run、写回 runID，run 结束后倡议 completed | 通过，0.257 秒 |
| HAC20 | `overdueApprovalBecomesTimeoutRejected` | 过期待批转 timeoutRejected 并写原因，不建 run | 通过，0.025 秒 |

**验证。** 本会话仍因嵌套文件沙箱不能直接跑 SwiftPM 的 `sandbox-exec`；用同一脚本、同一测试代码，只在临时 `PATH` 中给 `swift build`／`test` 追加 `--disable-sandbox`。结果 `Test run with 206 tests in 16 suites passed after 23.499 seconds`，退出码 0；H4 套件 0.750 秒通过。日志摘要：`docs/reports/assets/2026-11-02-h-autonomous-employees/h4-test-summary.log`。

**截图。** 用 `RelaySmoke ui-fixture` 生成隔离夹具（工程师带值班字段和一条待批倡议），再用 `--ui-test --render-fixture` 离屏渲染：`h4-light-duty-settings.png`、`h4-dark-duty-settings.png`（值班分组，760×2000 的长图）、`h4-light-initiative.png`、`h4-dark-initiative.png`（收件箱里的倡议卡片和弹出的“需要你确认”卡片）。截图只证明布局和文案，不证明真实点击。

**未验证。** 没有用真实模型跑一轮心跳，也没有让真实 ticker 等满一个心跳周期；场景测试直接调用 `tick(now:)`。没有在真实窗口点击批准或驳回。心跳只检查在岗、模型时段和席位，没有独立的员工每日预算上限。

### H 收尾

H5 原草案已由用户确认的 ADR-060 方案替代，三项机制的实施、发行及验证限制见本页 2026-11-10 完成记录。H0–H4 已记录的真实模型心跳和真实点击未验收项保持原状态，不据本次交付宣称整个 H 阶段全部验收完成。
