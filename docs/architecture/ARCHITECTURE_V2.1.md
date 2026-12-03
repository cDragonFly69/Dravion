# Dravion Architecture 2.1 开放式 Agent 自动化基础设施方案

2026-11-14 增量：R96／ADR-070 已确认本地首版、可选个人服务器与 DSH 源码派生底座，并启动 [DSH0–DSH5](../milestones/DSH-local-first.md)。本文保留 2026-11-11 的 P0 基线和开放契约方向；固定 Swift／Portable／Temporal 运行时分工及首轮仅 P0 的授权限制按新决策修订，兼容、权限、单写者和回滚要求继续有效。

状态：P0 基线审计已落地，Phase 1 及后续改造待逐项验收。本文是根据用户提供的 Architecture 2.1 任务书整理的仓库内执行方案；实际代码始终优先于文档描述。

## 1. 架构决定

Dravion 采用渐进式开放核心路线，即 Open Core Implementation、Stable Public Contracts 和 Modular Distribution。长期方向是开放领域模型、核心运行时和扩展接口，同时以安装包、独立 Runtime、企业部署、托管服务和专业支持作为可独立分发或商业化的部分。

必须持续遵守这条原则：

> One Core, Multiple Hosts, Open Protocols, Unlimited Extensions.

开放核心不等于一次性重写。第一阶段继续使用模块化单体，保留 React、Electron、Swift 和 TypeScript 的现有分工，只把可验证的业务契约与平台能力逐步拆开。

## 2. 执行前提

任何架构改造都从真实工作区开始。公开仓库历史只作参考，不复用旧结构覆盖本地最新代码。开始一项任务前必须核对分支、提交、未提交改动、构建入口、Host 通信、存储和测试。

现状审计见 [CURRENT_STATE_AUDIT.md](CURRENT_STATE_AUDIT.md)。当前基线是本地分支 `desktop/scheduler-visuals`、提交 `c83bdab4650eb18945bff7893c8540d0c3bbb83a`，工作区包含大量既有未提交成果。未经用户要求，不覆盖、不重置这些改动。

P0 审计门已经满足“能定位当前模块”这一条。后续每次迁移仍要保留自己的代码、测试和完成证据。

## 3. 六层目标架构

```text
Application
  Desktop UI / Web Console / CLI / SDK
Gateway and Protocol
  REST / WebSocket / SSE / Versioned Events
Core Runtime
  Agent / Scheduler / Workforce / Workflow / Tool Registry
  Permission / Knowledge / Event Bus
Extension
  Tools / Skills / Packs / Plugins / MCP Adapters
Platform Adapter
  macOS Host / Windows Host / Linux Host / Server
Infrastructure
  Storage / Queue / Model Providers / Sandbox
```

六层是逻辑边界，不要求立即拆成六个服务。第一阶段保持以下约束：

| 层 | 当前落点 | 目标 |
| --- | --- | --- |
| Application | `apps/desktop-client`、`platforms/desktop/Sources/Relay` | 桌面 UI、CLI 与 SDK 只通过稳定接口使用核心 |
| Gateway and Protocol | `apps/api/src`、`apps/desktop-client/host` | API、事件和桌面命令均有版本化 schema |
| Core Runtime | `packages/core`、`apps/orchestrator`、`platforms/desktop/Sources/RelayCore` | 领域规则可独立测试，不依赖具体 UI |
| Extension | `packages/pack-registry`、`apps/tool-gateway`、桌面 Skill 与 Automation | Tool、Skill、Pack、MCP 边界清楚 |
| Platform Adapter | `apps/desktop-client/native`、`apps/desktop-client/host/portable-runtime.ts` | 文件、进程、凭据等 OS 能力经 Platform Contract 暴露 |
| Infrastructure | PostgreSQL、Temporal、SQLite、模型客户端和沙箱 | 存储与队列可替换，业务状态只有一个权威 |

## 4. Portable Core 与多 Host

Portable Core 指不依赖 SwiftUI、Electron Renderer、React、具体 OS API、某个模型厂商 SDK 或某个应用入口的业务逻辑。一个模块只有同时具备明确输入输出、稳定领域模型、可独立测试行为、明确外部依赖和 Host 能力边界后，才考虑迁移语言或提供第二种实现。

保留当前技术栈：

| 部分 | 技术 | 策略 |
| --- | --- | --- |
| 桌面 UI | React + TypeScript | 保留 |
| Electron Shell | TypeScript | 保留 |
| macOS Host | Swift | 保留并逐步适配 Platform Contract |
| Windows Host | TypeScript | 保留并补齐能力，不宣称与 macOS 对等 |
| 服务端 Core | TypeScript | 保留并抽出可移植规则 |
| API Contract | Zod、OpenAPI、后续 JSON Schema | 先统一事实源，再生成或校验多语言类型 |

不同 Host 可以提供不同能力，但必须通过 Capability Discovery 明确声明。客户端不得因为另一端存在某个按钮或类名，就假定当前 Host 支持同一能力。

## 5. 协议与 Contract

### 5.1 基础对象

统一领域层至少需要 Agent、Task、Tool 和 Event。现有 `TaskSpec`、`AgentProfile`、`PackTool`、`RunEvent` 等类型优先映射与兼容，不能直接覆盖。

目标基础字段只表达跨产品稳定语义：

| 对象 | 必要内容 |
| --- | --- |
| Agent | ID、名称、描述、版本、能力、扩展元数据 |
| Task | ID、类型、状态、输入、创建与更新时间、执行员工 |
| Tool | ID、名称、描述、输入输出 schema、权限、超时、取消与结果语义 |
| Event | ID、类型、时间、任务、Agent、载荷和可恢复游标 |

### 5.2 单一事实源

最终由统一 Schema 生成或校验 TypeScript、Swift 和 Python 类型。优先级如下：

1. JSON Schema 描述跨语言数据。
2. OpenAPI 描述 HTTP API。
3. TypeScript 类型由 Schema 生成或由契约测试约束。
4. Swift Codable 由契约夹具验证，必要时再生成。
5. 每次修改契约都运行兼容性测试。

现状仍由 Zod 和一个手工维护的 Swift 镜像组成。P0 已把它们登记到 [CONTRACT_INVENTORY.md](CONTRACT_INVENTORY.md)，但没有在未确认前更换现有校验器。

### 5.3 API 版本与通用语义

公开 API 统一使用 `/api/v1/...`。迁移期间保留现有 `/v1/...` 并明确兼容窗口，不能同时维护两套独立实现。

接口需要逐步支持身份认证、权限、请求追踪、统一错误、分页、超时、取消、幂等和版本兼容。接口按真实需求增加，不为凑齐目录创建空路由。

统一能力发现入口为 `GET /api/v1/capabilities`，返回协议版本、Runtime 版本和每项能力的可用状态。桌面 Host 的本地能力声明与远端 Runtime 能力发现使用同一语义，但可保留不同的传输方式。

### 5.4 Protocol Client 与 Execution Host

`DravionKit` 长期拆成两个概念：

| 概念 | 责任 |
| --- | --- |
| Protocol Client | 认证、连接、任务领取、事件订阅与上报、结果回传、心跳、取消、能力发现 |
| Execution Host | 实际运行 Agent、模型、工具和脚本，管理环境、资源限制、取消与结果 |

Protocol Client 不依赖桌面 UI 或具体 Agent。Execution Host 通过稳定接口与它协作。

SDK 顺序是 TypeScript、Python，再根据真实接入需求评估 Swift、Go、Java。SDK 必须公开源码、示例、测试和版本说明。

## 6. 能力类型边界

| 类型 | 核心职责 | 当前实现参考 |
| --- | --- | --- |
| Agent | 决策、规划和执行任务 | AgentProfile、RelayRole、各客户端连接器 |
| Tool | 执行具体动作 | PackTool、Tool Gateway、本机工具与 MCP |
| Skill | 给 Agent 复用专业能力和操作规范 | 桌面员工技能与本机 Skill 目录 |
| Workflow | 确定性流程和步骤 | Temporal Workflow、RelayWorkflowDefinition |
| Pack | 可分发的一组 Agent、Tool、Skill、Workflow 和配置 | PackManifest、Pack Registry |
| Extension | 扩展 Runtime 或 Host 能力 | 尚无统一扩展协议 |
| MCP Adapter | 把外部 MCP Server 映射成统一 Tool | Tool Gateway 与宿主的按调用服务 |

Tool 必须逐步具备唯一 ID、名称、描述、输入输出 schema、权限、超时、取消、结构化结果、错误和审计。第三方 Pack 默认没有无限文件、网络和进程权限。

MCP 是工具接入协议，不是 Skill，也不等于完整 Extension 系统。外部 MCP 先经过 Adapter，再进入统一 Tool Registry 和 Agent Runtime。

## 7. 部署形态

第一阶段保证 Desktop Embedded 的核心能力能被识别，业务契约与 Host 解耦，Runtime 能通过协议暴露能力。

后续增加 Standalone Runtime，让第三方应用经 SDK 或 API 使用；再支持 Remote Runtime，由 Gateway、Worker、Sandbox 和 Tool 服务组成。三种形态共享领域模型和执行资格规则，不复制第二套调度状态。

## 8. 开放核心与许可

优先开放 Domain Model、Tool Registry、Permission、Event Protocol、Gateway API、Platform Contract 和 SDK。Agent Runtime、Scheduler、Workforce、Workflow 逐步开放。

安装包、CLI、Standalone Runtime、Pack、SDK 和 Sandbox Runner 可以独立分发，但分发形式不等于闭源授权。

许可证由项目维护者确认。Agent 只提供审计结果和建议，不替换根许可证，不把整个仓库擅自声明为 Apache-2.0。AGPL 组件继续作为独立程序运行。

## 9. 增量目录策略

目标目录包括 `core/`、`packages/contracts`、`packages/sdk-*`、`packages/platform-adapter`、`extensions/`、`runtimes/`、`infrastructure/`、`tests/contracts` 和 `docs/protocol`。

这些是目标结构，不是搬迁许可。现有 `packages/*`、`apps/*`、`platforms/*` 和 `packs/*` 先按真实依赖演进。只有代码、测试和调用方同时完成迁移时，才移动模块。

## 10. 分阶段路线

| 阶段 | 目标 | 退出条件 |
| --- | --- | --- |
| Phase 0 | 基线审计 | 核心模块位置、调用方、依赖、Host 耦合和测试证据清楚 |
| Phase 1 | 统一协议与 Contract | Swift 与 TypeScript 能解析同一任务、事件和工具夹具，差异有记录 |
| Phase 2 | Core 与 Host 分离 | 关键业务规则不直接依赖 Electron、SwiftUI 或 OS API |
| Phase 3 | Runtime 与 Extension | 最小第三方 Tool 不需要改 Core 就能被发现和调用 |
| Phase 4 | SDK 与独立 Runtime | 独立 TypeScript 应用可提交任务、订阅事件并取得状态 |
| Phase 5 | 开放生态 | 授权、开发者文档、发布流程、兼容政策和漏洞流程可用 |

2026-11-11 的第一轮只执行 Phase 0 和 P0，其完成记录保持。2026-11-14 起，后续 [P0_IMPLEMENTATION_PLAN.md](P0_IMPLEMENTATION_PLAN.md) 任务按 R96／ADR-070 与 DSH0–DSH5 的承接顺序实施，不再等待同一范围的重复确认。

## 11. P0 立即任务

| 编号 | 交付 |
| --- | --- |
| P0-1 | 真实代码基线审计 |
| P0-2 | UI、Electron、Host、Runtime、模型、工具、知识和存储依赖图 |
| P0-3 | API、事件、任务、Agent、Tool、Host 消息和数据库 Contract Inventory |
| P0-4 | Runtime、Scheduler、Workforce、Workflow、Tool Registry、Knowledge、Automation 依赖审计 |
| P0-5 | 不超过 10 个可独立执行的下一阶段任务 |

P0 的机器可读证据在 `docs/architecture/evidence/p0-source-inventory.json`，由 `npm run architecture:snapshot` 从源码重新生成。

## 12. 开发与安全约束

禁止一次重写 Core Runtime、替换 Swift、迁移全部目录、删除可用功能、无验证换数据库，或同时改变 UI、协议、Runtime 和 Host。每次修改必须先理解、定最小范围、补测试、实施、验证、更新文档并留报告。

扩展安全逐步覆盖 Tool 权限、最小权限、文件范围、网络控制、进程授权、环境变量白名单、执行超时、资源限制、取消、审计、Pack 来源与签名，以及凭据隔离。

默认禁止第三方扩展访问全部本地文件、环境变量和进程。高风险工具必须由用户或管理员明确授权。

## 13. 测试矩阵

| 类别 | 重点 |
| --- | --- |
| Unit | 状态机、权限、路由、完成策略和纯业务规则 |
| Contract | Agent、Task、Tool、Event 的跨语言字段和数据夹具 |
| Integration | Core 与 Host、API 与存储、Tool Gateway 与 Runner |
| Runtime | Agent 执行、取消、超时、恢复和事件顺序 |
| Extension | Tool 与 Pack 发现、权限、加载和卸载 |
| Compatibility | 已知旧版本读写、未知新版本拒绝与明确错误 |
| E2E | 桌面聊天、任务、浏览器、终端和后台工作 |

macOS、Windows、交叉构建和实机验证必须分别记录。macOS 上的 Windows 打包不等于 Windows 实机验收。

## 14. ADR 与长期维护

现有架构决策统一维护在 `docs/decisions.md`。Architecture 2.1 的首条决策为 ADR-063；待 Phase 1 真正确定字段、版本和迁移方案时，再拆分 Open Core、Portable Core、Unified Contracts、Platform Contract、Runtime Deployment、Extension Manifest、SDK、Tool Permission 和 Protocol Versioning 的细项 ADR。

每份 ADR 至少包含背景、问题、决策、备选方案、影响、风险和迁移计划。目标结构不能代替基于真实代码的决定。

## 15. 第一轮完成标准

第一轮不以目录数量、抽象层数量或代码行数判定完成。必须能回答：

1. 当前 UI、Electron、Host、Runtime 和存储分别在哪里。
2. 谁调用谁，关键模块依赖哪些 UI 或 OS 能力。
3. 当前 Contract 有哪些定义、重复和兼容风险。
4. 哪些模块可独立测试，哪些仍被本机环境锁定。
5. 下一阶段可以独立执行的十项以内任务是什么。

最终演化目标是现有桌面持续可用、Core 不再被 UI 和 Host 锁定、协议可跨平台、第三方可开发 Tool 和 Pack、SDK 可独立使用、Runtime 可独立部署，并且核心能力有可复现测试和安全边界。
