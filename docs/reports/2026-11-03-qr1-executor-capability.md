# QR1 交付报告：版本化能力快照、统一门控与设备投影

日期：2026-11-03。对应批次：QR1（`docs/milestones/Q-source-reuse-execution.md` §5）。需求追溯：R26、R45；阶段 Q1–Q4、E1、E7、H2。前置：QR0（见 `docs/reports/2026-11-03-qr0-source-baseline.md`）。

这一批做的是把「这个执行器到底能不能做这件事」从散落在各处的厂商判断，收成一份带证据的快照，再让所有派发入口通过同一个门控消费它。改动的重点是位置和形状，不是加权限：能做的事还是原来那些，做不了的事从「静默降级」改成「明确拒绝并说明原因」。

## 1. 结论

七类执行器 × 四条传输的能力表已经落在 `RelayCapabilityProfiles`，每个能力位都有一条可定位的证据或明确的 unsupported/unknown 及原因，没有用默认值冒充已验证。门控 `RelayCapabilityGate` 同时被调度器（派发前）和 `RelayProviders`（副作用边界）调用，`RelayToolAllowlist.Enforcement` 改成这张表的投影，不再有第二份厂商查表。设备侧新增能力契约 v2，v1 设备照常注册与派单。

验证结果：原生测试 255 项 / 21 个 suite 通过（QR1 之前 241/20，新增 14 项）；平台 `npm run verify` 185 项 / 21 个文件通过（之前 163/20，新增 22 项）；集成测试 70 项 / 15 个文件通过，其中新增 1 项专门验证「v1 设备拿不到需要新保证的租约、v2 设备证明得了才拿得到」。

## 2. 能力表与证据

能力形状按 Q 文档 §3.1 的十一组落地（session／turn／stream／tool／approval／usage／workspace／model／interaction／limit，加契约主版本），证据是 `verified`／`unsupported`／`unknown` 三态加可选的可定位引用。

填表时守的两条线：一是**有实现才有 verified**，引用写具体位置，比如 Codex 的 `turn.interrupt` 引用 `CodexConnector.sendInterrupt: turn/interrupt`，Claude 的 `tool.extraWritableDirectories` 引用 `Providers.execute(claude): --add-dir`；二是**说得清为什么没有**，比如 WorkBuddy App 的 `tool.readOnlyEnforced` 记为 unsupported 并写明「应用按允许完全访问运行，Dravion 不能强制只读」。

有几处是故意记成 unknown 而不是 false 的：`limit.rateLimitSignal` 现在靠 `RelayRecovery.isSubscriptionLimit` 的字符串匹配，换一种措辞就失效，这不是稳定能力，写成 unknown 并注明理由；WorkBuddy App 的用量只在页面出现「共消耗」页脚时读得到，也记 unknown。unknown 在门控里永远不能满足硬要求，所以这样记录是安全的一侧。

`executorVersion` 普遍为空。本批没有对每个执行器跑真实探测，而手册要求不能把上次探测当永久能力，所以留空按 unknown 处理，门控不会因为版本缺失就放行。

## 3. 门控怎么用

`RelayCapabilityGate.decide(...)` 是纯函数：输入快照、员工、阶段、额外目录、会话 ID，输出 `supported`／`degraded(原因, 降级方式)`／`unavailable(原因, 候选)`，外加几条可执行调整（去掉额外目录、不发会话 ID、拒接只读要求、用量是否上报）和给用户看的说明。

它被两处调用，且只被这两处调用：`RelayScheduler.preflight` 在派发前失败，把原因写进事件让用户看见；`RelayProviders.execute` 在真正启动子进程之前再判一次，按判决改请求。这样「排队时检查通过、执行时已经撤销」的窗口被关掉，也没有第三条路径各写一份判断。

行为上只有一处是有意的改变：DeepSeek Harness 收不到额外可写目录，以前是静默忽略（只在授权时提示一句），现在会把请求里的目录去掉并逐次说明「只写任务目录，需要改项目外目录请换执行器」。这不影响任务能否跑完，但不再假装那个目录可写。

其余降级都保持原有行为，只是换成可解释的说法：readOnlyOnly 客户端上选了写工具，仍然是可写执行加一条说明，不包装成精确白名单；不支持原生续接的执行器不发会话 ID，明确新开会话；不上报用量的执行器用量记 unknown，不记 0。

## 4. 设备契约 v2 与派发筛选

线上新增 `capabilitiesVersion: 2`：`executors[]` 每项带 `vendor`、`available` 和完整的能力快照。v1 的 `clients` 形状保留，注册与心跳的 body 是 v1／v2 联合，缺省按 v1 处理，`capabilitiesVersion: 3` 明确失败。

租约侧新增可选字段 `requiredCapabilities`（`LeasePayload` 与 `LeasePoll.offered` 都加了）。没有这个字段的旧租约视为「不要求新增保证」，v1 设备行为零变化；有要求的租约只有设备快照证明得了才交付。`packages/db` 的在线设备查询原来只看 `capabilities->'clients'`，v2 设备会拿不到任何租约，已改成按两种形状取 `vendor`／`available`。

目前生产代码里只有一条租约真的声明要求：带 Tool Gateway 的租约要求 `tool.mcpConfigInjection`。这是手册 Q3 表里写的规则，也是一种有意的行为修正——接工具网关却证明不了能注入 MCP 配置的租约，现在不会交付，而不是让设备拿不到工具却照常跑完。

## 5. 审计与兼容

每次调用在 `RelayCallRecord` 上记下 `capabilitySnapshotID`、`capabilityAdapterVersion`、`capabilityContractVersion`、`capabilityTransport`，能力不足被拒时另外写 `capabilityRefusal`，把配置问题和客户端瞬时错误分开。这些字段全部可选，旧数据照常读取，没有迁移脚本也没有版本门。

能力拒绝统一带前缀「能力不足：」，调度器据此不做 Codex 的会话重试——配置问题重试不会变好。原进程失效后待回答的提问（liveOnly）会在回答时和启动对账时留下说明：这条回答会用新的调用继续，不是在回应已经结束的进程。

## 6. 验收对照

`QR1-AC1` 同厂商不同版本／传输可得到不同能力，未知主版本明确不兼容。已通过：Codex 的 App Server 与命令行在 `turn.interrupt`、`session.reportsContextTokens` 上不同，`transport` 也不同；契约主版本 2 判为不兼容，且不按 1 的字段默认值继续。

`QR1-AC2` 必须强制只读或精确限工具而能力不足时任务不启动；提示词不能冒充强制保证。已通过：WorkBuddy App 做规划／质检／复审被拒并列出可改用的执行器；readOnlyOnly 客户端上选写工具走 degraded 而不是冒充 exact；宿主机已授权的脚本调用（`<dravion-script>`、`<dravion-automation>`）走 `RelayAutomationHost`，不经过这条门控，行为不变。

`QR1-AC3` 未上报用量保持 unknown；liveOnly 审批在原进程失效后不可伪装成已回应；错误保留 cause。已通过（Swift 侧测试覆盖前两条；失败路径沿用既有 `RelayExecutionFailure` 的 cause 传递，本次未改）。

`QR1-AC4` Swift／TypeScript 固定夹具双向验证日期、可选字段、版本与证据状态；旧设备可接不依赖新能力的任务，不能获取需要新增保证的租约。已通过：两侧测试读同一个 `snapshots.json`，逐 case 比对 30 个键的证据状态、毫秒时间戳与版本；`device-v2-sample.json` 是 Swift 真实产出并钉住的样本，TypeScript 侧的注册路径与集成测试都用它；集成测试证明 v1 设备拿不到 `tool.mcpConfigInjection` 租约、v2 设备证据不足也拿不到、证据充分才拿得到，而不声明要求的旧租约照常派发。

## 7. 实际跑过的命令

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `python3 platforms/desktop/Scripts/test.py` | 0 | 255 项 / 21 suite 通过（含新增 14 项能力测试） |
| `npm run verify` | 0 | 边界、许可、类型检查、185 项 / 21 文件测试通过 |
| `npx vitest run --config vitest.integration.config.ts` | 0 | 70 项 / 15 文件通过（真实 Postgres + RLS） |
| `DRAVION_WRITE_FIXTURE=1 swift test --filter deviceWireSample` | 0 | 重新生成 `device-v2-sample.json`；不带该变量时该测试会把当前实现与钉住的样本逐字节比对 |
| `npm run check:licenses` | 0 | 29 个已登记来源、3 个受限、2 个授权 |

逐文件 SHA-256 与行数在 `docs/reports/assets/2026-11-03-qr1-executor-capability/files.json`。

## 8. 改动范围

新增 Swift 三份（能力契约、能力表、门控）与一份测试，改动 `Providers.swift`（协议加 `capabilities(_:)`、预检与执行接入门控）、`ToolAllowlist.swift`（枚举改为快照投影）、`Scheduler.swift`（只读要求走快照、调用审计带快照身份、能力拒绝不进 Codex 重试、回答 liveOnly 提问时留说明）、`Persistence.swift`（启动对账给待回答提问加过期说明）、`Connectors.swift`（调用记录增加能力字段）、`DravionKit`（v2 投影与注册／心跳）。

平台侧新增 `packages/contracts/src/executor-capability.ts`，改动 `device.ts`、`index.ts`、`apps/api/src/device-routes.ts`（只改派发筛选）、`packages/db/src/devices.ts`（在线设备查询兼容 v2 形状、poll 带出要求）、`apps/orchestrator/src/desktop-run.ts`（工具网关租约声明要求）、以及两个测试文件。

五个测试替身类各加了一行 `capabilities(_:)` 实现，没有放宽任何断言。

## 9. 未完成与限制

界面已补上配置期的能力提示：员工设置的连接与工具区域会显示「这个客户端做不了这一步」及可改用的执行器，来自同一个 `RelayCapabilityGate.decide`，不另写判断。派发期的拒绝仍走执行记录与错误文字。

真实版本探测已收口：连接上有显式版本字段就用它，没有就从探测文字里取第一个版本号，两样都没有仍是未知。真实跑过之后，DSH 快照带 `0.2.1-rc.5`、Codex 带 `0.166.0`（见 [真实模型评测](2026-11-03-qr-real-model-eval.md)）。

能力拒绝不触发换人。手册要求门控「不自动改派未授权执行器」，所以这里只给候选名单，换人仍由用户或既有失败换人机制决定。

QR2 起继续。
