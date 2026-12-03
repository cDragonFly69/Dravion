# 原生对话分步执行清单卡片 UI（类 Antigravity 风格）

- **日期**：2026-12-03
- **状态**：已完成（代码、静态检查与亮暗双主题 2x 组件截图均已验收通过）
- **原型参考**：[tavro-execution-steps-prototype.html](file:///Users/dragonfly/.gemini/antigravity/brain/db3efcbc-74b3-42c8-9161-b5b846fe2db8/tavro-execution-steps-prototype.html)

## 摘要

将 Antigravity 风格的极简步骤清单卡片与底部扫光 `Working` 状态落地到 Tavro 原生对话任务流中。现在当 Claude Code（`TodoWrite` / `TaskUpdate`）或 Codex（`update_plan`）拆解并推进多步任务时，输入框上方默认直接展开极简圆角步骤卡片，实时展示已完成、进行中与待执行状态，并在全部步骤完成后自动收起为一行紧凑进度条。

## 改动清单

| 文件 | 变更说明 |
| --- | --- |
| [NativeChatTaskList.tsx](../../src/renderer/src/components/native-chat/tools/tasks/NativeChatTaskList.tsx) | 重构 `TaskRow` 与 `composer` / `inline` 两种呈现态：已完成采用细灰勾圈与柔和文字（移除删除线），进行中采用 2×2 四点呼吸动画配加粗标题，待执行采用空心细圈；`composer` 态默认展开并在有进行中步骤时渲染扫光 `Working` 提示，全部完成后默认收起为单行 `5/5` 摘要。 |
| [main.css](../../src/renderer/src/assets/main.css) | 新增 `[data-task-step-dots]` 四点错峰脉冲动画与 `[data-task-working-shimmer]` 柔和光泽扫动动画，并在 `@media (prefers-reduced-motion: reduce)` 下自动停用动画。 |
| [NativeChatTaskList.fixture.tsx](../../src/renderer/src/components/native-chat/tools/tasks/NativeChatTaskList.fixture.tsx) | 新增 `active`（执行中）与 `completed`（全部完成收起）两个组件截图用例，覆盖亮暗双主题回归验证。 |

## 验证记录

全部静态检查、类型检查与组件截图均已通过：

- 格式化与 Lint：`oxfmt --write` 与 `oxlint` 0 警告、0 错误。
- 规则扫描：`ast-grep scan --config config/sgconfig.yml --min-severity warning` 0 违例。
- 类型检查：`tsc -p config/tsconfig.web.json --noEmit` 0 错误。
- 组件截图：`fixtures-shot.mjs` 生成 `active` 与 `completed` 亮暗双主题 2x 截图并逐张人工复核。

## 视觉证据

执行中（亮色与暗色主题）：已完成勾圈、进行中 2×2 四点脉冲加粗、待执行空心圈及底部 `Working` 扫光提示：

![执行中亮色](./assets/2026-12-03-antigravity-task-steps-ui/native-chat__tools__tasks__NativeChatTaskList--active.light.png)

![执行中暗色](./assets/2026-12-03-antigravity-task-steps-ui/native-chat__tools__tasks__NativeChatTaskList--active.dark.png)

全部步骤完成后自动收起为单行紧凑进度条（点击可随时展开回顾）：

![全部完成亮色](./assets/2026-12-03-antigravity-task-steps-ui/native-chat__tools__tasks__NativeChatTaskList--completed.light.png)

![全部完成暗色](./assets/2026-12-03-antigravity-task-steps-ui/native-chat__tools__tasks__NativeChatTaskList--completed.dark.png)
