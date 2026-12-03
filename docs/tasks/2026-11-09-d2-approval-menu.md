# D2 审批菜单迁移修复

V8 对 4051 的写入与 V5 查看审批按钮冲突。本轮保留已发布迁移，通过后续迁移修正审批中心的按钮归属，对应 R04、R09。

- 文件归属：`platforms/admin/scaffold-system/sql/` 的新迁移、相关迁移测试及 admin 说明；不改 V1–V8，不接触用户数据库。
- 方案：复用 V5 已有的 4051 查看、4052 决定按钮，挂到 405 审批中心，保留既有 ID、权限码和角色授权，不再分配冲突 ID。
- 验收：一次性 `mysql:8.4 --skip-log-bin` 按版本导入全部迁移，检查菜单与角色授权、重复执行；admin 相关测试通过。缺少容器或本地连接权限时保留失败证据。
- 交付：`docs/reports/2026-11-09-approval-menu.md` 与同名 assets；不提交、切分支、推送或部署。

## 本轮记录

V9 与数据库回归已实现，8 个旧迁移字节未变。Java 测试源码编译、common/framework 17 项测试通过；Docker socket 拒绝访问，一次性 MySQL 8.4 全量迁移和 admin 数据库回归尚未运行，因此 D2 验收仍未完成；详见[报告](../reports/2026-11-09-approval-menu.md)。
