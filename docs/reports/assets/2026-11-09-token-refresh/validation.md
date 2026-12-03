# D1 验证记录

以下记录来自本轮实际命令。完整通过只限于单元测试和编译构建；网络相关验收仍未通过。

## 修复前复现

在原生产实现上先加入晚到 401 回归，执行 `node --test --experimental-strip-types src/api/__tests__/http.test.ts`。11 项中 7 项通过、4 项失败；wrapped、unwrapped、download、raw 均抛出 401 ApiError，未使用其他请求已经续好的令牌。

## 最终单元测试与构建

2026-11-09 22:21（本机时区）执行 `npm run test:unit`，目录为 `platforms/admin/scaffold-vue`。退出 0，测试 51 项全部通过，无跳过；Node 测试耗时 259.213 ms，命令总耗时约 0.549 秒。

关键用例覆盖同登录并发只消费一次 refresh、四通道晚到 401、四通道相同 token/不同 sessionId、旧登录不能重放新账号写入、退出/换账号拒绝旧 refresh 回写、身份复核禁止递归续期。原有 API、会话、SSE 和工具函数测试也全部执行。

随后执行 `npm run build`，退出 0。`vue-tsc --noEmit` 通过，Vite 6.4.3 转换 3512 个模块，最终构建耗时 2.87 秒。既有 LocalHost 块为约 856 kB，仍产生大于 500 kB 的体积提示。

完整单元测试输出临时保存在 `/private/tmp/dravion-d1-unit.log`，可能被系统清理；上面的结论与口径已持久保存在本文件。

## 浏览器与真实契约

最终 `npm run test:e2e -- e2e/agent/token-refresh.spec.ts --list` 退出 0，发现 7 项：6 项认证用例，以及 1 项 auth setup。认证项含基本续期、过期重载、并发、刷新失败退出、身份复核不递归、晚到用户复核不能覆盖新会话。

实跑 `CI=1 npm run test:e2e -- e2e/agent/token-refresh.spec.ts --project=chromium` 退出 1，关键错误如下；失败发生在启动浏览器之前。

```text
WebServer: listen EPERM: operation not permitted 0.0.0.0:28080
```

根目录 `npm run contract:console` 退出 1，关键错误如下。

```text
connect EPERM 127.0.0.1:55432 - Local (0.0.0.0:0)
```

没有更换数据库、网络、代理或外部执行器规避拒绝。没有本轮浏览器或测试 daemon 留存。
