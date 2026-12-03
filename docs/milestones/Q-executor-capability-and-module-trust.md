# Q 质量基线：执行器能力契约与模块信任边界

状态：实施规范，2026-11-03 源码复核修订；Q 新增代码尚未开始，既有 E／H 能力不据此改写为未实现
追溯：R26（执行器能力统一表达）、R41、R42（按模块安装）、R45（工具白名单）、R43（跨模块不变量测试）；实施阶段 E1、E7、F1、F2、H2
来源：T3 Code 的能力契约与事务实现、Orca 的插件授权与撤销、HiFox 的私有化说明、Codeg 的 ACP 会话实现、Lancer 的分支回执、EvoFlow 的对账与场景评测
配套：[六项目源码复核](../research/agent-workspaces-quality-2026-11-03.md)、[本轮交付报告](../reports/2026-11-03-agent-workspaces-quality.md)；11 月 2 日文档保留为历史记录

编码入口：[Q 源码复用执行手册](Q-source-reuse-execution.md)。用户随后要求将可复用模块写成供另一名 Agent 开发的文档；四家源码的导入、适配、QR0–QR6 批次与验收按该手册执行，EvoFlow 仍只作设计参考。

本文把六项目研究中适用的机制转成实施契约。源码事实、建议和本轮验证分别记录；新增能力尚未实现。倡议持久派发与进程恢复的补强归 E／H，具体问题与验收见配套研究第 4.2 节。

## 1. 质量问题长什么样

Dravion 已有执行器协议、能力枚举与设备租约。Q 的目标是统一这些机制的能力表达和失败语义，减少新增执行器时需要重复修改的调用方逻辑。

**已有三个基础。** `RelayAgentExecuting` 已统一桌面执行器的预检、执行、事件与会话 ID；`RelayToolAllowlist.Enforcement` 已用 exact／readOnlyOnly／unsupported 表达工具限制能力；`DeviceCapabilities` 已在设备租约里上报客户端 vendor、version、available 和目录。Q 复用这些入口并扩展证据表达。

**需要统一的是行为判断。** 额外目录、工具白名单、会话恢复和用量上报的差异散在调度、适配器与界面中。二进制路径、协议解析等厂商专属逻辑仍属于适配器；不能把所有种类分支都算成缺陷。`cliFallback`、`revealInClient`、`allowedModels` 等配置也不等同于实际能力，必须分别表达用户选择与执行环境事实。

R26 要求统一表达执行器与运行地点。验收应检查新增执行器能否复用门控及错误语义，不能按搜索命中次数或固定行号衡量架构质量。

## 2. 四条原则

原则一：能力判断集中表达。调用方通过能力门控选择行为；协议、传输构造和厂商专属解析仍留在适配器，不机械删除合法分支。

原则二：能力缺失必须有明确结果。不支持或未知时，返回类型化拒绝，或采用已经授权且满足同一约束的替代方式。不能吞错、用提示词代替强制权限，或把未上报用量计为零。

原则三：模块的来源和执行内容必须可追踪。自动化脚本已经能保存并自动安装，必须覆盖已装内容的迁移。来源、发布者验证、内容指纹、权限上限和宿主兼容性分别记录；哈希不是作者签名。

原则四：失败必须可归因。界面解释缺哪项能力和有哪些可用替代，诊断保留原始错误与 cause；权限拒绝、能力不足、连接失效和执行失败不能混成一种错误。

## 3. Q1 执行器能力表

### 3.1 类型定义

计划新增 `platforms/desktop/Sources/RelayCore/Executor/RelayExecutorCapabilities.swift`。以下是字段草案，按 Dravion 实际需求分组，不以追平上游字段数为目标。平台 ACP 已接入，本规范补足桌面与跨端的统一能力表达。

布尔字段只是已识别能力的投影。外层探测快照必须区分已证实、不支持和未知，并保存适配器版本、执行器版本、传输、探测时间与证据来源；只有证据适用时才可投影为支持。

```swift
public struct RelayExecutorCapabilities: Codable, Equatable, Sendable {
    /// 契约主版本；只接受明确支持的主版本，同主版本内按兼容规则增加可选字段。
    public var version: Int = 1
    public var session: Session
    public var turn: Turn
    public var stream: Stream
    public var tool: Tool
    public var approval: Approval
    public var usage: Usage
    public var workspace: Workspace
    public var model: Model
    public var interaction: Interaction
    public var limit: Limit

    public struct Session: Codable, Equatable, Sendable {
        /// 能按上次的会话 ID 继续，而不是每次重开。
        public var resume: Bool = false
        /// 原生分叉与续接分别协商，不能由 resume 推断。
        public var fork: Bool = false
        /// 上报每次调用结束时的上下文 token，驱动 RelayRouting.freshSessionAtTokens。
        public var reportsContextTokens: Bool = false
        /// 支持在同一会话内压缩（Claude 的 compact 百分比）。
        public var compaction: Bool = false
    }

    public struct Turn: Codable, Equatable, Sendable {
        /// 能中断正在跑的轮次。
        public var interrupt: Bool = false
        /// 能靠「中断后重开一轮」实现应用层插话。
        public var steeringByRestart: Bool = false
        /// 轮次结束信号的可信度。weak / none 时由适配器按策略推断，并标注关联强度。
        public var terminalSignal: Signal = .weak
    }

    public struct Stream: Codable, Equatable, Sendable {
        public var toolEvents: Bool = false
        public var planEvents: Bool = false
        public var reasoning: Bool = false
        /// 显式发消息完成事件；为假时在根轮次结束时关闭消息。
        public var messageCompleted: Bool = false
    }

    public struct Tool: Codable, Equatable, Sendable {
        /// 精确工具白名单的强制能力，替代 ToolAllowlist.Enforcement 里的种类判断。
        public var allowlist: Allowlist = .unsupported
        /// 能由宿主注入 MCP 配置（例如把 Gateway 地址写进沙箱内 mcp.json）。
        public var mcpConfigInjection: Bool = false
        /// 除任务目录外还能接受额外可写目录。
        public var extraWritableDirectories: Bool = false
        /// 当前版本和传输能强制只读；不能由提示词或厂商名称推断。
        public var readOnlyEnforced: Bool = false
    }

    public struct Approval: Codable, Equatable, Sendable {
        public var command: Bool = false
        public var fileChange: Bool = false
        /// 审批请求带原生 ID，能精确回应而不是按顺序猜。
        public var hasRequestID: Bool = false
        /// 回调只在运行期有效；为真时过期请求必须标 not_resumable。
        public var liveOnly: Bool = false
    }

    public struct Usage: Codable, Equatable, Sendable {
        public var reported: Bool = false
        public var cacheRead: Bool = false
        public var cacheWrite: Bool = false
    }

    public struct Workspace: Codable, Equatable, Sendable {
        /// 能在独立 worktree 里写。
        public var worktree: Bool = false
        /// 写入被限制在任务目录本身（当前 DeepSeek Harness 属于这一类）。
        public var sandboxedToTaskDirectory: Bool = false
    }

    public struct Model: Codable, Equatable, Sendable {
        public var allowedModelsEnforced: Bool = false
        public var switchWithinSession: Bool = false
    }

    public struct Interaction: Codable, Equatable, Sendable {
        public var structuredQuestions: Bool = false
        public var images: Bool = false
        public var attachments: Bool = false
    }

    public struct Limit: Codable, Equatable, Sendable {
        /// 能从输出里识别限流或订阅额度耗尽（RelayRecovery.isSubscriptionLimit 目前靠字符串）。
        public var rateLimitSignal: Bool = false
    }

    public enum Signal: String, Codable, Sendable { case strong, weak, none }
    public enum Allowlist: String, Codable, Sendable { case exact, readOnlyOnly, unsupported }
}

public struct RelayExecutorCapabilitySnapshot: Codable, Equatable, Sendable {
    public var id: String
    public var adapterVersion: String
    public var executorVersion: String?
    public var transport: String
    public var observedAt: Date
    public var expiresAt: Date?
    public var capabilities: RelayExecutorCapabilities
    /// 键由同一能力契约定义；缺少某个键意味着未知，不能推断为支持。
    public var evidence: [String: Evidence]

    public struct Evidence: Codable, Equatable, Sendable {
        public enum State: String, Codable, Sendable { case verified, unsupported, unknown }
        public var state: State
        public var referenceID: String?
        public var reason: String?
    }
}
```

门控必须同时读取能力值与对应证据；verified 需要可定位的 referenceID，且快照仍适用于本次环境。不能绕过外层快照直接用默认布尔值判定支持。快照 ID、版本和权限依据随运行审计保存。

### 3.2 每个字段现在由谁承担

这张表是本文最该被反复看的部分：左列是能力位，右列是它今天藏在哪。填完这张表，Q1 的验收标准就有了。

| 能力位 | 现在的位置 | 现状 |
| --- | --- | --- |
| `tool.allowlist` | `ToolAllowlist.swift:11` 的 `Enforcement` | 已经是对的，只需改成从能力表取 |
| `tool.extraWritableDirectories` | `Scheduler.swift:495` 的硬编码中文提示 | 行为正确，位置错：应该在授权按钮上就说明 |
| `turn.terminalSignal` | `RelayRun.externalTurnUnconfirmed` | 已有推断，但没有声明能力 |
| `limit.rateLimitSignal` | `RelayRecovery.isSubscriptionLimit(message)` 按字符串匹配 | 脆弱点：换一种措辞就失效 |
| `workspace.sandboxedToTaskDirectory` | 同上，与额外目录共用一处判断 | 两个能力被压成一个分支 |
| `session.resume` | `RelayAgentRequest.sessionID` 传不传 | 传了不代表对方支持，失败要等到调用后 |
| `usage.cacheRead` / `cacheWrite` | `RelayAgentResult.cachedInputTokens` 的注释「各客户端字段不同」 | 差异在注释里，不在数据里 |
| `model.allowedModelsEnforced` | `RelayConnection.allowedModels` | 只是配置，没有「该执行器是否真能强制」 |
| `interaction.structuredQuestions` | `RelayUserQuestion` 的产出方各不相同 | 没有能力声明，UI 无法判断该不该给入口 |

### 3.3 上报与版本

能力快照由适配器在预检／协议协商阶段生成。`RelayConnection` 只存用户配置；运行审计保存实际使用的能力快照及版本，不能把上次探测结果当作永久能力。

只接受明确支持的契约主版本，未知主版本返回不兼容。已支持主版本内，未知可选字段按该版本的兼容规则处理；缺失的能力标 unknown，不允许满足硬性权限或预算要求。执行器升级、传输切换、探测过期和连接改变时重新探测并门控。

### 3.4 与现有枚举的兼容

`RelayToolAllowlist.Enforcement` 保留为能力快照的投影，不另存一份厂商查表。现有 H2 测试继续跑，并增加未知能力和版本变化用例。当前 readOnlyOnly 执行器不能精确限制一部分写工具；界面已说明这一点，迁移不能把这种提示包装成精确白名单。

## 4. Q2 适配器契约

### 4.1 协议扩展

`RelayAgentExecuting` 加一个必须实现的能力方法，其余保持不变。协议已经很薄，不要趁这次做大的重构。

```swift
@MainActor public protocol RelayAgentExecuting {
    /// 新：查询已探测的能力。未探测时返回未知快照，不得因查询而启动任务或调用模型。
    func capabilities(_ connection: RelayConnection) -> RelayExecutorCapabilitySnapshot
    func preflight(_ role: RelayRole, connection: RelayConnection) async throws
    func execute(_ request: RelayAgentRequest, emit: @escaping @MainActor (RelayEventKind, String) -> Void,
                 session: @escaping @MainActor (String) -> Void) async throws -> RelayAgentResult
}
```

### 4.2 传输解析要变成数据

传输构造留在适配器；对外声明可用传输、能力差异及切换条件。用户是否允许 CLI fallback 仍是配置。调用前可以选择满足同一权限约束的已授权传输；执行结果不明时不能以 fallback 名义重新发送写操作。实际切换必须留下可见事件。

### 4.3 门控层

新增 `RelayCapabilityGate`，根据任务要求、能力快照及现有授权判断可用性。返回支持、可解释的替代方案或类型化拒绝；不自行授予权限、不自动改派未授权执行器。调度器不再重复判断同一能力。

```swift
public enum RelayDegradation: Equatable, Sendable {
    case unavailable(reason: String, alternatives: [String])
    case degraded(reason: String, fallback: String)
    case supported
}
```

## 5. Q3 降级策略

以下条件包括能力缺失、证据未知和明确为真的 liveOnly；真假方向分别写明。替代方式只有满足原权限和完成约束时才能执行，否则明确拒绝。

| 条件 | 系统行为 | 用户看到 |
| --- | --- | --- |
| `turn.interrupt = false` | 不发送原生中断；独立的停会话能力若已支持，可按原请求使用 | 明确区分中断轮次与停止会话 |
| `turn.steeringByRestart = false` | 不执行中断重开；支持排队时保存到下一轮，否则拒绝该操作 | 说明何时生效，或为什么不能插话 |
| `turn.terminalSignal` 为 weak / none | 推断结果标为 unconfirmed，不据此宣称 verified | 标明结束信号弱及缺少的验证 |
| `tool.extraWritableDirectories = false` | 需要额外可写目录的任务拒绝，候选由能力表生成 | 列出能力不足原因和已授权候选 |
| `tool.mcpConfigInjection = false` | 任务必须接工具网关时拒绝；其他注入方式需独立证实支持 | 说明缺少所需工具能力 |
| `tool.readOnlyEnforced = false` | 不接必须强制只读的任务；提示词不能替代 | 说明无法提供要求的只读保证 |
| `approval.command = false` | 需要交互审批且无等价的既有授权策略时拒绝 | 说明该任务所需的审批能力不足 |
| `approval.liveOnly = true` | 原进程失效后将待回应请求标 `not_resumable` | 显示过期原因，不能伪装成已回应 |
| `session.resume = false` | 不发送原生续接；仅在支持且已授权时创建摘要转移 | 标明新会话、覆盖范围与省略项 |
| `usage.reported = false` | 记录 unknown／not_reported；需要可靠用量计量的预算任务不派发 | 显示未上报，不显示零成本 |
| `model.switchWithinSession = false` | 不能原地换模型；按 Q6 创建可追溯的新会话转移 | 区分原生续接与摘要转移 |
| `limit.rateLimitSignal = false` | 保留分类后的执行错误与原始 cause | 不把未知失败写成额度用尽 |

门控测试必须证明下面五条不变量，而不是只验证字段能解码。

1. 拒绝不启动任务进程、不调用模型、不产生业务副作用；允许保留拒绝审计。
2. 能力拒绝类型化，运行失败保留原始 cause，不用成功或空结果替代异常。
3. 支持时入口可操作；不支持时可显示禁用入口和原因，替代方案必须满足原约束。
4. 单次运行引用不可变的能力快照；权限撤销即时生效，传输或环境变化触发重新门控。
5. 未知能力不能满足硬要求；未知主版本拒绝，兼容规则不得扩大授权。

## 6. Q4 设备与租约复用同一张表

设备侧不改实体，只把能力描述扩成同一张表的线上投影，并加一个版本号做协商。

```ts
export const ExecutorCapabilities = z.object({
  version: z.literal(1),
  session: z.object({ resume: z.boolean(), fork: z.boolean(), reportsContextTokens: z.boolean(), compaction: z.boolean() }),
  turn: z.object({ interrupt: z.boolean(), steeringByRestart: z.boolean(), terminalSignal: z.enum(["strong", "weak", "none"]) }),
  tool: z.object({ allowlist: z.enum(["exact", "readOnlyOnly", "unsupported"]), mcpConfigInjection: z.boolean(), extraWritableDirectories: z.boolean(), readOnlyEnforced: z.boolean() }),
  // 其余各组同形，字段与 Swift 侧一一对应
});

export const ExecutorCapabilitySnapshot = z.object({
  id: z.string().min(1).max(128),
  adapterVersion: z.string().min(1).max(80),
  executorVersion: z.string().max(80).nullish(),
  transport: z.string().min(1).max(80),
  observedAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullish(),
  capabilities: ExecutorCapabilities,
  evidence: z.record(z.string(), z.object({
    state: z.enum(["verified", "unsupported", "unknown"]),
    referenceID: z.string().nullish(),
    reason: z.string().nullish(),
  })),
});

export const DeviceCapabilitiesV2 = z.object({
  capabilitiesVersion: z.literal(2),
  executors: z.array(z.object({
    vendor: z.string().regex(/^[a-z][a-z0-9-]*$/),
    version: z.string().max(80).optional(),
    available: z.boolean(),
    capabilitySnapshot: ExecutorCapabilitySnapshot,
  })).max(32),
  directories: z.array(z.string().regex(/^\//)).max(64),
});
```

上例展示线上字段形状；实际 schema 还须校验已知能力键、verified 的证据引用、各字段长度和数量，以及版本字段与快照的一致性。服务端依据租约、探测新鲜度及原权限共同筛选，不能把设备自报能力当作授权。

线协议日期统一为 UTC ISO-8601，Swift 编解码器显式设置日期策略；可选字段允许省略或为 null。缺失能力的 unknown 归一化由共同契约定义，不能依赖 Swift 属性默认值自动完成。迁移以 Swift／TypeScript 双向固定夹具验证字段、日期、版本和未知能力语义。

迁移时服务端兼容已有 v1（旧 `clients`）和已知 v2。v1 缺失的证据记 unknown，仍可领取不依赖这些能力的旧任务；不能领取需要强隔离等新增保证的任务。客户端先协商版本，服务端覆盖相应设备后再切换。根据真实旧版本使用情况规定淘汰窗口，不能默认一版后删除。

## 7. Q5 模块信任边界

`pack.yaml` 已有工具级 `effect` 与 `approval`，继续保留。新增模块来源、执行档位和内容身份；自动化脚本不一定走 Pack 装载路径，必须在实际脚本存储和执行器上实施相同规则。

```yaml
name: xiaohongshu-flow
version: 0.2.0
# 新增：模块索要的最大权限。超出档位的贡献在校验期直接失败。
execution: trusted-worker    # 示例含服务器进程；档位必须匹配真实贡献与隔离方式
# 新增：支持的最低宿主版本。老宿主拒载，不降级运行。
engines:
  dravion: ">=0.9.0"
# 新增：来源标签不等于签名认证；本地内容不得冒充已验证发布者。
publisher: local
servers: [...]
tools: [...]
```

校验规则按顺序执行，任何一条不过就整包拒装：

- `execution` 档与声明内容不一致时拒绝。声明 `data` 却带 `tools` 或 `servers`，拒绝；声明 `declarative` 却带 UI 入口，拒绝。
- 每类贡献有命名的数量与大小上限，按现有目录规模和测试固定；超出时明确拒绝，不能直接照搬上游数值。
- `engines.dravion` 用宿主版本做门；宿主版本低于声明值直接拒载。
- 仓库 owner、本地来源和验证过的发布者身份分别记录；受保留的官方标识只有经过可信来源验证时才接受，不能靠手填声明。
- 宿主尚未支持的扩展字段不能默认为可执行；按明确的兼容规则拒绝。已有技能与 MCP 路径不能因新 schema 被误当成未支持扩展。
- 技能与脚本记录来源、实际执行内容哈希、权限上限和授权依据。来源缺失明确标记未知，不自动推断可信或降档后照常执行。
- 授权绑定能力、执行档位和实际可执行／指令性内容。更新比较新增能力、范围扩大和命令变化，不能让同一个模块 ID 继承对另一份内容的授权。
- 已装脚本按原授权迁移并记录本地内容身份，不要求用户重新批准已经授权的自动保存和执行。超出既有授权的变化走原授权机制，未经支持的能力明确拒绝。
- 排队后、产生副作用前再次检查停用、撤销与内容身份，避免只在安装入口检查。

外层声明必须由真实装载器和运行边界强制，不能把 schema 当沙箱。工具级 `effect`／`approval` 再判断本次调用是否在授权范围内；已有授权覆盖的调用继续执行，不额外引入逐次审批。

## 8. Q6 轮次与血缘的最小增量

先沿用 `RelayThread.turns`、assignment、attempt 与现有回执的关联，确认哪个实体缺少来源和覆盖记录，再增加必要字段。不能重复维护轮次计数；Swift 存储属性也不能通过 extension 添加。下面仅是转移记录的字段草案，实际 ID 类型与持久化归属须匹配已有模型。

```swift
public struct RelayContextTransfer: Codable, Equatable, Sendable {
    public enum Mode: String, Codable, Sendable { case nativeResume, nativeFork, summary }
    public var mode: Mode
    public var sourceThreadID: String
    public var targetThreadID: String
    public var sourceAssignmentID: String?
    public var coveredTurnIDs: [String]
    public var omittedItems: [String]
    public var consumedAt: Date?
}
```

子执行完成不能单独关闭父轮次；父级按现有完成策略与所需回执归约。原生续接、原生分叉和摘要移交分别记录，跨厂商不能复用原生会话 ID。覆盖范围、附件、预算、省略原因及接收方消费结果须可追踪；摘要不能冒充完整历史。具体测试见六项目研究第 4.5 节。

## 9. 分四步落地

按下面四步推进，每步保留旧数据读取与可回退的迁移证据。Q6 的会话转移另随 E1／E2 实施，依赖能力契约，不以增加几个字段宣告完成。

**第一步，能力表与门控。** 盘点 `RelayProviderKind` 当前七类及各传输，用证据填能力快照；先迁移额外目录与强制只读门控。支持路径应保持行为，原来不满足硬要求的路径改为明确拒绝，并记录这是有意的行为修正。验收覆盖已知版本、未知能力与错误原因。

**第二步，统一调用方判断。** 调度器、权限投影与界面复用门控，保留适配器内的二进制和协议逻辑。验收包括平台验证、原生场景与契约矩阵，以及按模块依赖或语法语义检查门控边界；不用行号或 `.kind ==` 次数作为白名单。

**第三步，设备投影。** 扩展既有契约并协商版本。验证 v1 仍能执行不依赖新增保证的任务，v2 满足相应能力才可领取租约，过期或不满足要求的组合被明确拒绝；同时验证吊销与重新探测，不新增设备注册权威。

**第四步，模块与脚本信任。** 同时覆盖 Pack 和已装脚本的来源迁移、内容指纹、更新扩权及运行前撤销校验。验收包括已有授权继续有效、内容变化可识别、权限扩大不自动继承、撤销后无新副作用；未知来源不被当作可信。

R41 脚本安装已经存在，第四步从一开始就必须包含存量迁移，不能再用“首次开放安装前”作为前提。

## 10. 测试与静态检查

测试覆盖门控后的可观察行为：拒绝不派发、替代不扩大权限、unknown 不计零用量、原生与摘要恢复不混淆、liveOnly 审批在原进程失效后不可回应。记录每种真实版本／传输的协商证据，再用协议 transcript 和可注入能力的执行器测试竞态与失败。

优先扩展现有假执行器以注入能力，不为每组字段创建一套重复 mock。弱能力夹具应能证明同一任务因要求不同而被接收或拒绝，测试不能只重复实现中的查表逻辑。

必要的架构检查接进 `npm run verify`，基于允许的依赖方向、模块边界或 AST。原生行为测试仍单独执行；TypeScript 检查不能代替 Swift 编译与运行验证。

## 11. 反模式

**不要按上游分组数建模。** 只增加有调用方和可验证语义的能力，保持 Dravion 自己的完成与权限策略。

**不要把 ACP 写成尚未接入。** `apps/runtime-host/src/acp-session.ts` 已有实现。Q 要补的是协商、恢复与门控的一致性，不能为了增加协议覆盖数量绕过能力证据。

**不要把执行器名字写进界面文案。** 「换给 Claude 或 Codex」这种句子应该由能力表生成候选列表，而不是硬编码。否则每加一个执行器都要改文案。

**不要为多模型比稿另造调度器。** 本轮没有固定任务集上的质量与成本收益证据，这不是 Q 的前置工作。

**不要让能力位变成第二套权限。** 能力是「能不能」，权限是「许不许」，`toolApproval` 与 `toolAllowlist` 仍在权限层。混在一起以后无法回答「是谁拒绝了这次调用」。

**不要保留独立维护的能力真值。** `Enforcement` 与设备上报是同一适配器证据的投影；历史运行保留当时快照，不能用当前能力重写历史。

**不要在能力表里放产品决策。** 「是否允许订阅账号」属于条款与配置，不属于执行器能力。

## 12. 风险与观测

主要风险是能力声明与实际运行不符。每个“支持”声明应关联具体版本、传输和可定位证据；缺证据的保证标未知。升级或环境变化时重新验证，不能依靠一次手工填表永久生效。

门控也可能被某条执行路径绕过。每次调用记录能力快照 ID、所需能力、授权依据和拒绝原因；必须在真正派发及产生受保护副作用前落实约束，不能只事后打印日志。

设备版本并存需要明确协商与迁移测试。淘汰时间依据部署覆盖和兼容证据决定；到期仍有受支持旧设备时，应显式调整计划，不能静默扩大能力或删除兼容读取。

## 13. 追溯与决策建议

以下是候选决策议题，尚未新增或标记 Accepted ADR，也不预占编号。

- 执行器能力由适配器证据生成，调用方通过统一门控消费。
- 模块授权绑定内容和能力，保留现有工具级 effect／approval 与用户已有授权。
- 会话转移沿用 Thread／assignment／attempt 的身份，按实际缺口增加覆盖和来源记录。

需求追溯：Q1、Q2 服务 R26；Q3 服务 R26 与所有面向用户的能力呈现；Q4 服务 R26 与 R18 的设备调度；Q5 服务 R41、R42；Q6 服务 R43、H3 与 R38 的后续。

## 14. 附录：六个来源各借了什么

本轮只借语义与结构，没有新导入代码。来源、固定提交和证据级别已登记在 `docs/source-provenance.md`；Lancer 既有已授权移植与本轮研究分别记录，EvoFlow 继续受 ADR-040 约束。

| 来源 | 借的 | 没借的 |
| --- | --- | --- |
| T3 Code（MIT） | 能力契约、事务与副作用分类、有预算的移交及相关测试 | 整套 Effect 控制面和生命周期权威 |
| Orca（MIT） | 执行档位、内容授权指纹、更新扩权检测、运行前撤销校验 | 把 schema 当 OS 沙箱，把缓存清理当工作树删除 |
| Codeg（Apache-2.0） | ACP 能力协商、早到事件关联、fork 与委派竞态测试 | 整套 Rust 适配层与无限画布 |
| HiFox（官网） | 设备注册与真实任务部署验收的产品参照 | 未公开的实现与未核实的商业条款 |
| Lancer（MIT） | 快照异常场景、直接子级回执批量消费、有界摘要 | 重复实现已移植的快照和轨迹 UI |
| EvoFlow（受限） | 值班预算、持久对账、共享 epoch 作用域及负向场景 | 源码、LangGraph，以及超限即 completed 的终态语义 |

---

## 15. 调研完成记录：2026-11-03

本轮完成六项目源码／官网复核和本规范的事实修订，Q1–Q6 的新增产品实现仍未开始。修订删除了提示词替代强制只读、未知用量计零、能力为假却中断重开、按行号做架构门禁等错误建议，并补全存量脚本迁移与 EvoFlow 边界。

原始来源索引包括 68 个固定提交文件及各自 SHA-256／Git blob hash；Lancer 完整文件树差异 10 项，六个关键机制文件一致。本机 29 个关键文件的哈希固定了含既有未提交改动的测试对象。证据均保存在[本轮证据目录](../reports/assets/2026-11-03-agent-workspaces-quality/)。

验证命令为根目录的 `npm run verify`；原生先执行 `swift build --build-tests --disable-sandbox`，再执行 `swift test --skip-build --disable-sandbox --filter 'ScenarioTests|ReconcileTests|ToolAllowlistTests|GoalTests|DutyTests|WorkforceTests'`。平台退出码 0，20 个文件、163 项测试通过，总耗时 23.582 秒。Swift 退出码 0，六个套件报告 60 项，59 项执行通过、1 项夹具生成跳过，测试耗时 5.148 秒。

所有原生用例名、耗时、跳过项、命令环境与原始输出哈希见[验证记录](../reports/assets/2026-11-03-agent-workspaces-quality/validation.json)。两个测试进程均设 60 秒硬超时，原生构建不计入测试时限。本轮未运行上游应用、真实模型、真实窗口点击或实际 kill/restart，不能据此宣布新的恢复路径已验收。

人可读入口为[六项目质量调研报告](../reports/2026-11-03-agent-workspaces-quality.md)，问题、影响文件与未来验收见[完整研究](../research/agent-workspaces-quality-2026-11-03.md)。本轮未修改产品代码、未提交或推送；以后每次实施仍需在所属阶段追加完成记录。

### 2026-11-03 后续：源码复用开发交接

按用户“写入文档，让另一个 agent 开始写代码”的要求，新增[执行手册](Q-source-reuse-execution.md)和[交付报告](../reports/2026-11-03-source-reuse-handoff.md)。已提供固定来源、逐文件入口、实际代码接入点、批次依赖、迁移和验收方法；这是开发文档完成，不代表 Q 或 QR 产品实现已经完成。
