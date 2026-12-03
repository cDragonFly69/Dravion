# Q 源码复用执行手册：给编码 Agent 的开发任务

日期：2026-11-03。状态：开发文档已交付；QR0–QR6 已按第 9 节完成记录实施；QR6-AC5 真实模型评测已用本机 Codex 与 DeepSeek Harness 补跑。
范围：复用 T3 Code、Orca、Lancer、Codeg 的选定源码，按 EvoFlow 的设计补强恢复与值班；HiFox 仅作部署验收参照。

这份文档可直接交给执行 Agent。目标是把可复用源码接入 Dravion 的真实调用路径，解决能力误判、派发恢复、脚本更新、交付证据和会话关联问题。完成标准包括代码、可复现证据和报告，单纯复制文件不算功能交付。

## 0. 可以直接复制给执行 Agent 的指令

下面这段指令以本仓库为工作区，不依赖之前聊天的上下文。默认按 QR0–QR6 顺序实施；若用户另外指定批次，以用户的新范围为准。

```text
在 /Users/dragonfly/codeproject/Dravion 按 docs/milestones/Q-source-reuse-execution.md 实施。
先读根 AGENTS.md 和修改目录的规则，核对当前分支、已有改动及实际源码。
从 QR0 开始，随后完成 QR1；每批验证通过、记录交付后继续下一批。
按文档固定版本复制选定源码，保留许可和原文，登记到实际 Dravion 实现的映射。
已有实现只补缺口；沿用本机 RelayCore、平台 Temporal 和现有存储的状态权威。
保留员工自动保存、安装、调用脚本的既有授权，不增加脚本内容白名单或逐次审批。
EvoFlow 只借设计，不拷源码，不引入 LangGraph。HiFox 不作为源码来源。
每批交付代码、测试或实测证据、docs/reports 报告，并更新本文件完成记录。
不要停在计划或源码入库；也不要把未运行的测试、真实模型或恢复场景写成已通过。
```

## 1. 开工前的规则与现状

本文件是 [Q 能力与模块规范](Q-executor-capability-and-module-trust.md)的执行分解，需求仍来自 [requirements](../requirements.md)，功能归属仍是 E／F／H。源文件证据和分析见[六项目研究](../research/agent-workspaces-quality-2026-11-03.md)。不新增第二套阶段或产品架构。

开始前读取根 [AGENTS.md](../../AGENTS.md)、[开发准则](../development-guidelines.md)、[架构](../architecture.md)、[决策](../decisions.md)、[调度规则](../agent-scheduling.md)和[交付规范](../reporting.md)。桌面修改还要读 [desktop/AGENTS.md](../../platforms/desktop/AGENTS.md)与 [IMPLEMENTATION.md](../../platforms/desktop/IMPLEMENTATION.md)。

文档编写时分支为 `desktop/scheduler-visuals`，HEAD 为 `3b7e6430dcf72fa040e7d74ace1da3bdebb5d264`，工作区有大量既有未提交改动。执行 Agent 必须重新检查现场，保留已有工作；本任务不要求切分支、创建 worktree、推送或合并。

当前已存在以下基础，不重复新建。

| 已有能力 | 实际入口 | 本次补什么 |
| --- | --- | --- |
| 七类执行器与统一执行协议 | `platforms/desktop/Sources/RelayCore/Providers.swift`、`Models.swift` | 按版本和传输的能力证据与门控 |
| ACP 接入 | `apps/runtime-host/src/acp-session.ts` | 会话关联、恢复能力和竞态测试 |
| 线程、委派、回执、检查点 | `platforms/desktop/Sources/RelayCore/Workforce/` | 幂等派发、逐级回执、证据完整性 |
| 单写者 SQLite 与事务 | `Workforce/WorkforceDatabase.swift` | 在已有库内增加必要记录和唯一约束 |
| 设备注册与租约 | `packages/contracts/src/device.ts`、`apps/api/src/device-routes.ts`、`DravionKit/DravionRunner.swift` | 能力投影和新鲜度，不另建 Computer 表 |
| 自动化脚本保存、安装、执行 | `RelayCore/Automation/`、`RelayAutomationCLI.swift` | 内容身份、存量迁移、停用与更新校验 |
| H0–H4 自主员工 | `RelayCore/Goal/`、`ToolAllowlist.swift`、`Workforce/Initiative.swift` | 跨存储恢复、心跳预算、真实场景 |
| 快照、多种 Diff、轨迹及光线 | `Workforce/CheckpointStore.swift`、`RelayCore/Trajectory/` | 特殊文件与 Git 布局、恢复和回执测试 |

界面遵循桌面规则中的后续修订：协作功能已并入主窗口、采用双层导航；不能根据旧 E 文档中的独立窗口描述重建界面。本次只增加现有页面需要的能力状态、拒绝原因和交付覆盖提示，不重排导航或更换主题。

## 2. 固定来源与导入范围

四家源码进入复用计划，EvoFlow 继续执行 ADR-040。下面的目录均为计划新增目录；执行前先查是否已有同功能的导入，存在时扩展原模块，避免重复副本。

| 来源 | 固定提交 | 许可 | 计划保存位置 |
| --- | --- | --- | --- |
| [T3 Code](https://github.com/pingdotgg/t3code/tree/e1e520c93c997e07eebf135b12c89fad7fb35085) | `e1e520c93c997e07eebf135b12c89fad7fb35085` | MIT | `third_party/t3-executor-contracts/` |
| [Orca](https://github.com/stablyai/orca/tree/aaf4a5d9539adda2c3c6dddcbf28f7083c444805) | `aaf4a5d9539adda2c3c6dddcbf28f7083c444805` | MIT | `third_party/orca-module-trust/` |
| [Lancer 用户 fork](https://github.com/cDragonFly69/test/tree/4dd8fe7134cd663a85f9a815ad90bb2685760da9) | `4dd8fe7134cd663a85f9a815ad90bb2685760da9` | MIT | `third_party/lancer-delivery/` |
| [Codeg](https://github.com/spacering-net/codeg/tree/c717cc5fba9b1d5c4c66aaea2a82578414ac84b9) | `c717cc5fba9b1d5c4c66aaea2a82578414ac84b9` | Apache-2.0 | `third_party/codeg-session-protocol/` |
| [EvoFlow](https://github.com/EvovexAI/EvoFlow/tree/0b012105fda3ea73443d299d3067391b043932d7) | `0b012105fda3ea73443d299d3067391b043932d7` | PolyForm Noncommercial 1.0.0 | 只保留设计分析与引用，不导入源码 |

逐文件入口、Git blob、已取得的 SHA-256 和待检查依赖在[机器可读源码计划](../reports/assets/2026-11-03-source-reuse-handoff/source-plan.json)。它列出 43 个入口或参考文件，其中 8 个只核实了路径和 blob，尚未阅读内容；QR0 必须补查，不能把它们写成已经验证可独立运行。

Lancer 优先使用本仓库内 `test/`，其 HEAD 在研究时等于上述用户 fork。选定回执和快照机制与上游 `019b2f16f746df4160f2fa9937a4e6c50c13c6f4` 的 blob 一致，见[比较证据](../reports/assets/2026-11-03-agent-workspaces-quality/lancer-fork-comparison.json)。不要把仓库外的同名目录当成这份 Lancer，也不要为了取源码重置用户的 fork。

### 2.1 Orca：小模块优先，审批语义适配

先读取以下四个入口，它们是可抽取的实现，不需要引入 Orca 的 Electron 应用。

- `src/shared/plugins/contributions/plugin-execution-profile.ts`：执行档位与贡献校验。
- `src/shared/plugins/approval/plugin-consent-fingerprint.ts`：能力和可执行内容的授权指纹。
- `src/shared/plugins/approval/plugin-update-access-growth.ts`：更新新增权限与范围变化。
- `src/main/plugins/workers/plugin-host-call-scope.ts`：把有效性检查带到副作用边界。

最小依赖需要检查 `plugin-capabilities.ts`、`plugin-contribution-points.ts`、`plugin-json-object.ts` 及 manifest 类型。不要因类型引用就导入整个插件宿主。平台 TypeScript 可复用抽取模块；桌面脚本路径移植成 Swift，并用相同输入输出夹具验证语义。

原文件中的 `UNSCOPED_PLUGIN_HOST_CALL` 含空的 `assertActive`，不能用作受保护脚本执行的默认上下文。校验必须在真实运行器里读取当前停用、授权和内容身份；只复制这个接口不算实现撤销。

### 2.2 Lancer：复用已有交付实现，补批处理与测试

重点复制 `apps/desktop/electron/orchestration/branch-return-batch.ts`、`branch-return.ts`，以及 `workbench/checkpoint-store.ts` 和两份对应单测。源码计划包含准确路径。`relay-tree.ts` 只用于核对事件与关系，不另建轨迹状态存储。

回执的批次选择、直接父级消费和有界摘要移植到现有 Workforce 层。快照实现已经存在，先对照上游测试找缺口；保留独立 bare repo、临时 index 和已有五种 Diff，不另写第二个 checkpoint 管理器。

### 2.3 T3 Code：抽取契约与算法，不迁入运行时

能力入口是 `packages/provider-core/src/server/ProviderAdapter.ts` 和 `packages/contracts/src/orchestrationV2.ts`。持久边界参照 `EventSink.ts`、`EffectOutbox.ts`、`FoundationPersistence.test.ts`；上下文预算入口是 `packages/provider-core/src/server/handoffBudget.ts` 及 `ContextHandoffBudget.test.ts`。

`handoffBudget.ts` 与 `ContextHandoffDelivery.ts` 的文件路径和 blob 已确认，内容留给 QR0 审查。契约依赖和 Effect 代码不能直接放进 Swift 编译；保留选定原文，移植必要类型、算法及测试不变量，继续使用 Dravion 已有存储和执行器。

### 2.4 Codeg：移植会话算法和协议场景

入口是 `src-tauri/src/acp/agent_session.rs`、`fork.rs`、`delegation/depth.rs`、`reported_usage.rs` 与 `src-tauri/tests/delegation_e2e_uds.rs`。它们分别用于早到事件关联、原生分叉定位、有界父链、用量语义和取消竞态。

平台接到现有 ACP 会话层，桌面接到实际原生适配器与 Workforce 会话关联。源码保留并移植，不为这几个算法引入 Tauri、整套 Rust 应用或新的后台服务。

### 2.5 EvoFlow 与 HiFox：明确设计参考边界

EvoFlow 用来补充持久对账、值班预算、倡议去重和负向场景。其源码不进入本仓库，不复用 LangGraph；达到步数或时间上限就写 completed 的语义不采用，Dravion Goal 仍遵守 R46。

HiFox 没有本轮核实到的公开源码。仅沿用“真实任务能分配、执行、回传、断线后解释状态”的验收参照，接已有设备模型；本手册不新增第三方同步系统、部署平台或 Computer 注册表。

## 3. 原文、改造与许可证如何保存

执行 Agent 按批次导入必要文件，不必一次把源码计划中的参考与依赖全部复制。每个导入目录保存原始 LICENSE、实际存在的 NOTICE、版权头、原始文件和 `source-manifest.json`，沿用本仓库已有来源登记方式。

原文可以置于 `upstream/<上游相对路径>`，适配后仍直接使用的 TypeScript 模块放在同一复用目录的 `src/`；Swift 移植落在既有 `platforms/desktop/Sources/RelayCore/`。manifest 逐文件记录上游路径、完整提交、Git blob、SHA-256、用途、实际实现路径和修改说明。

保留原文并不意味着把整个上游工程加入构建。只有实际被运行时消费的 TypeScript 模块才注册 workspace、出口和构建依赖；纯原文及移植对照不触发 Electron、Effect、Tauri 或上游全部测试的构建。

导入和适配按开发准则分开记录、分开提交，暂存范围仅限本批改动，不能混入现有暂存或未提交工作。更新 [source-provenance](../source-provenance.md)，Apache-2.0 改动保留修改说明，新增许可纳入现有打包及许可证检查；不关闭检查器来迁就导入。

不复制 `.env`、令牌、证书、数据库、日志、用户数据、`.git`、依赖缓存或构建物。联网获取源码遵守当前环境的 web-access skill。若下载失败，保留错误并采用另一条可验证的固定提交读取方式；不得假造已导入状态。

## 4. 批次、依赖与需求追溯

以下是本次开发范围。QR 编号用于交付追踪，不是新的需求编号；各批仍归现有 Q／E／F／H。QR1 与 QR2 优先解决运行正确性，随后实施模块、交付和会话复用。

| 批次 | 可审阅的交付 | 需求／阶段 | 前置 |
| --- | --- | --- | --- |
| QR0 | 源码依赖、许可、基线与导入清单核实 | R13、R29；E0 | 当前工作区 |
| QR1 | 版本化能力快照、门控与设备投影 | R26、R45；Q1–Q4、E1、E7、H2 | QR0 |
| QR2 | 倡议持久派发、幂等建 run、重启对账 | R21、R44、R47；E2、E4、H1、H4 | QR1 |
| QR3 | 脚本／Pack 内容身份、更新与撤销检查 | R41、R42、R45；Q5、F1、F2、H2 | QR1、QR2 |
| QR4 | 逐级回执批处理与快照覆盖状态 | R21、R23、R24；E2、E3 | QR2、QR3 |
| QR5 | 会话事件关联、原生恢复与有预算移交 | R20、R21、R26；Q6、E1、E2、E7 | QR1、QR4 |
| QR6 | 值班预算、倡议去重与跨模块评测 | R43–R47；H0–H4 | QR2、QR3、QR5 |

E5 工作树／PR、视频学习、无限画布、外部任务系统同步不在本次实现范围。已有 E 计划继续有效，本任务不以复制 Orca 的缓存维护脚本代替 E5。

## 5. 每批怎么实施和验收

每批先核实现状，再修改实际调用方，最后执行相应验收。若后续工作区已经实现了某项，以代码和测试证据标记覆盖，仅补缺口，不另造同名机制。

### QR0：固定源码与开工基线

记录实际 HEAD、分支、既有改动、相关文件哈希和测试环境。重新确认 Lancer 本机来源。补读源码计划中的 8 个待查文件，解析当前批次真正需要的依赖，逐项补内容哈希与许可；依赖不适合直接导入时记录移植边界。

验收 `QR0-AC1`：选定导入文件能由固定提交和 hash 复核，运行依赖与只供移植参照的文件分开记录。验收 `QR0-AC2`：既有代码与测试基线明确，失败有原始原因，没有通过删测试或改默认值制造通过。

完成 QR0 后直接推进 QR1。仅下载代码或写 manifest 不能关闭整个任务。

### QR1：T3 能力契约与统一门控

实现 Q 中的 `RelayExecutorCapabilitySnapshot` 和 `RelayCapabilityGate`。能力按 adapter 版本、执行器版本、transport、探测时间与证据表达 verified／unsupported／unknown；查询本身不调用模型。保留 `RelayAgentExecuting`，`ToolAllowlist.Enforcement` 改为该快照的投影。

修改范围为 `Providers.swift`、`Connectors.swift`、各实际执行器、`ToolAllowlist.swift`、`Scheduler.swift`，以及 `packages/contracts/src/device.ts`、设备派发筛选与 `DravionRunner.swift`。新增能力文件放 `RelayCore/Executor/`；名称可按已有代码收敛，不能维护第二份厂商能力表。

接入所有真实派发入口，包括新建、续跑、换人、候补、Workforce 和设备租约。保留模型时段、员工工作时间、连接并发、Claude 席位、原生 App 使用规则及用户已启用的 fallback；Codex turn 发出之后不自动换传输重发。

- `QR1-AC1`：同厂商不同版本／传输可得到不同能力；未知主版本明确不兼容，缺失能力不能满足硬要求。
- `QR1-AC2`：必须强制只读或精确限工具而能力不足时，任务不启动；提示词不能冒充强制保证。宿主已授权的脚本调用例外继续走原宿主路径。
- `QR1-AC3`：未上报用量保持 unknown；liveOnly 审批在原进程失效后不可伪装成已回应；错误保留 cause。
- `QR1-AC4`：Swift／TypeScript 固定夹具双向验证日期、可选字段、版本和证据状态；旧设备可接不依赖新能力的任务，不能获取需要新增保证的租约。

### QR2：T3 持久副作用边界与 EvoFlow 对账设计

先修 `WorkforceHost.approveInitiative` 和 `createRunForInitiative` 的跨存储断点：approved 写入 SQLite、`scheduler.create` 创建 run、runID 写回 initiative 目前是分步操作。不能只在启动时给 approved 状态再加一次重试。

在现有 Workforce SQLite 的批准事务中写入持久派发意图，生成一次稳定 dispatchID；任务存储在启动执行前持久化同一 dispatchID，创建入口按它查回已有 run。关联写回后再完成意图。保留 SQLite 单写者与原 `RelayStore`，不新增生命周期服务。

最小记录需包含 dispatchID、initiativeID、决定版本或稳定动作身份、状态、关联 runID、尝试信息与可解释错误。状态推进要能区分未发送、已关联、失败和执行结果不明。外部操作只有可证明幂等时才重放，无法确认是否写入时保留 unconfirmed。

修改 `WorkforceDatabase.swift`、`WorkforceHost.swift`、`Initiative.swift` 与调度器的幂等创建入口；`RelayRunInput`／`RelayRun` 若需要新增可选 dispatchID，必须兼容旧数据。旧 approved 记录若无法证明是否已创建任务，不能凭标题相同或盲目再派发来猜测。

- `QR2-AC1`：分别在批准提交后、run 创建后但关联写回前、关联提交后退出测试进程，重启后只关联同一个 run，不丢派发意图。
- `QR2-AC2`：重复 tick、重复批准请求和并发恢复不重复建 run；迟到 attempt 回写不覆盖当前尝试。
- `QR2-AC3`：事务失败不会只留下半个批准结果；已失效审批、不可确认外部写入不会被盲重放。
- `QR2-AC4`：旧数据迁移和未完成意图可解释；进程测试只终止本轮启动的隔离子进程，不结束用户正在使用的 Dravion。

平台仍由 Temporal 管理流程。EvoFlow 的共享 boot epoch 仅在确有跨进程共享所有权时适用，不能拿不同进程各自生成的 epoch 互相判死，也不能改掉已有 attempt epoch 的含义。

### QR3：Orca 内容身份、更新检测与真实撤销

先把抽取算法接到平台现有 `packages/contracts/src/pack.ts`、`packages/pack-registry/src/registry.ts` 的 manifest／装载路径；`effect` 和 `approval` 继续是工具级授权。不要把不存在的 Pack SDK 目录当现有入口，也不要把全部已部署 Pack 默认变成不可装载。

桌面对应 `RelayAutomationScripts.swift`、`AutomationModules.swift` 与现有安装记录。持久化来源类别、内容指纹、执行档位、权限声明和授权依据；保留已装模块、定时、参数与运行历史。指纹覆盖实际执行模板、参数模式和能力声明，不把密钥或真实参数秘密写入证据。

员工自由创建、保存、安装、运行脚本的现有授权继续有效，包括只读聊天轮由宿主处理的 `<dravion-script>`、`<dravion-automation>`。不新增脚本内容白名单，不因每次生成不同脚本就要求用户批准。来源未知的本地旧脚本可按已存在的本地授权迁移，但不能冒充已验证的官方发布者。

更新时区分内容变化与真正超出既有授权的扩权；权限不足才走原授权机制。加载和执行使用同一份已核对内容，每个新的受保护副作用前重新检查停用、授权及内容版本，避免排队时检查通过、执行时已经撤销。

- `QR3-AC1`：员工在同一轮保存并调用新脚本仍可成功；聊天、CLI 和定时入口使用同一身份与授权规则。
- `QR3-AC2`：旧安装记录无 hash 时可迁移，定时和参数不丢；普通内容更新在既有授权覆盖下继续有效。
- `QR3-AC3`：同 ID 偷换命令或新增能力能被识别；超出既有授权的更新不能自动继承旧授权，发布者字段不能自封官方。
- `QR3-AC4`：脚本在排队期间停用、撤销或内容被替换后，不产生下一次受保护副作用；不以空的 assertActive 通过验收。
- `QR3-AC5`：旧 Pack 能按明确兼容规则读取；非法 manifest、未知执行档位及不受支持的贡献明确失败，既有 effect／approval 语义保持。
- `QR3-AC6`：TypeScript 与 Swift 对相同模块得到相同的规范化内容与指纹；用固定夹具验证多字节、键顺序和权限集合，命令步骤等有序内容不能误排序。

### QR4：Lancer 分支回执与快照覆盖

将 `collectBranchReturnBatches` 的选择规则映射到现有 thread、assignment、ownerRevision、attempt 和 receipt。直接父级消费自己的子级回执，孙分支必须先被其父级消费；完整报告持久保存，摘要有界，批次以稳定的回执身份去重。

在 `WorkforceHost.swift` 与 `WorkforceDatabase.swift` 中原子提交回执消费及必要的持久唤醒意图，复用 QR2 的持久副作用边界。普通进度只更新投影，不额外唤醒模型。turn／receipt／verified 按现有 R24 分别归约，子任务完成本身不能关闭父轮次。

快照继续改现有 `CheckpointStore.swift`，必要字段加在 `WorkforceModels.swift`。捕获结果区分完整、部分、失败和确实无变化，记录跳过文件与缺失基线；manifest 中的文件交付关联实际快照或产物。缺上一轮证据时，不能用当前 Diff 冒充。

- `QR4-AC1`：直接子级、孙级、失败子级和重复回执的组合不会提前完成祖先；重启后不重复消费或重复唤醒。
- `QR4-AC2`：大报告原文可追溯，摘要符合固定上限；普通进度事件不新增模型调用。
- `QR4-AC3`：未跟踪文件、部分暂存、换行文件名、symlink、嵌套仓库均有正确覆盖状态，用户 index 不变。
- `QR4-AC4`：冲突、sparse checkout、submodule、重叠采集、大小／超时和中断恢复按上游场景补测；不支持的布局明确报告，不静默当作无变化。

验收放进现有 `WorkforceTests.swift` 或紧邻的新测试文件。轨迹继续读取既有事件，不为回执另建图谱权威。

### QR5：Codeg 协议场景与 T3 上下文预算

平台修改 `apps/runtime-host/src/acp-session.ts`，桌面修改相应 connector、Workforce 会话关联与既有上下文打包。原生 load、resume、fork 和摘要转移分开协商；保留 provider／transport 的身份作用域，不能把原生 session ID 跨厂商直接传递。

对会话响应前到达的事件建立有界暂存并按确认后的身份回放；未知归属不能投给“当前会话”。会话关闭、取消或代次改变后处理迟到事件时留下可解释记录。缓冲溢出明确失败，不能悄悄丢消息。

沿用 Q6 的转移记录，保存来源线程／轮次、方式、覆盖与省略、附件和交付引用、预算、接收方消费结果。按 T3 预算算法保护用户约束、未完成事项与最近工作，计入编码和附件开销；实际模型 token 上限与字节估算分别表达，不把字符数冒充精确 token。

- `QR5-AC1`：session/load 响应前发事件、原生 ID 缺失、重复内容和重复序号均关联正确；旧会话事件不串入新会话。
- `QR5-AC2`：取消与用户问答竞态不导致重复回应或撤销后继续执行；父链含环或过深时有界结束。
- `QR5-AC3`：fork 的 MCP 配置与原生恢复条件一致，能力不足时明确拒绝或选择已授权的摘要转移，不能伪造原生恢复成功。
- `QR5-AC4`：长上下文、中文／多字节、附件、重复移交均受预算约束；原始约束与未完成事项可在接收方实际输入中核对。

先用可重放协议记录及本地测试传输验证，再进行受控真实客户端冒烟；测试不得依赖用户真实聊天记录、登录令牌或未经脱敏的模型输出。

### QR6：EvoFlow 值班预算与跨模块场景

沿用 H 阶段已有 Goal、Initiative、RRULE 和 tick，补 `WorkforceHost.runHeartbeat` 与正常工作共享的员工占用、用量回写和预算规则。心跳不能绕过模型时段、候补、连接并发、会话席位或停用状态；预算与原用量投影共用事实来源。

用员工、日程版本及规范化计划发生时间形成稳定 occurrence，明确时间区间和时区；重启后不把同一发生次数算成新周期。倡议重复与重叠判断使用可测试的明确规则，已有执行中任务和未决倡议应参与比较，避免同一工作被多次创建。

保留 R46 的四出口、第 0 步限制、插话抑制和最终 verified；步数或时间耗尽必须是可解释的暂停／停止，不自动成功。自主档位仍按 Dravion 的已确认策略，不照搬 EvoFlow 的不同枚举与 critical 审批矩阵。

- `QR6-AC1`：重复 tick、重启和同一计划周期不会重复发出同一倡议；批准到派发复用 QR2 的幂等键。
- `QR6-AC2`：员工忙碌、不在岗、模型不在时段、连接达上限或预算不足时，心跳不绕过限制；未知用量不计零。
- `QR6-AC3`：预算跨重启保留，用量只归集一次；限制配置及拒绝原因在现有员工／运行界面可解释，不新建一套用量页。
- `QR6-AC4`：暂停不派发、同员工不并行、上游失败挡下游、重试解锁下游、工具绑定错误、等待用户与插话抑制均有跨模块场景。
- `QR6-AC5`：真实模型评测使用隔离项目、固定任务与已配置预算，记录实际行为和用量；无法进行时明确保留为未验收，不用假执行器结果替代。

## 6. 迁移与回退的共同要求

新增字段、表和安装元数据必须覆盖旧数据读取与应用重启。派发意图、授权内容身份和回执消费都是事实记录，失败时保留明确状态，不能通过删记录、恢复空数组或扩大 try/catch 让界面看起来正常。

上线到本地测试实例前，用隔离旧数据夹具验证升级读取、部分写入失败、重复迁移和降级行为。回退是否支持旧版本继续读取必须通过测试证明；不能承诺“删新增文件即可回退”。未知但保留下来的字段也不能成为绕过授权的通道。

调度、权限、完成归约和用量各自只有一个权威。必要的跨端编码与 Swift 移植用共同契约和固定夹具保持一致；不要在 UI、设备列表或每个入口再做一套不同判断。

## 7. 验证命令与证据要求

环境要求是 Node.js 22 或以上、锁文件对应依赖、macOS 完整 Xcode 工具链。QR0 先记录当前基线；后续每批先跑针对性测试，涉及共享调度或迁移时跑原生全量，再完成边界、许可证、类型检查及适用构建。

根目录的验证可这样执行，测试进程组硬上限 60 秒。不要把 shell 中的后台子进程留在超时之后继续运行。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os
import signal
import subprocess

process = subprocess.Popen(['npm', 'run', 'verify'], start_new_session=True)
try:
    code = process.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit('npm run verify 超过 60 秒')
raise SystemExit(code)
PY
python3 platforms/desktop/Scripts/test.py
```

现有 `Scripts/test.py` 先构建，再对原生测试进程组执行 60 秒硬限时。需要针对性过滤时沿用这个进程组超时方式；若环境需要 `--disable-sandbox`，明确记录构建参数，不顺便改掉测试或降低断言。

修改 UI 时按桌面规则构建、运行，核对浅色与深色并做实际点击。离屏夹具只证明布局。浏览器调试结束即关闭本轮启动的页面和进程，不关闭用户日常浏览器；真实进程恢复测试使用独立数据目录和本轮创建的子进程。

每批报告引用具体 AC、文件版本、测试名、退出码和实测步骤，证据存 `docs/reports/assets/<日期>-<批次>/`。长日志可留临时或构建目录，但报告必须有仓库内的结果摘要；不提交用户数据、密钥或完整真实会话。

研究阶段的历史验证是平台 163 项通过、桌面 59 项通过及 1 项夹具生成跳过，见[历史验证记录](../reports/assets/2026-11-03-agent-workspaces-quality/validation.json)。这些数量不作为本次新实现的通过凭证，也不是必须凑齐的固定数量。

## 8. 每批交付时检查什么

代码、证据和可读报告必须一起交付。每批完成记录至少包含以下信息，执行 Agent 可以沿用 [reporting](../reporting.md) 的模板。

| 项目 | 需要给出的证据 |
| --- | --- |
| 源码复用 | 实际导入文件、完整提交、hash、许可、修改与 Swift 移植映射 |
| 真实接入 | 从现有入口到新增能力的调用路径，不是未调用的库或类型 |
| 行为与兼容 | 已通过的 AC、旧数据迁移、失败与取消路径 |
| 回归 | 对应自动测试、构建和适用的实际操作；未运行项及原因 |
| 改动范围 | 本批 diff、保留的既有改动、提交范围和回退限制 |

完成前审查重复逻辑、静默 fallback、吞错、死代码、未调用模块、权限提升、重复派发及测试遗漏。未取得真实模型或实际退出恢复证据时，将对应 AC 留为未验收，其他已验证内容可明确分批交付。

## 9. 完成记录

本表区分文档交付和产品实现。执行 Agent 每完成一批追加真实证据，不修改历史结果来套用新的通过结论。

| 日期 | 项目 | 状态 | 证据 |
| --- | --- | --- | --- |
| 2026-11-03 | 本执行手册与逐文件源码计划 | 文档已交付；未在此轮导入源码或修改产品代码 | [交付报告](../reports/2026-11-03-source-reuse-handoff.md)、[文档校验](../reports/assets/2026-11-03-source-reuse-handoff/document-validation.json) |
| 2026-11-03 | QR0 | 已完成：33 个可取得源码的文件逐项复核 git blob 与 SHA-256（0 处不一致），8 个待查文件全部读完并记录内容与依赖判断，T3-CAP 三份原文按固定提交导入，基线与工具链已记录 | [报告](../reports/2026-11-03-qr0-source-baseline.md)、[复核与基线证据](../reports/assets/2026-11-03-qr0-source-baseline/)、[来源清单](../../third_party/t3-executor-contracts/source-manifest.json) |
| 2026-11-03 | QR1 | 已完成（实际版本探测留待批次，见报告 §9）：能力快照与门控落地并接入调度器与执行器两侧，ToolAllowlist 改为快照投影，设备契约 v2 与派发筛选通过真实 Postgres 集成测试 | [报告](../reports/2026-11-03-qr1-executor-capability.md)、[文件哈希](../reports/assets/2026-11-03-qr1-executor-capability/files.json)、[跨语言夹具](../fixtures/executor-capability/snapshots.json) |
| 2026-11-03 | QR2 | 已完成（见报告 §8）：批准与派发意图同事务写入，派发意图有稳定 ID 且唯一约束，建任务按它查重，重启对账只推进未完成意图；两个断点用真实子进程退出验证，重启后仍只关联同一个任务 | [报告](../reports/2026-11-03-qr2-dispatch-intents.md)、[证据](../reports/assets/2026-11-03-qr2-dispatch-intents/evidence.json) |
| 2026-11-03 | QR3 | 已完成（技能目录留待后续，见报告 §8）：模块内容身份与指纹在 Swift 与 TypeScript 两侧对齐同一份夹具，安装记录持久化来源／指纹／授权能力／执行档位，旧记录按既有授权迁移，每次副作用前重新核对停用、授权与内容指纹；Pack 侧新增执行档位与 engines 门控，旧 Pack 按兼容规则读取 | [报告](../reports/2026-11-03-qr3-module-trust.md)、[证据](../reports/assets/2026-11-03-qr3-module-trust/evidence.json)、[跨语言夹具](../fixtures/module-trust/modules.json) |
| 2026-11-03 | QR4 | 已完成（超时与中断恢复仍无真实计时夹具，见报告 §8）：孙级回执先到直接父级，批次以回执身份去重并在同一事务里消费回执与写唤醒意图，重启不重复、普通进度不唤醒；快照补齐完整／部分／无变化／失败四态与跳过原因（含子模块 gitlink、稀疏检出、合并冲突），缺基线时本轮 Diff 明确报错 | [报告](../reports/2026-11-03-qr4-receipts-and-snapshots.md)、[证据](../reports/assets/2026-11-03-qr4-receipts-and-snapshots/evidence.json) |
| 2026-11-03 | QR5 | 已完成（跨进程 UDS 端到端、真实原生分叉与界面展示未做，见报告 §8）·补测：移交消费时间已接到真实调用路径：早到事件按会话身份有界暂存并回放一次、无身份进隔离区、溢出明确失败、关闭与代次变化后的迟到事件只记录；原生恢复与分叉分开协商，不支持时明确拒绝或走已授权摘要；上下文预算保护约束与未完成事项，估算 token 与模型上限分开表达；换会话写移交记录 | [报告](../reports/2026-11-03-qr5-sessions-and-budget.md)、[证据](../reports/assets/2026-11-03-qr5-sessions-and-budget/evidence.json) |
| 2026-11-03 | QR6 | 已完成（真实模型评测已补跑：连接冒烟、值班、完整任务、心跳→派发→执行四类，两个客户端全链路均有成功样本；多轮稳定性未做）：值班周期由员工＋日程版本＋规范化计划时间确定并只认领一次；每日预算在调用模型前拦下并给原因；同周期、等批准、执行中与同名任务四种重复都被拦下；被挡下的心跳不再消耗槽位 | [报告](../reports/2026-11-03-qr6-duty-budget.md)、[证据](../reports/assets/2026-11-03-qr6-duty-budget/evidence.json) |
