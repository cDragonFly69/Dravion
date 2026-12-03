# D1 令牌续期修复

本轮核对并补齐网页客户端的续期边界，对应 R09、R29 与 M4 身份接口；不重复旧版本已经提供的代理和基本续期实现。

- 文件归属：`platforms/admin/scaffold-vue/src/api/`、`src/composables/auth.ts`、Vite 代理和认证 e2e；必要的真实客户端契约验证在 `scripts/contract-console-api.ts`。管理员文档随变更维护。
- 不变量：一次性刷新令牌并发只消费一次；同次登录的晚到 401 使用新令牌重试一次；旧账号续期不覆盖新账号；续期失败回登录，不递归续期。
- 验收：前端单元测试、类型检查与构建、认证 e2e、`npm run contract:console`（真实客户端对真实 API）。环境拒绝需原样记录，不能用 mock 通过替代真实契约结果。
- 交付：`docs/reports/2026-11-09-token-refresh.md` 与同名 assets；不提交、切分支、推送或部署。

## 本轮记录

实现已完成，前端单元测试 51 项与构建通过。认证浏览器实跑被监听端口 EPERM 阻断，真实客户端契约被 Postgres 连接 EPERM 阻断，因此 D1 验收仍未完成；详见[报告](../reports/2026-11-09-token-refresh.md)。
