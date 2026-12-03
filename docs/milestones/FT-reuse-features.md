# FT：FredTalk 借鉴功能与完整交付计划

日期：2026-11-14。来源是用户指定的 [FredTalk 五项目报告](../reports/2026-11-14-fredtalk-github-projects.md)及本次“继续完成相关借鉴的功能、完善对应方案”的要求。

本计划接续已有功能，分别记录可直接修复的缺口与需要完整设计的新能力。用户现已按[整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)确认本地首版、可选个人服务器和团队／SaaS 后置；R96／ADR-070 已授权整体实施。FT 功能按下文验收，再纳入 [DSH2–DSH4](DSH-local-first.md)迁移，不能用两项兼容修复代替完整功能通过。

## 1. 目标与需求追踪

目标是让用户能交代一次工作、持续看到过程、检查真实产物，并在换员工、换会话或重启后继续。比较对象的宣传、星数和单个演示成本不作为成功标准。

| 编号 | 用户能得到的能力 | 需求追踪 |
| --- | --- | --- |
| FT1 | 核对实际执行器、模型、宿主和会话能力 | G2、R06、R18、R26、R72、R77、R78、R81、R84、R93 |
| FT2 | 项目规格及验收条件随工作进入上下文，交付有版本依据 | G3、R23、R24、R29、R71、R78 |
| FT3 | 工作未完成时也可查看阶段资料，失败后仍保留证据 | G3、R23、R27、R33、R55、R69–R71、R75、R91 |
| FT4 | 模块按需加载，停用后目录、权限和资源同步失效 | R26、R45、R73、R74、R84、R95 |
| FT5 | 视频制作有方案、样例、素材、成本和逐阶段结果 | G3、R02、R04、R23、R27、R40、R41 |
| FT6 | 多台设备连接同一宿主，查看、继续和处理待办 | R01、R03、R05、R18、R29、R82、R84 |

## 2. 已有基础及真正缺口

本轮按源码核对，避免重新实现已有工具和状态机。详细证据见[规格与产物审计](../reports/assets/2026-11-14-fredtalk-reuse-plan/spec-artifact-gap.md)及[模块审计](../reports/assets/2026-11-14-fredtalk-reuse-plan/module-gap.md)。

| 能力 | 已有基础 | 本轮发现的缺口 |
| --- | --- | --- |
| 执行器契约 | T3 参考契约、三态能力、身份／版本／传输校验 | 新壳连接投影较薄，不能完整呈现后端真实能力 |
| 任务规格 | 正式 run 的规则快照、ContextPacket、预算和 acceptance | 任务续聊漏带 acceptance；没有明确选定规格及逐项证据映射 |
| 中间产物 | 工具过程、文件和图片预览、内容校验、每轮快照 | 普通文件预览多为当前路径；学习状态未形成持久阶段资料包 |
| 模块生命周期 | R95 的本轮 lease、generation、停用撤权和调用取消 | MCP tools/list 使用旧静态 schemas，与即时撤权不一致 |
| 制作流程 | 脚本、工作流、媒体处理和部分图像工具 | 没有完整 OpenMontage Pack、方案／样例／成片的统一验收 |
| 远程入口 | 旧平台设备协议、共用前端、上游电脑实现 | 当前新壳未接完整个人云宿主与云电脑，不能靠开放本地端口代替 |

当前学习链已经区分正文、分布取帧、音轨、转写分页及实际交付模型的范围。FT3 在此基础上保存与展示证据，不再造一套学习充分性判断。

## 3. FT1：可核对的执行器与会话

执行身份复用现有 RelayExecutorCapabilitySnapshot 和原生会话映射。前端读取事实，不把上游界面的固定能力开关直接改成支持。

候选投影包含 Agent 类型、传输方式、所选模型、实际报告模型、运行宿主、原生会话是否可续接，以及能力证据状态。能力保持 supported／unsupported／unknown 等现行可核对语义，不从产品名称猜测。

用户更换 Agent、模型或宿主时，连接器检查是否能原生续接；需要新会话则发送有界交接材料，并保留旧会话。已有的服务商固定、未知结果保护和用量归属继续生效。

验收覆盖配置变化使旧探测失效、不同 Agent 同名模型不串会话、外部过程正确归属、能力未知不能显示为已验证，以及重连后事件补读不重复发送任务。至少三类适配器通过同一契约，平台限制分别记录。

## 4. FT2：项目规格、执行快照与验收依据

第一项兼容修复是在现有任务续聊中保留原子任务的验收条件。它使用原 run 的数据，不改变任务状态，也不能把原任务完成记录当作本轮已验收。

完整规格功能需要下列相连步骤，目标原文继续留在项目 Markdown 中；快照只证明某次工作使用了哪一版内容。

1. 通过所选项目的现有详情入口登记规格文件，明确必需约束或背景用途。只接用户选定的项目内 UTF-8 文件，不自动把整个 docs 目录拼进上下文。
2. 调用认领时固定项目、文件相对路径、内容 hash、选中需求 ID 与本次目标。排队、换员工和重试保留原依据；用户明确更新规格后产生新修订。
3. Scheduler、Bot、员工直聊和任务续聊使用同一上下文装配。复用 ContextPacket／ContextBudget；约束不静默截断，背景省略有记录，成功交付后才确认去重。
4. 在现有过程与文件预览提供本次规格引用表和验收记录。每项关联需求 ID、规格 hash、attempt、实际测试／审查证据及产物。
5. 测试退出 0 只证明该测试运行成功；没有对应证据的需求仍是未验证。模型自行填写 passed 不得提升宿主验收状态。

接口扩展优先复用 project.save、RelayAgentRequest、原 assignment 和调用记录。新增字段须兼容旧数据；未实现的平台明确拒绝，不能保存成功后静默丢失。R83 已收敛的导航保持，不恢复隐藏的独立项目管理页。

验收需从真实调用入口捕获上下文：同一项目跨四类会话收到同一规格；未选项目的聊天不会带入其他项目文件；路径越界、符号链接、缺失、编码错误及必需内容超限均可见。新执行器重新获得必要材料，旧版本与旧 attempt 的结果不能验收新规格。

## 5. FT3：可回看的阶段资料包

第一批面向资料学习和已有文件交付，复用现有 manifest、内容校验、CheckpointStore 与预览组件。它需要形成可打开的真实材料，不能只增加“处理中”文案。

每个资料包记录任务／attempt、阶段、来源、版本、产物引用、字节数、MIME 和 hash。分别标注已生成、已交付模型、已按声明标准核验及失败／部分状态；这些是证据属性，不是新任务状态机。

资料学习包包含来源与范围说明、已取得正文、保存的帧索引、可用转写／OCR、缺失部分和实际入库回执。原音视频不自动进入对外分发包；用户可以从现有生成文件入口打开阶段索引和附件。

普通产物新增受管内容快照，或由已存在的 checkpoint 提供按版本读取。旧路径回执继续兼容，并明确只有当前文件；同一文件 v1／v2 不互相覆盖历史证据。概览可以限量，完整清单必须有数量及分页。

回执生成与接收共用文件身份校验，补齐现有清单只列顶层、接收未复核 hash 等缺口。读取失败、缺失或超限必须作为具体失败记录；不能省略后宣称完整。任何新增失败路径都要先结算原调用，避免把已结束执行留成 running。

验收包括 25 帧可完整查到、转写失败仍保留图像证据、后台生成不自动算已读、取消和重启后可回看、跨会话访问拒绝、内容变化／hash 不符拒绝，以及普通 turn 完成策略保持不变。

## 6. FT4：按需模块与真实撤权

现有插件已会撤销本轮调用许可，第一项修复是让重新列出的工具目录同步反映该状态。目录与 tools/call 共用现有 lease／generation 判断，不维护第二份插件开关。

完整生命周期采用启用、运行、停止中、已停用和失败等明确状态；失败保存原因，不把设置开关已关当作进程已退出。模块再次启用需要新的有效版本／租约，旧租约不能复活。

上游 Vorssaint 区分立即停止工作和重启后释放已加载单例。Dravion 同样区分活动资源回收与进程内代码卸载，不把前者描述成内存已经完全释放。

资源按归属释放：专属子进程、定时器、监听和页面随模块关闭；共享 MCP 宿主在仍有其他使用者时保留。停用模块后新调用被拒绝，已运行调用按既定取消语义收尾，最终目录和 UI 从同一事实投影。

验收覆盖停用／卸载后的重新发现、旧 tools/call、pending 调用取消、版本更改与再次启用；无关模块继续工作。资源测试记录本次创建的 PID／监听与退出结果，不按进程名关闭用户应用。

## 7. FT5：视频制作 Pack

OpenMontage 提供制作流水线和结构化产物，可作为独立工具进程接入。Dravion 负责用户任务、阶段记录、审批和用量；Pack 负责其制作步骤与文件，不再拥有第二份产品任务权威。

首个完整样例包含需求与参考分析、概念方案、成本估计、脚本／分镜、少量样例、批量素材、剪辑合成和交付检查。每阶段保存可审阅文件，已完成材料在失败重试时继续复用。

费用估计附模型、时长、数量和价格来源日期，与实际用量分开。用户已有的预算和授权边界继续生效；研究报告中的单个 60 秒示例价格不作为固定报价。

按仓库既有源码规则，OpenMontage 的 AGPL 源码以独立 Pack／进程运行并保留来源声明；Vorssaint 的 GPL 工具也不混入 RelayCore。当前 FT4 修复复用 Dravion 自有租约机制。

验收先跑本地合成素材和可重现流程，再验证实际使用的生成服务。没有真实成片、素材权属与来源、阶段结果和完整费用证据，不标成视频制作已交付。

## 8. FT6：多端与个人服务器

T3 的多端入口与 OpenMausBot 的云电脑能力纳入 DSH4，复用同一宿主、同一工作区和同一业务库。手机或浏览器是客户端，不能让访问页面本身承担长任务。

先交付桌面连接个人实例及安全配对，后续在同一 API 上提供受限网页／手机入口。当前用户网页冻结规则如需调整，应明确修订 R18／ADR-029 及后续前端决定；本计划不悄悄恢复旧网页工作台。

验收包括本机关机后云任务继续、断网后重新显示原任务、重复点击不重复执行、审批内容与版本一致、设备撤销立即生效。依赖本机 WorkBuddy 或其他本机 App 的步骤，明确等待对应设备上线。

## 9. 来源与复用范围

下面是本轮固定的核对版本，均为资料与部分源码审阅，尚未代表完整导入或运行。逐文件 hash 见[上游证据](../reports/assets/2026-11-14-fredtalk-reuse-plan/upstream-source-review.json)。

| 项目 | 固定版本或现有入口 | 用途 |
| --- | --- | --- |
| T3 Code | third_party/t3-executor-contracts；既有 Q／QR 来源 | 身份、能力与副作用契约 |
| OpenMausBot | f9c25dd2400c62e7e322c894cef32b5203096cbf | 当前前端与候选电脑模块 |
| ThinkRail | 64784f1f1979f4186d34caa94234f8b849f2ee85 | spec 服务与模型上下文窗口配置参考 |
| OpenMontage | fecb9a1e3cc23ef84de30b272059457a427f16f8 | proposal／render 产物 schema 与制作流水线 |
| Vorssaint | 89d2626089d693bf0462ba29ea5d047d80c9da2e | FeatureRuntime 与模块开关的资源归属 |

Craft Anything 使用用户指定的 storytold/craft-anything，REA 已有上游目录。两者并入 FT3／能力平台的研究构建工具包，正式导入前固定兼容版本，安装、依赖、工具发现和一次真实调用分别验收。

## 10. 执行顺序、验证与完成记录

先修复现有链路中的验收条件丢失和工具目录过期，再按契约实现规格快照与阶段资料包。完整远程入口依赖云宿主阶段；视频制作 Pack 在工具和产物契约稳定后接入。

代码验证先执行对应 Swift 用例，随后编译宿主和仓库必要检查。Swift 单测遵守 60 秒硬超时；涉及界面新增时再执行隔离 App 的浅深色预览及点击验收。真实模型、真实平台写入与隔离夹具证据分别记录。

### 2026-11-14 本轮记录

本轮已完成源码差距分析、整合方案及两项兼容修复。TaskChat.swift 的两类续聊共用原子任务验收投影；LocalPluginLease 的工具目录和调用共用撤权判定。新规格模型、阶段资料包、完整视频 Pack 和个人云宿主尚未实现，不能由两项修复推断已完成。

TaskChatTests 的 25 项测试在 4.214 秒通过；LocalPluginMCPTests／LocalPluginCatalogTests 的 8 项在 0.480 秒通过，两个新增目录用例和三个新增续聊场景均包含其中。Debug 原生宿主及测试目标构建通过，隔离宿主的七项协议检查通过。npm run verify 的前置检查和类型检查通过，全量 Vitest 在 60 秒硬限制终止；未记为全仓通过。

完整命令、测试名、临时日志位置和源码 hash 见[机器验证记录](../reports/assets/2026-11-14-fredtalk-reuse-plan/verification.json)，关键原始输出见[长期保存的摘录](../reports/assets/2026-11-14-fredtalk-reuse-plan/verification-excerpts.txt)。人可读交付状态见[本轮报告](../reports/2026-11-14-fredtalk-reuse-plan.md)。本轮没有修改日常安装包。

用户随后已确认[完整方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)，整体 DSH 迁移及个人首版进入实施。完整规格快照与阶段资料包归入 DSH2，长期协作归 DSH3，个人服务器和安全配对归 DSH4；FT5 视频 Pack 保留独立交付条件。本次确认不改变上述兼容修复的测试结果，也不把其余功能预先记为完成。

同日 DSH0 已交付独立本地运行底座，固定源码构建、真实 profile 启停与运行控制的永久证据见[首批报告](../reports/2026-11-14-dsh-local-first-start.md)。该批尚未迁移现有前端、完整 MCP 或 FT 的规格／资料包等功能，FT 各项完成等级不随底座定向测试提升。

### 2026-11-15 本地规格、阶段资料与 DSH 插件

本批不再停留于两项兼容修复：项目规格、不可变阶段资料和逐项人工核对已经接入 Mac 当前界面及原生业务宿主；DSH 原生 bundle 安装／启停机制按用户追加要求保留。完整交付入口为[本批报告](../reports/2026-11-15-dsh-plugins-and-compatibility.md)，逐命令与 hash 在 [DSH 本批完成记录](DSH-local-first.md#2026-11-15-dsh-原生插件与本地兼容补齐)。

#### 实际完成范围

FT1 保留 DSH、Pi、Codex 的同一执行器事实契约。核心三态能力、身份、模型配置、恢复和用量回归通过；DSH／Pi 在线 `deepseek-flash` 文件及两轮续聊通过，Codex 本批为模拟协议／CLI 验证。Mac 与其他平台、原生 MCP 支持与未知状态分别保留，不从名字推定支持。

FT2 在现有 Bot 的项目详情登记规格文件、用途和需求 ID。`RelayProjectContext` 固定文本／hash／修订，四类调用入口共用原预算与装配；队列和重试保持原版，版本不同不合批。规格更新后新会话重新获得资料，未绑定项目的聊天不会带入其他项目文本。必需内容超限及不安全文件在发送前拒绝。

FT3 保存带 scope／attempt／规格修订的阶段包。来源、MIME、字节、hash、实际送达与部分失败均保留；25 帧清单可完整分页。普通文件取真实成功工具回执，旧副本与后续工作区内容独立。用户从“生成文件 > 阶段资料／规格依据”打开材料；逐项核对必须选本次真实证据，模型自报成功不提升人工状态。

FT4 继续使用原 Dravion 工具租约，另复用固定 DSH PluginManager、bundle、profile 与 pnpm。所有本地 DSH 会话共享选择，管理与真实执行进程互斥。官方 session-search 实际调用、停用后工具移除及本地 MIT fixture 的安装／卸载通过；不兼容包恢复原 manifest。新界面明确区分配置选择与实际组件状态，第三方宿主代码和官方页面依赖如实展示。

#### 新增验收与证据

下面只列本批 FT 相关用例。完整命令由统一 runner 保存，Swift 构建与 60 秒硬限内的测试分开执行。

| 用例 | 核对内容 |
| --- | --- |
| snapshotRejectsUnsafeOrUnreadableFilesAndPreservesExactContent | 规格文字不截断，编码／路径／缺失明确失败 |
| requiredTokenLimitsAndFramingAreAdmittedBeforeSending | 约束及包裹文字在发送前计入预算 |
| fourProductEntryPointsUseOneVersionAndUnboundChatStartsWithoutIt | 四种入口同版、未选项目隔离 |
| queuedMessagesKeepTheirVersionAndDifferentVersionsNeverBatch | 队列版本冻结与禁止跨版合批 |
| immutableVersionsAllFramesPaginationAndScopeChecks | 不可变版本、25 帧分页和 scope |
| nestedFilesSymlinksSecretsAndLimitsAreVisibleFailures | 嵌套清单、符号链接和凭据／体积拒绝 |
| uiCommandsPinSpecificationsRequireEvidenceAndRejectOldAttempts | 真实证据选择、用户核对及旧 attempt 拒绝 |
| evidenceFailureCannotKeepFinishedExecutionRunning | 资料保存失败仍结算已结束执行 |
| receiptReadsManagedReportAndRejectsChangedFiles | 按 hash 接受受管回执 |
| workspaceAliasesKeepAbsoluteToolPathsRelativeWithoutResolvingLeafSymlinks | DSH 新文件创建前的 POSIX 路径及叶子链接边界 |
| reads the real upstream plugin catalog through the desktop response contract | 官方 title union、registry:null、真实目录与两个按需官方安装目标 |

最新六组核心回归见 [core-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/core-verified/verification.json)。真实桌面／DSH／插件目录共 8 项 Node 与 5 项集成通过，见 [integration-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/integration-verified/verification.json)。全仓 `npm run verify` 的 59 个文件、663 项 Vitest 在 20.006 秒通过，取代前批超时的当前结论，见 [repository-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/repository-verified/verification.json)。

两个在线 DeepSeek 样例使用相同合成输入与用户要求，准确文件、口令、重复收件、同 native session 和阶段副本均通过。[对照 JSON](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-comparison.json)保存完整用量与四次计时；每种执行器仅一个两轮样例，不能推断长期质量或节省比例。

界面验收检查规格登记、工作区修改后原副本不变、需求从未验证变为用户核对通过，以及重载、浅深色和窄窗口。GUI 用真实原生宿主与合成执行器；官方插件界面用真实 DSH／pnpm。最终 Mac 包的专项记录归同一报告，不把合成界面样例标成在线模型。

最终签名包为 0.1.0（20261115154834），仓库外副本的七组专项和四组 GUI 全部通过；见[生产包记录](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/packaged-final/verification.json)及[界面记录](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/flow-verification.json)。资料 GUI 为 10.95 秒，插件 GUI 为 31.93 秒。启动瞬间的 500、插件长路径溢出和正式包的官方安装目标问题均已复现并修复；新增四例后全仓为 667 项 Vitest，通过记录见[最终全仓验证](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/repository-cleanup-verified/verification.json)。

按用户追加要求清理构建缓存后，当前发布包又通过独立 DSH 五轮界面验收。证据保存在报告目录，后续原生测试需先重新构建；源码、当前发布包、运行依赖及用户数据保留。

FT1–FT4 本地子项已有上述证据，仍不代表所有平台和完整开放模块生态交付。FT5 的 OpenMontage Pack、完整成片与成本证据未实现；FT6 的个人服务器、安全配对和多端入口未部署。两者继续保留原退出条件，本批没有扩大权限、推送或覆盖日常安装。
