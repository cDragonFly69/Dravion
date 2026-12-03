# D3 群派发后台补派报告

日期：2026-11-09。范围：R20–R22、R29，平台 API 与数据库；不涉及桌面后台宿主。

## 一句话结论

平台后台补派已实现，并通过离线派发与 API 回归。真实数据库、多实例和完整测试验收仍受当前环境限制，尚不能宣称生产运行已验证。

## 做完了什么

原代码只在发消息和接受移交的请求中尝试启动任务，没有持续扫描持久队列。启动还发生在数据库提交之前，启动成功但提交失败时会留下难以确认的结果。

现在即时请求和后台共用一个选派服务。服务先锁住群，统一检查并发额度、当前负责人和员工启用状态，按既有队列顺序选派。接受移交也取得同一把群锁；运行中或结果未确认的调用继续占用额度，禁用员工的排队项不会挡住其他可执行项。

选派先原子保存任务快照、执行归属和发送记录，再启动原 Temporal 工作流。发送失败会记录错误并保留原任务 ID 与快照；即时请求返回明确的 `DISPATCH_PENDING`。重试拒绝运行中及已结束任务的 ID 复用，只把完全匹配的重复启动当作已接收，执行生命周期仍由 Temporal 决定。

API 启动后立即扫描，此后每轮结束一秒再扫描；扫描分页，关闭时取消计时器并等待当前投递结束。持久目录仅含工作区 ID，真正的任务、员工和群记录仍由 `withWorkspace` 与 FORCE RLS 隔离。迁移补录既有工作区时仅临时授权迁移 owner 读取来源，始终保留 FORCE RLS，并在同一迁移内删除临时策略。

## 没做完什么

新增六项数据库集成和原四项 API 集成都在连接 Postgres 时遇到 `connect EPERM 127.0.0.1:55432`，未进入用例。实际行锁、迁移补录与多实例行为尚待在可连接的专用 Postgres 中运行验证。

`npm run verify` 的边界、许可证、类型检查通过，完整测试未通过。四个原有 Temporal 套件无法初始化，单独复现确认是下载测试服务时连接被权限拒绝；全量命令在 60 秒仍未结束，按规则终止了本轮进程组。需要恢复允许的依赖连接和测试服务环境后重跑，不放宽超时。

## 证据

详细命令与失败原文见[验证证据](assets/2026-11-09-channel-dispatch/validation.md)。新增派发单元测试 11 项通过，原 API 单元测试 16 项通过，共 27 项；测试覆盖无新消息补派、重复扫描、重新创建服务、丢失启动结果、固定快照、负责人检查、计时器停止以及启动冲突分类。

主会话还运行了原 API、实时查看票据和工作区审批权限回归，共 26 项通过。该组与上一组共享原 API 的 16 项，不累加成独立用例总数；排除不可初始化套件后的更宽尝试仍未获得完整通过结果。

这些单元测试对数据库与 Temporal 边界使用替身，证明服务规则和控制流，不能证明真实 PostgreSQL 锁或远端工作流执行。六项集成明确使用真实数据库，测试的后台扫描仅消费各自新建的工作区，避免改动开发者其他队列。

## 怎么自己复核

前置条件是仓库依赖已安装，项目专用 Postgres 可连接，测试环境允许取得并运行 Temporal 测试服务；本机配置按既有集成测试说明提供。以下命令从仓库根目录执行，后端测试保持外部 60 秒硬上限。

```sh
npm test -- apps/api/test/workforce-dispatch.test.ts apps/api/test/api.test.ts
npm run test:integration -- apps/api/test/workforce-dispatch.integration.test.ts apps/api/test/workforce.integration.test.ts
npm run verify
```

新迁移为 `packages/db/migrations/1794182400000_workforce_dispatch.sql`，上线前须先在隔离数据库验收并迁移，再启用新 API。当前任务禁止部署，本轮没有执行上线操作。

## 参考

本轮简报见[任务记录](../tasks/2026-11-09-d3-channel-dispatch.md)，需求见 [R20–R22、R29](../requirements.md)，执行权威与完成语义沿用 [ADR-030–035](../decisions.md)。阶段完成记录由本轮主会话统一维护。

主要源码为 `apps/api/src/workforce-dispatch.ts`、`apps/api/src/task-start.ts` 与 `packages/db/src/workforce-dispatch.ts`。复用本仓库原 `apps/api/src/workforce-routes.ts` 的任务快照构建，以及现有工作区事务和派发存储函数。

重复启动识别沿用 `apps/orchestrator/src/schedules.ts` 的精确错误处理方式，没有引入第三方源码或新的执行系统。
