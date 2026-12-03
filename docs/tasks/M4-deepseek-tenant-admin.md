# 任务书：租户与工作区管理，修复验证码（交给 DeepSeek）

把下面整段贴给 DeepSeek，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/tenant-admin`。

---

你在 Dravion 项目的 `m4/tenant-admin` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/tenant-admin`（git worktree）。请用中文回复。

你上一个任务（Agent 平台端到端测试）已经审查通过并合并：15 个用例连续跑 4 次都通过。本分支从合并后的 `main` 开出。

## 为什么做这个

Dravion 是多用户 SaaS（需求 R01）。M4 已经有了租户、工作区、成员这三张表和 RS256 令牌，但还缺两样：

1. **没有管理入口**：新客户入驻只能手工往数据库里插数据。
2. **验证码形同虚设**：`GET /api/auth/captcha` 把答案 `code` 直接返回给了客户端，前端也把它当文字显示出来。这是 scaffold 原来的写法，放到 SaaS 上是安全问题。

本任务前后端都做（Java + Vue），两个问题一起解决。

## 先读这些

1. `AGENTS.md`、`platforms/admin/AGENTS.md`、`platforms/admin/DESIGN.md`
2. `docs/milestones/M4-admin-platform.md`、`docs/milestones/M4-interfaces.md`（§2–§4：令牌、租户、工作区、权限码）
3. `platforms/admin/scaffold-system/README.md`（Codex 写的：数据库初始化、密钥、怎么跑 `mvn test`）、`platforms/admin/PROJECT_MAP.md`
4. 现有实现：
   - `sql/V3__tenancy.sql`、`sql/V4__tenancy_seed.sql`
   - `scaffold-framework/.../security/CaptchaService.java`、`TenantContext.java`、`TokenStore.java`
   - `scaffold-system/.../controller/AuthController.java`、`WorkspaceController.java`
   - 前端 `src/views/Login.vue`、`src/views/system/` 下的列表页

## 任务

### A. 验证码

- 服务端生成图片验证码（SVG 或 PNG 都行，带干扰线或扭曲），接口只返回 `uuid` 和图片，**响应里不能包含答案**。验证时比较大小写不敏感；无论成败，验证一次后立即作废。
- 限制同一 IP 和同一账号的连续失败次数，超过后要求等待，复用 scaffold 现有的 Redis 能力。
- **不能留任何绕过验证码的后门**，包括配置开关和测试专用参数。自动化测试需要答案时，从 Redis 里读取 `captcha:<uuid>`，测试本来就能访问 Redis。
- 前端登录页改为显示图片，点击可以刷新。
- mock-server 同步修改：响应里不再给 `code`，另提供一个**只在 mock 中存在**的测试接口返回答案；你已有的 e2e 登录夹具改用这个接口。

### B. 租户管理（只有 `platform_admin` 能用）

- 后端：租户列表、创建、改名、启用和停用，不做物理删除。创建租户时可以同时创建该租户的第一个管理员账号（`tenant_admin`）。
- 停用租户后，该租户所有用户的现有令牌立即失效：复用 `TokenStore` 已有的“用户吊销时间戳”机制，并且之后不能再登录。

### C. 工作区与成员管理（`tenant_admin` 管本租户；`platform_admin` 可以管任意租户）

- 工作区：列表、创建、改名、启用和停用。
  - 创建时生成 `workspace_key`，格式为 `ws_` 加 26 位小写 ULID，必须通过 V3 里已有的校验；创建后不能修改。
  - ULID 优先使用成熟的开源库，并在 `docs/source-provenance.md` 末尾追加一行来源记录（这是你唯一可以修改的 docs 文件，只能追加）。
- 成员：列表、添加、移除、修改角色（`owner`、`member`、`viewer`）。
  - 只能添加同一租户的用户。
  - 每个工作区至少保留一个 `owner`。
- 成员或角色变化，在用户下一次刷新令牌时生效（最长 15 分钟）。在页面上用一句提示说明这一点；被移除的成员要立即失效时，复用吊销机制。
- 权限码沿用 scaffold 的命名风格，例如 `system:tenant:list`、`system:tenant:edit`、`system:workspace:list`、`system:workspace:edit`、`system:workspace:member`。菜单和权限放在新的 `sql/V6__tenant_admin.sql` 中，脚本必须可以重复执行。

### D. 前端页面

- “系统管理”下新增“租户管理”和“工作区管理”两个页面，后者带成员管理。
- 严格复用 `ListPage`、`useListPage`、`DataTable`、`SearchForm`、`FormDialog`、`PermissionButton` 等组件，视觉与现有的 system 页面保持一致。
- `workspace_key` 只读显示，可以一键复制，因为调用 Dravion API 时要用到它。

## 验收

- Java：`mvn -q test` 全部通过，包括原有的 79 个以上测试，以及 Codex 新加的测试。新增测试至少覆盖：
  - 验证码响应不含答案；验证一次后作废；连续失败会被限制
  - 只有 `platform_admin` 能管理租户
  - 停用租户后，其用户的旧令牌经 introspect 返回 `active: false`，并且不能再登录
  - A 租户的管理员看不到也改不了 B 租户的工作区和成员，也不能把 B 租户的用户加进自己的工作区
  - 不能移除最后一个 `owner`
  - 新建工作区的 key 格式正确，且不能修改
  - V6 可以重复执行
- 前端：`npm run build`、`npm test`、`npm run test:e2e` 全部通过。为新页面补充 e2e 用例；验证码修改后，原有的 15 个用例仍然通过。
- 更新 `platforms/admin/changelog.md`、`PROJECT_MAP.md`、`scaffold-system/README.md`。

## 文件归属（防止冲突）

Codex 正在做 M5 审批，**下面这些文件你不能修改**：

- `scaffold-system/.../service/WorkspaceService.java`
- `scaffold-system/.../service/SystemPermissionResolver.java`
- `sql/V5__*`
- Codex 为审批权限新增的 Java 测试

需要扩展工作区相关逻辑时，新建自己的类，例如 `WorkspaceAdminService`、`TenantAdminService`。

你可以修改的范围：

- `platforms/admin/scaffold-system/**`（除上面列出的文件）
- `platforms/admin/scaffold-vue/**`
- `platforms/admin/mock-server/**`
- `platforms/admin/changelog.md`
- `platforms/admin/PROJECT_MAP.md`
- `docs/source-provenance.md`（只能追加）

不要修改 `apps/`、`packages/`、`infra/`、`tests/`、`scripts/`，以及 `docs/` 下除来源记录以外的文件。

## 禁止

- 不 push，不 rebase。在 `m4/tenant-admin` 分支上分几次小提交，commit message 用英文，格式为 `feat(M4/tenant-admin): ...` 或 `fix(M4/auth): ...`。
- 不改变 `M4-interfaces.md` 约定的 JWT 格式、introspect 契约和 Dravion 权限码。
- 不提交私钥、`.env`、日志。
- 遇到约定本身的问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明。
