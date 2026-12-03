# D1 网页令牌续期报告

日期：2026-11-09。范围：R09、R29，M4 身份接口与网页客户端。

## 一句话结论

令牌续期的并发和账号切换边界已修复，离线检查通过。浏览器与真实 API 验收被当前环境拒绝连接、监听的权限限制阻断，尚不能宣称完整验收通过。

## 做完了什么

代码核对发现，基本续期、nginx 转发和主动刷新已经存在；旧 handoff 对“完全没有续期实现”的描述已过时。实际缺陷是慢请求收到 401 时，其他请求可能已换好令牌，慢请求却直接报错。

同次登录现在保留稳定身份，普通请求、无包装请求、下载与流式请求都能使用已经续期的新令牌重试一次。重新登录后，旧响应既不能重放写入，也不能触发新会话退出；即使两次登录的访问令牌相同，也按登录身份区分。

一次性刷新令牌的并发交换按登录身份合并，退出或换账号后拒绝回写旧结果。续期后的用户复核不再递归刷新，也不能写回旧用户权限；只刷新用户缓存时不再重写令牌有效期。Vite 仅精确代理刷新接口，删除了未使用且路径错误的另一处刷新方法。

## 没做完什么

认证 e2e 在启动 mock 服务时失败：`listen EPERM ... 0.0.0.0:28080`，浏览器尚未启动。真实客户端契约在连接 Postgres 时失败：`connect EPERM 127.0.0.1:55432`。需要在允许这些本机连接与监听的环境重新执行下方命令，本轮没有用 mock 通过替代真实契约结果。

## 证据

可持久复核的记录在[验证证据](assets/2026-11-09-token-refresh/validation.md)。修复前，新增的四种通道晚到 401 回归均失败；最终前端 51 项单元测试通过，类型检查和 Vite 构建通过。

认证 e2e 最终发现 6 项用例和 1 项登录准备步骤；“发现用例”仅证明文件可加载，不证明浏览器行为通过。没有生成本轮浏览器截图，也没有遗留调试浏览器。构建输出仍有既有 LocalHost 分包大小提示，与本轮续期修复无关。

## 怎么自己复核

前置条件是已安装仓库依赖，允许 Playwright 启动本机测试服务与浏览器；真实契约另需项目专用 Postgres 可连接，并按现有脚本要求提供本机配置。以下命令从仓库根目录执行。

```sh
npm --prefix platforms/admin/scaffold-vue run test:unit
npm --prefix platforms/admin/scaffold-vue run build
npm --prefix platforms/admin/scaffold-vue run test:e2e -- e2e/agent/token-refresh.spec.ts --project=chromium
npm run contract:console
```

e2e 使用项目既有 mock 身份服务，覆盖浏览器交互；契约脚本使用真实前端客户端、实际 Fastify API 和真实数据库，但沿用脚本原有的认证与执行器注入替身。这两种证据分别记录，不等同于真实管理后端的端到端令牌交换。

## 参考

本轮简报见[任务记录](../tasks/2026-11-09-d1-token-refresh.md)，历史 handoff 见[管理平台移交](../tasks/M4-handoff.md)。需求来源是 [R09、R29](../requirements.md)，阶段记录由本轮主会话统一更新。

主要源码位于 `platforms/admin/scaffold-vue/src/api/` 的 HTTP、刷新及会话模块，以及 `platforms/admin/scaffold-vue/src/composables/auth.ts`。没有提交、切分支、推送或部署，保留仓库原有工作。
