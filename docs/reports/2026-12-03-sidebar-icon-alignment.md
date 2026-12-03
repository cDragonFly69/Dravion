# 侧栏嵌套仓库连接线与展开会话图标裁切修复交付报告

本轮修复了侧栏展开视图中的两处图标遮挡与裁切问题：一是嵌套在文件夹项目组下的 Git 仓库（如 `pipinew`）L 形连接线直抵 `FolderGit2` 图标左缘造成视觉遮挡；二是单会话扁平卡片（`sessionsOnly`）继承了旧卡片 `-0.5rem` 的左负外边距，被卡片 `overflow-hidden` 裁掉左侧圆角内边距，导致选中态灰底与左侧智能体头像紧贴裁切。新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app` 并启动运行。

## 根因与修复要点

两处问题均来自侧栏新旧布局混用时的像素偏移，调整后图标、树形连线与选中底色留白均恢复完整居中对齐。

- **嵌套 Git 仓库树形连接线留白**：在 `project-header-identity.tsx` 中，原连接线使用 `-left-2 w-2` 终点落在 `0px` 与 `FolderGit2` 直接贴合；现为嵌套仓库行补充 `pl-3` 缩进，并将连接线定位于 `-left-0.5 top-0 h-1/2 w-2 rounded-bl-[5px]`，竖线正对父文件夹 `Layers` 图标中心，横线终点与子仓库 `FolderGit2` 图标之间留出 `6px` 清晰间距且不再被 `overflow-hidden` 裁切。
- **展开单会话行头像左缘不再被裁切**：在 `main.css` 中，为 `[data-worktree-card-sessions-only]` 与 `[data-worktree-card-progressive-group]` 内的 `[data-compact-agent-list='true']` 覆盖 `margin-inline-start: 0; width: 100%`，消除 `-0.5rem` 负外边距造成的左侧裁剪；同时在 `worktree-card-compact-agent-row.tsx` 将行左右内边距由 `px-1.5` 提升为 `px-2`，使选中态灰底两侧与品牌头像四周留白对称舒适。

## 视觉验收证据

以下浅色与深色截图由生产组件夹具 `sidebar/worktree-list/rows/ProjectHeaderIdentity:emblems` 实时渲染并归档，可见 `pipinew` 连接线竖干居中承接 `pipinew1` 图标，与右侧 `FolderGit2` 图标完全无遮挡。

![侧栏嵌套仓库与图标对齐浅色](./assets/2026-12-03-sidebar-icon-alignment/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.light.png)

![侧栏嵌套仓库与图标对齐深色](./assets/2026-12-03-sidebar-icon-alignment/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.dark.png)

## 验证与安装记录

本轮 3 个改动文件通过格式、静态检查、全量前端类型检查与明暗双主题截图核验，并已完成 ARM64 签名打包与替换安装。

- **静态检查**：`oxfmt`、`oxlint` 均 0 警告 0 错误，全量 `pnpm tc:web` 0 错误。
- **构建与安装**：完成 ARM64 打包签名与 `codesign --verify --deep --strict` 深度校验，原子替换至 `/Applications/Tavro.app`（版本 `1.4.214-local.1796278181364.c276d0b22a8a`，ASAR SHA-256 `7fbd15b9a02a87e6e6fc3fed9d6d528bd569a7b8f0a2b8740130ec838f4e53ad`，前台运行 PID `41427`），临时 `dist/`、`out/` 与旧备份已清理，详见 [installation.json](./assets/2026-12-03-sidebar-icon-alignment/installation.json)。
