# OpenBot、Lancer、Dravion 与同类 GitHub 项目对比

2026-11-03 复核入口：[六项目质量复核](agent-workspaces-quality-2026-11-03.md)核对了 Lancer 上游、用户 fork 与当前 Dravion，并补入 T3 Code、Orca、Codeg、HiFox、EvoFlow。本文的历史事实与已授权采纳范围保留；当前实现程度和剩余质量差距按新复核及 E／H 完成记录判断。

调研日期：2026-11-01。结论用于选取可复用模块，不代表新增架构决策或阶段验收。

**后续决定（2026-11-01）：** 用户已确认保留现有 Dravion、采纳本文全部可借鉴能力、采用 OpenBot／Lancer 完成方式，并声明取得相关授权。以下保留调研时的事实与建议；其中“暂缓／仅设计参考”和统一强验收的建议已由 [E 开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md)、R19–R29、ADR-030–035 接续。当前实施以这些新决定为准。

**建议保持 Dravion 的原生执行器、调度权威、预算与验收机制，补强并行代码隔离和交付体验。** Lancer 最值得借鉴的是单轮变更快照与分支回执；OpenBot 最值得参考的是长期员工身份、定向协作和后台任务上下文管理；Vibe Kanban 与 Agent Orchestrator 对代码任务的工作树、审查反馈和会话恢复更有直接参考价值。

OpenBot 已有工作流、审批节点、定时触发和远程团队能力。Dravion 的差异应落在实际完成条件、执行边界、预算与恢复语义，不能只用“支持多 Agent／自动化”作为区别。

**范围与证据**

用户确认 OpenBot 来自 GitHub，但未提供唯一链接；本文按 [nightly-labs/openbot](https://github.com/nightly-labs/openbot) 比较。Lancer 使用本机嵌套仓库快照，README 指向 [raylee-ai/lancer](https://github.com/raylee-ai/lancer)，不假定本地提交已存在于该上游。

| 项目 | 对比快照 | 本次核对深度 | 根许可证 |
| --- | --- | --- | --- |
| Dravion | 本机 `3b7e6430dcf72fa040e7d74ace1da3bdebb5d264` 及当前工作区 | 调度、测试与结果校验、网关、ADR、阶段完成记录 | 按仓库及复用组件分别处理 |
| Lancer | 本机 `4dd8fe7134cd663a85f9a815ad90bb2685760da9` | 会话、阶段切换、分支回执、任务限制、Review 快照 | MIT；素材另行核对 |
| OpenBot | `0406f1b99c09359483a4e62b31afd9d8b2f8b6bc` | README、架构文档及部分队列／上下文源码 | PolyForm Noncommercial 1.0.0 |
| AionUi | `11cd2a9a20d1e033157636efc570b41384c66d85` | README、产物状态源码 | Apache-2.0 |
| Vibe Kanban | `7c3807084daad0d9d315064f60fa869de254f027` | README、工作树管理源码 | Apache-2.0 |
| Agent Orchestrator | `3671d4f7f83a2c48262cf62a408d643e5e96aa86` | 架构、Agent 接口、PR 反馈源码 | Apache-2.0 |
| OpenHands / Agent Canvas | `80ddd49ef4fe6a58c1f8d5f9e9a8a5b2069c7262` | README、架构说明；未审计独立 SDK | MIT，仅此仓库范围 |
| Goose | `b23d21cabd9b4de0c045dcdd731821a3a15c2bfc` | README、Recipe 与权限检查源码 | Apache-2.0 |
| Paradev（原 Superset） | `0dcd64a0a4054e57ec4ee736c47219e0d30b9a6a` | README、许可证 | Elastic License 2.0 |

这是源码与已有验收记录的对照，没有启动这些 App 做实机性能、稳定性或 token 成本对测。下文的“已有”表示在所读源码／文档中有依据，不把项目宣传或设计图当作本次运行验证。

**三个核心项目的区别**

| 维度 | OpenBot | Lancer | Dravion |
| --- | --- | --- | --- |
| 主要组织方式 | 长期存在的 Agent／队友、日常会话、群聊与后台工作流 | 会话、分支、历史和交付文件组成桌面工作区 | 目标与任务，经规划、执行、实际测试和可选质检／复审交付 |
| 执行器 | Codex App Server、Claude Code、ACP Agent 等原生接入 | 核心建立在 Pi 上；日常模型切换主要是 Pi provider 切换 | 调度已有 CLI／原生会话；本机与平台运行时分开管理 |
| 多 Agent | 群聊有 owner、子任务、移交、结果汇总；明确对象优先用规则路由 | 递归子会话、并行分支、父子回执和监督机制 | 角色、依赖、里程碑、会话池；平台用子工作流及预算分配 |
| 自动化 | 可视化工作流含 Agent、模型、条件、审批、输出、定时及 webhook | 有子会话自动编排与本机定时；模块阶段栏仍需用户发送／推进 | 桌面调度与阶段确认；平台使用 Temporal 生命周期、Schedules 与审批 |
| 完成含义 | Routine 默认以 turn 完成判断成功；业务失败需 Agent 调用失败报告工具 | 回执有提交／接收语义，方便追溯；不能等同于 Dravion 的实际测试门槛 | 桌面 Run 经过实际测试，配置了质检／复审时也要通过；平台普通 Agent 任务进入结果 verifier |
| 文件与结果 | 有文件交接 manifest；文档明确不记录每轮修改了哪些文件 | 单轮 before/after 快照、多种 Diff 范围、分支报告原文落盘 | 已有节点文件、Diff、命令、输出与测试面板；完整单轮快照仍有借鉴空间 |
| 并发与上下文 | 群聊每根请求最多 8 次自动派发，每频道最多 2 个活动派发；后台 Routine 用独立临时会话 | 默认 8 并行分支、4 层、32 分支及 500k token 任务树限制 | 多层并发限制、会话停放与续接、额度／时段路由、上下文换新；不能据此断言实测更省钱 |
| 远程与团队 | 桌面／手机／Web 远程、Team API、账号与自托管服务器 | 已核对的本机控制 API 是 Unix socket，不能据此视为远程 SaaS API | 独立平台服务；D5 设备租约和 D6 桌面运行器已有首版，完整联调仍待补齐 |
| 当前边界 | 开发预览；默认 full access；部分工作流节点尚未执行 | Alpha，macOS Apple Silicon 为主要验证平台 | 桌面与平台都有实现和验收记录，但不能把规划中的业务闭环都计为完成 |

上述对比的主要依据：OpenBot 的 [Agents / Workflows](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/docs/architecture/agents.md)、[Channels](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/docs/architecture/channels-and-messaging.md)；Lancer 的 [架构说明](/Users/dragonfly/codeproject/Dravion/test/docs/architecture.md:66)、[任务限制](/Users/dragonfly/codeproject/Dravion/test/apps/desktop/electron/orchestration/task-limits.ts:15)；Dravion 的 [Scheduler](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Scheduler.swift:912)、[ADR](/Users/dragonfly/codeproject/Dravion/docs/decisions.md:31)。

**需要精确区分的能力边界**

- OpenBot 的工作流审批确实存在。README 中 `danger-full-access`、`approvalPolicy: never` 描述当前预览版的执行配置，不能推导成“整个产品没有审批”。工作流循环本身没有 pass 上限；image、asset、file-output、message-trigger 节点目前会以 `nodeUnsupported` 失败，不能全部算成可用功能。
- OpenBot 的后台 Routine 将执行会话与日常会话分开，再把摘要带回来。这比让所有定时工作不断挤进一个长会话更适合参考。保持员工身份不变，不要求永远保持同一个 provider session。
- Lancer 的模块阶段栏切换模型、保留 Pi 会话上下文并载入草稿，与“跨不同原生执行器自动交接”是不同能力。其 GitTree 包含任务／会话事件，不应把所有节点解释成 Git 提交。
- Lancer 的 Review 快照存放在应用自己的 bare Git 仓库，具有单轮定位和中断记录。采用的是独立对象库，并非挪动用户仓库的 refs 或 index。UI 的 `light-ui` 是 DOM 组件，不能直接放进 SwiftUI。
- Dravion 当前节点文件面板从 Claude 的 `Edit/MultiEdit/Write` 和 Codex 的 `file_change` 等事件提取变更。它已有追踪能力；进一步补全 shell、外部程序等修改的覆盖，应引入文件快照证据，而不是再造同类节点面板。
- Dravion 的校验也有明确范围：配置的测试命令决定测试覆盖；质检／复审可以不安排；citation verifier 校验来源是否打开及引用结构，不证明内容事实正确。平台确定性 `toolCall` 分支以通过网关且工具无错误作为完成，不经过通用产物 verifier。

依据：[OpenBot README](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/README.md#L14)、[Routine 失败语义](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/docs/architecture/agents.md#L77)、[Lancer 阶段逻辑](/Users/dragonfly/codeproject/Dravion/test/apps/desktop/electron/application/app-store.ts:1260)、[Dravion 节点产物](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/Relay/RelayRunBoard.swift:177)、[实际测试入口](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Workspace.swift:73)、[平台完成判定](/Users/dragonfly/codeproject/Dravion/apps/orchestrator/src/workflows/task-workflow.ts:373)、[引用校验范围](/Users/dragonfly/codeproject/Dravion/apps/orchestrator/src/verifier.ts:84)。

**GitHub 同类项目：具体借什么**

| 项目与一手来源 | 最有价值的部分 | 与 Dravion 的关系及取舍 |
| --- | --- | --- |
| [Vibe Kanban 工作树管理](https://github.com/BloopAI/vibe-kanban/blob/7c3807084daad0d9d315064f60fa869de254f027/crates/worktree-manager/src/worktree_manager.rs) | 工作树创建、按路径加锁、Git 元数据校验、应用专属目录；任务、Diff 评论和 PR 交付流程 | 优先参考并行代码任务的隔离生命周期。Rust 模块依赖其 GitService 等，需评估抽取成本。其重建／清理函数存在 force remove 和目录删除，Dravion 应加脏目录与未交付结果保护，不能照搬清理策略 |
| [Agent Orchestrator 架构](https://github.com/OrchestratorInc/agent-orchestrator/blob/3671d4f7f83a2c48262cf62a408d643e5e96aa86/docs/architecture.md) | 原生 Agent 适配、恢复会话、持久事实与显示状态分离、PR／CI／审查反馈回到所属 Agent | 与 Dravion 的代码调度最接近。优先借能力接口、恢复判据与反馈处理；Dravion 仍由 RelayCore／Temporal 各自管理所属任务，不再接入第二个生命周期权威 |
| [AionUi](https://github.com/iOfficeAI/AionUi/blob/11cd2a9a20d1e033157636efc570b41384c66d85/readme.md) | 按执行器能力同步 MCP、统一多 CLI 交互、Leader／邮箱／任务板、审批提示、产物展示 | 适合参考“同一个工作台如何适配不同执行器”。Team 内各成员仍共享目录，不能把它当成工作树隔离方案。当前前端与 AionCore 后端分仓，导入后端时须另核对 |
| [Goose Recipe](https://github.com/aaif-goose/goose/blob/b23d21cabd9b4de0c045dcdd731821a3a15c2bfc/crates/goose/src/recipe/mod.rs) | 版本、参数、工具扩展、模型配置、JSON Schema 输出、子 Recipe、重试配置 | 适合将 Dravion Pack／自动化模板做成有参数和输出契约的可复用流程。复用声明式格式与交互，运行仍交给已有调度器 |
| [OpenHands / Agent Canvas](https://github.com/OpenHands/OpenHands/blob/80ddd49ef4fe6a58c1f8d5f9e9a8a5b2069c7262/README.md) | 同一控制界面选择本机、远程或容器后端；前端与 Agent Server 分离 | 适合参考执行地点及能力展示，帮助用户分清“在哪台机器运行”。当前仓库主体是 Canvas，Agent Server／SDK 另有实现；本机默认模式不是强沙箱，不能拿此仓库 MIT 推断整个生态许可 |
| [Paradev，原 Superset](https://github.com/ParadevAI/Paradev/blob/0dcd64a0a4054e57ec4ee736c47219e0d30b9a6a/README.md) | 每任务工作树、终端、开发服务预览、Diff 与 PR 审查聚合 | 产品交互参考价值高。根许可 ELv2 对向第三方提供实质功能的 hosted／managed service 有限制，不是全面禁止所有商业使用；鉴于 Dravion 有 SaaS 目标，当前作为设计参考 |

Agent Orchestrator 已从 ComposioHQ 转到 OrchestratorInc，当前所读后端为 Go；Goose 当前仓库为 aaif-goose/goose；Superset 已改名 Paradev。复用时应以表内版本和当前路径为准。

可以进一步定位的模块：

- Lancer [branch-return-batch.ts](/Users/dragonfly/codeproject/Dravion/test/apps/desktop/electron/orchestration/branch-return-batch.ts:59)：完整报告与证据落盘，父会话只拿有界摘要和链接；下级报告先由直接父级消费，再逐级汇总。
- Agent Orchestrator [Agent 接口](https://github.com/OrchestratorInc/agent-orchestrator/blob/3671d4f7f83a2c48262cf62a408d643e5e96aa86/backend/internal/ports/agent.go#L183)：启动、输入投递、用户 hooks 保留、原生会话恢复和状态读取；可选能力单独表达。
- Agent Orchestrator [反馈处理](https://github.com/OrchestratorInc/agent-orchestrator/blob/3671d4f7f83a2c48262cf62a408d643e5e96aa86/backend/internal/lifecycle/reactions.go#L912)：反馈签名去重，投递前再次检查会话是否等待权限／用户输入，区分被抑制与已投递；发送后落库失败仍可能在重启后多投一次，不能称为严格 exactly-once。
- AionUi [artifacts.tsx](https://github.com/iOfficeAI/AionUi/blob/11cd2a9a20d1e033157636efc570b41384c66d85/packages/desktop/src/renderer/pages/conversation/Messages/artifacts.tsx)：会话产物初始加载、按 ID 更新与事件流投影。参考其数据流，沿用 Dravion 的原生界面。
- Goose [permission_inspector.rs](https://github.com/aaif-goose/goose/blob/b23d21cabd9b4de0c045dcdd731821a3a15c2bfc/crates/goose/src/permission/permission_inspector.rs)：显式用户规则、工具标注、SmartApprove 与默认审批的分层。交互可借鉴；模型或工具自述的“只读”不替代 Dravion 网关的代码权限边界。
- OpenBot [README 中的文件交接](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/README.md#L539)：manifest 记录 ownership、recipients、size 和 SHA-256，可参考其交接凭证格式。

**Dravion 应保持的设计**

| 保持项 | 保留理由 | 需求与现有依据 |
| --- | --- | --- |
| 复用已有执行器与原生会话 | 模型切换不能替代执行器能力差异；持续复用成熟工具，降低维护成本 | G2、R13、R18；ADR-026 |
| 每个任务只有一个状态权威 | 本机任务归 RelayCore；平台任务归 Temporal。桌面领取平台租约后回报事件，不另建一套平台任务状态机 | G1、R12、R18；ADR-001、026 |
| 实际测试、结果契约与可追溯证据 | 模型说完成只是输入，不能直接覆盖最终验收结果；校验范围应明确可见 | G3；Scheduler、verifier、Tool Gateway |
| 会话池、停放续接、额度／时段与预算 | 适合当前个人工作方式；保留等待用户时暂停调用、失败用量入账和不确定状态保护 | G2、R06；ADR-024、028；会话调度记录 |
| 单人／少量员工即可使用 | 角色按任务需要增加，质量检查和复审按配置启用，避免简单任务也强制多岗运转 | G7、R15；Scheduler 的直接分配及可选质检分支 |
| Gateway、租户归属、审批、审计与幂等 | 这些是平台交付的边界，不能因桌面交互方便而绕过；强隔离 Pack 不派到普通本机运行器 | G3、G6、R04、R05、R06；D5 与网关实现 |
| 当前 macOS 原生用户前端路线 | 先把已确认的桌面任务体验完成；现有管理网页继续承担管理职责 | R18；ADR-029，用户网页前端已冻结 |

需求源头：[requirements.md](/Users/dragonfly/codeproject/Dravion/docs/requirements.md:7)。开发期的“两会话”规则与产品侧并发限制不同，不能把开发会话上限当成所有产品运行时的能力上限，见 [agent-scheduling.md](/Users/dragonfly/codeproject/Dravion/docs/agent-scheduling.md:76)。

**建议实施顺序与验收标准**

下表是调研建议，不是已批准的实现任务。两个 P0 分别对应本机并行代码开发和平台派发场景，应按实际使用路径推进。

| 顺序 | 改进 | 具体落点与可验证结果 |
| --- | --- | --- |
| P0：并行改代码 | 可选的工作项级 worktree ＋ 集成后验收 | 当前不同 Run 有项目锁，但同一 Run 的并行员工仍共用目录。为并行写入建立独立分支／工作树，记录基线与归属；合入集成分支后再跑实际测试。验收应覆盖两人改同一文件、冲突保留、失败重启、取消、用户原目录有未提交改动。保留非 Git、只读和串行共享目录模式 |
| P0：完成 D6 闭环 | Pack 工具接入、产物上传与真实部署联调 | 目前 D6 只认 codex／deepseek-harness，带 Pack 时返回 `PACKS_NOT_SUPPORTED`。先打通 Gateway MCP、产物归属及回传、设备可用时段和吊销界面，再验证 admin＋API＋Temporal＋Mac 的完整链路；不把更多连接器排在这条闭环之前 |
| P1：结果交接 | 单轮快照与精简回执 | 在现有节点面板和 RunEvent／结果上增加投影：做了什么、改了什么、证据在哪、测试是否通过、还有什么阻塞。父任务默认消费摘要与链接，完整记录按需读取；不新增第二个完成状态来源。验收覆盖 shell 写文件、未跟踪文件、取消／中断，以及历史快照不会伪装成最新 Diff |
| P1：执行器能力 | 统一表达 resume、approval、cancel、usage、artifact 等能力 | 参考 AO／AionUi，沿用现有连接器协议补齐能力与错误语义。验收覆盖原生会话续接、暂停中的审批、不确定断线不重复执行、无能力时明确拒绝；不向所有执行器假设同一套特性 |
| P2：反馈与模板 | PR／CI 反馈闭环、参数化模板、后台任务上下文隔离 | 先有可靠工作树、回执与预算，再把 CI／审查意见定向送回负责人并做去重与次数限制。模板沿用 Pack／自动化层；后台例行任务参考 OpenBot 独立临时会话，只把必要摘要带回日常会话 |

工作树缺口的直接证据：[Scheduler 的项目占用检查](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Scheduler.swift:782) 防止不同 Run 重叠占用；[规划提示](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Scheduler.swift:839) 和 [并行执行提示](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Scheduler.swift:894) 明确同一目录并行，主要通过任务分工与 `dependsOn` 避免写冲突。工作树隔离文件与分支，仍需处理合并冲突，也不构成安全沙箱。

D6 完成度以 [2026-10-31 完成记录](/Users/dragonfly/codeproject/Dravion/docs/milestones/D-desktop-client.md:477) 为准：已有真实设备路由与临时 Postgres 的契约／集成测试，不能据此声称完整生产部署或带 Pack 的端到端任务已经验收。

**暂缓与源码交付边界**

当前暂缓扩大默认并发、无上限循环、重做跨平台前端、为可视化另引入执行引擎，以及把完整竞争产品嵌入 Dravion。这些会增加维护面，不能直接补齐现有任务的交付缺口。

许可直接影响本次源码复用排序：Lancer、Vibe Kanban、Agent Orchestrator、AionUi、Goose 的所查根许可属于 MIT／Apache-2.0，可优先筛选具体模块；仍须保留版权、NOTICE，并核对所选文件及依赖的例外条款。跨 TS、Swift、Rust、Go 的模块不直接二进制兼容，应评估依赖和桥接成本，避免为复用一个小模块引入整套服务。

OpenBot 的 [LICENSE](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/LICENSE) 是 PolyForm Noncommercial 1.0.0，[NOTICE](https://github.com/nightly-labs/openbot/blob/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc/NOTICE) 给出另行申请商业许可的渠道；其代码不按 MIT 组件直接并入 Dravion 商业交付。Paradev 的 [ELv2](https://github.com/ParadevAI/Paradev/blob/0dcd64a0a4054e57ec4ee736c47219e0d30b9a6a/LICENSE.md) 应结合实际分发／托管方式判断，当前先参考交互与机制。

实际导入时遵循 [development-guidelines.md](/Users/dragonfly/codeproject/Dravion/docs/development-guidelines.md:5)，固定来源版本并登记 [source-provenance.md](/Users/dragonfly/codeproject/Dravion/docs/source-provenance.md)。本次仅新增调研记录，未导入第三方生产代码，也未修改 ADR 或里程碑完成状态。
