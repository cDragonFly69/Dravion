# 任务书：M4 管理平台后端（交给 Codex）

把下面整段贴给 Codex，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/admin`。

---

你在 Dravion 项目的 `m4/admin` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/admin`（git worktree）。请用中文回复。

## 先读这些

1. `AGENTS.md`（项目总规则：复用优先、不静默降级、不写死密钥）
2. `docs/milestones/M4-admin-platform.md` 的 §4.1、§4.2
3. `docs/milestones/M4-interfaces.md`：**接口约定，必须严格遵守，不得自行修改**
4. `platforms/admin/AGENTS.md`、`platforms/admin/PROJECT_MAP.md`（scaffold 自身的规范）

## 你负责的任务

- **4.1 多租户**
  - 新增 `sys_tenant`、`sys_workspace`（含 `workspace_key`）、`sys_workspace_member` 三张表。
  - `sys_user`、`sys_dept`、`sys_role` 增加 `tenant_id`；平台内置角色的 `tenant_id = 0`。
  - 迁移脚本为 `sql/V3__tenancy.sql`，必须可以重复执行，内置数据放在 `V4__tenancy_seed.sql`：一个默认租户、一个默认工作区，admin 用户是该工作区的 `owner`。另外新增 `dravion:*` 权限码，以及“Agent 平台”菜单组：任务列表、Agent 配置、Pack 安装、Connection，菜单路由与前端约定为 `/agent/tasks`、`/agent/profiles`、`/agent/packs`、`/agent/connections`。
  - 用 MyBatis-Plus 的 `TenantLineInnerInterceptor` 统一实现租户隔离，`platform_admin` 跳过，不要在每个 Mapper 里手写条件。
  - 实现 `GET /api/dravion/workspaces`。
- **4.2 身份**
  - `JwtService` 改为 RS256 + `kid` + 多密钥轮换，并新增 `/.well-known/jwks.json`、`/auth/refresh`（一次性刷新令牌）、`/auth/introspect`。
  - 吊销记录写入 Redis，键名按接口约定 §2.2。
  - 用 `DRAVION_JWT_HMAC_ACCEPT_UNTIL` 控制 HMAC 过渡期。
  - 令牌声明按接口约定 §2.1。jjwt 0.12.6 已经支持 RS256，不要引入新的 JWT 库。
- 新增 `platforms/admin/scaffold-system/Dockerfile`（多阶段构建：maven 构建，再用 JRE 运行），以及 `platforms/admin/scaffold-system/.env.example`（列出所有新增的环境变量）。
- 增加 `scripts/gen-jwt-key.sh`，放在 scaffold-system 目录下，用 openssl 生成 RSA 2048 位 PEM。生成的密钥不得提交。

## 验收（全部要通过才算完成）

- `mvn -q test` 全部通过，包括 scaffold 原有的全部测试。
- 新增测试至少覆盖以下场景：
  - A 租户的管理员看不到 B 租户的用户、角色、部门
  - RS256 签名和验签
  - 两把密钥轮换期间，旧令牌仍然有效
  - 令牌过期
  - 令牌吊销后 introspect 返回 `active: false`
  - 停用用户后，其旧令牌失效
  - 刷新令牌第二次使用时被拒绝
  - HMAC 开关：为空时拒绝，日期之前接受，日期之后拒绝
  - JWKS 只输出公钥字段，不包含 `d`、`p`、`q` 等私钥字段
- 更新 `platforms/admin/changelog.md` 和 `PROJECT_MAP.md`。

## 禁止

- 只改 `platforms/admin/scaffold-system/**`，以及 `platforms/admin/changelog.md`、`PROJECT_MAP.md`。不要改前端，不要改 `infra/`、`apps/`、`packages/`、`docs/`。
- 不 push，不 rebase，不改其他分支。完成后在 `m4/admin` 分支上分几次小提交。commit message 用英文，格式为 `feat(M4/admin): ...`。
- 不提交私钥、`.env`、日志。
- 约定有问题时，写进 `docs/tasks/M4-handoff.md`（这是唯一允许你写入的 docs 文件），然后停下来说明，不要自行变通。
