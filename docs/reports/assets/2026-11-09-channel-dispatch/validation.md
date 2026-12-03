# D3 验证记录

实际完成的验证与环境阻断分别记录如下。所有后端命令都受外部 60 秒进程组硬超时约束，没有扩大超时或删除测试。

## 已通过的检查

单独执行 `npm run typecheck` 退出 0。随后 `npm run verify` 的前三段输出为：

```text
boundaries ok (2 packs checked)
licenses ok (48 registered sources, 4 restricted, 3 authorized)
> typecheck
> tsc -b
```

最终执行 `npm test -- apps/api/test/api.test.ts apps/api/test/workforce-dispatch.test.ts`，退出 0；2 个文件、27 项全部通过，Vitest 耗时 555 ms，命令约 1.132 秒。新增派发规则 11 项与原 API 16 项均已运行，未排除其中的用例。

新增用例包括：没有后续消息且额度释放后补派、重复扫描与服务重建不重派、禁用员工与当前 owner revision、未确认调用占额、丢失启动回复后沿用原快照、明确返回投递等待、计时器不重入与关闭等待、失败扫描继续排期、精确识别 Temporal 重复 ID。

单元测试的数据库方法与 Temporal 客户端是替身。不能凭这些结果断言真实行锁、RLS 或远端工作流已经运行成功。

主会话另执行 `npm test -- apps/api/test/api.test.ts apps/api/test/live-view-tickets.test.ts apps/api/test/workspace-approval-auth.test.ts`。3 个文件、26 项通过，Vitest 耗时 443 ms，命令约 0.723 秒；其中原 API 16 项与上一组重复，不累加为独立用例。主会话排除四个 Temporal 套件后的更宽尝试仍在 60 秒结束，没有通过结果，部分原 gateway/caller-context/credential-bridge 用例还依赖本机监听。

## 数据库集成被阻断

执行 `npm run test:integration -- apps/api/test/workforce-dispatch.integration.test.ts apps/api/test/workforce.integration.test.ts`，退出 1；Vitest 耗时 763 ms。两个套件均在 beforeAll 失败，六项新增与四项原用例全部未执行（Vitest 显示 10 skipped，并非主动跳过）。

```text
Error: connect EPERM 127.0.0.1:55432 - Local (0.0.0.0:0)
Test Files  2 failed (2)
Tests       10 skipped (10)
```

新增数据库用例覆盖持久队列与计时器、双 reserver/双 sender、移交并发、未知启动结果、工作区目录与 RLS、旧数据迁移补录和临时策略移除。只运行各自新建的工作区，不扫描其他实际业务队列。

## 完整 verify 未通过

`npm run verify` 进入完整 Vitest 后，四个原有 Temporal 套件初始化失败，37 项未运行。命令到 60.022 秒仍未退出，包装器发送 SIGKILL 给本轮进程组；子进程退出码 -9，shell 返回 247。没有获得完整通过结果。

独立执行原套件 `npm test -- apps/orchestrator/test/workforce-workflows.test.ts --reporter=verbose`，0.982 秒退出 1；七项用例未运行，确认失败发生在创建 Temporal 测试环境时。

```text
Failed to start ephemeral server: failed to download ephemeral server executable
https://temporal.download/temporal-test-server/default?arch=arm64&platform=darwin&sdk-name=sdk-typescript&sdk-version=1.25.0
client error (Connect): tunnel error: failed to create underlying connection:
tcp connect error: Operation not permitted (os error 1)
```

本轮没有修改这四个 Temporal 套件。没有改换网络、代理、外部执行器或本机数据库规避拒绝。

## 临时原始输出

下列文件可能随临时目录被清理，故关键结论和错误原文已经复制到本文件。原始输出不作为唯一证据入口。

- `/private/tmp/dravion-d3-unit.log`：首次新增 11 项通过。
- `/private/tmp/dravion-d3-api-unit.log`：最终新增与原 API 共 27 项通过。
- `/private/tmp/dravion-d3-integration.log`：真实 Postgres 连接失败。
- `/private/tmp/dravion-platform-verify.log`：完整 verify 三段检查与硬超时前输出。
- `/private/tmp/dravion-temporal-init.log`：原 Temporal 套件初始化失败的完整原因。
- `/private/tmp/dravion-api-regression.log`：主会话补充的 26 项原 API 回归。
