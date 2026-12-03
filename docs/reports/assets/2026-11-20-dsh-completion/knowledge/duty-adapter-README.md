# 值班 Host 适配交付

值班模块已经能通过现有 Host 队列取得调用名额、接收回执并保留未知调用保护。独立适配器和回归验证已完成；产品 runtime 接线由主线程负责，本次没有修改共享入口。

## 完成范围

本次继续 R47／H4／QR2／QR6 迁移，保留 R92 的现有额度。没有新增执行器、定时器、模型调用入口或 Swift 业务写入者。

新增 `apps/desktop-client/host/workspace-duty-adapter.ts`、`apps/desktop-client/test/workspace-duty-adapter.test.ts`。在原 `workspace-duty.ts` 中抽取共用结算逻辑，新增 `DutyNotStarted` 和 `recoverHeartbeat`，解决 Host 拒绝入队、重启发生在回执与倡议入库之间的两个边界。原 validation、duty 两个测试文件保持上一交付版本。

适配器事务内保存 `work:duty-binding` 与 `engine.post`，持久化完整 PostWork、binding、occurrence、assignmentID、attemptID、issuedAt 和结果。Host 的 claim 是唯一取得名额的入口；adapter 的 reserve 回调不维护第二套名额。普通调用和同时到期的员工使用同一个 admit 链。

被 Host 阻塞的 queued 轮次立即通过 engine.stop 取消，重启遗留 pending 轮次在首次 dispatch 前取消；都保留 occurrence，不补跑，不记成真实／未知调用。已发出的 interrupted 结果保留 engine 的 unknown 占位，也阻止该员工后续心跳，明确确认停止才能同时解除两处保护。

只读与新会话绑定在独立 `duty:<sha256(occurrence)>` channel/session。项目、角色、授权和实际只读能力在启动前复核；不读取私聊笔记，不创建普通会话，不扩大白名单。结果只交给原倡议解析／审批；提问、业务失败、坏块、迟到撤权均不能建倡议。超过两小时的恢复结果保留回执和实际用量，不补建过期倡议。

## 主线程精确接线

构造 `new WorkspaceDutyAdapter({data, host, admission, runs, now})`，额外可传 `timeZone`、同步 `redact`、`authorize(binding)` 和 `freeze(request, project)`。默认 freeze 已复用 admission 并冻结指定项目／规格，无需另写。authorize 适合额外复核 codexAuth；不是容量预留，也不能替代 Host 的完整 admit。

实例必须在 Host 构造后的同一同步初始化过程内建立，在返回事件循环／首次 dispatch 之前完成。先准备 data、admission、runs、claudeCare 等依赖，再创建 adapter；不要在两者之间 await。

```ts
this.dutyAdapter = new WorkspaceDutyAdapter({
  data: this.data, host: this.host, admission: this.admission,
  runs: this.runs, now: options.now,
  authorize: binding => this.codexAuth.assertAvailable(binding),
});
```

runtime 的 freeze 最前面接持久 binding，在 importSession 之前返回。Host 的 admit 原链完全保留，包括 checkpoints、projectTeams、admission、quota、claudeCare、codexAuth。

```ts
const duty = this.dutyAdapter.freeze(request);
if (duty) return duty;
// 原 translation 和普通 freeze 路径继续。
```

executeWithTools 在 translation 分支附近、任何工具租约／memory.beginTurn／learning.prepare／checkpoint 之前添加专用分支。这仍由 Host 的 agent wrapper 调用，不能从 ticker 直接调用 agent，也不要冒用 translationID。

```ts
if (this.dutyAdapter.handles(work)) {
  let rejected: ExecutionResult | undefined;
  this.preparing.add(work.currentAttemptId);
  try {
    rejected = await this.dutyAdapter.beforeExecute(work, session,
      async (connection, allowlist) =>
        await agent.supportsProjectRead?.(connection, allowlist) === true);
  } finally {
    this.preparing.delete(work.currentAttemptId);
  }
  return rejected ?? agent.run(work, undefined, trackedEmit);
}
```

beforeExecute 返回 undefined 才允许立即执行一次 agent.run；不支持只读、权限变化、停止、旧 session 或错误绑定都拒绝。这个分支不申请 discovery／plugin 租约，不执行 automation.ingest、learning.finish、memory.ingest、projectTeams.completeTurn 或 checkpoint。trackedEmit 的 resumed 也可加 `!this.dutyAdapter.handles(work)`；正常 duty 的 session 本身已被验证为 undefined。

如果运行时另外使用直接 WorkspaceDSHAgent，注入的 toolAccess 回调在 duty 上必须返回 undefined，不要绕过上述分支另发工具租约。当前原生适配器继续使用实际只读能力证据和独立 browserScope；本次未改原生工具或插件设置。

onSettled 保留已有账号及 quota 结算，然后尽早返回。不能让 duty 进入普通 evidence／receipt／workflow／runs／projectTeams 结果处理。

```ts
this.claudeAccounts.settled(work, result);
this.quota.settled(work, result);
if (this.dutyAdapter.settled(work, result)) return;
// 原 translation 和普通 settlement 路径继续。
```

生命周期与命令仍走已有入口，不增加 timer。API 如下。

| 接点 | 调用与边界 |
| --- | --- |
| 现有 ticker | `await dutyAdapter.tick()`；返回的 Promise 包含本轮调用等待，应保存一个 dutyTick 防止 tick 重入，并把拒绝／失败送入原错误呈现，不能空 catch。 |
| 审批 | `dutyAdapter.duty.request("initiative.decide", params)`；原参数不变。之后 `dutyAdapter.duty.dispatchPending()`，再 `host.refreshAdmission()`，或交给下一 tick。任务只由注入的 WorkspaceRuns.create 同步持久化，再由同一 engine 执行。 |
| 停止 | `dutyAdapter.stop(occurrence)`；queued 直接取消，running 请求 Host.cancel，unknown 保留占位。 |
| 确认停止 | 用户明确确认后 `dutyAdapter.confirmStopped(occurrence, true)`；Host 仍执行或 duty 仍等回执时拒绝。engine 与 duty 门控在同一事务更新。不能改用裸 engine.confirmStopped 绕过 duty 门控。 |
| 原派发未知 | 仍用 `dutyAdapter.duty.retryDispatch(initiativeID)`，只在用户核实没有原任务后调用。旧日常库中没有 adapter binding 的 heartbeat 则按原 duty 人工确认入口处理。 |
| 读取 | `dutyAdapter.records()` 供内部审计；原 `duty.initiatives/dispatches/calls/budget/skips` 保留。records 含冻结提示，不应未经权限筛选向任意会话公开。 |
| 退出 | 先清 ticker，`await dutyAdapter.close()` 并等待 dutyTick，再关闭 accounts、tools、host 和 system；close 需要仍可用的 Host 发出取消并接收真实回执。 |

`recoverHeartbeat` 供 adapter 启动恢复使用，不是重试执行入口。它复用原日预算、审批和授权结算，对已 counted 的周期幂等；真正未知的回执不会接受提议或重发模型。Host 协议故障会拒绝等待者并保留 unknown，而不是挂死或模拟成功。

## 验证与证据

验证使用真实 WorkspaceHost、WorkspaceEngine、WorkspaceAdmission、WorkspaceRuns、WorkspaceQuota 和合成执行器。每个验证进程由 verify.py 硬限 60 秒，未超时；没有访问真实模型或用户库。

| 检查 | 结果与永久证据 |
| --- | --- |
| duty 三文件、validation、runtime、runs | 6 文件 179 项通过，6.950 秒。其中 adapter 30 项；[日志](duty-adapter-delivery-tests.txt)、[命令及退出码](duty-adapter-delivery-tests.json) |
| Desktop TypeScript | 通过，1.620 秒；[日志](duty-adapter-delivery-types.txt)、[命令](duty-adapter-delivery-types.json) |
| 边界检查 | 通过，0.229 秒；[日志](duty-adapter-final-boundaries.txt)、[命令](duty-adapter-final-boundaries.json) |
| 独立 adapter CJS 打包与公开 API smoke | 通过，0.133 秒；复用 build-host.mjs 的 cjs/node24 配置；[日志](duty-adapter-delivery-build.txt)、[命令](duty-adapter-delivery-build.json) |

重启测试覆盖已完成回执尚未由 duty 消费、过期回执、不曾发出的 pending、以及实际 interrupted 后重新打开数据库。故障测试覆盖无效执行回执导致 Host 失败、撤权／暂停／心跳关闭发生在异步能力检查期间、正在执行时无法解除 unknown、以及普通调用与多个到期员工争用同一额度。

首次测试中的合成 businessResult 缺 evidenceRefs、重启夹具误读已关闭数据库、effect key 写错已修正；类型检查中的 heartbeat 索引类型也已收窄。首次 ESM bundle smoke 不符合项目 CJS 构建格式，出现 yaml 动态 require 错误；按现有 build-host 配置复验通过。失败日志全部保留，最终结论以上表 delivery 记录为准。

## 未完成内容

runtime、admission、projection、SystemHost 和 workspace-core 按分工未修改；需要主线程按上面的接口挂接。当前回归证明模块和接线契约，不等于产品已挂接可用，也不证明真实原生模型执行或 UI 验收。

本次没有跑 Swift、真实模型、全仓 verify、真实用户迁移或 UI 自动化；它们不在本子任务写集和验证范围。临时合成数据库及打包目录已清理，无 Git 提交、推送或外部消息。

## 复核方式与参考

在仓库根使用现有依赖执行下面命令；verify.py 会保留日志和退出码，不调用 Swift 或模型。

```sh
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py duty-adapter-recheck npm run test -w @dravion/desktop-client -- test/workspace-duty-adapter.test.ts test/workspace-duty.test.ts test/workspace-duty-protocol.test.ts test/workspace-validation.test.ts test/workspace-runtime.test.ts test/workspace-runs.test.ts
python3 docs/reports/assets/2026-11-20-dsh-completion/knowledge/verify.py duty-adapter-recheck-types npm run typecheck -w @dravion/desktop-client
```

原规则说明见 [duty 交付](duty-README.md)，六文件精确版本见 [manifest](duty-adapter-manifest.json)。复用源是仓库内 Workforce/{Duty,Initiative,WorkforceHost}.swift、WorkspaceTranslation、WorkspaceHost／Engine；没有新增第三方源码或依赖。
