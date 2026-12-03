# Dravion 当前架构与 DSH 二次开发方向

2026-11-14 后续确认：用户已批准保留前端、DSH 源码二开与长期员工协作，首版本地可用、个人服务器可选，团队共享及托管 SaaS 后置。当前范围与实施见 [R96／ADR-070 启动记录](2026-11-14-dsh-local-first-start.md)和 [DSH 阶段](../milestones/DSH-local-first.md)。下文保留原始讨论及当时状态，源码 hash 和研究证据不追溯改写。

日期：2026-11-14。状态：方案讨论稿，尚未批准；本轮只有源码核对与文档，没有修改产品代码、配置或安装。范围以当前 macOS 桌面版为主。

后续问题已归并到[完整产品方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)，包含全功能清单、个人服务器、多端与 FredTalk 借鉴项。本文保留原始核对依据，不作为已经迁移的声明。

## 1. 一句话结论

当前 Dravion 是现有前端加 Swift 宿主，再接入多个外部 Agent 或运行时。用户希望采用 xAI Grok Bot 的员工协作模式。建议后续随 Dravion 发布自己的 DSH 源码派生运行时，在其上实现产品插件，复用 Super-agent 的任务与事件机制，承载长期员工之间的沟通和交接；前端继续保留，模型与 Agent 分开配置。这是候选方向，不是已经完成的架构。

## 2. 当前实际架构

Electron 主进程启动本地 HTTP/SSE 接口，前端从中读取聊天与状态投影。macOS 的请求通过 JSONL 管道送到独立 Swift 宿主；RelayCore 持有业务状态、权限、队列、会话和执行器适配。

```mermaid
flowchart TB
    UI["现有 React 前端 / OpenMausBot"]
    API["Electron 主进程：本地 HTTP/SSE 与投影"]
    HOST["Swift 宿主：DravionDesktopHost + RelayCore"]
    DATA["Dravion 数据：聊天、任务、配置、知识"]
    ADAPTER["Providers 与各客户端连接器"]
    DSH["外部 DeepSeek Harness"]
    OTHER["Pi / Codex / Claude Code / WorkBuddy 等"]
    MODEL["各执行端支持的模型服务"]
    TOOLS["Dravion 浏览器、媒体、技能与 MCP 工具"]
    UI <--> API
    API <-->|JSONL| HOST
    HOST <--> DATA
    HOST --> ADAPTER
    ADAPTER --> DSH
    ADAPTER --> OTHER
    DSH --> MODEL
    OTHER --> MODEL
    HOST --> TOOLS
    DSH <-->|本轮工具租约| TOOLS
    OTHER <-->|按接入能力| TOOLS
```

这张图的依据是 [Electron 启动代码](../../apps/desktop-client/electron/main.ts)、[NativeRuntime](../../apps/desktop-client/host/native-runtime.ts)、[原生宿主包定义](../../apps/desktop-client/native/Package.swift)和 [Providers](../../platforms/desktop/Sources/RelayCore/Providers.swift)。现在 DSH 通过外部 CLI 的 headless profile 被调用，Dravion 没有把 DSH 源码作为自己的完整底座打包。

RelayCore 的身份是内部业务与宿主核心模块。DSH 的 Harness、具体 Agent 和底层模型，是另外几个概念；不能由 Bot 当前选择了 `dsh` 就推断整个产品已经基于 DSH 开发。

| 当前部分 | 实际职责或状态 |
| --- | --- |
| 现有前端 | 共用 OpenMausBot 的 React 界面，增加 Dravion 员工、项目、知识和设置；Electron 提供窗口、浏览器和桌面能力 |
| RelayCore | 调度、调用准入、权限、会话管理、进程、业务持久化、知识和工具接入 |
| 客户端连接器 | 分别处理 DSH、Pi、Codex、Claude Code、WorkBuddy 等的原生协议与生命周期 |
| 模型选择 | `RelayRole.model` 已独立存储，但 `RelayConnection.kind` 同时承担客户端、Agent 运行时与 API 接入分类，模型来源仍与连接类型有关 |
| 协作机制 | 已有确定性路由、持久收件、连续消息合批和受控 `project_team`；当前最多两名协作者、四次托管调用 |
| Super-agent 完整体系 | 现有实现借鉴了部分机制，并没有运行官方 Super-agent 原型的完整 Engine 和 DshExecutor |

部分旧架构段落仍写“私人 Bot 不调度员工”，后续项目群协作规则及实码已经允许受控委派。本次按 [ProjectTeam.swift](../../platforms/desktop/Sources/RelayCore/Workforce/ProjectTeam.swift) 的现状判断，不把旧段落当成现行全部能力。

Windows 共用前端但走另一份 PortableRuntime，功能尚未完全对等。仓库的服务端 API、Temporal 和工具网关属于另一条运行链路；本稿先讨论用户当前桌面产品，未决定服务端迁移。

## 3. 建议讨论的目标架构

建议将 DSH 源码纳入 Dravion 的构建和版本管理，发布独立的 Dravion 运行时。新增产品行为主要通过 Cordis 插件和 bundle 实现；只有扩展点确实不足时才修改 DSH 核心。现有前端继续使用 Dravion API，由后端适配新的运行时。

```mermaid
flowchart TB
    UI["保留现有前端与 Electron 桌面壳"]
    API["Dravion API 与状态投影"]
    subgraph RUNTIME["基于 DSH 源码二次开发的 Dravion 运行时"]
        PRODUCT["产品插件：聊天、员工、项目、知识、用量"]
        COORD["员工协作层：主 Bot、员工互发消息、任务与交接"]
        CORE["DSH Harness：Cordis、Session、Agent Loop、工具"]
        MODELS["模型适配：服务商、协议、模型与能力"]
        EXEC["Worker 执行适配：启动、投递、进度、停止、恢复"]
        NATIVE["DSH 原生 Agent 会话"]
        PRODUCT <--> COORD
        COORD <--> CORE
        CORE --> MODELS
        COORD --> EXEC
        EXEC --> NATIVE
        NATIVE --> CORE
    end
    EXTERNAL["外部 Bot：Codex、Claude Code、Pi、WorkBuddy 等"]
    BRIDGE["现有工具与必要的系统能力桥"]
    UI <--> API
    API <--> PRODUCT
    EXEC --> EXTERNAL
    CORE <--> BRIDGE
```

这张图是职责图，不表示每个框都需要独立进程，也不意味着在主 Bot 前后增加固定的模型调用。DSH 官方将模型接口、工具、会话和 Agent loop 都作为插件；这为保留自有前端和产品功能提供了复用基础。[官方架构说明](https://github.com/deepseek-ai/deepseek-harness/blob/39163dd30f703a79079e2d2446545cff3c453738/docs/architecture.md)

### 模型、Agent 和 Bot 身份分开

Bot 是用户可配置的工作身份，拥有职责、记忆、权限和工作项目。Agent 实现决定怎样规划和使用工具；模型提供推理能力。模型配置应独立于 Agent 的接入实现，组合时核对协议、工具调用、图片、思考等级和会话能力。

主 Bot 可以使用一个模型，编码、研究等 Worker 使用其他模型。通过 DSH 调用某个模型，不会自动变成该模型厂商的 Agent 产品；接入 Codex 或 Pi CLI 则还包括其原生会话、工具和认证。外部产品支持哪些模型，仍需以其真实能力为准。

### 协作方式以 Grok Bot 为目标，复用 Super-agent 机制

用户明确希望采用 Grok Bot 的协作模式。方案中的员工是持续存在的 Bot，有固定职责、记忆和会话；用户可直接找任何员工，也可让主 Bot 负责统筹。Grok Bot 官方分别说明了长期 Bot 和主 Bot 的定位。[Bot 身份与主 Bot](https://docs.x.ai/grok-bot/bots)

员工可以在任务范围内直接向其他员工发送问题、材料和交接请求，在项目群围绕共同结果协作。Grok Bot 官方支持群聊点名、回复定向、Bot 间异步消息和后续回执；用户直接消息还可优先调整正在执行的工作。[消息与协作](https://docs.x.ai/grok-bot/chat-and-collaboration) Dravion 需要明确呈现每一步负责人、交接内容和回复落点，主 Bot 负责必要协调。

技术上复用 Super-agent 的持久事件、工作项、分工和回执机制。模型提出分派、交接或结果，由程序校验并提交；发送方发出请求后可以继续收件，接收方处理后异步回复。主 Bot 无需参与每次员工间消息，也无需长时间等待或反复查询。

长期员工身份、业务任务和实际执行会话分开建模：一个员工可持续接不同任务，任务可以跨员工交接，执行会话按任务和上下文关联。Super-agent 原型按 Ticket 组织 Worker；适配 Dravion 时要增加长期员工与任务承担关系，不能把一个 Ticket 的 Worker Session 直接当作完整员工。

简单工作直接完成，明确指定员工或已有任务的后续消息由代码直达；普通进度用于界面展示，完成、失败和需要用户决定的事件才触发必要处理。共享任务材料按项目和交接范围提供，员工的全部私人会话不会因为参与协作而自动互相复制。具体投递、优先级和交接规则仍待详细设计。

官方原型的 `Engine` 是维护工作领域状态的事务代码；Router 和 Worker 是运行在 DSH 中的 Agent 会话，Executor 负责实际执行。这些职责应分别保留。[原型架构](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md)

### 每类状态只有一个负责写入的入口

目标方案中，Dravion 的任务、分工、认领、停止和完成由新的协作层统一修改。DSH Session 日志负责模型上下文，外部 Bot 的原生会话由对应适配器关联；前端只消费投影。业务数据库和会话日志可以并存，但不能让旧 Scheduler 与新 Engine 同时决定同一个任务的状态。

现有 Swift 代码按职责迁移。短期保留还没有迁移的模块和必要协议桥，长期将通用任务编排移入 DSH 上的 Dravion 插件；Swift 主要承接确实需要的 macOS 能力。聊天、员工、知识、产物和原生会话关联要明确迁移，不能用新建空数据代替升级。

## 4. 已核实的边界与需要补齐的能力

源码结构支持这个方向，但本轮没有运行新架构、迁移数据或做兼容性测试。下面这些差异会影响后续设计，不能以“已有插件”代替完成判断。

| 核对项 | 对方案的影响 |
| --- | --- |
| 本机源码为 DSH 0.1.0-rc.5，当前官方核对版本为 0.2.2-rc.3 | 详细设计前先确定统一的源码基线，不混用旧 checkout 与当前接口 |
| Super-agent 是研究原型，主要围绕一个 GitHub 仓库与外部消息来源 | 借鉴领域模型和事件机制，适配 Dravion 的私人聊天、多项目、长期员工与知识库，不直接照搬全部产品规则 |
| 上游 Codex、Claude Code、ACP 子 Agent 接入主要是单次独立任务 | 持久员工、续聊、完整过程流、用量、用户交互和恢复需要独立适配；现有 Dravion 能力应作为迁移验收基线 |
| 原型 DshExecutor 的 Worker 是 DSH 自身 Session | 外部 Bot 需要具体的 Executor 适配，不能只更换 Session ID 或模型名称 |
| 当前 SDK 文档没有运行时“取消本轮”请求 | 常驻宿主应选择具有实际会话取消能力的 SessionController 或插件接口；停止等待 RPC 不等于停止工作 |
| 原型对其会话设置了宽权限模式 | Dravion 的现有角色授权、工具租约和停止规则必须被保留，不能原样套用原型默认值 |

外部 Agent 适配优先复用现有源码与上游实现，但须保留当前应用已展示的能力，尤其是长期会话、工具过程和取消回执。只使用返回最终文本的一次性接口，会使现有产品行为退步。[Codex 插件限制](https://github.com/deepseek-ai/deepseek-harness/blob/39163dd30f703a79079e2d2446545cff3c453738/packages/subagent/subagent-codex/README.md#known-limitations-and-deferred-work)、[Claude Code 插件](https://github.com/deepseek-ai/deepseek-harness/blob/39163dd30f703a79079e2d2446545cff3c453738/packages/subagent/subagent-claude-code/README.md)

多 Agent 不自动保证更快或更省。建议后续以同模型、同任务、同验收标准比较首字时间、总完成时间、全部 token 和失败重试；简单任务不增加固定的 Router、Worker、总结三轮链路。本轮不启动付费模型进行对照。

## 5. 先聊方案，再进入详细设计

本稿以用户明确提出的目标为前提：基于 DSH 源码二次开发、保留当前前端、采用 Super-agent 的机制调用其他 Bot，并实现 Grok Bot 式的员工协作。主要取舍是插件扩展与核心修改的范围、外部 Bot 长期会话的适配范围，以及迁移时如何转移任务状态的写入责任。建议插件扩展为主，保留现有会话能力，分阶段迁移。

方向确定后，再提交详细设计：模块边界、模型与 Agent 配置、事件和状态归属、执行接口、数据迁移及逐阶段验收。用户明确确认实现方案后才改产品代码；本报告不修改现行需求、ADR 或里程碑状态。

## 6. 依据与复核

现状来自静态源码核对，文件指纹见[当前源码证据](assets/2026-11-14-dsh-superagent-architecture-discussion/current-sources.json)。上游文件、核对版本和固定提交链接见[上游来源](assets/2026-11-14-dsh-superagent-architecture-discussion/upstream-sources.json)。这些证据证明结构与已声明接口，不是新架构的运行验收。

主要本地入口是 Electron 的 `NativeRuntime` 选择、Runtime 的请求/订阅/关闭接口、RelayCore 的 `Providers` 与 `ProjectTeam`。两个架构图分别标为当前和候选，不能将候选图用于宣称产品已经迁移。

## 7. 参考

已有工作包括 [Bot 消息合批](2026-11-08-bot-superagent-inbox.md)、[Super-agent 学习记录](2026-11-08-superagent-video-learning.md)和 [DSH MCP 生命周期修复](2026-11-14-dsh-mcp-lifecycle.md)。本稿沿用已实现的能力作比较，未将历史测试结果当作本轮重新测试。

上游核心参考还包括 [Super-agent README](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/README.md)、[Executor 接口](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/core/ports.ts#L59)、[SessionController](https://github.com/deepseek-ai/deepseek-harness/blob/39163dd30f703a79079e2d2446545cff3c453738/packages/api/session-controller/README.md)和 [SDK 当前边界](https://github.com/deepseek-ai/deepseek-harness/blob/39163dd30f703a79079e2d2446545cff3c453738/packages/sdk/client/README.md)。

## 8. 与 DSH Super-agent、Grok Bot 的比较

用户已确认 Grokbot 指 xAI 的 Grok Bot，并明确提出希望采用它的协作模式。以下分别标明源码事实、公开产品说明和本项目建议，不把产品行为等同于内部源码已经核实。

| 对象 | 已确认的结构 | 与候选方案的关系 |
| --- | --- | --- |
| 当前 Dravion | Swift/RelayCore 持有产品状态和调度，通过不同连接器接入外部执行端 | 已有可用能力和会话适配；继续维护的短期迁移成本最低 |
| DSH Super-agent 原型 | 作为 DSH bundle 运行；Engine 管理领域状态，主控和 Worker 是 DSH 会话，DshExecutor 为每个 Ticket 管理会话及目录 | 与候选方案中的运行底座、协作规则分层最接近，但外部长期员工需要新增适配 |
| Grok Bot | 长期 Bot 支持主 Bot 协调、直接沟通、群聊和异步交接，也可委派 Cursor Cloud Agents；服务主要运行在云端 | 员工协作行为是 Dravion 的功能目标；内部 Engine、调度算法和源码继承关系没有得到核实 |

DSH Super-agent 的主控、Executor 和 Engine 职责可以直接从[原型架构](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md)及[会话代码](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/sessions.ts)核实。它的 Worker 默认是 DSH 自身的 Agent 会话，不能表述成统一控制 Codex、Pi 等外部产品的现成功能。

Grok Bot 官方说明：主 Bot 是用户的主要联系入口，可以协调其他具有固定职责的 Bots；不同 Bot 有各自记忆，并支持向 Cursor Cloud Agents 委派编码工作。[工作方式](https://docs.x.ai/grok-bot/how-grok-bot-works) 企业架构文档明确由产品管理模型选择，使用每用户一台持久 Firecracker microVM；这与让用户自行配置模型、运行时和部署位置的 Dravion 目标不同。[公开架构](https://docs.x.ai/grok-bot/teams-and-enterprises#architecture)

官方模型文章也单独使用了 Grok Bot harness 这一名称。[Grok 4.7 说明](https://x.ai/news/grok-4-7) 这些材料能证明模型、Bot 和运行环境是不同职责，但不足以证明其 Harness 从零自研、采用 DSH 或采用 Super-agent 原型源码。本轮没有获得 Grok Bot 的完整后端源码。

对 Dravion 的建议仍是 DSH 源码二开作为运行底座，采用 Super-agent 的任务与事件机制，再保留现有前端和外部 Agent 适配。默认通用 Bot 使用 DSH 原生 Agent；需要 Codex、Claude Code、Pi 等产品特有能力时接入相应外部 Agent。模型选择与这两种执行方式分开表达，并按实际能力检查组合。

这一建议基于减少重复维护会话、工具和生命周期机制的工程判断，不代表已测得更快或更稳定。代价是迁移现有数据、工具权限和持久员工接口。DSH Super-agent 提供可复用的实现机制，Grok Bot 的长期员工、异步消息和工作交接定义希望实现的协作行为；是否采用云端执行是另一个部署决策，不随本次建议自动改变。

本次仍只补充讨论文档。新增公开资料的来源与结论边界记录在[比较依据](assets/2026-11-14-dsh-superagent-architecture-discussion/comparison-sources.json)，未实施候选架构。

## 9. 云电脑如何接入

OpenMausBot 已有云电脑相关实现，可以作为 Dravion 的复用来源。本次核对的是本机源码和现有前端共同采用的提交 `f9c25dd2400c62e7e322c894cef32b5203096cbf`，不代表重新验证了上游最新发布版。需要区分运行 Agent 的宿主与供 Agent 操作的电脑，两者可以部署在同一台物理服务器，也可以分开。

| 上游能力 | 实际作用 | 核对位置 |
| --- | --- | --- |
| Boat 云桌面 | 通过 Boat API 创建、唤醒和管理远程桌面，执行命令并获取画面 | `server/boat.ts`、`server/routes/computers.ts` |
| 自有 VPS 电脑 | 通过 Docker 的 SSH 传输管理远端 Cua 桌面容器；该功能本身仍让 Agent 留在原宿主运行 | `docs/byo-vps.md`、`server/vps-computer.ts` |
| 本地容器电脑 | 在 Docker、Podman 等运行环境中提供带 Cua Driver 的 Linux 桌面；宿主也可部署在云服务器 | `server/container-computer.ts`、`deploy/podman/README.md` |
| My Cloud 宿主 | 把完整 OpenMausBot 服务放到远程主机，桌面、手机和网页连接该服务 | `docs/cloud-pro.md`、`server/cloud-home-start.ts` |

上游的 [VPS 文档](https://github.com/milind-soni/OpenMausBot/blob/f9c25dd2400c62e7e322c894cef32b5203096cbf/docs/byo-vps.md)明确区分了本地 Agent 与远端桌面，并说明通过 noVNC 和受控通道提供接管。[My Cloud 文档](https://github.com/milind-soni/OpenMausBot/blob/f9c25dd2400c62e7e322c894cef32b5203096cbf/docs/cloud-pro.md)则说明远程完整宿主，以及独立 `openmaus-cloud` Admin 服务负责资源开通的关系。官方托管服务还包含这一外部管理系统，不能由本仓源码推断全部托管基础设施均可直接复用。

### 对 Dravion 的候选部署方式

建议把电脑作为可分配的执行资源，与 Bot 身份、Agent 实现和模型配置分开。先复用 OpenMausBot 的电脑生命周期、画面、输入控制和接管机制，再通过 Dravion 的工具与权限边界交给 DSH 或外部 Agent。Dravion 协作层继续统一管理业务任务，电脑模块只管理它所承担的资源状态。

| 使用方式 | Agent 与协作服务在哪 | Bot 操作的电脑在哪 | 关闭用户本机后的行为 |
| --- | --- | --- | --- |
| 本地工作 | 本机 | 本机或本地容器 | 本机关机后停止 |
| 只使用远程桌面 | 本机 | 云端 | 留在本机的 Agent 仍会停止 |
| 云端持续工作 | 云端 | 云端 | 云宿主保持运行时可继续；依赖本机的操作仍需本机在线 |

如果用户希望实现离开本机后仍持续工作的员工，可先采用自托管 Linux 云主机：运行 Dravion 的 DSH 派生运行时、员工协作和持久存储，再挂接一个或少量按需启动的桌面容器。现有前端连接该宿主，继续展示消息、工具过程、电脑画面和接管入口。模型仍使用独立配置的模型服务，不由电脑供应商决定。

OpenMausBot 已有[完整服务与桌面容器的自托管入口](https://github.com/milind-soni/OpenMausBot/blob/f9c25dd2400c62e7e322c894cef32b5203096cbf/deploy/podman/README.md)，可复用其部署组织方式；其文档同时注明具体平台的验证范围，不能当作 Dravion 已通过 Linux 部署验收。Boat 则可作为另一种电脑供应端，是否使用其托管资源另行决定。

### 员工如何共用电脑

建议先按用户或明确的项目范围共享产物，员工保持自己的任务目录和会话。多个员工可以并行思考、处理独立文件或调用 API；需要同时操作图形界面时，分配独立桌面，或对同一桌面排队。用户接管后应暂停该桌面的 Agent 输入，交还后再恢复；屏幕占用和接管状态都应复用同一个资源控制入口。

这不要求每个长期 Bot 永久占有一整台云主机。需要保留的是员工身份、任务记录、文件和必要的浏览器状态，桌面资源可以按任务分配。多个用户或不同凭据范围之间如何隔离，需在部署设计中明确，不能仅凭共用一个容器就认为已隔离。

### 当前接入边界

当前 Dravion 桌面适配层将 Boat、VPS 标为未配置，容器电脑数量也为零，见 [projectConfig](../../apps/desktop-client/host/projection.ts)。复用 OpenMausBot 的前端并未自动接通它的云电脑后端，后续仍需完成适配、权限、任务关联和断线恢复验证。

本轮只完成源码核对与候选方案，未创建云资源、登录云账户、部署服务、迁移数据或改产品代码。来源、源码指纹与核对范围见[云电脑依据](assets/2026-11-14-dsh-superagent-architecture-discussion/cloud-computer-sources.json)。

## 10. Token、VPS 与使用条件

云端工作同时涉及模型用量和服务器资源。VPS 保持运行、程序转发消息、维护队列和执行普通脚本，本身不会调用模型；Agent 读取上下文、规划、回复和总结时才产生模型用量。截图本身不产生模型 token，发送给视觉模型分析时按该模型的输入规则计量；工具返回内容若进入后续模型上下文，也会增加输入用量。

员工之间的异步消息同样需要区分投递和处理。程序投递不消耗模型 token，员工调用模型阅读并回应则会产生用量。Grok Bot 官方明确把群聊回复和 Bot 间消息计入使用额度。[用量与协作说明](https://docs.x.ai/grok-bot/chat-and-collaboration#stop-bots-from-messaging-each-other) Dravion 应由程序处理确定性路由、事件等待和任务状态，按需唤醒相关员工，限制重复总结和无任务的来回交流；这属于拟议行为，并非已经验证了节省比例。

费用需分别核算模型服务、云主机、存储和网络，以及另选的第三方服务。API 接入可能按 token 或其他模型用量计费，订阅型 Agent 则按相应产品额度与规则计算，不能统一视为免费的模型调用。本次没有查询具体套餐价格或用户账户额度。

VPS 是 Virtual Private Server，即虚拟专用服务器。可以理解为租用的一台远程服务器，能安装系统和软件，通过网络管理；租用后还需要配置运行环境，图形桌面也是需要部署的软件。这里的候选方案选择 Linux，让用户本机作为操作入口。

| 条件 | 本方案需要什么 |
| --- | --- |
| 系统与管理权限 | 与所选模块兼容的 Linux x86_64、SSH 登录，以及安装和管理容器所需权限；直接复用上游 VPS 后端时使用 Docker 的 SSH 传输 |
| 资源 | 给 Agent 服务、浏览器和并发桌面分别留出 CPU、内存和磁盘；上游每桌面默认限制为 2 CPU、4 GiB 内存，属于资源上限，并非固定占用或整机最低配置 |
| 网络 | 能稳定访问所选模型服务、软件镜像和工作需要的网站；用户能通过受控连接访问云宿主和桌面 |
| 模型或 Agent 接入 | 可用的模型 API，或支持相应云端系统的 Agent 登录方式；云主机不会自动提供这些额度 |
| 持续运行 | 需要离开本机后继续工作时，Agent、协作服务和持久数据一起部署到云端；仅把桌面放到 VPS 不够 |

作为一套桌面的容量试验起点，可以先按 4 vCPU、8–16 GiB 内存和约 80 GB SSD 估算，再用实际任务测并发、浏览器内存和构建负载。这是本项目的预估，不是上游最低要求、采购规格或已通过测试的配置。上游的桌面配额和部署验证范围见[自托管说明](https://github.com/milind-soni/OpenMausBot/blob/f9c25dd2400c62e7e322c894cef32b5203096cbf/deploy/podman/README.md)。使用远程模型 API 时，服务器无需承担大模型推理；若另行自托管模型，需要单独评估硬件。

模型用量与容量估算已记录进[云电脑依据](assets/2026-11-14-dsh-superagent-architecture-discussion/cloud-computer-sources.json)。本轮未购买服务器、部署服务或进行容量测试。
