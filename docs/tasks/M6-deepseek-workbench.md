# 任务书：修复登录限流的 IP 来源；M6 任务中心、审批中心、用户操作（交给 DeepSeek）

把下面整段贴给 DeepSeek，工作目录仍是 `/Users/dragonfly/codeproject/Dravion-wt/tenant-admin`。

---

你在 Dravion 项目工作，请用中文回复。工作目录 `/Users/dragonfly/codeproject/Dravion-wt/tenant-admin`（git worktree）。

上一个任务（租户/工作区管理、图片验证码、令牌续期）Claude 已审查：范围和文件归属都符合要求，前端 34 项单元测试通过。合并前还有一处必须修，见第一部分。修完再做第二部分。

## 第一部分：登录限流不能信任客户端伪造的 IP（在 `m4/tenant-admin` 分支）

问题：`AuthController.clientIp` 取 `X-Forwarded-For` 的**第一段**。nginx 用的是 `$proxy_add_x_forwarded_for`，它把客户端自己带的 `X-Forwarded-For` 原样保留在最前面，再追加真实地址。所以攻击者每次请求换一个伪造值，就能完全绕开按 IP 的限流（`MAX_IP_FAILURES`）。

要求：

- 客户端 IP 只取**可信代理写入的值**。推荐做法：nginx 已经设置了 `X-Real-IP $remote_addr`（客户端无法覆盖），后端优先读它；没有这个头时用 `remoteAddr`。**不要再读 `X-Forwarded-For` 的第一段**。
- 如果你认为必须支持多级代理，就改成配置一个可信代理网段，从 `X-Forwarded-For` 右侧往左跳过可信地址。这时把选择理由写进 `scaffold-system/README.md`。
- 新增测试：请求带不同的伪造 `X-Forwarded-For`，连续失败仍然在同一个 IP 计数上累积，最终被限制。
- 顺带确认：账号维度的限流也会让攻击者把别人的账号锁住 10 分钟。这是已知的取舍，不用改，在 README 里写一句说明即可。
- 再跑一遍 `mvn -q test`、前端 `npm test`、`npm run build`、`npm run test:e2e`，结果写进 `changelog.md` 的同一条记录里。提交格式为 `fix(M4/auth): ...`。

提交后**直接继续第二部分**，不用等合并。Claude 会把 `m4/tenant-admin` 合并进 main。

## 第二部分：M6 用户工作台的第一批页面（新分支 `m6/workbench`）

在同一个 worktree 里，从修好的 `m4/tenant-admin` 开新分支：`git switch -c m6/workbench`。第二部分要用到上一个任务里的令牌续期和页面组件，所以从这里开分支，不要从 main 开。

### 先读这些

1. `docs/milestones/M6-workspace.md`（这次做其中的 6.3、6.4，以及 6.1 的选型调研）
2. `docs/milestones/M4-interfaces.md`：§5 任务 API，§6 审批 API，§8 用户操作 API，§9 子任务字段（Claude 正在补，见下方）
3. `platforms/admin/DESIGN.md`、`platforms/admin/AGENTS.md`
4. 你之前写的 `src/views/agent/Tasks.vue`、`TaskDetailDrawer.vue`、`src/api/dravion.ts`

### 为什么做这些

M5 已经让任务可以停下来等人：等审批（`awaiting_approval`），或者等用户回答问题、登录（`awaiting_user_action`）。现在这两种等待在前端都看不到，也没法处理，任务只能等到超时失败。这一批页面就是解决这个问题。后端接口都已经完成并有集成测试。

### 任务

**6.3 任务中心与详情**（在现有 `Tasks.vue` / `TaskDetailDrawer.vue` 上扩展，不要另起一套）

- 列表视图之外增加**看板视图**（按状态分列），优先复用 scaffold-vue 已有的 `BoardView`。
- 详情增加：
  - 状态时间线，用 transitions 渲染，复用 `Swimlane` 或现有的时间线组件；
  - 实时事件流，用 SSE；断线后用最后一个 `seq` 续上，不要重复显示；
  - 产物下载；
  - 用量与预算的对比（模型 tokens、工具调用次数）。
- **子任务**：子任务也是普通任务。`TaskSummary` 会增加 `parentTaskId: string | null`，列表接口会增加 `parentTaskId=` 筛选（§9，由 Claude 实现）。
  - 列表默认只显示顶层任务，可以切换为显示全部。
  - 详情里列出子任务，点击可以进入子任务的详情。
  - Claude 的接口没上线前，先按 §9 的字段在 mock 里做。

**6.4 审批中心** `/agent/approvals`

- 待审批列表（默认 `status=pending`，可切换状态）。
- 详情显示：工具名（`pack__tool`）、effect、`summary`、`argsPreview`（按 JSON 格式化，截断时说明已截断）、截止时间倒计时、所属任务链接。
- 批准和拒绝都可以填备注；用 `PermissionButton` 绑定 `dravion:approval:decide`。
- 决定返回 `202` 后，**轮询详情直到状态变化**（API 不直接改状态，见 §6 末尾）。
- 处理 `409 APPROVAL_NOT_PENDING`：提示“已被处理或已过期”，并刷新详情。
- 任务详情里，如果任务处于 `awaiting_approval`，内联显示它的待审批项，可以直接批准或拒绝，复用同一个组件。

**用户操作**（M6 文档里没有单列，属于 6.2 / 6.6 的前置）

- 任务处于 `awaiting_user_action` 时，在任务详情里调用 `GET .../user-actions/current`，显示 `message`，提供回答输入框（最多 4000 字），提交到 `POST .../user-actions/{actionId}`。
- `kind` 为 `login` 或 `captcha` 时，只显示说明和一个“完成”按钮。这两种情况的实时画面由 Codex 的 5.5 提供（§7），先留一个空位，不要自己实现。
- 处理 404、409（`USER_ACTION_DONE`、`TASK_FINISHED`），提示文字要让普通用户看得懂。

**6.1 对话流式组件选型**（只调研，不接入）

- 在 GitHub 找 2–4 个成熟的 Vue 3 对话 / Markdown 流式渲染组件，比较许可、维护状态、体积、XSS 处理方式。
- 结论追加到 `docs/source-provenance.md`。这次只追加一个“候选”小节，不拷贝代码。
- 对话页本身等总 Agent 的端到端完成后再做（5.9），这次不做。

### mock

按 §6、§8、§9 的类型在 `mock-server` 中加审批、用户操作、子任务的数据和接口。形状要严格一致，因为 Claude 会再跑一次 `npm run contract:console`，用真实 API 核对。

### 权限与菜单

审批中心菜单使用 `dravion:approval:list`。审批按钮的权限码已经在 Codex 的 `sql/V5__*` 里登记了。如果还缺菜单项，新建 `sql/V8__workbench_menus.sql`，要求可重复执行。V6 是你的，V7 是 Codex 的（Connection / 自动化）。

### 验收

- `npm run build`、`npm test`、`npm run test:e2e` 全部通过。原有用例不能退化。新增 e2e 至少覆盖：
  - 看板视图按状态分列；
  - 详情显示时间线、子任务，点击进入子任务；
  - SSE 断线后续上，不重复显示事件；
  - 审批中心批准一条，状态变为已批准；拒绝一条，状态变为已拒绝；`409` 时有提示；
  - viewer 看不到批准和拒绝按钮；
  - 任务详情内联回答 `user_ask`，任务回到运行中。
- 页面遵守 `DESIGN.md`，复用现有组件。
- 更新 `platforms/admin/changelog.md`、`PROJECT_MAP.md`。

### 文件归属

可以修改：

- `platforms/admin/scaffold-vue/**`
- `platforms/admin/mock-server/**`
- `platforms/admin/scaffold-system/sql/V8__*`
- `platforms/admin/changelog.md`、`PROJECT_MAP.md`
- `docs/source-provenance.md`（只能追加）

不能修改：

- `apps/`、`packages/`、`infra/`、`tests/`、`scripts/`
- `scaffold-system` 的 Java 代码（第一部分的修复除外）
- `sql/V5__*`、`sql/V7__*`
- `src/views/agent/Connections.vue`：Codex 的 5.5 会接手 Connection 页面，你只在用户操作面板里给实时画面留空位。
- `docs/` 下除来源记录以外的文件

### 禁止

- 不 push，不 rebase；分几次小提交，格式为 `feat(M6/workbench): ...`。
- 不改 `M4-interfaces.md` 的契约。发现契约有问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明。
- 不提交 `.env`、密钥、日志。
