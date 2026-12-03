# 任务书：M4 管理平台前端“Agent 平台”（交给 DeepSeek）

把下面整段贴给 DeepSeek，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/console`。

---

你在 Dravion 项目的 `m4/console` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/console`（git worktree）。请用中文回复。

## 先读这些

1. `docs/milestones/M4-interfaces.md`：**接口约定。数据结构、路径、权限码都以它为准，不得自行修改**
2. `platforms/admin/AGENTS.md`：前端准则必须遵守，优先复用 `ListPage`、`useListPage`、`DataTable`、`SearchForm`、`FormDialog`、`PermissionButton`
3. `platforms/admin/DESIGN.md`：珍珠玻璃主题，不准引入新的 UI 库
4. 参考已有页面的写法：`platforms/admin/scaffold-vue/src/views/system/` 下的列表页

## 你负责的任务（4.6）

1. **`src/api/dravion.ts`**：Dravion API 客户端，地址前缀为 `/dravion-api`。
   - 响应没有 `{code, message, data}` 包装，错误格式是 `{error: {code, message}}`，见接口约定 §5。
   - 令牌获取和 401 处理复用 `src/api/http.ts` 的现有机制，可以扩展 http.ts，让它支持“无包装”模式，但不能破坏现有调用。
   - 类型定义照抄接口约定里的 TypeScript。
2. **`vite.config.ts`**：增加 `/dravion-api` 代理，目标取 `VITE_DRAVION_API_PROXY_TARGET`，默认 `http://localhost:8070`，并去掉路径前缀。
3. **工作区切换**：调用 `GET /api/dravion/workspaces`（走原有的 scaffold 客户端），在顶栏或任务页提供切换，选中的工作区存在 localStorage。
4. **页面**（路由按接口约定，菜单由后端 `sys_menu` 下发，菜单数据由 Codex 那边写 SQL；你只需要保证路由和组件存在）：
   - `/agent/tasks`：任务列表
     - 筛选：状态
     - 列：标题、状态标签（中文，颜色复用现有状态标签组件）、Agent、Pack、创建时间、原因
     - 行操作：详情、取消（`dravion:task:cancel`）
     - 新建任务弹窗（`dravion:task:create`）：指令（多行）、Agent 下拉（来自 `/v1/agent-profiles`）、Pack 多选（来自 `/v1/packs`）、预算（三个数字，可选）
   - 任务详情（抽屉或子路由）：基本信息、预算与用量、状态流转时间线、产物列表（点击时先带令牌请求 `artifacts/{key}` 拿到 `{url}`，再 `window.open(url)`），以及 SSE 实时事件流。用 `fetch` 加 ReadableStream 解析 SSE，因为 EventSource 不能带 Authorization 头；离开页面时断开。
   - `/agent/profiles`：Agent 配置只读列表
   - `/agent/packs`：Pack 列表，可展开工具列表，显示 `effect`（read 只读 / write 写入 / execute 执行）
   - `/agent/connections`：空状态页，提示“连接管理将在 M7 提供”
5. **Mock**：在 `platforms/admin/mock-server/server.mjs` 里加 `/dravion-api/v1/...` 的 mock，数据形状严格按接口约定，包括一个可以持续推送几条事件后发送 `end` 的 SSE mock。这样不依赖后端也能开发和演示。
6. **前端 Dockerfile**：新增 `platforms/admin/scaffold-vue/Dockerfile`，先 npm 构建，再用 nginx 托管静态文件。nginx 配置里 `/api` 和 `/dravion-api` 的反代地址由环境变量注入，可以用 nginx 镜像自带的 envsubst 模板机制。

## 验收

- 在 `scaffold-vue` 目录下，`npm run build` 和 `npm test`（如有）通过；现有测试不能坏。
- 给 `src/api/dravion.ts` 写单元测试，覆盖：无包装响应、错误体解析、401 处理、SSE 解析（包括事件被拆在两个 chunk 中的情况）。
- 启动 mock-server 和 dev server 后，四个页面都能打开，任务列表能看到 mock 数据，详情页能看到 SSE 事件逐条出现。
- 视觉风格与现有的 system 页面一致。
- 更新 `platforms/admin/changelog.md` 的前端条目。

## 禁止

- 只改 `platforms/admin/scaffold-vue/**`、`platforms/admin/mock-server/**`，以及 `platforms/admin/changelog.md` 的前端条目。不要改 Java 后端，不要改 `infra/`、`apps/`、`packages/`、`docs/`。
- 不引入新的 UI 组件库，不新建主题。
- 不 push，不 rebase。完成后在 `m4/console` 分支上分几次小提交。commit message 用英文，格式为 `feat(M4/console): ...`。
- 约定有问题时，写进 `docs/tasks/M4-handoff.md`，然后停下来说明，不要自行变通。
