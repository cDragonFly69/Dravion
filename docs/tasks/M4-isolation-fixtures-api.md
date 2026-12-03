# 任务书：越权测试集改为通过管理 API 准备数据（M4 遗留项）

工作目录：`/Users/dragonfly/codeproject/Dravion-wt/isolation-api`，分支 `m4/isolation-api`（git worktree，从 main 开出）。请用中文回复。

## 为什么做这个

`tests/isolation` 是 M4 的越权测试集，覆盖 API、RLS、S3 三层。它的测试账号和租户 B，目前由 `tests/isolation/fixtures.sql` 直接写进 admin 平台的数据库。现在租户、工作区、成员管理的 API 已经合并（DeepSeek 的 `m4/tenant-admin`）。

改成通过 API 准备数据有两个好处：
- 测的是真实的入驻流程；
- 不再依赖数据库表结构（`docs/milestones/M4-admin-platform.md` 的遗留项最后一行）。

## 先读这些

1. `AGENTS.md`
2. `tests/isolation/harness.ts`、`isolation.ts`、`fixtures.sql`
3. `platforms/admin/scaffold-system/README.md`、`PROJECT_MAP.md`：租户、工作区、成员接口，以及用户管理接口
4. `docs/milestones/M4-interfaces.md` §2–§4

## 任务

- 用 platform_admin 账号登录。验证码答案从 Redis 的 `captcha:<uuid>` 读取，和现有测试一样；不能为测试增加任何后门。登录后通过 API 准备数据：
  - 租户 B，以及租户 B 的管理员；
  - 两个工作区；
  - `e2e_owner_a`、`e2e_viewer_a`、`e2e_owner_b` 三个用户及其角色。
- **可以重复运行**：已存在就复用；状态被改过就恢复成预期状态（例如被停用的用户重新启用）。
- 删除 `fixtures.sql` 中已经由 API 完成的部分。确实没有 API 能做到的部分可以保留，但要在文件里写明原因。
- 使用前，先确认本机 compose 里的 `admin` 容器已经用 main 的最新代码重建：`docker compose ... build admin`，并执行 V1–V6 SQL。具体命令写进 `tests/isolation` 的说明里。

## 验收

- `npm run e2e:m4` 连续通过两次：先在空库上跑一次，再在已有数据上跑一次。
- `npm run verify` 通过。

## 文件归属

- **可以修改**：`tests/isolation/**`，以及 `package.json` 里与 isolation 相关的脚本。
- **不能修改**：`apps/`、`packages/`、`platforms/`、`infra/`、`docs/`。发现 API 缺少某个能力时，写进 `docs/tasks/M4-handoff.md` 并停下来说明，不要绕过。

## 禁止

不 push，不 rebase；提交格式为 `test(M4/isolation): ...`；不提交密钥、`.env`、日志。
