# 主动值班与倡议迁移交付

独立 Workspace 值班模块已完成，规则和持久化回归通过。当前交付是可接线的后端模块；现有 ticker、执行器和界面状态仍由主线程连接，本子任务没有修改这些入口。

后续授权的 Host adapter 已交付，接线应使用 [adapter 接口与最终验证](duty-adapter-README.md)。下文保留原模块交付记录；最新六文件版本及 179 项验证见 [adapter manifest](duty-adapter-manifest.json)。

## 完成范围

复用 `RelayCore/Workforce/Duty.swift`、`Initiative.swift`、`WorkforceHost.swift` 的已实现行为，覆盖 R47、R29、H4、QR2、QR6。没有增加新的主动行为、模型、定时器或工作流引擎。

- 心跳只支持 HOURLY／DAILY、INTERVAL 1–168、BYHOUR、BYMINUTE。保留默认值、重复键最后值生效、未知键拒绝、日历时区和分钟槽位语义；复用现有 croner 的 CronDate 做时区换算，不按 cron 的余数规则替代原 interval。
- occurrence 使用原 `duty:<employee>:v<scheduleVersion>:<planned-time>`；日程版本复用 Foundation sortedKeys、转义斜杠后的 SHA-256 前四字节。原 heartbeat 游标、duty_occurrences、initiative、duty-budget、dispatch_intents 记录直接由 Workspace 数据库继续管理，旧 Swift 库不打开、不双写。
- 首次启用只记游标，不立即调用。迟到只处理一个计划周期，游标推进到现在；容量不足也认领该周期，不排队补跑。按员工当地日统计预算，默认每日 12 条、每轮 1 条，轮上限夹在 1–5；一次多条也不能超过当天剩余额度。0／负日限额不调用模型。
- 三档自主程度与两小时审批窗口保留；全自动也先保存批准和派发意图。用户审批仍为 `initiative.decide({id, approve, reason?})`。完整坏块或半块使整轮不落倡议，超出轮／日上限、重复提议都有明确记录。
- 先按 dispatchID 精确找回任务，再考虑创建；不按标题猜。原已批准但没有意图、已尝试但未关联、创建异常且查不到任务，都保留 unconfirmed，禁止自动重放。未知派发仍挡住后续同项目同名倡议，避免绕过保护。

只修改四个源码／测试文件：`apps/desktop-client/host/workspace-duty.ts`、`apps/desktop-client/host/workspace-validation.ts`、`apps/desktop-client/test/workspace-duty.test.ts`、`apps/desktop-client/test/workspace-duty-protocol.test.ts`。validation 仅新增 parser import，用原心跳校验取代 autonomy/kpi/heartbeat 的 501 拒绝，保留原 schema 和其他校验。

## 主线程接线 API

构造 `new WorkspaceDuty(data, options)`。`options` 的完整类型就在模块导出的 `WorkspaceDutyOptions` 中，依赖都由主线程注入；省略 now/timeZone 时使用当前时间与本机时区。

| 注入项 | 契约 |
| --- | --- |
| `authorize({employeeID, projectID, purpose, readOnly})` | 同步复用 admission、模型可用时段、凭据／工具授权，返回 `{revision, context?}`。revision 应反映实际撤权；context 必须已经按项目和隐私范围筛选。可预期的拒绝用 `new DutyRefusal("schedule"\|"capacity"\|"elsewhere", reason)`。 |
| `reserve(access)` | 复用现有全局／连接容量；无名额返回 undefined，有名额返回 `(outcome) => void`。每次取得名额后恰好结算一次，outcome 是 notStarted／ended／failed／cancelled／unconfirmed。unconfirmed 必须保留宿主已有的未知调用占位，不能作为已停止释放。 |
| `propose(request)` | 返回 Promise<DutyResult>。请求固定 `readOnly:true, stage:"planner", session:"fresh"`，含 role、project、prompt、occurrence、permissionRevision、signal。执行器必须实际强制只读／新会话；只把结果返回 duty，不经过 automation、learning、memory 或任务声明解析。 |
| `createRun(input)` | 同步、仅本 Workspace 数据库操作。可直接使用 `input => data.database.atomic(() => runs.create(input))`，不经原生或远端派发。模块核对数据库中的 dispatchID、员工、项目；返回一个未持久化 run 不算成功。 |
| `redact(message)` | 复用主线程已有同步脱敏器；错误落库前脱敏。 |

`DutyResult` 为 `{state:"ended"|"failed"|"cancelled"|"unconfirmed", text, usage, error?}`。usage 是 `{input, output, cacheRead, cacheWrite}` 或 null，未报告不能伪造为零。接现有 `ExecutionResult` 时，将 interrupted 映射为 unconfirmed；需要提问或业务失败的回合不能映射为可接受倡议的 ended。

宿主生命周期调用顺序如下，不需要新计时器。

1. 原 ticker 调用 `await duty.tick()` 并把错误送入已有宿主错误呈现。tick 同步对账审批／派发，再等待本轮只读调用；每个员工的并发调用由模块防重，跨员工容量复用 reserve。
2. 命令路由调用 `duty.request("initiative.decide", params)`；`{ok:true}` 表示审批决定和意图已保存。可立即接 `duty.dispatchPending()` 推进任务，或交给下一次 ticker；不要把审批返回当成任务完成。
3. `reconcile()` 不调用模型，只做超时审批、旧意图恢复、已关联 run 终态跟随。`dispatchPending()` 只创建同步 Workspace run 或补关联；最终执行和验收仍归原任务引擎。
4. 只在用户确认原任务不存在后调用 `retryDispatch(initiativeID)`。只在确认原提议调用已经停止后调用 `confirmHeartbeatStopped(occurrence)`；活跃调用即使已发出 abort，也不能提前解除保护。
5. 关闭时先 `await duty.close()`，让已有执行器遵守 signal 并结算，再关闭 Workspace 数据库。

人工确认未知调用已停止后，由主线程同时解除该调用原有的容量保护；模块只记录调用状态，不维护第二份全局席位计数。

读取状态使用 `initiatives()`、`dispatches()`、`calls(employeeID?)`、`budget(employeeID, at?, timeZone?)`、`skips(employeeID, limit=5)`。现有 projection 已读取 initiative；派发意图、预算和跳过原因的挂接交主线程处理。skips 按员工保留最近 20 条，审计事件保留失败原因。

## 边界与未接部分

角色暂停、停用、私人 Bot、旧临时角色、无只读规划能力连接、工作时段不符或项目不存在时，不创建新调用／任务。模型返回后再次核对授权 revision、角色／连接／项目配置和关闭状态；迟到结果不能复活已撤销授权，但实际用量仍结算。

模块不自行读取 employee.notes、个人 memory 或原生记忆。提示上下文只能来自 authorize 已筛选的 context；近期任务只取当前项目。原 draft.project 按名称、ID、目录 basename 查找，找不到时沿用本轮项目，这一点保留旧行为；实际派发仍重新验证目标项目授权。

主线程尚需连接上述回调、ticker、命令和必要的状态读取。本子任务未修改 runtime、admission、SystemHost、projection、workspace-core、Swift 或阶段文档。未做真实模型、真实用户库或 UI 验收，也未运行 Swift、提交或推送 Git；这些不被本报告中的单元测试证明。

## 验证证据

最终验证使用同目录已有 verify.py，每个进程均设 60 秒硬超时并在超时后杀死本次进程组。所有夹具均为临时合成数据，没有使用真实模型、凭据或用户数据库。

| 检查 | 结果／证据 |
| --- | --- |
| duty 两文件 + validation + runtime + runs | 5 文件、149 项通过，7.155 秒；[日志](duty-delivery-tests.txt)、[命令与退出码](duty-delivery-tests.json) |
| 桌面 TypeScript 类型检查 | 通过，1.883 秒；[日志](duty-delivery-typecheck.txt)、[元数据](duty-delivery-typecheck.json) |
| 项目边界检查 | 通过，0.182 秒；[日志](duty-boundaries.txt)、[元数据](duty-boundaries.json) |
| 新模块 esbuild 打包和导出 API smoke | 通过，0.139 秒；[日志](duty-build-smoke.txt)、[元数据](duty-build-smoke.json)；临时构建产物已删除 |

用例覆盖旧校验、时区／DST、周期身份、跨重启不补跑、日预算、读权限撤销、容量拒绝／未知占位、审批原子性、旧表元数据保留、派发查回／未知不重放、迟到 attempt 拒绝，以及已有 runtime／run 行为。首次类型检查发现的 heartbeat 索引签名错误已修复，首轮失败日志 duty-typecheck-first 保留；最终结果以后缀 delivery 的记录为准。

从仓库根可以复核：

```sh
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py duty-recheck-tests npm run test -w @dravion/desktop-client -- test/workspace-duty.test.ts test/workspace-duty-protocol.test.ts test/workspace-validation.test.ts test/workspace-runtime.test.ts test/workspace-runs.test.ts
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py duty-recheck-types npm run typecheck -w @dravion/desktop-client
```

## 复用来源

此次没有导入新的第三方源码或依赖。行为来源为仓库现有 `platforms/desktop/Sources/RelayCore/Workforce/{Duty,Initiative,WorkforceHost,WorkforceDatabase}.swift`、`Tests/RelayCoreTests/{DutyTests,DutyBudgetTests,DispatchIntentTests}.swift`；时区换算复用已安装 croner，工作时间判定复用 `shared/employee-availability.ts`，存储复用 WorkspaceDesktopData／WorkspaceDatabase，派发入口复用 WorkspaceRuns。
