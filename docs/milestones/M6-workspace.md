# M6 用户工作台

- 状态：**用户网页前端冻结保留（ADR-029，2026-10-31）**。已有 6.3、6.4 第一批与用户操作面板保留，6.1 选型作为历史记录；新用户能力在 D／E 原生桌面实现，管理网页继续维护。
- 平台：① 统一管理平台（scaffold-vue）
- 覆盖需求：R01、R03；G3（结果展示）

本文件下文保留原 M6 规划与验收历史；2026-11-01 新增员工、群聊、工作流、模板与产物展示以 [E 开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md) 为准，不重启另一套用户网站。

## 1. 目标

在管理平台内给普通用户做一个**工作台**，一套前端覆盖三种使用形态（R03）：

1. **对话**：和总 Agent 对话，流式显示思考、计划、工具调用、子任务和产物。
2. **模板**：从模板库选择、填写参数、设置定时，一键运行。
3. **开发平台入口**：API Key（个人访问令牌）管理、OpenAPI 文档链接。

同时提供任务中心、审批中心、Connection 管理和用量查看。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| 对话页、任务中心（详情：时间线 / 事件 / 产物 / 校验结论）、审批中心、模板库、Connection（含扫码登录的实时画面）、用量、个人访问令牌 | 可视化流程编排器、Pack 市场页面（MVP 后） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| 前端框架与组件 | `platforms/admin/scaffold-vue`：ListPage、FormDialog、BoardView、Swimlane、RelationGraph、AskDock 等 | MIT |
| 对话流式渲染 | 先在 GitHub 搜索成熟的 Vue 对话组件、Markdown 流式渲染库（M6 开始时选型，按许可类别把关） | 待选 |
| 事件流 | Dravion API 的 SSE（M4） | — |

## 4. 设计

| 页面 | 关键交互 | 数据来源 |
| --- | --- | --- |
| 对话 `/agent/chat` | 输入目标 → 创建由总 Agent 执行的任务 → 用 SSE 渲染 RunEvent；子任务以卡片显示；需要审批或用户操作时在对话里内联出现操作按钮 | `POST tasks`、`GET events`（SSE） |
| 任务中心 `/agent/tasks` | 列表视图 / 看板视图（按状态分列）；详情页显示状态时间线（复用 Swimlane）和产物下载 | 任务投影、transitions、artifacts |
| 审批中心 `/agent/approvals` | 待我审批列表；查看工具名、参数摘要、产物预览；批准 / 拒绝 | approvals API |
| 模板库 `/agent/templates` | 参数表单（由模板的 JSON Schema 自动生成）、定时设置、启用 / 停用 | templates API |
| Connection `/agent/connections` | 新增（OAuth / Key / 浏览器扫码）；状态与最近使用时间；吊销 | connections API |
| 用量 `/agent/usage` | 模型 tokens、沙箱时长、工具调用次数，按工作区和任务统计 | usage_records |
| 开发者 `/agent/developer` | 个人访问令牌、OpenAPI 文档 | auth API |

权限：菜单和按钮都使用 `dravion:*` 权限码；页面中的数据范围以 Dravion API 的返回为准（前端不做权限判断以外的过滤）。

## 5. 任务清单

| # | 任务 | 验收 |
| --- | --- | --- |
| 6.1 | 对话流式组件选型与接入 | 记录候选与许可；10 秒内渲染首个事件 |
| 6.2 | 对话页 | 端到端（Playwright）：提交目标 → 显示子任务 → 内联审批 → 完成 |
| 6.3 | 任务中心与详情 | Playwright：状态与产物和数据库一致 |
| 6.4 | 审批中心 | 批准 / 拒绝后，任务状态正确变化 |
| 6.5 | 模板库与定时 | 定时任务按计划出现在任务中心 |
| 6.6 | Connection 与扫码画面 | 浏览器会话保存后，下次 Run 可以复用 |
| 6.7 | 用量与开发者页 | 个人访问令牌可以调用 API；吊销后失效 |
| 6.8 | 三入口一致性 | 对话、模板、API 提交同一任务，结果一致（R03 验收） |

## 6. 验收标准

6.2–6.8 的 Playwright 测试全部通过；前端构建和 scaffold 原有测试通过；页面遵守 `DESIGN.md`。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 前端工作量大 | 最大化复用 scaffold-vue 现有组件；对话渲染复用开源组件 |
| SSE 断线 | 事件带 seq，断线后从最后一个 seq 继续 |

## 9. 进度记录

### 2026-10-28 · 6.3 / 6.4 第一批、用户操作面板、6.1 选型（DeepSeek；Claude 审查合并）

已把 `m6/workbench` 合并进 main，合并提交为 0bb3513。任务书见 `docs/tasks/M6-deepseek-workbench.md`。

- **任务中心**：
  - 列表视图和看板视图；
  - 详情里有状态时间线、实时事件（支持断线续传）、产物下载、用量与预算对比，以及子任务列表（`parentTaskId`，见 `M4-interfaces.md` §9）。
- **审批中心** `/agent/approvals`：
  - 待审批列表和详情；
  - 批准或拒绝时可以填备注；决定提交后轮询详情，直到状态变化；
  - 任务处于 `awaiting_approval` 时，任务详情里也能直接审批；
  - viewer 看不到批准和拒绝按钮。菜单登记在 `V8__workbench_menus.sql`。
- **用户操作面板**：在任务详情里回答 `user_ask` 的问题；`login` 和 `captcha` 的实时画面位置留给 Codex 的 5.5。
- **6.1 对话组件**：只做了选型，结论登记在 `docs/source-provenance.md` 的“候选”一节。暂时不引入第三方组件，6.2 需要渲染 Markdown 时再按顺序选用。

合并时 Claude 用 `contract:console`（前端真实客户端调用真实 API）核对，发现并修正了 SSE 续传的两个问题，mock 都没有校验到：

- 每个 Run 的第一条事件（seq 0）会被丢掉；
- 重连时 `Last-Event-ID` 的格式不符合契约，在真实 API 上续传每次都会返回 400。

现在 mock 和真实 API 采用同样的格式。`contract:console` 也补上了审批、用户操作和子任务。

**验证**：前端单元测试 35 项、build 通过；e2e 30 项连续 3 次通过；`contract:console` 通过。

**还缺**：
- 6.3 的验收要求“和数据库一致”，目前只在 mock 上测过，真实环境的端到端测试留到 6.8 一起做；
- 6.2、6.5–6.8 都还没开始。

