# 六个 Agent 项目的源码复核：怎样提高 Dravion 的质量

调研日期：2026-11-03。范围：T3 Code、Lancer 上游及用户 fork、Orca、HiFox、Codeg、EvoFlow。本文接续 11 月 1–2 日的研究，按当前源码重新核实结论。

最值得吸收的是执行器能力门控、持久派发与恢复、交付证据完整性。Dravion 已有员工、线程、回执、快照、ACP、设备租约和 H0–H4；下一步应补足这些能力之间的可靠性，不能按“从零建设”重复实现。

EvoFlow 单独参与本轮比较。它对值班、倡议和恢复的价值仍然成立，但其完成判定与 Dravion 不同，必须保留 R46 的四出口与最终 verified 规则。

本轮交付是研究、规范修订与可复核证据，没有修改产品代码，没有把建议登记成已实现功能。简版结论见[交付报告](../reports/2026-11-03-agent-workspaces-quality.md)。

后续编码入口：[Q 源码复用执行手册](../milestones/Q-source-reuse-execution.md)。用户已要求将可复制模块转成开发文档，具体导入、适配、批次与验收按该手册执行。

## 1. 证据范围与版本

五个可读源码的项目共核对六个仓库，Lancer 分别检查上游和用户 fork；另查 HiFox 官网。选读的 68 个文件均固定到提交，文件内容与递归 Git tree 的 blob hash 核对一致。完整路径、SHA-256 和证据类型见[来源清单](../reports/assets/2026-11-03-agent-workspaces-quality/sources.json)。

| 项目 | 固定版本 | 本轮证据 |
| --- | --- | --- |
| T3 Code | [e1e520c9](https://github.com/pingdotgg/t3code/tree/e1e520c93c997e07eebf135b12c89fad7fb35085) | 实现、契约、测试源码；MIT |
| Lancer 上游 | [019b2f16](https://github.com/raylee-ai/lancer/tree/019b2f16f746df4160f2fa9937a4e6c50c13c6f4) | 快照、回执、事件图及测试源码；MIT |
| Lancer 用户 fork | [4dd8fe71](https://github.com/cDragonFly69/test/tree/4dd8fe7134cd663a85f9a815ad90bb2685760da9) | 完整文件树比较及关键实现；MIT |
| Orca | [aaf4a5d9](https://github.com/stablyai/orca/tree/aaf4a5d9539adda2c3c6dddcbf28f7083c444805) | 插件授权、撤销、更新与缓存清理实现及测试；MIT |
| Codeg | [c717cc5f](https://github.com/spacering-net/codeg/tree/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9) | ACP、会话、委派与传输测试源码；Apache-2.0 |
| EvoFlow | [0b012105](https://github.com/EvovexAI/EvoFlow/tree/0b012105fda3ea73443d299d3067391b043932d7) | 目标、值班、恢复及场景源码；PolyForm Noncommercial 1.0.0 |
| HiFox | [官网](https://hifox.com/)及[私有化说明](https://hifox.com/solutions/private-deployment/)，当日访问 | 官网产品描述，无公开源码或运行验证 |

“有实现”指读到了实现，“有测试”指读到了对应测试源码；本轮没有运行这些上游应用或上游测试。HiFox 的部署拓扑属于产品自述，不能与源码证据同级。

Dravion 对照的是当前含既有未提交改动的工作区。HEAD 为 `3b7e6430dcf72fa040e7d74ace1da3bdebb5d264`，分支为 `desktop/scheduler-visuals`；关键源码、测试与依赖文件的内容身份见[本机基线](../reports/assets/2026-11-03-agent-workspaces-quality/dravion-baseline.json)。仅检出该 HEAD 不足以重现这份工作区。

## 2. 先纠正 Dravion 的基线

旧研究适合作为历史记录，但其中数项缺失判断已经不成立。若继续沿用，会重复建模，也会把难点误判成增加几个字段。

| 旧判断 | 当前源码事实 | 真正要补的质量 |
| --- | --- | --- |
| 没有统一执行器协议 | `RelayAgentExecuting` 已统一预检、执行、事件与会话 ID；`RelayProviderKind` 有七类 | 按适配器版本、CLI 版本与传输方式声明能力，统一门控 |
| ACP 尚未接入 | 平台 `runAcpSession` 已做协商、会话创建、流事件、权限回调和取消 | 桌面与平台的能力语义、恢复与协议兼容测试 |
| 所有东西挤在 RelayRun | 已有 `RelayThread.turns`、assignment、attempt、owner revision、receipt、manifest、checkpoint | 统一关联与转移保真度，避免再造线程和轮次权威 |
| 缺 Computer 注册模型 | API、contracts、DravionRunner 已实现设备注册与租约 | 能力新鲜度、拒绝原因、执行地点筛选和真实链路验收 |
| EvoFlow 五项都待做 | H0–H4 已有代码和历史测试记录，本轮也重跑相关测试 | 真实故障注入、倡议派发恢复、值班成本及实际模型验证 |
| 快照与多种 Diff 待引入 | `RelayCheckpointStore` 已用独立 bare repo、临时 index 提供五种 Diff | 覆盖范围声明、异常 Git 布局、恢复及清理保护 |
| 第一份脚本还未安装 | `saveScript` 已保存并自动安装；执行路径会启动 shell | 已装脚本的来源、内容指纹和授权迁移 |

这些事实可从[执行器协议](../../platforms/desktop/Sources/RelayCore/Providers.swift)、[ACP 会话](../../apps/runtime-host/src/acp-session.ts)、[协作模型](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceModels.swift)、[设备契约](../../packages/contracts/src/device.ts)、[快照存储](../../platforms/desktop/Sources/RelayCore/Workforce/CheckpointStore.swift)和[自动化执行](../../platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift)复核。

`RelayWorkforceDatabase` 已有 SQLite WAL、单写者 flock、事务、命令去重与 occurrence 表。因此，可靠性建议应复用现有存储；不能因为看到上游 outbox 就再引进一套生命周期管理器。

## 3. 六个项目分别值得借什么

### 3.1 T3 Code：把能力事实与副作用边界写进可执行契约

T3 的能力系统已经进入实际代码。`ProviderAdapter.getCapabilities` 与 `orchestrationV2.ts` 区分原生身份强度、轮次结束信号、插话、审批、上下文转移和运行策略；它不只是 README 里的规划。[适配器接口](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/packages/provider-core/src/server/ProviderAdapter.ts)与[能力类型](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/packages/contracts/src/orchestrationV2.ts)是直接依据。

对 Dravion 最有用的是把“执行器能做到什么”与“用户允许什么”分开。只读无法强制时，提示词约束不能冒充硬隔离；用量没有上报时，应保留未知，不能写成零。厂商分支中真正属于协议解析的部分仍应留在适配器。

第二个价值是持久事务。[EventSink](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/apps/server/src/orchestration-v2/EventSink.ts)把命令回执、事件、投影与待执行副作用放在同一事务，提交后再唤醒执行器。[持久化测试](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/apps/server/src/orchestration-v2/FoundationPersistence.test.ts)包含事务失败后共同回滚的断言。

这不意味着所有副作用都能重放。其 [EffectOutbox](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/apps/server/src/orchestration-v2/EffectOutbox.ts)明确区分进程丢失后可重放与绑定原进程的操作；启动、插话、重启和审批回应不能一律重新发送。Dravion 应借这种分类及幂等边界，平台任务仍由 Temporal 管生命周期。

第三个价值是有预算的移交。[上下文预算测试](https://github.com/pingdotgg/t3code/blob/e1e520c93c997e07eebf135b12c89fad7fb35085/apps/server/src/orchestration-v2/ContextHandoffBudget.test.ts)检查重复上下文、UTF-8 与 JSON 开销、附件和当前窗口预算，并保护原始约束与近期工作。这是移交质量的具体判据，不能再称为“几乎免费”。

不建议迁入整个 TypeScript／Effect 控制面，也不应为了模仿上游拆掉现有 Swift 线程模型。复用目标是能力语义、事务不变量与测试设计。

### 3.2 Lancer：提高已有快照和分支回执的可信度

本机对应用户 fork 的路径是 `test/`，不是仓库外的同名旧目录。对上游与 fork 完整递归文件树的 blob 比较得到 10 项文件内容差异，本轮关注的 checkpoint、branch-return、branch-return-batch、relay-tree 及相关测试 blob 一致，见[差异证据](../reports/assets/2026-11-03-agent-workspaces-quality/lancer-fork-comparison.json)。没有发现需要单独移植的 fork 专属快照机制。

Lancer 对快照的价值主要在异常场景。[checkpoint 测试](https://github.com/raylee-ai/lancer/blob/019b2f16f746df4160f2fa9937a4e6c50c13c6f4/apps/desktop/tests/unit/checkpoint-store.spec.ts)覆盖 symlink、特殊文件名、嵌套仓库、冲突、sparse checkout、submodule、并发采集、大小和超时边界。Dravion 已有五种 Diff，下一步应移植这些测试不变量，并明确哪些文件未被采集。

“没有 Diff”至少有三种原因：确实没变化、缺少比较基线、捕获不完整。三者必须分开显示；不能拿当前工作区 Diff 冒充缺失的上一轮证据。现有实现已经对缺失 lastTurn 明确失败，应保留这点。

[分支批量回执](https://github.com/raylee-ai/lancer/blob/019b2f16f746df4160f2fa9937a4e6c50c13c6f4/apps/desktop/electron/orchestration/branch-return-batch.ts)等待直接子任务结束，并要求孙分支回执先由直接父级消费，再向祖先返回。完整报告落盘、摘要有界、链接可追溯，普通进度事件不额外唤醒模型。值得吸收的是这组交付和唤醒规则。

轨迹图与光线 UI 已按 R38 进入 Dravion，不应再次列为从零引入。视频学习属于既有 K3，优先级不应超过恢复与交付可靠性。

### 3.3 Orca：让授权绑定到用户实际看过的内容

Orca 的强项不止 manifest schema。[执行档位校验](https://github.com/stablyai/orca/blob/aaf4a5d9539adda2c3c6dddcbf28f7083c444805/src/shared/plugins/contributions/plugin-execution-profile.ts)区分 data、declarative、sandboxed-ui、trusted-worker，并拒绝超出声明档位的贡献。这能让扩展在加载前暴露权限要求，但档位字段本身不等于操作系统沙箱。

更值得借的是三项联动：授权指纹绑定能力、执行档位及可执行／指令性内容；更新比较识别新增能力、扩大 scope 和命令变化；宿主在即将产生副作用时重新检查扩展是否停用、撤销或删除。依据分别是[授权指纹](https://github.com/stablyai/orca/blob/aaf4a5d9539adda2c3c6dddcbf28f7083c444805/src/shared/plugins/approval/plugin-consent-fingerprint.ts)、[更新扩权检测](https://github.com/stablyai/orca/blob/aaf4a5d9539adda2c3c6dddcbf28f7083c444805/src/shared/plugins/approval/plugin-update-access-growth.ts)与[宿主调用范围](https://github.com/stablyai/orca/blob/aaf4a5d9539adda2c3c6dddcbf28f7083c444805/src/main/plugins/workers/plugin-host-call-scope.ts)。

这正好对应 Dravion 已安装自动化脚本的风险边界：保存时验证过，不等于下次执行的内容仍是同一份。建议记录内容身份与既有授权，在更新时比较变化；继续尊重用户已授权的员工自动保存、安装与执行，不给每次脚本调用额外加审批。

旧研究对工作树清理有误读。[存储维护说明](https://github.com/stablyai/orca/blob/aaf4a5d9539adda2c3c6dddcbf28f7083c444805/docs/readme/worktree-storage-maintenance.md)清的是测试 checkout 和构建／依赖缓存，保留源码、分支与 worktree 注册。它不能证明“闲置七天自动删除工作树”。Dravion 的工作树生命周期仍归 E5，但必须另按任务、租约和交付保留规则设计。

内容哈希只能证明内容身份，不能证明发布者身份；从仓库 owner 推导来源也不等于签名认证。这些含义应分别记录。

### 3.4 Codeg：用协议测试处理真实的执行器差异

Codeg 说明 ACP 有助于统一接入，但不会自动消除厂商差异。[连接实现](https://github.com/spacering-net/codeg/blob/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9/src-tauri/src/acp/connection.rs)分别协商 load、resume 与 fork；这些能力不能压成一个“支持会话”的布尔值。Dravion 平台已接 ACP，后续应补统一语义和兼容证据。

一个具体且可迁移的测试是：[agent_session](https://github.com/spacering-net/codeg/blob/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9/src-tauri/src/acp/agent_session.rs)处理 session/load 响应返回前已经到达的事件，先暂存，再交给正确会话。否则界面容易丢消息或把旧会话事件串到新会话。

[fork 实现](https://github.com/spacering-net/codeg/blob/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9/src-tauri/src/acp/fork.rs)需要处理原生消息 ID、内容指纹、重复消息序号与 MCP 配置一致性；[委派深度](https://github.com/spacering-net/codeg/blob/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9/src-tauri/src/acp/delegation/depth.rs)限制父链查询，避免环导致无限查库。[UDS 测试源码](https://github.com/spacering-net/codeg/blob/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9/src-tauri/tests/delegation_e2e_uds.rs)还涵盖真实传输上的取消与用户问答竞态。

应把跨执行器操作分成原生续接、原生分叉、带预算的摘要转移。原生 session ID 不能跨厂商直接通用；摘要也不等于完整会话保真。目标执行器实际收到的约束、附件、工作区、来源轮次和省略项，都需要可审查记录。

不建议复制整套 Rust 接入层或无限画布。其 `prompt_hydration.rs` 处理图像上传重载，不能把它当作会话上下文移交的实现依据。

### 3.5 HiFox：借部署验收方法，复用已有设备模型

HiFox 官网把 Task、长期 Agent 配置、Computer 与本地服务组合起来。私有化说明描述 Go REST／WebSocket、Vite、PostgreSQL 17／pgvector 与 S3 兼容附件服务，并用 install token 注册执行电脑。这些是官网可读事实，证据及限制见[官网记录](../reports/assets/2026-11-03-agent-workspaces-quality/hifox-evidence.json)。

对 Dravion 最有用的参照是从真实任务验证部署：任务能分配到目标电脑，能执行、回传日志与产物，断线恢复后能解释状态。仅有存活端点或一张设备在线卡片不足以证明链路能用。

Dravion 已有设备注册、客户端版本上报与租约，不需要新增第二套 Computer 表。应扩展已有 `DeviceCapabilities`，记录实际可用能力、探测时间、失效条件与拒绝原因，再由现有调度链路筛选。

本轮没有 HiFox 源码、部署实测或私有化商业条款证据，因此不比较其内部恢复算法，也不作“Dravion 全面领先”之类结论。

### 3.6 EvoFlow：从自动值班推进到可靠的自主执行

EvoFlow 仍是自主员工方向最直接的参考。[岗位与倡议模型](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/proactive/models.py)、[决策门](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/proactive/decision_gate.py)和[值班引擎](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/proactive/engine.py)把岗位目标、自主程度、风险、预算和倡议审批放在一起，另用 overlap 处理重复或重叠倡议。

Dravion H4 已有自主档位、KPI、RRULE、每轮倡议上限和审批状态机，不能继续描述成“员工只能被动派活”。下一步应核实心跳与正常任务是否共享员工占用和预算，以及倡议在进程退出后能否继续正确派发。EvoFlow 的 full_auto 对 critical 风险仍要求审批，这与 Dravion 的风险模型不完全同构，不应直接照搬枚举。

恢复机制比单个重试按钮更值得借。[workflow_reconciler](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/collab/workflow_reconciler.py)综合持久记录、live worker、lease 和共享 boot epoch 判断失联任务。源码明确指出，只有跨 runner 共享的启动代次才可跨进程比较；各进程自行生成的 epoch 会误判仍在执行的工作。

周期对账中，有效 lease 优先于陈旧的 updated_at；明确发现进程已退出则不能继续信任旧进程留下的 lease。重新入队还要清除上一 attempt 的终态与报告残留，避免界面显示旧失败，或者误以为新尝试已交付。[恢复测试源码](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/tests/test_workflow_reconciler.py)使这些边界可具体追踪。

Goal 语义需要特别区分。[goal_controller](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/agents/goal/goal_controller.py)默认使用 single_lead_run，判定还包含 suppressed；达到时间或步数上限的分支会写入 completed。因此不能把 EvoFlow 当前实现等同于 Dravion 的四出口，更不能把“运行额度耗尽”映射为 verified 成功。

Dravion 应保留 R46：第 0 步自报完成不算完成，用户插话抑制自动续跑，步数上限触发可解释的停止，最终成功仍经过验证。借鉴的是显式状态和恢复思路，而不是复制上游终态赋值。

EvoFlow 的[跨模块场景](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/eval/scenarios/cross_module_saga.py)与[员工工具绑定负向场景](https://github.com/EvovexAI/EvoFlow/blob/0b012105fda3ea73443d299d3067391b043932d7/backend/packages/harness/evoflow/eval/scenarios/employee_task_tool_binding_negative.py)也值得继续转为 Dravion 自己的测试。验收应看持久状态、派发次数、权限与回执，不只看模型回复了“完成”。

许可与架构边界沿用 ADR-040：EvoFlow 仅作设计参考，不向仓库导入其源码，不引入 LangGraph，不把 SRC01–SRC09 的既有授权扩展成新的授权声明。

## 4. 按质量收益安排后续工作

以下优先级描述先处理哪些风险，不取消 E0–E8 已确认的功能，也不代表本轮已经实施。成本按影响面分为“中”和“高”，没有经过试做的内容不承诺天数或节省比例。

| 顺序 | 改进 | 需求与阶段 | 相对成本及前置条件 |
| --- | --- | --- | --- |
| P0-A | 版本化能力事实与权限门控 | R26、R45；Q1–Q4、E1、E7、H2 | 中；先确认七类执行器的传输与证据 |
| P0-B | 倡议派发的持久意图、幂等与对账 | R21、R44、R47；E2、E4、H1、H4 | 高；跨 SQLite 与任务存储，先明确唯一派发键 |
| P1-C | 快照覆盖状态与逐级交付回执 | R21、R23、R24；E2、E3 | 中；沿用现有 checkpoint 与 receipt |
| P1-D | 脚本内容身份、更新比较与撤销 | R41、R42、R45；Q5、F1、F2、H2 | 中；先盘点已装脚本与既有授权 |
| P1-E | 会话转移保真度及 ACP 契约测试 | R20、R21、R26；Q6、E1、E2、E7 | 高；依赖 P0-A 与现有线程关联 |
| P1-F | 工作树生命周期与安全清理 | R25、R29；E5 | 高；依赖 E3 的交付引用与工作区租约 |
| 贯穿各批 | 故障注入与真实链路评测 | R43–R47、R18、R26；H、E7、E8 | 分层投入；确定性测试先于真实模型评测 |

### 4.1 P0-A：能力不足应明确拒绝，不能伪装成支持

改进放在现有 `RelayAgentExecuting`、`RelayToolAllowlist`、`RelayScheduler` 与设备契约中。能力来自适配器与协商证据；用户配置和授权继续由原权限层负责。更新后的 [Q 规范](../milestones/Q-executor-capability-and-module-trust.md)给出字段和拒绝策略。

验收至少覆盖以下边界，不能只给几个厂商填一张静态布尔表。

- 相同厂商的不同版本或传输能力可不同；未知、不支持与已证实支持能区分。
- 必须强制只读或精确限工具的任务，在能力不满足时不启动执行器；提示词不能作为硬保证。
- 用量未上报保持 unknown，并影响需要精确预算的调度；不能当作零成本。
- 暂存的审批在重启后按真实可恢复性处理；门控拒绝保留原因，运行错误保留原始 cause。

### 4.2 P0-B：先解决“已批准但没有派发”的崩溃窗口

当前 [WorkforceHost](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)的 `approveInitiative` 先把 approved 写入 SQLite，再启动内存 Task。`createRunForInitiative` 又先调用 `scheduler.create`，之后才把 runID 写回 initiative。两段之间均存在进程退出窗口。

同一文件的 `recover` 只对账正在运行的 assignment 和未完成 checkpoint；tick 会处理倡议过期及 executing 结果，没有恢复 approved 的派发意图。这是根据现有写入顺序得出的静态缺口，本轮未用真实 kill/restart 复现。

建议在现有 Workforce SQLite 内持久化 dispatch intent，以 initiative ID、批准版本和动作构成稳定幂等键。调度器按该键创建或查回同一 run，之后再写关联与完成意图。两份存储不能靠一个内存 Task 获得原子性，需要可恢复的状态推进。

验收需在“批准已提交”“run 已创建但未回写”“关联已提交”三个断点退出并重启，分别证明不会丢任务、不会重复建 run、不会重复产生外部副作用。已失去上下文的审批或不可确认写操作应保持待对账，不能盲重放。

本机 attempt epoch 与跨进程 boot epoch 不是同一概念。继续复用现有代次防迟到回写；只有未来确实出现共享 worker 所有权时，才引入具有清晰作用域的租约或共享启动代次。平台仍使用 Temporal 的持久执行机制。

### 4.3 P1-C：让“交付证据完整”成为可验证状态

改进集中在 `CheckpointStore.swift`、`WorkforceHost.swift` 的交付组装与 `WorkforceTests.swift`。当前 manifest 主要封装报告文件，不能据此宣称完整覆盖全部文件交付。

下一批应区分采集完成、部分覆盖、失败与没有变化；记录缺失基线、跳过文件及原因。文件清单与对应快照需要相互引用，不能仅靠报告文字说“已修改”。先增加 Lancer 所覆盖的特殊 Git 布局和重叠采集测试，再扩大自动恢复范围。

逐级回执验收包括：父级只消费直接子级已经完整交付的批次；孙分支的完成不会提前关闭祖先；重启或重复事件不重复消费；完整报告保留，摘要有上限，普通进度不唤醒模型。保留 R24 的 turn／receipt／verified 差异。

### 4.4 P1-D：保护脚本更新，继续尊重自动执行授权

修改范围应是自动化脚本存储、安装记录和实际执行边界，不能只给 Pack 加 schema 字段。对已有脚本保存来源、内容指纹、既有权限和授权依据；本地脚本身份与经过验证的发布者身份分别表达。

加载或执行前发现内容变化时，重新比较能力、命令、路径和权限范围。已有授权能覆盖的变化按原策略继续；无法覆盖的变化明确停在既有授权机制，不能自动把未知来源升级为可信。

验收覆盖已装脚本迁移、同 ID 内容改变、仅文案变更、新增写权限，以及排队期间停用／撤销后的副作用拦截。外层档位必须对应实际执行隔离，哈希必须覆盖真正执行的内容。

### 4.5 P1-E：移交前说明能保留多少上下文

改进应沿用 `RelayThread`、assignment、原生 session ID 与 `RelayContextPacket`，核实每种关联后再决定是否给 `RelayRun` 增字段。新增第二个 turn 计数器会制造不一致，不能只因为上游有四层实体就照着拆。

移交记录至少能回答来源线程和轮次、原生续接还是摘要转移、覆盖范围、附件／工具结果保留情况、省略原因、实际预算和接收方。持久化用户授权与可见的摘要，不持久化模型隐藏推理。

验收优先采用协议 transcript：事件早于初始化响应、重复消息、原生 ID 缺失、MCP 配置改变、审批与取消竞态、未知协议版本。再测试摘要是否保留硬约束、未完成事项、工作区和交付链接，并以接收方真正消费成功为准。

### 4.6 P1-F：缓存回收与工作树回收分开管理

工作树创建、占用、保留和销毁继续按 E5 实施，不从 Orca 缓存脚本推导不存在的产品策略。工作树是否可回收，应由任务状态、活动租约、未提交内容、待审查交付和用户保留要求共同决定。

验收应包括两个任务修改同一文件、清理与新派发竞争、存在未跟踪文件、结果仍被回执引用，以及清理中断。先做回收预览与理由记录，再在已授权的规则内执行删除；不能用一个 mtime 阈值代替所有权判断。

### 4.7 各批共同验收：先证明不变量，再测模型行为

H0 的确定性测试是底座，但尚未覆盖所有进程退出窗口。下一批应将故障点放在持久写入和外部调用边界，检查最终持久状态、派发计数、权限和证据引用；不以重启后页面能打开作为通过。

EvoFlow 值班方向还应记录每次心跳的用量、倡议数量、重复率、批准到派发的延迟及未知用量。当前 `runHeartbeat` 直接调用执行器，方法内没有归集返回用量；这需要在全链路中核实和补测，不能据此直接宣布生产成本已失控。

真实模型评测应使用固定任务集与预算，覆盖第 0 步自报完成、用户插话、重复倡议、等待用户和最终验证。真实平台到 Mac 的任务、产物回传、断线和撤销验收归 E7；这部分不能由假执行器或官网描述替代。

## 5. 本轮验证与交付边界

本轮重跑了 Dravion 现有基线，结果见[验证记录](../reports/assets/2026-11-03-agent-workspaces-quality/validation.json)。平台 `npm run verify` 退出码为 0，边界、许可证与类型检查通过，20 个测试文件共 163 项测试通过，总耗时 23.582 秒。

桌面先构建测试，再运行 Scenario、Reconcile、ToolAllowlist、Goal、Duty、Workforce 六个套件。Swift Testing 报告 60 项，其中 59 项执行通过，1 项 `writesTheWorkbenchFixture` 夹具输出用例跳过；测试执行 5.148 秒，构建及命令合计 11.565 秒。测试进程设置 60 秒硬超时，构建不计入测试时限。

这些结果证明当前测试范围内的基线可运行，不证明 P0／P1 建议已经实现。真实模型、真实窗口点击、真实进程终止恢复和完整跨端部署没有在本轮执行，上游应用也未运行。

仓库内永久保留本研究、报告、规范修订、来源索引、fork 差异、关键本机文件哈希和验证摘要；未把上游源码、用户数据或原始长日志复制进仓库。EvoFlow 的引用均为固定提交链接和独立分析。

## 6. 实施时以哪些文档为准

需求仍以 [requirements](../requirements.md) 为源头，执行边界遵循 [architecture](../architecture.md) 和 [decisions](../decisions.md)。本研究不新增 Accepted ADR，也不扩大代码复用授权。

能力与模块边界按本轮修订的 [Q 规范](../milestones/Q-executor-capability-and-module-trust.md)实施；线程、交付、工作树和跨端验收归 [E 阶段](../milestones/E-digital-workforce.md)；自主员工归 [H 阶段](../milestones/H-autonomous-employees.md)。来源与许可的当前记录见 [source-provenance](../source-provenance.md)。
