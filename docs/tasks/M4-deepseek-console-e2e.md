# 任务书：Agent 平台前端端到端测试（交给 DeepSeek）

把下面整段贴给 DeepSeek，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/console-e2e`。

---

你在 Dravion 项目的 `m4/console-e2e` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/console-e2e`（git worktree）。请用中文回复。

你上一个任务做的“Agent 平台”前端（`m4/console`）已经合并进 `main`，本分支就是从合并后的 `main` 开出来的。

## 目标

给 Agent 平台的四个页面补上浏览器端到端测试，作为 M6 的 6.3 任务（“任务中心与详情”的 Playwright 验收）的基础。测试跑在 mock-server 上，不依赖真实后端，可以在任何机器上一条命令跑完。

## 先读这些

1. `docs/milestones/M4-interfaces.md`：接口约定，mock 数据的形状以它为准
2. `docs/milestones/M6-workspace.md`：6.2 和 6.3 的验收写法
3. `platforms/admin/AGENTS.md`、`platforms/admin/mock-server/README.md`
4. 你自己写的 `src/views/agent/*`、`src/api/dravion.ts`、`mock-server/server.mjs`

## 你负责的任务

1. **引入 Playwright**：在 `scaffold-vue` 中加入 `@playwright/test` 作为 devDependency。版本固定写死，不用 `^`，并选择发布超过两周的版本。只装 chromium。
   - 新增 `playwright.config.ts`，用 `webServer` 同时启动 mock-server 和 vite dev server（端口用环境变量，给默认值）。
   - 新增 `npm run test:e2e`，headless 模式运行。
2. **登录夹具**：写一个可复用的 fixture，通过 mock 登录（`admin` / `admin123`，验证码从 mock 接口读取，不要从页面上 OCR），把会话保存成 `storageState`，其他用例直接复用。
3. **用例**（放在 `scaffold-vue/e2e/agent/`）：
   - **任务列表**：能看到 mock 任务；状态筛选生效；翻页使用 `nextCursor`，第二页的数据与第一页不重复；状态标签显示中文。
   - **新建任务**：打开弹窗，选择 Agent 和 Pack，填写指令后提交，新任务出现在列表第一行。必填项为空时不能提交，并有提示。
   - **任务详情**：抽屉里展示基本信息、预算与用量、状态时间线；SSE 事件逐条出现，收到 `end` 后不再有新的请求；关闭抽屉时连接被断开（用 `page.on('requestfinished')` 或 mock 端计数来断言）。
   - **产物下载**：点击产物后，先请求 `artifacts/{key}` 拿到 `{url}`，再打开该 URL。key 含 `/` 时也要能正常下载。
   - **取消任务**：运行中的任务可以取消，状态随之更新；已结束的任务不显示取消按钮。
   - **权限**：mock 支持一个只有 `dravion:task:list` 权限的用户（例如 `viewer` / `viewer123`），这个用户看不到“新建”和“取消”按钮。
   - **错误处理**：mock 让某次请求返回 `{error: {code, message}}`（例如 404 `TASK_NOT_FOUND`、503），页面显示可读的提示，不能白屏；返回 401 时跳转到登录页。
   - **Pack 与 Agent 页**：Pack 可以展开工具列表，`effect` 显示中文；Connection 页显示 M7 的空状态。
4. **mock-server 补充**：用例需要的场景（viewer 用户、错误注入、SSE 计数等）在 mock-server 里实现。错误注入只能由测试显式打开（例如带特定请求头或调用一个测试专用接口），不能影响平时手动预览。
5. **稳定性**：
   - 不用 `waitForTimeout` 固定等待，一律等待可见元素或网络响应。
   - 选择器优先用 role 和文本；确实需要时再给组件加 `data-testid`，只加在 Agent 平台相关的组件上。
   - 整套用例连续跑 3 次都通过才算稳定。
6. **说明文档**：在 `platforms/admin/mock-server/README.md` 中补充 e2e 的运行方法，并在 `platforms/admin/changelog.md` 中记录本次改动。

## 验收

- 在 `scaffold-vue` 目录下，`npm run build`、`npm test`、`npm run test:e2e` 全部通过，其中 `test:e2e` 连续 3 次通过。
- 上面列出的每个用例都存在并通过；失败时 Playwright 会保存 trace 和截图（配置 `trace: 'retain-on-failure'`）。
- 原有的 31 个 node 测试不受影响。

## 禁止

- 只改 `platforms/admin/scaffold-vue/**`、`platforms/admin/mock-server/**`、`platforms/admin/changelog.md`。不要改 Java 后端（Codex 正在改），不要改 `apps/`、`packages/`、`infra/`、`docs/`。
- 不改变 `M4-interfaces.md` 约定的数据形状；mock 与约定不一致时，以约定为准修改 mock。
- 不引入新的 UI 组件库，不改视觉风格。
- 不 push，不 rebase。在 `m4/console-e2e` 分支上分几次小提交，commit message 用英文，格式为 `test(M4/console): ...`。
- 遇到约定本身的问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明。
