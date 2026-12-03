# 本轮验证摘要

日期为 2026-11-09。所有测试进程组均采用 60 秒硬上限；构建单独运行。未更改原测试等待限制。

## 原生回归

最终独立构建退出 0。定向 83 项通过；完整原生测试退出 1，39 条 issue，调度等待超时 0 条。原七项逐项状态和 690 文件稳定性记录见 [C1 验证记录](../2026-11-09-native-suite-timeouts/validation.md)。

## 仓库入口

实际执行 `npm run verify`，边界、许可和 TypeScript 检查通过。完整测试没有通过，60 秒到达后结束本次测试进程组；四个 Temporal 套件的 37 项用例未能进入执行阶段。

```text
boundaries ok (2 packs checked)
licenses ok (48 registered sources, 4 restricted, 3 authorized)
typecheck: tsc -b completed
workforce-workflows.test.ts: 7 tests skipped during initialization failure
child-tasks.test.ts: 7 tests skipped during initialization failure
task-workflow.test.ts: 17 tests skipped during initialization failure
automation-workflow.test.ts: 6 tests skipped during initialization failure
process group stopped at 60 seconds
```

单跑既有 workforce-workflows 测试，在 0.982 秒返回失败。错误来自 Temporal 测试服务下载连接，底层为 `Operation not permitted (os error 1)`。这不是 D3 注册 API 时的新增副作用。详细错误摘要同时保存在 D3 报告证据中。

排除四个 Temporal 套件的补充尝试同样在 60 秒结束，没有测试通过摘要，不作为通过证据。原有 gateway、caller-context 与 credential-bridge 单测还依赖本机 HTTP 监听，当前环境不具备此能力；没有继续筛选后宣称完整测试通过。

## 有限范围 API 回归

为核对新增 API 注册代码没有破坏既有认证入口，单独运行原有三份使用 Fastify 注入的测试。它们不连接数据库、不启动 Temporal 或网络监听。

```sh
./node_modules/.bin/vitest run --maxWorkers 2 \
  apps/api/test/api.test.ts \
  apps/api/test/live-view-tickets.test.ts \
  apps/api/test/workspace-approval-auth.test.ts
```

原始结论如下。该结果只证明所列 26 项，不替代完整 verify。

```text
Test Files  3 passed (3)
Tests       26 passed (26)
Duration    443ms
process elapsed 0.723 seconds; exit 0
```

## 平台与真实服务

D1 最终前端单测 51 项通过。D2 的 common/framework 离线测试 17 项通过；迁移测试完成编译。D3 新增离线定向 11 项通过。各单项报告保留了测试名称、范围和源码指纹。

真实验收阻塞来自实际调用：contract:console 与 workforce 集成连接 Postgres 返回 EPERM；认证 e2e 的 mock-server 监听被拒绝；Docker socket permission denied。没有使用真实账号数据，没有把这些结果改记为通过。

## 临时产物

完整临时输出为 `/private/tmp/dravion-platform-verify.log`、`/private/tmp/dravion-temporal-init.log`、`/private/tmp/dravion-api-regression.log` 与 `/private/tmp/dravion-platform-offline-regression.log`。它们随临时目录清理，本文件和各项 assets 摘要作为长期证据。

## 2026-11-10 交付复核

主会话审阅了 C1 相对本轮基线的四份增量、D1 四类 HTTP 请求的身份检查、D2 迁移与回归，以及 D3 的服务、存储、路由和六项真实数据库集成测试。代码验证结果仍采用上述实际运行记录，没有在文档收尾时重复执行受阻全量。

17 份本轮报告、证据与简报中的 38 个本地链接检查通过，包括 E 阶段新增锚点。C1 指纹表中的 11 份文件仍与最终测试时一致；V1–V8 与已发布版本逐字节一致。相关已跟踪差异的 `git diff --check` 通过，新文档无行尾空白；本轮新增代码与证据的常见凭据格式扫描没有命中。这些静态检查不替代真实环境验收。

协作回合 `/root/platform_fixes` 在整理最终回执时被平台并发限制中断，返回 `Concurrency limit exceeded for user, please retry later`。协作工具已确认其状态为 errored，当前回合已停止；未再次中断已结束回合。主会话已直接审阅其文件、测试记录和失败证据，没有把子回合退出当作任务验收通过。
