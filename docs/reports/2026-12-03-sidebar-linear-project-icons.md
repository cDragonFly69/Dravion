# 侧边栏项目图标克制化改造（统一线性无底板图标）

- **日期**：2026-12-03
- **状态**：已完成（代码、静态检查与亮暗双主题 2x 组件截图验收通过）

## 摘要

按照 macOS、Linear 与 Cursor 的克制化工作台原则，移除了侧边栏所有项目图标的彩色圆角底板、描边与按项目分配的彩虹色，统一改为低存在感的单色线性图标，仅通过图标形态区分文件夹、Git 仓库与工作区，将色彩完全让渡给任务执行状态与未读提示。

## 改动清单

| 文件 | 变更说明 |
| --- | --- |
| [project-header-identity.tsx](../../src/renderer/src/components/sidebar/worktree-list/rows/project-header-identity.tsx) | 删除 `ProjectFolderTile` 与 `DuotoneFolderGlyph`（-102 行彩色底板与自定义填充 SVG），替换为 `ProjectLinearIcon`：Git 仓库使用 `FolderGit2`、普通文件夹使用 `Folder`/`FolderOpen`、工作区目录组使用 `Layers`，统一 `16px` 线性描边（`strokeWidth={1.65}`）与 `text-muted-foreground/85` 弱化色调。 |
| [header-visuals.ts](../../src/renderer/src/components/sidebar/worktree-list/rows/header-visuals.ts) | 将普通项目组图标 `PROJECT_GROUP_META` 的色调由高对比 `text-foreground` 下调为 `text-muted-foreground/85`，与项目行线性图标视觉权重完全统一。 |

## 验证记录

全部静态检查、类型检查与双主题组件截图均已通过：

- 格式化与 Lint：`oxfmt --write` 与 `oxlint` 对全部改动文件 0 警告、0 错误。
- 规则扫描：`ast-grep scan --config config/sgconfig.yml --min-severity warning` 0 违例。
- 类型检查：`tsc -p config/tsconfig.web.json --noEmit` 改动文件 0 类型错误。
- 组件截图：`fixtures-shot.mjs` 生成 `ProjectHeaderIdentity:emblems` 亮暗双主题 2x 截图并逐张人工复核。

## 视觉证据

亮色与暗色主题下的项目树图标表现（已去除全部彩色底板，仅通过形态清晰区分工作区、Git 仓库与文件夹）：

![侧边栏线性图标亮色](./assets/2026-12-03-sidebar-linear-project-icons/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.light.png)

![侧边栏线性图标暗色](./assets/2026-12-03-sidebar-linear-project-icons/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.dark.png)
