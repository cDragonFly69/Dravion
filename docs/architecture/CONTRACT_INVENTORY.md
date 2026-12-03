# Dravion Contract Inventory

本清单回答当前有哪些跨模块或跨语言数据，定义在哪里，谁在使用，以及哪些地方是重复事实源。机器可读结果见 `docs/architecture/evidence/p0-source-inventory.json`。

结论是平台 TypeScript 已经有一组可信的 Zod 契约，通用桌面有少量 zod 外壳，但 macOS Swift、Windows Portable、本地 HTTP 和平台 API 之间仍缺统一的 Protocol Spec 与跨语言测试。

## 1. 领域与 API Contract

| 类别 | 定义位置 | 使用位置 | 兼容结论 |
| --- | --- | --- | --- |
| Task | `packages/contracts/src/task.ts` 的 `TaskSpec`、`TaskStatus`、`Budget` | `apps/api`、`apps/orchestrator`、`apps/runtime-host`、`packages/db` | 平台内以 Zod 为事实源；不是桌面 `RelayRunInput` 的同一结构 |
| Agent | `packages/contracts/src/agent.ts` 的 `AgentProfile`、`CredentialMode`、`AgentProtocol` | 平台 Worker、API、设备租约 | 平台 Profile 与桌面 `RelayRole` 语义不同，不能直接互换 |
| Event | `packages/contracts/src/run.ts` 的 `RunEvent` | Runtime Host、DB、SSE、设备租约 | 平台事件是带 `seq` 的判别联合；桌面 `RelayEvent` 是另一套 Codable |
| Tool | `packages/contracts/src/pack.ts` 的 `PackTool`、`ToolEffect`、`ApprovalLevel` | Tool Gateway、Pack Registry、API | 有 effect、approval 和证据字段；无统一输入输出 schema |
| Pack | `packages/contracts/src/pack.ts` 的 `PackManifest` | Pack Registry、Tool Gateway、API | 名称、版本、服务器、工具、网络、隔离和来源已验证 |
| Approval | `packages/contracts/src/approval.ts` 的 `Approval`、`ApprovalDecisionBody` | API、Temporal Workflow、Tool Gateway | HTTP 和 workflow signal 部分共用 |
| Connection | `packages/contracts/src/connection.ts` | API、Tool Gateway、Runner Grant | 公开元数据与凭据分离 |
| Device | `packages/contracts/src/device.ts` | API、桌面 D6 运行器、设备租约 | 有 v1/v2 能力兼容规则 |
| Workforce | `packages/contracts/src/workforce.ts` 的 35 个左右导出 | API、Temporal Workforce、平台 DB | 字段较多，Swift 手工镜像同名结构 |
| Automation | `packages/contracts/src/automation.ts` | API、Temporal Automation Workflow | 平台自动化步骤与桌面 `RelayAutomationModule` 不是同一格式 |
| API body/view | `apps/api/src/schemas.ts` | Fastify routes | 多数从领域 Zod 扩展，属于传输层投影 |
| API error | `apps/api/src/errors.ts` 的 `ErrorBody` | Fastify error handler | 统一为 `{error:{code,message}}`；桌面本地 HTTP 只保证相似形状 |

静态清单识别 88 个 Zod 导出和 84 个 TypeScript 导出类型。数量是扫描结果，不是稳定 API 数量；`apps/api/src/schemas.ts` 的传输 schema 不会被计入 `packages/contracts` 的 Zod 清单。

## 2. 桌面 Host 通信

| 层 | 定义 | 使用 | 风险 |
| --- | --- | --- | --- |
| JSON-line 外壳 | `apps/desktop-client/native/Sources/DravionDesktopHost/Main.swift` | `NativeRuntime` | 只校验 `id`、`method`、`params` 的基本类型 |
| TypeScript 响应外壳 | `apps/desktop-client/host/native-runtime.ts` 的 `responseSchema` | `NativeRuntime.send()` | Swift 端没有同一 zod／JSON Schema 定义 |
| 版本握手 | `DesktopProtocol.version` 与 TypeScript 的 `protocolVersion === 1` | Host 启动 | 方法参数和返回值不随协议版本自动验证 |
| 核心命令 | `Commands.swift` 中 67 条 `case` | `apps/desktop-client/host/server.ts` | 大而扁平，无命令级输入输出 schema |
| 系统命令 | `DesktopCommands.swift` 中 23 条 `case` | Electron IPC 和 Host server | 终端、额度、听写、刘海和浏览器同属一个命名空间 |
| Portable 命令 | `portable-runtime.ts` 的 28 条 `case` | Windows Host server | 与 macOS 命令行为存在 39 条差异 |
| 本地 HTTP | `apps/desktop-client/host/server.ts` 的 `/api/*` | React 页面 | 没有独立 OpenAPI，部分输入在路由内临时 zod 定义 |
| 桌面事件 | `apps/desktop-client/shared/desktop-protocol.ts` 的 `desktopEventSchema` | Electron → renderer | 外壳清晰，但事件覆盖范围有限 |
| 本地 SSE | `apps/desktop-client/host/events.ts`、`diffFrames()` | React 与 Host server | 帧类型由投影代码构造，没有单独协议文档 |
| Knowledge 投影 | `apps/desktop-client/host/projection.ts` 的 `knowledge`、可选 `knowledgeTotal` | React 知识库 | 总数是权威摘要，列表只含最近 60 条；旧宿主缺总数时不推算 |

## 3. 跨语言镜像

平台 Workforce 的 TypeScript 注释明确说明 Swift 在 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceModels.swift` 中手工镜像相同 JSON 字段。当前至少要覆盖以下对象：

| TypeScript | Swift 对应或近似对象 | 当前校验 |
| --- | --- | --- |
| `CompletionPolicy` | `RelayCompletionPolicy` | 字符串枚举靠两份代码一致 |
| `ResultProjection` | `RelayResultProjection` | Codable 解码，不是同一 schema 测试 |
| `EmployeeDefinition` / `Employee` | `RelayEmployeeProfile` / `RelayRole` | 实体拆分不同，不能只看名称 |
| `Channel` / `ChannelMessage` | `RelayChannel` / `RelayChannelMessage` | 字段名和值域手工维护 |
| `Assignment` | `RelayWorkAssignment` | 本机字段更多，平台只取稳定子集 |
| `Receipt` | `RelayDeliveryReceipt` | 报告存储方式不同，摘要字段需兼容 |
| `WorkflowDefinition` | `RelayWorkflowDefinition` | 节点字段和类型集合需要固定夹具 |
| `RunEvent` | `RelayEvent` 与 Host 事件投影 | 不是一一对应，需先分层再统一 |

`Contract Inventory` 不能把这些不同概念强行合并。Phase 1 应先建立“同名字段”“稳定子集”“仅本机”“仅平台”四类表，再决定 schema。

## 4. Host 能力 Contract

macOS 的 `DesktopAuthority.snapshot()` 和 Windows 的 `PortableRuntime.snapshot()` 都返回 `capabilities`。当前它们是对象字面量，不是公开 schema。

macOS 声明动态值：`browser.connected`、`dictation.available`、`companion.snapshot().widgetAvailable`。Windows 声明 `scheduler: !fixture`，其余多数为固定布尔值。客户端必须读取这些值，不能从平台名推断支持。

需要新增的共享形状至少包括：

| 字段 | 含义 |
| --- | --- |
| `protocolVersion` | Host 协议主版本 |
| `runtimeVersion` | 当前 Runtime 实现版本 |
| `platform` | `darwin`、`win32`、`linux` 或 `server` |
| `capabilities[]` | 能力 ID、版本、可用状态、原因和来源 |
| `observedAt` | 本次能力声明时间 |
| `expiresAt` | 可选过期时间，过期即未知 |

现有 `ExecutorCapabilitySnapshot` 是有价值的先例：`verified` 必须带可定位证据，过期或不兼容快照降级为未知。Host 通用能力也应采用同样的证据语义，不能只返回一个无来源布尔值。

## 5. 数据库实体

PostgreSQL 迁移识别 28 张表：任务与运行、事件、审批、产物、用量、工具调用、连接、登录动作、设备、租约、员工、频道、消息、分派、移交、回执、工作流及其运行、自动化、派发队列。

本机 Workforce SQLite 使用通用 `objects` 表保存多种 Codable 对象，并用 `messages`、`commands`、`occurrences`、`receipt_batches` 和 `dispatch_intents` 保存并发与幂等事实。这个设计不适合直接映射成 PostgreSQL 表。

Windows Portable 的聊天、员工、知识和工作流状态保存在 `desktop-workforce.json`，项目、连接和运行保存在 Portable Store 的状态文件。它与 macOS SQLite 是不同产品路径，不应在 Phase 1 编写自动迁移器。

## 6. 统一错误与取消

平台 API 错误有 `code` 和 `message`，Tool Gateway 有 `invalid_arguments`、`execution_failed`、`permission_denied`、`user_action_required`、`execution_unknown` 等失败语义。桌面 Host 错误主要传 `message`，取消通过请求 ID 和业务命令表达。

后续统一结构必须保留以下区别：

1. 参数无效。
2. 权限拒绝。
3. 需要人工操作。
4. 明确执行失败。
5. 已派发但结果未知。
6. 用户取消。
7. 超时。

不能把这些状态压成一个 `failed`，否则会破坏“未确认调用不得重放”和工具审计。
