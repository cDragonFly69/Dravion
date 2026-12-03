# Swift 原生上下文压缩与会话轮换审计

本记录对应 2026-11-24 实施前的静态源码审计。没有发起真实模型调用、联网、启动 GUI 或运行测试；下文测试项表示仓库已有覆盖，不表示本轮执行通过。后续实施和验证由主报告记录。

## 结论

Swift 已有 Claude 原生压缩阈值注入和 Codex 原生压缩事件展示，但当前 Workspace 使用的 SystemHost 没有传入 Claude 阈值。旧 Scheduler 的 100k、空闲、每日和结束换新属于另一个生命周期机制，不是原生上下文压缩。

当前 SystemHost 是 TypeScript Workspace 的原生执行 sidecar，代码明确不启动 Scheduler、Workforce 或旧业务数据库。因此不能因旧 Scheduler 有规则，就宣称当前桌面聊天已经使用这些规则。

## 原生压缩与读数

Claude 的压缩由客户端在调用内执行；Dravion 现有实现仅通过环境变量提供配置。Codex 则已有压缩事件接收，实施前没有统一的阈值配置字段。

| 事项 | 实施前证据 | 判断 |
| --- | --- | --- |
| Claude 阈值 | `platforms/desktop/Sources/RelayCore/Providers.swift:25` 的 `compactPercent`；`:815` 注入 `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` | 只有请求带值才覆盖环境；WorkBuddy 不注入 |
| 旧调度默认 | `Models.swift:735` 默认 60、有效值钳制 30–95、0 返回 nil；`Scheduler.swift:1927` 赋值 | 仅证明旧任务调度入口已传入 |
| 当前入口缺口 | `apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift:266` 构造请求，未赋值 `compactPercent` | Workspace 不会自动获得旧 routing 的 60% 默认 |
| Claude 压缩事件 | `Providers.swift` 的 `RelayEventCollector.consume` Claude 分支处理 user／assistant／result，未处理 `system`／`compact_boundary` | 客户端压缩可能发生，但此接入未形成真实压缩完成事件 |
| Codex 压缩事件 | `CodexConnector.swift:358` 接收 `contextCompaction` 并通过 tool 事件转发；`Workforce/ToolActivity.swift:182` 转为“压缩上下文” | 已有原生事件展示，不能把换新冒充该事件 |
| Codex 控制能力 | `Executor/RelayCapabilityProfiles.swift:311` 明示 Dravion 不能设置压缩 | 实施前能力表描述的是配置缺口，不代表 Codex 客户端不会自行压缩 |
| 原生读数 | `Providers.swift:1242` Claude 使用最后一次 assistant 的 input＋cache read＋cache write＋output；`CodexConnector.swift:449` 使用 `tokenUsage.last` 并接收窗口 | 读数与累计计费量分开；Codex CLI 不报告完整上下文大小（能力表 `:287`） |
| 跨进程读数 | `SystemHost.swift:331` outcome 保留 `contextTokens`／`contextWindow` | 父审计已核 TS 原样透传到 UI；实施前未用于新策略 |

除明确写出的完整路径外，上表短路径均位于 `platforms/desktop/Sources/RelayCore/`。共享工作区仍在编辑，行号为本次读取时的位置，检索符号名可复核。

## 旧 managed session 轮换

旧 Scheduler 在步骤之间预约换新，SessionPool 下次取得租约时清除 native session ID 和 checkpoint。旧会话仍记入 `previousSessionIDs`；这里没有对原生历史执行压缩，也没有调用模型生成交接摘要。

1. `Scheduler.swift:2418` 仅对非 longTask、成功且未提问的完整步骤检查 `result.contextTokens >= freshSessionThreshold`；默认阈值为 100,000（`Models.swift:753`）。达到阈值仅设置 `replacementRequested`，不会在调用中途切换。
2. `SessionPool.swift:118` 的 acquire 在确认执行已结束且租约空闲后处理预约：保存旧 ID、清 ID／checkpoint／contextTokens。下一次请求因此新建原生会话。
3. `Models.swift:740` 默认当地每日 4:00 换新；空闲默认 60 分钟且已知上下文至少 40,000 时换新。`Scheduler.swift:1722` 同时处理 live 和 parked session，保护忙碌或未确认调用。
4. `Scheduler.swift:2750` 在任务非失败终态后遗忘其独占使用的席位，排除仍被其他未完成任务引用的席位；失败留原会话以便继续。`SessionPool.swift:196` 对未确认调用保持保护。
5. `Scheduler.swift:2403` 将本员工在本任务最后回复的末尾 3,000 字符存入 `roleNotes`；`:2491` 仅在新会话附加一次。它是截取的工作笔记，不能称作模型生成的完整语义摘要。
6. `Scheduler.swift:2455` 重建目标、项目、规则、计划、相关子任务等上下文，并经已有预算组装；输入预算裁剪与原生会话压缩也是不同概念。

## 隔离与业务权威

旧 managed session 的 key 包含连接、provider、项目目录、模型、CC Switch provider、document／execution 用途及可选 batchScope，但不直接包含 employeeID（`SessionPool.swift:11`）。同用途的只读角色共享席位是明确已有行为，不能把该池直接搬进当前按员工／会话隔离的 Workspace。

旧 Workforce 的聊天线程另有 `employeeID|kind|scope` key（`Workforce/WorkforceModels.swift:173`）；任务群用 `task:<runID>` channel 并按员工生成 thread（`Workforce/TaskChat.swift:55`、`:95`）。它与旧 Scheduler 席位池并非同一层。当前隔离权威应由共享宿主审计确认，不能从旧线程规则推断。

`SystemHost.swift:23` 明确仅为 TypeScript Workspace 的 sidecar。`WorkspaceAuthority.swift:7` 在权威迁移标记存在时拒绝旧写入；`Persistence.swift:126`、`:297`、`:621` 使用该门控。这提供了避免双业务权威的代码证据。

## 已有覆盖与最小增量

仓库已有旧轮换和 Codex 事件测试，可复用其隔离 fixture。最小增量应放在现有请求与配置入口，保留事件来自客户端的事实边界。

- `Tests/RelayCoreTests/RelayCoreTests.swift:830` 覆盖成功步骤超阈换新、工作笔记只在新会话带入、默认 60% 请求值；`:856` 覆盖空闲和每日边界；`:875` 覆盖按用途共享席位。
- `Tests/RelayCoreTests/LongTaskTests.swift:138` 覆盖批次内续接、跨批次换新及提问恢复，说明旧通用阈值不应覆盖 longTask 的批次规则。
- `Tests/RelayCoreTests/ToolActivityTests.swift:147` 覆盖真实压缩事件按 identity 合并；`RelayCodexTests.swift:578` fixture 提供 contextCompaction 开始与完成。
- 建议为 SystemHost 增加可选、严格验证的压缩配置；Claude 沿用现有环境变量，Codex 复用原有配置序列化入口。0 或未设置保持客户端默认，不静默补值。
- 建议映射 Claude 实际 `system/compact_boundary` 为已完成事件，不伪造开始、进度、节省 token 或摘要；测试普通 system 事件不会变成压缩。
- 建议共享宿主测试 scope 隔离、未知读数不估算、原生压缩与会话换新事件分离；Swift 仅负责验证和执行请求，不重启旧调度权威。
