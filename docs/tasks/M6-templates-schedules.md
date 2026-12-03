# 任务书：M6 6.5 自动化与定时页面（网页端）

工作目录：`/Users/dragonfly/codeproject/Dravion-wt/templates`，分支 `m6/templates`（git worktree，从 main 开出）。请用中文回复。

## 为什么做这个

总 Agent 可以用 `automation_save` 把计划保存为自动化，但保存后状态是**待确认**，必须有人在工作台确认后才会按计划运行。现在网页端还没有这个入口，保存的自动化永远不会运行。后端接口已经完成，并有集成测试。

## 先读这些

1. `AGENTS.md`、`platforms/admin/AGENTS.md`、`platforms/admin/DESIGN.md`
2. `docs/milestones/M4-interfaces.md` §10（自动化 API）、§5（错误格式、鉴权）
3. `docs/milestones/M6-workspace.md`（这次只做 6.5）、`docs/milestones/M5-supervisor-and-writes.md` 中 5.2 的进度记录（自动化的执行方式）
4. 现有页面 `src/views/agent/Tasks.vue`、`Approvals.vue` 和 `src/api/dravion.ts` 的写法

## 任务

页面 `/agent/automations`，菜单名“自动化”：

- **列表**：名称、状态（待确认 / 运行中 / 已暂停 / 已归档）、计划（把 cron 显示成中文，例如“每周一 09:00”，并附原始 cron）、来源任务、创建时间；可按状态筛选；默认不显示已归档；游标分页。
- **详情抽屉**：
  - 按顺序列出每个步骤：工具步骤显示 `pack__tool` 和参数，任务步骤显示 Agent、指令、Pack、预算；
  - `{{ ... }}` 占位符原样高亮显示，不要尝试求值；
  - inputs、冻结的 Pack 版本、确认人和确认时间。
- **操作**：确认、暂停、恢复、归档、立即运行，用 `PermissionButton` 绑定 `dravion:automation:manage`。
  - 确认之前用对话框说明这个自动化会做什么（步骤数、写操作步骤、计划）。
  - 立即运行时带一个 `requestId`，防止重复点击触发两次。
- **错误处理**：
  - `409 AUTOMATION_STATE`：提示“当前状态不允许这个操作”，并刷新；
  - `503 SCHEDULE_UNAVAILABLE`：提示“状态已保存，定时还没生效，请重试”，并提供重试按钮。
- **最近运行**：每个步骤都是一个普通任务，任务 id 的前缀是 `fireId`。详情里显示“立即运行”返回的 fireId，并提供跳转到任务中心的链接。按自动化筛选任务的接口还没有，不要自己造。

mock：在 `mock-server` 里按 §10 实现全部接口和状态流转（包括 409、503），形状必须严格一致。

菜单：新建 `sql/V10__automation_menus.sql`，要求可重复执行。权限码 `dravion:automation:list` 和 `dravion:automation:manage` 由 Codex 的 V7 签发，你只登记菜单和按钮。

## 验收

- `npm run build`、`npm test`、`npm run test:e2e` 全部通过，连续跑 3 次。
- 新增 e2e 至少覆盖：
  - 列表筛选；
  - 待确认 → 确认 → 暂停 → 恢复 → 归档；
  - 立即运行（重复点击只触发一次）；
  - 409 和 503 的提示；
  - viewer 看不到操作按钮。
- 更新 `platforms/admin/changelog.md`、`PROJECT_MAP.md`。

## 文件归属

DeepSeek 同时在做网页端品牌和 QQ 登录（`m4/brand-qq`）：

- **你不能修改**：`src/styles/tokens.css`、`src/views/Login.vue`、`index.html`、登录与鉴权相关的 `src/api/auth.ts`、`refresh.ts`，以及 Java 代码。
- **你可以修改**：`src/views/agent/` 下的新文件；`src/api/dravion.ts`（只能新增）；路由与菜单；`mock-server/server.mjs`（只能新增）；`sql/V10__*`；changelog 和 PROJECT_MAP（只能追加）。
- 不要修改 `apps/`、`packages/`、`infra/`、`tests/`、`scripts/`、`docs/`。

## 禁止

- 不 push，不 rebase；分几次小提交，格式为 `feat(M6/automations): ...`。
- 不改 `M4-interfaces.md` 的契约。发现契约有问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明。
