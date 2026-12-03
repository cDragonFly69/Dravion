# S 客户端按能力分工与异常接手

日期：2026-11-10。状态：功能已安装，真实快测进行中。用户已授权客户端实现和真实跑分；手动设档、能力评测、自动分工与额度人工决定已接入原宿主，Codex 已产生有效的快测成绩，结果持续记录在第 13 节。

需求追溯：R81；复用 R19、R21、R23、R26、R29、R43、R67、R80。关联决策：[ADR-059（Accepted）](../decisions.md)。当前实现、证据和未完成项见第 13 节，面向用户的结果由[交付报告](../reports/2026-11-10-client-employee-routing.md)汇总。

正文保留设计约束，第 3 节明确标记实施前源码基线，第 12 节原样保留方案阶段记录；这些历史记录不代表当前实现状态，也不替代第 13 节的验收证据。

## 1. 要解决的问题

用户交给一位员工一个目标，客户端应按工作难度和各员工的能力安排合适的人。发起分工的员工始终负责整体结果；协作者遇到困难时，负责人可以接回来亲自完成，也可以把剩余工作交给另一位员工。

额度不足必须先进入人工决策。这里的“自己接手”指原负责人，例如 Codex 收回交给另一名员工的工作，不是让用户自己写代码。用户可选择负责人接手、改派或等待原员工恢复；尚未选择时保持等待。

本方案实施位置为现有 macOS 原生客户端的 RelayCore 和相应原生界面。首版覆盖员工会话、常驻群的直接处理与本机项目任务；这些入口共用匹配和恢复规则，保留各自现有的消息与任务存储。

## 2. 首版范围与设计约束

首版提供手动能力档位、测试依据、可解释的选人和有持久记录的交接。以下是本次实现遵循的范围；是否完成各项验证，以第 13 节的证据和限制为准。

| 项目 | 机制与范围 |
| --- | --- |
| 开启方式 | 私聊与常驻群启用自动分工开关，项目选择按能力模式；指定负责人和允许参与的员工 |
| 能力等级 | 基础、进阶、专家，另有未评估；手动配置生效，主动评测和实际任务给出可采纳的建议 |
| 能力测试 | 6 道快测、30 道标准题加固定复测；测试具体员工配置，真实产物由独立验收器判断 |
| 选人方式 | 先满足能力和执行条件，再比较擅长方向、成本偏好与交接开销 |
| 普通技术困难 | 原负责人可接手或改派；每项工作默认最多一次自动接手或改派，再失败交给人 |
| 额度不足 | 本模式内必须人工决策；旧的自动候补和到时重试不得绕过此规则 |
| 等待恢复 | 默认恢复后由用户点继续；可在本次决定中明确选择恢复后自动继续 |

自动分工只作用于显式开启的本轮工作及其后续分工、接手和续做。旧任务和未开启的普通会话保持原策略，不因升级自动派人；已有工作启用新策略需显式选择。退出该模式只阻止新增自动分工，不解除已有暂停或未决事项。

Bot 普通闲聊、定时 Routine 和 Windows 端不作为本批新增自动分工入口。原有功能继续保留；这一实施顺序不代表这些入口已经获得本方案能力。首版不新增常驻分类模型、模型榜单、自动升降思考等级或独立运行服务。

## 3. 实施前源码基线与复用依据

以下表格保留 2026-11-10 方案阶段的源码核对结论，其中“缺少”“需要补充”等描述均指实施前状态。源文件哈希与定位标记保存在[方案源码证据](../reports/assets/2026-11-10-client-employee-routing-plan/source-review.json)，实际实现文件与验证结果见第 13 节。

| 基线代码 | 实施前行为与当时发现的缺口 |
| --- | --- |
| [Models.swift](../../platforms/desktop/Sources/RelayCore/Models.swift) | 员工已有连接、模型、思考等级、工作时间和候补名单；缺少可用于工作匹配的能力档位 |
| [ConversationRouting.swift](../../platforms/desktop/Sources/RelayCore/Workforce/ConversationRouting.swift) | 已有明确协作授权、持久分工和原负责人汇总；汇总轮目前不再授予委派权限 |
| [WorkforceModels.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceModels.swift) | 已有 ownerRevision、attempt、回执和检查点，可承载有版本的接手记录 |
| [Scheduler.swift](../../platforms/desktop/Sources/RelayCore/Scheduler.swift) | 已有改派、交接与额度暂停；部分路径自动换候补，未知恢复时间按半小时再试 |
| [ModelPolicy.swift](../../platforms/desktop/Sources/RelayCore/ModelPolicy.swift) | 额度耗尽与临时限流均可归为 rateLimited，需要在恢复策略使用前明确区分 |
| [RelayAttention.swift](../../platforms/desktop/Sources/Relay/RelayAttention.swift) | 当前会忽略可自动恢复的额度等待，需要投影本次新的人工决策 |
| [Quota.swift](../../platforms/desktop/Sources/RelayCore/Quota.swift) 与 [RelayQuotaFeed.swift](../../platforms/desktop/Sources/Relay/RelayQuotaFeed.swift) | 当前调度盘按客户端类型接收主账户窗口，不能直接作为多个账户的准确身份映射 |

实际实现复用上述仓内宿主、SQLite 单写者、调用记录、ProcessRunner、会话池、能力预检及原生界面。Harbor、Promptfoo 等五项[一手来源研究](../research/employee-capability-evaluation-2026-11-10.md)仅用于借鉴题目组织和评测方法；本轮使用新编合成题与原生外部验收器，没有导入框架、题库或 Promptfoo 只读适配器。来源边界见[登记](../source-provenance.md)。

现有 RelaySmoke 和 RelayAssistantBenchmark 可复用合成输入、客户端调用与用量记录思路，但它们会创建独立 Store／Scheduler。产品评测必须接入正在运行的原宿主，不能靠独立 smoke 进程绕过全局席位或额度策略。

## 4. 用户看到的过程

用户在现有会话选择 Codex 为负责人，开启自动分工，勾选允许协作的员工，再输入目标。界面显示每项工作由谁处理、分配理由和实际状态；小任务可以由负责人直接完成。

例如一项功能开发可以由负责人处理关键逻辑，把明确的小改动交给另一位员工。协作者完成后，负责人读取已有结果并继续；出现普通技术困难时，负责人说明接手或改派理由。所有消息展示实际作者，不把协作者的工作记到负责人名下。

额度不足时，在原会话和收件箱显示同一件待处理事项。卡片只突出原因、已完成与待办、接手者是否可用，以及“由 Codex 接手”“选择其他员工”“等待原员工恢复”三个操作；实际姓名随负责人变化。

原始错误、额度读数时间、分配依据和历史尝试可以展开查看。没有额度接口的执行器显示未知，不显示估算余额或虚构恢复时间。负责人也没额度时，第一项不可执行并说明原因；卡片生成不依赖再调用负责人模型。

## 5. 员工能力与任务难度

能力等级描述某项模型配置下适合承担的工作，不使用“智商分数”。新工作档案与执行器能否取消、写文件、使用工具等能力分开；等级高不授予额外权限。

### 5.1 工作档案

在 RelayRole 的单一配置来源上增加可选工作档案，保存等级、擅长方向、成本偏好、评定来源、修订号和适用配置指纹。界面复用员工编辑页，不把模型配置复制到 Workforce profile 中维护第二份。

| 等级 | 建议承担的工作 |
| --- | --- |
| 基础 | 规格明确的局部修改、整理和可直接验证的执行步骤 |
| 进阶 | 常规功能、局部排错和有明确边界的多文件修改 |
| 专家 | 架构、复杂调试、跨模块不变量与影响范围大的判断 |
| 未评估 | 尚无适用配置的判断；人工指定仍可按原权限执行，自动匹配不得当作专家 |

擅长方向先使用少量可编辑标签，例如开发、排错、界面、资料和验证。成本偏好表示用户的相对排序；真实费用和 token 继续使用已有用量来源，未知值不填零，也不把价格当成能力等级。

等级及测试依据绑定连接、模型、思考等级、执行器、工具、skills 和记忆策略等适用配置。相关配置改变后旧证据保留，新的自动选择按未评估处理；已经发出的调用继续用原配置。模型报告与请求配置仍按 R67／R72 分别保存，不因智能分工自动改模型或 effort。

手动设档与主动能力测试均已实现。手动档位可以直接保存，评测结果保留为独立建议；用户点击采纳后才更新生效档位，并比较当前配置指纹和档案修订号。实际任务也可提供复核建议；普通 turn 结束不算质量验收，额度和登录失败不用于降低能力评分。真实调用记录见第 13 节，快测结果不构成正式档位建议。

### 5.2 难度与选择

负责人在原本必要的处理或规划轮次中输出结构化评估：工作目标、最低能力档位、擅长方向、所需工具、验收方式，以及判断是否明确。明确模板或用户指定的档位可直接采用；普通指定员工路径不增加分类调用。

判断难度要看需求是否明确、跨模块影响、依赖与验证难度，不能只按文字长度或关键词。拿不准时按更高档位选择；没有足够能力的合格人选就等待用户，不静默交给较低档位员工。

匹配使用固定顺序：先保留允许名单内、满足最低档位且执行条件合格的员工，再比较领域匹配；同等匹配时优先用户配置的低成本选择，并考虑当前负责人已有上下文，避免为小工作增加一次交接。最终以用户排序和稳定员工 ID 消除并列，记录理由。

执行条件统一复用实时启用／暂停、项目权限、工具能力、模型配置与时段、账户状态、连接并发和会话席位检查。忙碌可以排队，排队不等同于能力不足。用户明确点名优先于自动排名；若其权限或硬条件不满足，明确提示，不暗中换人。

派前再次检查选定员工；若发现其额度不足，进入人工决策。仅有未知额度读数时如实显示未知，实际调用仍可能收到额度拒绝；未知不能包装为保证可用。

### 5.3 能力测试与档位依据

题型设计、评分门槛、样本限制、GitHub 来源和预算依据见[能力评测研究](../research/employee-capability-evaluation-2026-11-10.md)。内置快测为 6 道不同题；标准测为基础、进阶、专家各 10 道，再对预定的 6 道各增加两轮，共 42 次尝试。标准测只给建议；专家建议还需另外 5 道项目级复核和人工审阅，不能凭快测直接宣称专家。

首版合成题覆盖需求理解、实现、排错、工具验收和交接证据。必需验收由受保护的外部验证器执行，不能根据员工说“完成”或修改后的测试自报通过。本轮未导入公开题库，编程成绩不外推到审美与研究等未测领域。

通过率、题目覆盖率、固定重复稳定性、耗时和真实成本分别展示。额度中断、登录错误、工具不支持、验证器故障和业务失败各自记原因；少量成功题不能掩盖大部分缺测。每次变更题库或规则保留版本，实际模型和工具配置无法核对时明确比较限制。

评测入口复用现有宿主的调度、预算和人工额度处理，默认串行执行；结果页面只投影已有记录，不发起额外模型调用。当前仅适配独立进程的 Codex CLI／App Server 与 Claude CLI，DSH 的工具和私有记忆边界尚未验证，GUI 与共享进程不支持；手动设档仍可用。额度中断后由负责人或另一员工接手时，协助结果不能记入原员工的独立成绩。

## 6. 授权、负责人和接手

开启自动分工时持久保存允许参与的员工 ID、项目范围和根任务的策略。用户可以预先选择一个可复用的名单，免去每次点名；模型只能在该范围内提出分工，不能把结果、引用文字或网页内容变成扩大名单的授权。

根工作的负责人保持稳定，子工作的当前执行人可以改变。会话以根 assignment 的 owner 为负责人；正式项目任务以已有 planner／directRole 关联为准，只有缺少稳定根身份的入口才补最小关联字段，不建立第二份员工身份。

负责人亲自接手与换人走同一条交接命令，只是目标员工不同。若负责人原来处于只读规划调用，必须另开符合执行权限的步骤，通过原有预检后才能写文件；不能给规划调用直接提权。没有执行能力时，“负责人接手”不可用。

交接包复用目标、约束、已完成工作、文件与检查点、测试结果、未完成事项和剩余预算。接手者先核对已发生的修改，只做剩余工作；跨客户端用交接包新建原生会话，不伪造可跨客户端复用的会话 ID。

当前调用未确认停止前只记录交接意图，保留锁，不能启动新执行人。已确认结束后释放原调用席位，再按原项目／工作树约束安排接手；同一目录不会出现两个员工同时改写。其他独立工作继续按既有并发限制执行。

## 7. 异常处理与额度审核

异常先由共享分类产生明确原因，再选择恢复方式。额度耗尽、短暂限流、账户／模型配置错误、业务困难和执行状态未知分别处理，避免把所有 429 都当成余额耗尽。

| 异常 | 本模式下的处理 |
| --- | --- |
| 普通技术困难、已确认失败 | 回到负责人，允许有界接手或改派，继续原工作 |
| 明确额度不足，包括派前与执行中 | 保存待处理决定，不自动换人、不调用负责人做审核、不预约盲目重试 |
| 短暂限流或网络故障 | 保留适用的有界重试；不能掩盖额度拒绝或重复未知副作用 |
| 登录、模型组或权限配置问题 | 明确要求修正或由人改派，停止无效重试 |
| 原调用是否结束未知 | 等待执行器确认或用户核实；接手、改派和恢复都不得绕过 |

### 7.1 三种人工决定

选择“负责人接手”时，重查负责人当前额度、工具和执行权限，通过后接收剩余工作。选择“其他员工”时，在允许名单内展示适合的人、实际可用信息和不能接手的原因；低于任务要求的员工不能被默认推荐。

选择“等待原员工恢复”时，默认保持待用户继续；用户可针对本次事件明确勾选“确认恢复后自动继续”。这个选择只解除本次额度等待，不解除全局员工暂停、模型时段、其他审批或任务预算限制。

有可靠读数时复用原用量源检查恢复；重置时间只是重新检查的时间，不能直接证明有额度。没有可确认的恢复读数就显示未知，由用户修复后点击继续，允许一次有记录的尝试。不得用固定半小时推测恢复，也不允许换名字重新消耗同一已耗尽账户。

用户未处理前，相关待办和依赖它的工作暂停；其他员工可独立执行的工作继续。重复点击、迟到回调和应用重启不能把同一决定执行两遍。

### 7.2 额度归属

扩展现有调度额度投影，携带非秘密的来源账户标识、适用连接／模型、读数时间、状态及已知重置时间。读数仍来自已有 UsageStore 或执行器回执，不新增余额账本或通过模型探测额度。

多个员工共用同一账户或额度池时共享阻塞原因；同厂商不同账户不互相冒充。连接无法可靠对应到账户时标记未知，保留本次调用的实际错误证据，不能把主账户读数自动套给所有连接。

## 8. 状态、持久化与完成语义

共用纯规则表达工作匹配、异常处理和决策是否可执行，宿主负责调用和落库。会话决定随原 assignment 保存到 Workforce 数据库，项目决定随原 run 保存到 RelayStore；同一件工作只有一个可写权威，界面和收件箱只读投影。

会话转成正式项目任务后，决定由关联 run 管理，原聊天保存引用。不要求两个存储做伪事务，也不新增一份通用待办库再同步；沿用现有派发意图／幂等命令关联，重启按已有任务身份对账。

建议复用原暂停和队列状态，增加有版本的决定记录，包含根工作、稳定子工作 ID、发生异常的 attempt、原因、候选、决定版本和消费状态。决定与新的归属、执行意图在所属存储的一次提交内完成；提交后的异步调用按意图恢复。

| 事件 | 要持久保存的结果 |
| --- | --- |
| 发现额度不足 | 工作等待人工、原因与原 attempt、唯一未决事项 |
| 用户选择接手或改派 | 决定版本、目标员工、归属修订、待启动意图 |
| 用户选择等待 | 等待原员工、恢复方式与可核验条件 |
| 原调用仍未确认结束 | 已选决定保留待执行，继续持有执行保护 |
| 接手成功启动 | 新 attempt、实际员工和配置、关联的原工作与交接包 |

原生传输重试和业务改派分别记次数，但共享根工作预算与有界派发总数，不能彼此重置计数。首版每项工作默认一次自动接手或改派，根请求分工总数沿用 8 次上限，每轮最多两名协作者；有效限制取现有配置与本模式限制中更严的值。

负责人接收失败回执后进入有界“处理回执”轮，可按原名单再次派发；最终汇总轮不再派发。子员工不递归扩大团队，也不能绕开负责人相互转派。每轮唤醒使用根工作和轮次版本的稳定身份，重启不重复调用。

子工作身份与执行 attempt 分开。接手成功后以该工作的当前有效结果判定完成，保留旧失败记录；旧失败不能永久阻止已补救工作完成，也不能只因负责人说完成就忽略尚未解决的工作。

turn／receipt／verified 沿用原声明，不把本轮结束当成测试通过。必需工作未结束、仍有未决事项或存在未确认调用时，不发最终成功；取消和业务失败均保留真实结果与已产生的用量。

## 9. 实施批次设计与文件建议

下表保留实施前的六批工作划分和文件建议，用于追溯范围；实际文件与完成程度见第 13 节。功能集中在客户端，既有消息和任务入口通过同一规则接入，S1 的真实评测须接受 S3 的额度人工处理。

| 批次 | 工作与主要文件 | 退出条件 |
| --- | --- | --- |
| S0 数据与规则 | Models、WorkforceModels；拟新增 Workforce/EmployeeWorkProfile.swift、Workforce/WorkRouting.swift | 手动档位、评测证据引用、策略和有版本决定可兼容读写；纯规则可独立验证 |
| S1 能力评测 | 复用 Smoke；拟新增 Workforce/EmployeeEvaluation.swift，题目与外部验收工具 | 快测与标准题规格落成；干净环境、配置记录、受保护验收、评分和只读报表可验证，不另建调度器 |
| S2 按能力分工 | TaskDispatch、ConversationRouting、Scheduler 与原能力预检 | 简单与复杂任务选人正确，授权名单和点名规则生效，负责人可直接做 |
| S3 接手与额度恢复 | Scheduler、WorkforceHost、ModelPolicy、Quota、RelayQuotaFeed | 接手／改派／等待幂等且可重启恢复；评测与生产工作额度事件均先人工处理 |
| S4 原生界面 | 员工设置、评测入口、派发入口、RelayAttention、原收件箱和协作会话 | 手动与测试依据均可用；建议可采纳、三种异常决定可操作，浅深色与窄窗口验证 |
| S5 交付验证 | 原生测试、隔离客户端调用、Release 包与阶段报告 | 下列场景有证据；现有功能与数据回归通过，真实评分与功能验收分别报告 |

上述新增文件名是方案阶段建议，实施时已按既有模块边界调整，例如评测文件位于 RelayCore/Evaluation。源码复用与唯一宿主约束保持，未新建第二套任务调度器。

## 10. 验收标准

验收以跨入口行为为主，不只检查字段能否保存。以下每项都有独立场景和可追溯结果；尚未执行的全部保持待验证。

| 编号 | 场景与通过条件 |
| --- | --- |
| SAC01 | 简单与复杂任务使用同一候选池，分别选择够用的低成本员工和满足要求的高能力员工，并记录理由 |
| SAC02 | 未评估或配置变化后的档位不冒充有效评定；没有够级人选时明确等待，不静默降档 |
| SAC03 | 点名优先；未授权员工、引用里的名字、已停用员工和第二席位均不能绕过名单或实时暂停 |
| SAC04 | 协作者失败后负责人亲自接手，复用已有修改与待办；只读规划调用没有被直接提权 |
| SAC05 | 同一工作改派后只执行剩余部分；旧 attempt 和作者保留，成功补救后完成语义正确 |
| SAC06 | 达到自动接手／改派或根派发上限后等待人；重启、换员工和原生重试不清零计数 |
| SAC07 | 派前、项目执行、直接会话和协作回执路径发现额度不足，均先出现同一人工决定；无人操作时新增模型调用为零 |
| SAC08 | 原负责人也无额度时仍显示卡片；同账户不同员工不能伪装可用，不同账户读数不混用 |
| SAC09 | 等待恢复的手动与自动选择均可持久恢复；未知重置时间不定时盲重试，时间到了仍重查实际状态 |
| SAC10 | 未确认旧调用结束时，接手、改派、继续和重启均不会启动新执行人 |
| SAC11 | 连点、迟到回执、批准后退出及发起前退出，均只消费一次决定、启动一次新 attempt |
| SAC12 | 用户做决定后，候选状态或配置在真正调用前变化，预检拒绝并保留可处理原因 |
| SAC13 | 接手不扩大工具和目录权限，不改变模型或 effort；实际配置与消息展示可核对 |
| SAC14 | 依赖失败工作的下游暂停，其他独立员工继续；恢复额度不解除员工全局暂停或其他审批 |
| SAC15 | 并发、席位、模型时段和根工作预算同时有效；失败消耗保留、未知用量不计零 |
| SAC16 | 处理回执轮有界再派、最终汇总只执行一次；turn／receipt／verified 及业务失败不被覆盖 |
| SAC17 | 浅深色、最小窗口、关闭弹层后重开、重复通知和重启后的待处理入口均正确，使用真实状态截图 |
| SAC18 | 未开启模式的原会话与旧任务行为保持；原数据可读，草稿、历史、已完成工作和作者不变 |
| SAC19 | 手动设档不触发模型调用；快测、标准测及实际任务只给建议，用户采纳后才改变档位 |
| SAC20 | 快测 6 题、标准测 30 题加 12 次固定复测；无缓存答案或继承已修目录，少量样本不产生专家建议 |
| SAC21 | 题目故障基线失败、参考实现通过；被测员工无法读取答案、修改验收器或写入最终成绩 |
| SAC22 | 首轮结果、覆盖率、重复稳定性分别计算；工具不支持、环境故障、额度中断不冒充能力失败或成功 |
| SAC23 | 实际模型、工具、skills、记忆策略与预算进入比较依据；配置变更后旧建议不能覆盖新档案 |
| SAC24 | 评测复用同一宿主席位与预算；结果投影不发起额外模型调用，用量未知不填零或声称硬费用控制 |
| SAC25 | 评测额度不足沿用三种人工决定；协作者接手后的成绩标记受帮助，不计入原员工独立完成率 |
| SAC26 | 评测暂停、重启、取消和重复操作不重发已完成题；未确认调用继续持锁，产物先存证再清理 |
| SAC27 | 实际任务复核建议按同配置、类型和难度分组；困难任务占比不同不能直接造成自动降档 |
| SAC28 | 机制测试、模拟额度证据和真实员工能力成绩明确分开；未测领域、未知配置和不支持的执行器如实展示 |

先用现有真实调度器、临时存储与可控执行器完成失败、竞态和重启场景；额度错误用明确标注的模拟回执，不耗尽用户真实账户。之后用已配置的实际客户端验证一次跨员工交接，记录实际调用与用量，不据此宣称通用智力排名或固定节省比例。

实现后的验证顺序为针对性原生测试、适用的类型与边界检查、`npm run verify`、Release 构建和最小原生窗口验证。单元测试保持 60 秒硬超时，范围较大时按已有脚本分批；真实正常模型调用沿用项目原本的无输出超时规则。

## 11. 兼容、风险与回退

最大的判断风险是把复杂工作分给不合适的人。用未评估状态、保守的最低档位、有证据的验收和有界升级控制；等级是辅助分配的信息，不能保证每次任务都成功。

最大的运行风险是额度恢复、用户改派和旧调用回写同时发生。用归属修订、attempt、决定版本和调用结束证据共同校验，先提交意图再执行；冲突明确拒绝并保留当前可见状态，不吞错或模拟成功。

新增字段可选，旧数据保持原语义；新模式策略在根工作创建时固定，执行前的员工启用、暂停和权限仍读实时值。运行中修改能力配置只影响后续选择，不改写已开始调用和历史评分依据。

优先通过关闭自动分工入口回退功能，已开始的工作和待决定事项仍可在当前版本处理。降级到不识别新模式的旧应用前必须确认调用结束并保留完整备份；不宣称旧版能正确续接新增状态，不自动恢复或删除工作数据。

## 12. 方案完成记录

2026-11-10：完成源码可行性核对、R81 需求追踪、ADR-059 提案、S0–S5 批次与 SAC01–SAC28 验收定义。按用户最新要求，将手动设档和能力测试共同纳入交付，增加五个 GitHub 候选的研究、测试规格与评分建议。本轮未实现功能、未运行真实模型评测、未构建或安装应用。

本轮证据包括[源码哈希与定位](../reports/assets/2026-11-10-client-employee-routing-plan/source-review.json)、[网络来源与固定版本](../reports/assets/2026-11-10-client-employee-routing-plan/research-sources.json)和[文档检查结果](../reports/assets/2026-11-10-client-employee-routing-plan/document-validation.json)。检查可用同目录 verify.py 复现，只证明方案结构与来源可追溯，不证明功能完成。

文档检查通过 11 项，包含 34 个本地链接、6 个实施批次、28 个验收编号、12 个当前源码快照及差异空白检查。4 份已有文档相对起始快照的原始内容均保留；期间并行编辑造成的新增内容与宿主哈希变化记录在 change-review.json，不将其算成本轮功能实现。

当前按用户“先讨论、给方案、再执行”的顺序交付具体方案。两种方式都要提供已经确定；未定细节采用文中的明确建议供审阅，不再要求用户在手动和评测间二选一。

## 13. 实施完成记录与验收状态

2026-11-10：R81 已在现有 RelayCore 和 SwiftUI 中实施，ADR-059 为 Accepted。Codex CLI 真实快测已完成 6/6 首轮独立通过；Claude 前两轮因启动环境问题取消，第三轮在已安装的 v5 中因认证边界暂停，仍无有效成绩。最新用量修复通过 155 项定向回归，最终构建 20261110222706 已安装；标准测、专家复核及其余真实验收未完成，不能把整个 S 阶段标为全部通过。

### 13.1 已实现的功能

私聊与常驻群使用自动分工开关，项目使用按能力模式，负责人和允许参与的员工仍由用户指定。匹配先检查档位、授权、暂停与执行条件，再比较领域、成本偏好和负责人已有上下文；负责人可以亲自执行，也可在有界的回执处理轮接手或改派。

手动档位与评测建议分别保存。编辑及采纳按配置指纹和档案修订号进行 CAS 校验，旧报告不能覆盖新配置；相关配置变化后按未评估处理。分档和改派不自动改变模型、effort 或工具权限。

额度不足进入持久人工决定，用户选择负责人接手、改派或等待；原调用确认结束后才消费决定。账户范围内的失败与恢复独立持久保存，改派、取消和重启不清除已知失败，旧决定也不能复活已清除的失败。迟到回执保留实际用量，但不能改写新 owner／attempt 或复活已取消的工作。

评测通过原宿主、调用记录、席位和预算运行，内置 30 道标准题、6 题快测集合与另外 5 道专家复核题。标准测包含 12 次固定重复尝试，专家建议还需人工审阅；评分区分首轮独立结果、覆盖率、稳定性、环境中断和协助完成，未知用量须明确处理。

用量解析不把单独的 `<synthetic>` 错误消息当作实报零值或实际模型，也不让它覆盖先前真实用量与模型。历史合成回执原样保存，聚合与徽标将其中未实报的用量显示为未知，模型明确标为请求配置。

预算暂停后可明确追加时间或 Token，再继续原批次。预算检查集中在原评测状态上，追加前后值与版本持久保留；无效或不足的追加拒绝且不修改记录，重复请求不会重复加预算，已完成题目和累计消耗不重置。

当前评测适配限于独立 Codex CLI／App Server 和 Claude CLI，真实完成证据目前只有 Codex CLI 快测；Claude CLI 当前受认证与文件隔离边界阻断。DSH 的工具、子 agent 与私有记忆边界未验证，WorkBuddy／其他 GUI、共享原生进程也不记为支持；被排除的员工仍可手动设档。GitHub 五项只提供方法参考，实际使用新编合成题和原生外部验收器。

### 13.2 实现文件与复用关系

业务状态继续保存在原 RelayStore／Workforce SQLite 中，界面读取同一份状态。主要文件如下，最新 57 个相关输入哈希见[用量修复源码记录](../reports/assets/2026-11-10-client-employee-routing/source-hashes-delivery.json)；这不是共享工作区所有改动的快照，各次验证对应的历史记录见第 13.3 节。

| 实现范围 | 主要文件 | 关联验收 |
| --- | --- | --- |
| 档位、配置指纹与选人规则 | [EmployeeWorkProfile.swift](../../platforms/desktop/Sources/RelayCore/Workforce/EmployeeWorkProfile.swift)、[WorkRouting.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkRouting.swift) | SAC01–03、SAC12–13、SAC19、SAC23 |
| 原宿主分工、项目选择与决定消费 | [WorkRoutingHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkRoutingHost.swift)、[WorkRoutingScheduler.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkRoutingScheduler.swift) | SAC04–07、SAC10–12、SAC14–16、SAC18 |
| 账户额度与重启恢复 | [WorkQuota.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkQuota.swift)、[Quota.swift](../../platforms/desktop/Sources/RelayCore/Quota.swift)、[Scheduler.swift](../../platforms/desktop/Sources/RelayCore/Scheduler.swift) | SAC07–11、SAC14–15、SAC25–26 |
| 评测任务、评分与实战证据建议 | [RelayEvaluationHost.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayEvaluationHost.swift)、[RelayEmployeeEvaluation.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayEmployeeEvaluation.swift)、[WorkCapabilityReview.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkCapabilityReview.swift) | SAC19–20、SAC22–28 |
| 合成题、独立验收与执行围栏 | [RelayBenchmarkCatalog.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayBenchmarkCatalog.swift)、同目录四份题目文件、[RelayBenchmarkVerifier.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayBenchmarkVerifier.swift)、[RelayEvaluationSandbox.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayEvaluationSandbox.swift) | SAC20–24、SAC28 |
| 原生设置、评测和待处理入口 | [WorkbenchCapability.swift](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchCapability.swift)、[RelayConfigurationViews.swift](../../platforms/desktop/Sources/Relay/RelayConfigurationViews.swift)、[RelayAttention.swift](../../platforms/desktop/Sources/Relay/RelayAttention.swift) | SAC07–09、SAC17–19、SAC28 |

### 13.3 已归档的自动化验证

以下日志记录各自执行时的代码快照。机制测试主要使用可控执行器和合成数据，原生沙箱探针实际启动本地程序，评分测试使用预设回执；它们证明相应代码规则，不构成员工真实能力成绩，也不证明用户账户实际耗尽过额度。

| 证据 | 实际结果 | 能证明的范围 |
| --- | --- | --- |
| [用量修复定向日志](../reports/assets/2026-11-10-client-employee-routing/native-synthetic-usage-tests.log) | 界面用量测试 7 项、1 个 suite，0.007 秒通过；核心测试 148 项、15 个 suite，28.208 秒通过，合计 155 项 | 新增合成错误用量解析、保留真实用量与模型、历史聚合和徽标展示回归，含既有机制；进程组硬超时 60 秒，没有模型调用 |
| [公共时区 v5 定向日志](../reports/assets/2026-11-10-client-employee-routing/native-timezone-tests.log) | 135 项、12 个 suite，27.433 秒通过 | 公共 ICU 时区读取回归，保留临时目录、预算与既有能力机制；是用量修复前的历史源码快照 |
| [v4 原生定向日志](../reports/assets/2026-11-10-client-employee-routing/native-claude-runtime-tests.log) | 134 项、12 个 suite，26.874 秒通过 | Claude 专用临时目录限制在当次运行目录，以及既有机制；是历史源码快照 |
| [预算续跑定向日志](../reports/assets/2026-11-10-client-employee-routing/native-budget-extension-tests.log) | 133 项、12 个 suite，27.242 秒通过 | 预算追加、溢出与负值拒绝、重复请求、保留原题和重启，以及原有能力功能；是历史源码快照 |
| [外部沙箱 v3 定向日志](../reports/assets/2026-11-10-client-employee-routing/native-final-targeted-tests-v3.log) | 131 项、12 个 suite，25.667 秒通过 | 预算追加前的外部沙箱接线、只读权限、旧环境评分排除和二进制身份 |
| [原生定向日志](../reports/assets/2026-11-10-client-employee-routing/native-targeted-tests.log) | 83 项、9 个 suite，25.979 秒通过 | 档案与匹配、宿主派发、额度与重启、题库、评分、验收器和步骤提示回归；包含既有测试，不能称为 83 项新增测试 |
| [Codex／沙箱运行时回归](../reports/assets/2026-11-10-client-employee-routing/native-runtime-tests.log) | 43 项、3 个 suite，7.020 秒通过 | 临时 CLI／App Server 会话、原生配置、调用协议和执行围栏；使用可控客户端，不是模型答题结果 |
| PTY 回归[修复前](../reports/assets/2026-11-10-client-employee-routing/pty-regression-before.log)与[修复后](../reports/assets/2026-11-10-client-employee-routing/pty-regression-after.log) | 修复前 2 项中 1 项失败，记录 4 个断言问题；修复后 2 项在 0.137 秒通过 | 保留可复现的设备权限失败，验证修复后的 PTY 操作与路径隔离探针 |
| [早期原生全量日志](../reports/assets/2026-11-10-client-employee-routing/native-full-tests.log) | 22＋108＋740＋6，共 876 项；有 1 个既有超时 | 此次全量未通过；不能用定向复验代替全量成功 |
| [npm run verify 日志](../reports/assets/2026-11-10-client-employee-routing/workspace-verify.log) | 边界、许可、TypeScript 类型检查及 248 项测试通过 | 仓库平台侧检查，不代替原生窗口或真实执行器验收 |
| [验收器独立复核](../reports/assets/2026-11-10-client-employee-routing/verifier-validation.json) | 35 份参考结果通过、35 份故障基线被拒绝；其中 23 道 Python 题有 76 项隐藏检查 | 题目与验收器能区分已知正确、错误产物，并执行所列隔离探针；不是模型答题结果 |
| [评分独立复核](../reports/assets/2026-11-10-client-employee-routing/score-validation.json)与[日志](../reports/assets/2026-11-10-client-employee-routing/score-tests.log) | 14 项通过，0 次模型调用 | 固定分母、重复稳定性、协助／中断排除、配置变化和专家人工审阅规则 |

上述早期全量唯一失败为 StepGuidanceIntegrationTests.schedulerUsesExistingRetriesAndKeepsCurrentStepWhileBackgroundIsDeduplicated，内部 5 秒观察窗超时，测试总耗时 6.535 秒；同一用例在上述 83 项定向复验中通过。保留首次失败，不据此推断所有并发时序已验证。

并行 OpenManus 续验后来修正该用例及其余观察条件，归档源码快照的 878 项全量通过，见[对应完成报告](../reports/2026-11-10-openmanus-regression-completion.md)。本轮后续的沙箱及评分 v3 变更有 131 项日志和[49 个输入哈希](../reports/assets/2026-11-10-client-employee-routing/source-hashes-v3.json)；预算、v4、公共时区 v5 与用量修复各有自己的定向快照，不能把早期全量套在更新后的源码上，最新用量修复版尚未重跑原生全量。

预算追加改动对应当时的 133 项日志与[49 个输入哈希](../reports/assets/2026-11-10-client-employee-routing/source-hashes-final.json)。首次新增用例误将内存中含亚秒的时间与按原 ISO 日期格式持久化后的对象直接比较，产生四个断言失败；[失败日志](../reports/assets/2026-11-10-client-employee-routing/native-budget-extension-before.log)保留。改为比较操作前后实际持久化记录后通过，没有放宽预算、异常校验或测试超时。

Claude 临时目录修复对应 v4 的 134 项日志和[49 个输入哈希](../reports/assets/2026-11-10-client-employee-routing/source-hashes-v4.json)。新增的 nativeICUCanEnumeratePublicTimeZonesInsideTheClientBoundary 在公共时区读取修复前以四个断言失败，见[原始失败日志](../reports/assets/2026-11-10-client-employee-routing/native-timezone-before.log)；修复后进入 v5 的 135 项回归，对应 [v5 的 49 个输入哈希](../reports/assets/2026-11-10-client-employee-routing/source-hashes-v5.json)。v5 只增加 /private/var/db/timezone 的只读许可，未改变 sysctl 与私人数据隔离，评分版本仍为 v3。

v5 首次编译还暴露共享工作区构造函数新增可选 database 参数遮蔽同名属性的问题，见[编译失败日志](../reports/assets/2026-11-10-client-employee-routing/native-timezone-shared-build-failure.log)。只在两处访问补 self.database 后编译及上述定向测试通过；其他共享改动保留，对应哈希记录包含这一修复。

合成用量回归在修复前共运行 6 项，其中 5 项失败、10 个断言问题，见[失败日志](../reports/assets/2026-11-10-client-employee-routing/native-synthetic-usage-before.log)。修复后上述 7 项界面测试与 148 项核心测试通过，新增解析保留先前真实用量、模型及上下文，历史原始回执不改写；聚合和徽标不再把合成零值当作实报。此次仍使用隔离 v5、评分 v3，没有调用模型。

启动前自检增加后，六题宿主集成用例在[并发回归](../reports/assets/2026-11-10-client-employee-routing/native-final-targeted-tests.log)与[单组复核](../reports/assets/2026-11-10-client-employee-routing/native-host-runtime-tests.log)中均超过整批共用的 8 秒观察窗。修复只将观察条件改为逐题进展，每一步仍为 8 秒，整个测试进程组仍有 60 秒硬超时；[v2 的 129 项](../reports/assets/2026-11-10-client-employee-routing/native-final-targeted-tests-v2.log)及后续 v3 均通过。

验收器和评分的独立链接复核记录了各自的链接范围与限制；对应测试随后也进入原生定向运行。这些结果属于交叉证据，不与 83 项相加计算覆盖数量。

### 13.4 SAC 场景与证据边界

下表将 SAC01–SAC28 映射到现有证据。分组只表示相关测试检查过这些规则，不代表组内每项完整通过；真实跨员工调用、生产额度和全部窗口操作仍按最后一列保留。

| 验收编号 | 已有证据 | 尚未证明的部分 |
| --- | --- | --- |
| SAC01–03、SAC12 | WorkRoutingTests 验证有效档位、最低能力、点名、授权名单、暂停、配置变化和派前条件 | 各入口的真实复杂任务选择与真实模型判断尚未完整运行 |
| SAC04–06、SAC10–11、SAC16 | CapabilityHostTests、CapabilityRecoveryTests 与项目决定测试验证负责人执行、旧调用阻塞、CAS、重启、迟到回执与一次汇总 | 真实跨客户端接手后的剩余工作质量、全部上限路径和完成策略组合待验证 |
| SAC07–09、SAC14–15、SAC25 | 模拟额度回执验证无决定不调用、同账户阻塞、恢复持久化、依赖暂停、预算与未知用量；协助结果由评分测试排除 | 未耗尽生产账户，未完成三个真实入口及全部席位／时段组合验收 |
| SAC13、SAC23 | 配置指纹、权限上限及过期建议拒绝已有规则测试；真实 CLI 二进制已核对，外层沙箱保护只读工作区与答案目录；Codex CLI 快测 6/6 通过，请求配置为 gpt-6-astra／max | 实际后端模型与 effort 未报告，请求配置不能当作实报值；不据此认定未知配置相同 |
| SAC17 | 已归档早期浅、深色及小窗口实机截图；最新用量修复有深色实机截图和两色离屏合成样例，来源分别标明 | 离屏样例不证明生产操作；最小尺寸与弹层、关闭重开、重复通知及重启后的完整操作组合仍待逐项验收 |
| SAC18 | 旧配置读取、手动模式、已完成证据和作者／attempt 保留有定向测试；早期全量失败及后来 878 项通过均保留各自快照 | 最新用量修复版只有定向回归，不能将其他快照的全量结果外推为所有旧路径通过 |
| SAC19 | 档位 CAS 与宿主测试验证不靠评测自动改档，快测不产生正式档位建议 | 真实完成评测后的整套点击采纳流程尚未跑通 |
| SAC20–21 | 题库结构、固定重复集合、35 份参考与故障基线、产物检查和沙箱探针已有自动证据；Codex CLI 真实快测 6/6 首轮独立通过 | 标准测 30 道独立题加 12 次重复、共 42 次尝试，以及 5 题专家复核均未实际运行；专家建议还需人工审阅 |
| SAC22 | EvaluationScoreTests 验证首轮分母、覆盖、重复、重放、协助、环境中断与未知配置；新增合成用量解析、历史聚合及徽标回归；Codex 已有真实快测结果、用量及题目与产物归档 | 快测不足以给出正式档位建议；Claude 三轮均无有效成绩，不能把合成零值记为实报用量或发布跨员工比较结论 |
| SAC24、SAC26 | 同宿主快测、未知用量暂停、题间预算、取消、重启及迟到回调已有可控执行器测试；Codex 真实题间预算暂停、显式追加及同批次续跑已完成，已有题目与消耗保留；Claude 前两轮经宿主取消，第三轮因认证失败暂停 | Claude 的受保护评测仍被认证边界阻断，本轮不再重试；全部取消链组合、生产账户额度耗尽未实测 |
| SAC27–28 | 同配置／类型／难度的实战证据规则与无效样本过滤有测试，文档区分机制结果与能力成绩 | 未积累可用于用户实际工作调档的长期样本，未测领域与不支持执行器不外推 |

上述测试的完整名称保存在定向日志中。匹配、宿主与恢复源码为 [WorkRoutingTests.swift](../../platforms/desktop/Tests/RelayCoreTests/WorkRoutingTests.swift)、[CapabilityHostTests.swift](../../platforms/desktop/Tests/RelayCoreTests/CapabilityHostTests.swift)和[CapabilityRecoveryTests.swift](../../platforms/desktop/Tests/RelayCoreTests/CapabilityRecoveryTests.swift)。

题库与验收源码为 [EvaluationScoreTests.swift](../../platforms/desktop/Tests/RelayCoreTests/EvaluationScoreTests.swift)、[BenchmarkCatalogTests.swift](../../platforms/desktop/Tests/RelayCoreTests/BenchmarkCatalogTests.swift)、[BenchmarkVerifierTests.swift](../../platforms/desktop/Tests/RelayCoreTests/BenchmarkVerifierTests.swift)及[EvaluationSandboxTests.swift](../../platforms/desktop/Tests/RelayCoreTests/EvaluationSandboxTests.swift)。

### 13.5 构建、原生界面与真实调用进展

构建 20261110180240 已签名并安装到 /Applications/Dravion.app，版本 1.1.0；[安装记录](../reports/assets/2026-11-10-client-employee-routing/installed-build.json)保存可执行文件 SHA-256 与签名检查结果，[构建日志](../reports/assets/2026-11-10-client-employee-routing/bundle.log)保留打包过程。这是首次安装快照，不代表后续 PTY 与指纹修复已经进入最终安装包。

下方浅、深色能力入口截图属于早期安装快照的实机记录，只证明当时的展示状态。最新用量修复的深色实机截图及两色离屏样例列在本节末，不能混作同一次窗口验收。

另有[小窗口员工设置](../reports/assets/2026-11-10-client-employee-routing/employee-small-window.png)及[紧凑父窗口](../reports/assets/2026-11-10-client-employee-routing/capability-compact-parent.png)外观记录，同属早期快照，未展示最终快测成绩。

![浅色能力评测入口](../reports/assets/2026-11-10-client-employee-routing/capability-light.png)

![深色能力评测入口](../reports/assets/2026-11-10-client-employee-routing/capability-dark.png)

首次真实 Codex 快测已经启动，首题因外层沙箱缺少 openpty 所需设备写权限失败，随后取消，不计入能力成绩。[启动记录](../reports/assets/2026-11-10-client-employee-routing/quick-codex-start.json)与[失败取消记录](../reports/assets/2026-11-10-client-employee-routing/quick-codex-cancelled-isolation.json)已归档，记录真实调用、取消状态及未知用量；当时没有有效已测题，不能当作零分或答题成功。

执行会话补充 /dev/ptmx 与 /dev/ttys 设备的必要窄写权限、临时会话 ephemeral 及启动前 PTY 自检，43 项 Codex／沙箱回归在 7.020 秒通过，原始日志见第 13.3 节。临时会话接口的一手核对见[兼容性记录](../reports/assets/2026-11-10-client-employee-routing/native-cli-compatibility.json)。后续已完成实际二进制指纹、缓存失效和升级期间文件一致性验证。

构建 20261110184500 经签名后安装，[记录](../reports/assets/2026-11-10-client-employee-routing/installed-final-build.json)与[打包日志](../reports/assets/2026-11-10-client-employee-routing/bundle-final.log)保留为第二次安装快照。[重跑前配置](../reports/assets/2026-11-10-client-employee-routing/configuration-before-quick-v2.json)确认模型与 effort 没有改变，执行器二进制指纹存在。

第二轮 eval-capability-20261110-codex-v2 在 B01 报 sandbox_apply: Operation not permitted，说明 Codex 原生沙箱不能嵌套在外层 Seatbelt 中。B01 曾被旧验收器写为失败，B07 随整轮取消；[原始回执与用量](../reports/assets/2026-11-10-client-employee-routing/quick-codex-v2-cancelled-nested-sandbox.json)保留，不用于能力评分。

v3 使用本机官方[外部沙箱接口](../reports/assets/2026-11-10-client-employee-routing/native-external-sandbox-contract.json)：AppServer 在 turn/start 设置 externalSandbox；CLI 使用仅供外部受控环境的对应参数。启动前核对 TaskLocal 外层隔离与请求目录、产物目录、只读权限完全相符，缺失或不符时拒绝启动。普通会话保留原生沙箱；只读与答案目录的实际隔离均有回归。评分 v3 明确排除已确认不兼容的 Codex v1／v2 环境，原始记录和用量不改写。

外部沙箱 v3 的签名构建为 20261110190030，版本 1.1.0，可执行文件 SHA-256 为 9dfa9fe137790ea87cbcd41d3e5bcc5467902e4b0085af5a3efc8cccfdff91bd；见[元数据](../reports/assets/2026-11-10-client-employee-routing/built-v3.json)与[打包日志](../reports/assets/2026-11-10-client-employee-routing/bundle-v3.log)。131 项回归和 49 个输入哈希对应这一版历史源码。

20:07 正常退出旧应用并[安装 v3](../reports/assets/2026-11-10-client-employee-routing/installed-v3-build.json)，20:08 使用新幂等 ID eval-capability-20261110-codex-v3 开始真实快测。历史环境失败保留，不与本轮有效结果合并。

前三题通过后累计实报 147,621 Token，在题间触发初始 120,000 上限。[暂停记录](../reports/assets/2026-11-10-client-employee-routing/quick-codex-v3-budget-pause.json)保存状态与成绩。现有继续入口没有追加 Token 的参数，因此补齐原预算结构、宿主命令、inbox 与结果卡；没有另开测试绕过原上限。

20:21 安装预算续跑构建 20261110201713，版本 1.1.0，SHA-256 为 867e2d99d67b4f58318cdb81bd9ed74140f241eb9bd1caefd2087d38bce9ee09，见[安装元数据](../reports/assets/2026-11-10-client-employee-routing/installed-budget-extension-build.json)与[签名日志](../reports/assets/2026-11-10-client-employee-routing/bundle-budget-extension.log)。评测隔离与评分仍为 v3，先前三题继续适用。

20:27 通过原生界面明确追加 280,000 Token，总上限变为 400,000，时间仍为 45 分钟。[恢复核对](../reports/assets/2026-11-10-client-employee-routing/quick-codex-v3-budget-resumed.json)证明前三题对象、模型配置和批次身份均未变；新增调用从 I09 开始。[暂停截图](../reports/assets/2026-11-10-client-employee-routing/quick-codex-budget-paused.png)与[追加预算截图](../reports/assets/2026-11-10-client-employee-routing/quick-codex-budget-extension.png)保留实际操作证据。

Codex v3 快测于 20:39:33 完成，6/6 首轮独立通过，见[完成记录](../reports/assets/2026-11-10-client-employee-routing/quick-codex-v3-completed.json)与[分项汇总](../reports/assets/2026-11-10-client-employee-routing/quick-codex-summary.json)。已保存 [16 个题目及产物文件](../reports/assets/2026-11-10-client-employee-routing/quick-codex-v3-artifacts.json)和[完成截图](../reports/assets/2026-11-10-client-employee-routing/quick-codex-completed.png)。快测没有正式档位建议，也未自动改档。

本轮实报合计 336,803 Token：input 124,906、cacheRead 191,727、cacheWrite 0、output 20,170。调用时间合计 activeSeconds 为 1,148.880 秒，约 19 分 9 秒；按持久化试题起止计算的逐题时间合计为 1,150 秒，两种口径不相加。20:08:15–20:39:33 的墙钟范围包含预算暂停与安装，不等于调用耗时。

请求配置保持 gpt-6-astra／max；实际 CLI 以[二进制核对](../reports/assets/2026-11-10-client-employee-routing/native-cli-compatibility.json)为准，是 0.167.0-alpha.3.2，评测快照中的 0.166.0-alpha.6 明确标为 cached。实际后端模型和 effort 均未报告，不能把请求配置或缓存标签当作实报值。

Claude 第一轮因临时目录 EPERM 经宿主取消，见[取消记录](../reports/assets/2026-11-10-client-employee-routing/quick-claude-cancelled-temporary-directory.json)。v4 将 Claude 专用 TMP 限定在当次运行目录，134 项回归通过；构建 20261110213732 已签名安装，版本 1.1.0，见[安装快照](../reports/assets/2026-11-10-client-employee-routing/installed-claude-runtime-build.json)与[打包日志](../reports/assets/2026-11-10-client-employee-routing/bundle-claude-runtime.log)。

Claude 第二轮停在原生 ICU 时区初始化，也经宿主取消，见[取消与诊断](../reports/assets/2026-11-10-client-employee-routing/quick-claude-v2-cancelled-timezone.json)及[启动采样](../reports/assets/2026-11-10-client-employee-routing/claude-v2-startup-sample.txt)。两轮均为 0 道有效题，用量未报告、只能记为未知，不能记为 0 Token 或能力零分。

已确认公共时区库 /private/var/db/timezone 被外层沙箱阻断；v5 仅增加该目录只读许可，保持 sysctl 和私人数据隔离。使用新临时配置、合成凭据及禁网策略的[离线对照](../reports/assets/2026-11-10-client-employee-routing/claude-timezone-startup-probe.json)，由无输出恢复到正常 system/init 后进入预期的网络拒绝；这证明本地启动恢复，不是模型答题成功。

22:05 安装公共时区修复构建 20261110215911，版本 1.1.0，见[v5 安装记录](../reports/assets/2026-11-10-client-employee-routing/installed-timezone-runtime-build.json)。随后启动 eval-capability-20261110-claude-v3，调用累计 1.083 秒便因 Not logged in 暂停；0 道有效题、用量未知，当前没有活动中或终止未确认的模型调用，见[第三轮暂停记录](../reports/assets/2026-11-10-client-employee-routing/quick-claude-v3-paused-auth.json)。

禁网的[原生认证对照](../reports/assets/2026-11-10-client-employee-routing/claude-auth-isolation-probe.json)、[路径对照](../reports/assets/2026-11-10-client-employee-routing/claude-auth-path-probe.json)与[精确路径对照](../reports/assets/2026-11-10-client-employee-routing/claude-auth-literal-probe.json)确认普通 CLI 登录仍有效；只有共享 login.keychain-db 可读时，围栏内原生认证才成功。诊断不调用模型，凭据读取留在原生 CLI 内，未复制凭据。生产评测保留共享钥匙串隔离，也不更改模型或 effort；第三轮保持暂停，本轮不再重试。

第三轮历史回执保留了 `<synthetic>` 模型标签及合成的零值，旧界面曾将其误显示为 0 Token，见[修复前截图](../reports/assets/2026-11-10-client-employee-routing/claude-synthetic-usage-before.png)。用量修复后的解析、聚合及徽标将该记录按未知处理，不覆盖先前真实用量或模型；155 项定向回归和 57 个相关输入哈希已归档。

22:33:19 正常退出旧进程后，已安装最终用量修复版 1.1.0，构建 20261110222706。可执行文件 SHA-256 为 ce2d1c1e737bfaa172313f17b54b4ed2341093c1541cb396663e1b6c531ff932；[安装记录](../reports/assets/2026-11-10-client-employee-routing/installed-delivery-build.json)和[打包日志](../reports/assets/2026-11-10-client-employee-routing/bundle-synthetic-usage.log)确认 strict／deep 签名验证通过，57 个相关输入未变。隔离仍为 v5，评分仍为 v3。

新版原生窗口中，同一 Claude 暂停批次明确显示“用量未报告”，见[最新深色实机截图](../reports/assets/2026-11-10-client-employee-routing/claude-synthetic-usage-after.png)及[可访问性文本](../reports/assets/2026-11-10-client-employee-routing/claude-synthetic-usage-after-ax.txt)。随后在新版窗口复核 Codex 原批次仍为 6/6、336,803 Token、请求 gpt-6-astra／max，手动档位仍为未评估；只查看既有结果，没有重跑。

[安装后存储核对](../reports/assets/2026-11-10-client-employee-routing/postinstall-state-validation.json)确认 7 名员工配置与手动档位均未改变，6 个评测原始存储内容哈希在最终安装前后完全相同，57 个相关源码输入仍一致，活跃或未确认调用为零。新版宿主只读返回的[Codex 完成记录](../reports/assets/2026-11-10-client-employee-routing/quick-codex-delivery.json)和[Claude 暂停记录](../reports/assets/2026-11-10-client-employee-routing/quick-claude-delivery.json)提供最终状态证据。

共用用量徽标另用最新源码的原生 SwiftUI 内存合成夹具，渲染“未知”和“实报零”两种状态，见[渲染记录](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-render.json)与[日志](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-render.log)。[浅色窄版](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-light-usage-420.png)、[深色窄版](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-dark-usage-420.png)、[浅色宽版](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-light-usage-760.png)和[深色宽版](../reports/assets/2026-11-10-client-employee-routing/usage-presentation-dark-usage-760.png)均为离屏样例，不是生产实机截图；渲染没有调用模型或改变系统外观。

标准测 42 次尝试和 5 题专家复核未实际运行，真实跨员工接手及生产账户额度耗尽也未实测。DSH／WorkBuddy 等不支持入口没有能力成绩，不能从 Codex CLI 快测外推其能力或隔离效果。

### 13.6 复核入口

在仓库根目录、已安装项目依赖和 Xcode 的环境中，可用以下命令重新执行平台检查与原生全量。原生脚本先构建测试产物，再对整个单测进程组施加 60 秒硬超时；这些命令不调用真实模型。

```sh
npm run verify
python3 platforms/desktop/Scripts/test.py
```

最终定向复核可运行 `python3 docs/reports/assets/2026-11-10-client-employee-routing/recheck.py`，先构建再使用相同过滤条件与 60 秒进程组硬超时。历史结果以第 13.3 节已归档日志为准，不覆盖首次失败；真实调用与安装记录以第 13.5 节为准。
