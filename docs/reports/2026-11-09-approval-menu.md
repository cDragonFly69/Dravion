# D2 审批菜单迁移报告

日期：2026-11-09。范围：R04、R09，管理平台审批菜单与迁移。

## 一句话结论

审批按钮冲突已用新增迁移修正，并保留原权限与角色授权。测试源码编译通过；一次性 MySQL 验收因 Docker 访问被拒绝而未完成。

## 做完了什么

V5 已把 4051 定义为查看审批、4052 定义为决定审批，两个按钮原来都挂在 400 下。V8 新建审批中心 405 后又尝试占用 4051 定义决定按钮，被重复键处理忽略，因此按钮没有正确归到审批中心。

V9 复用 4051 和 4052，把符合原权限语义的两个按钮改挂到 405。ID、权限码和角色关联不变，不需要重新授权；已发布的 V1–V8 字节均未修改。初始化说明和项目地图已补上 V9。

新增数据库回归检查两个权限的父菜单、三个内置角色的六条授权，以及重复执行后完整菜单和授权行保持不变。测试沿用现有真实数据库测试基础设施。

## 没做完什么

访问 Docker socket 时收到 `permission denied`，因此没有启动 `mysql:8.4 --skip-log-bin`，也没有执行 V1–V9 全量导入或新增数据库回归。需要在允许启动一次性容器并连接测试数据库的环境继续；本轮没有改用用户的本机数据库。

## 证据

详细记录与旧迁移摘要见[验证证据](assets/2026-11-09-approval-menu/validation.md)。Maven 的全部 admin 测试源码编译通过；无数据库依赖的 common/framework 共 17 项通过。这些结果不证明 MySQL 迁移已成功，也不代表 admin 全量测试通过。

## 怎么自己复核

前置条件是专用的 `mysql:8.4 --skip-log-bin`、Redis 7、Java 17+ 与已安装的 Maven 依赖。按[管理后端初始化说明](../../platforms/admin/scaffold-system/README.md) 配置专用环境变量和 JWT 密钥，从 V1 到 V9 按数字顺序导入，不能连接用户业务库。

进入 `platforms/admin/scaffold-system` 后执行下列命令，后端测试命令外部硬超时保持 60 秒。

```sh
mvn -o -pl scaffold-admin -am test-compile -DskipTests
mvn -o -pl scaffold-framework -am test
mvn -o -pl scaffold-admin -am test -Dtest=TenantAdminApiTest -Dsurefire.failIfNoSpecifiedTests=false
```

最后在同一个一次性环境运行 admin 全量测试，并核对 4051/4052 的父菜单、权限及角色关联。该数据库验证仍是本项验收条件。

## 参考

本轮简报见[任务记录](../tasks/2026-11-09-d2-approval-menu.md)，旧问题见[管理平台移交](../tasks/M4-handoff.md)。新迁移位于 `platforms/admin/scaffold-system/sql/V9__approval_menu_parent.sql`，回归位于 `TenantAdminApiTest.approvalMenuMigrationPreservesPermissionIdentityAndCanRepeat`。

没有提交、切分支、推送或部署。阶段与 handoff 状态由本轮主会话统一记录为“实现完成、真实数据库验收未完成”。
