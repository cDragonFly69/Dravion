# 侧边栏会话状态分层改造报告

日期：2026-12-03
范围：桌面端侧边栏会话行的执行状态、阅读状态、选中状态拆分，以及项目未读数、顶部三态筛选与右键菜单
结论：已完成全部改造、静态检查、单元测试、深浅双色 2x 组件截图验证，并已构建、签名、替换安装且打开新版 `/Applications/Tavro.app`，旧构建产物已清理。

## 1. 一句话结论

侧边栏会话状态已经按「颜色表达执行结果、蓝点与字重表达是否阅读、背景表达是否选中、动画表达正在发生的事」四条原则正式落地，新版桌面应用已替换安装到系统应用目录并打开，旧版应用和工作区内的构建产物均已删除。左侧模型图标不再叠放任何角标和外环，右侧统一承载状态图标与时间，顶部切换为「全部 / 未读 / 进行中」三态筛选，项目标题旁显示未读数量，右键菜单也补齐了「全部标为已读」。本次改动已通过静态检查、单元测试、双主题渲染和安装包签名校验，可以直接在已打开的新版应用里使用。

## 2. 做完了什么

这次改动保留了原有项目树、Git 分支层级、模型图标和整体配色，只重做状态表达与筛选交互。

**模型图标去角标，右侧统一表达执行状态。** 移除了左侧模型图标右下角的成功、失败、进行中角标以及旋转外环，让模型图标只负责识别模型；移除了厚重的红色「失败」等胶囊标签，改为右侧统一的状态图标：执行中为蓝色旋转图标、等待审批或输入为琥珀色微弱呼吸光、成功为绿色对勾（未读鲜明、已读降饱和度）、失败为红色叉标（已读后仍保留）、中断为灰色暂停图标、待机无多余图标。任务从进行中转为成功或失败时，右侧图标仅播放一次 340ms 落位动画，悬停图标时通过 Tooltip 显示完整状态、详情与时间。改动在 `src/renderer/src/components/sidebar/workspace-card/activity/compact-agent-status-presentation.ts`、`src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentBrandAvatar.tsx` 和 `src/renderer/src/assets/main.css`。

**阅读状态与选中状态彻底解耦。** 未读会话使用标题加粗加蓝色小圆点提示，已读后恢复正常字重并移除蓝点，同时保留执行结果图标；等待审批或输入时优先用琥珀色呼吸图标与加粗标题提示，不被普通未读蓝点干扰；当前选中会话只通过灰色背景高亮，不再借用字重与未读混淆。改动在 `src/renderer/src/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row.tsx`。

**项目名称右侧展示未读数，顶部升级为三态筛选。** 顶部筛选条由两项改为「全部」「未读」「进行中」三项并分别显示计数，空态提示按当前筛选维度区分；项目分组标题旁新增蓝色数字徽章展示该项目下的未读数量。改动在 `src/renderer/src/components/sidebar/worktree-list/controls/SidebarActivityFilterBar.tsx`、`src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.ts`、`src/renderer/src/components/sidebar/worktree-list/listing/use-sidebar-activity-focus.ts`、`src/renderer/src/components/sidebar/worktree-list/listing/WorktreeList.tsx`、`src/renderer/src/components/sidebar/worktree-list/viewport/viewport-props.ts`、`src/renderer/src/components/sidebar/worktree-list/viewport/virtual-row-context.ts`、`src/renderer/src/components/sidebar/worktree-list/rows/section-header-row-context.ts`、`src/renderer/src/components/sidebar/worktree-list/rows/SectionHeader.tsx` 和 `src/renderer/src/components/sidebar/worktree-list/rows/project-header-identity.tsx`。

**右键菜单补齐「全部标为已读」与双语文案。** 在原有「标为已读 / 标为未读」下方新增「全部标为已读」，一键清除当前工作区列表中的全部未读状态，并补齐中英文词典条目。改动在 `src/renderer/src/components/sidebar/workspace-actions/context-menu/WorktreeContextMenuView.tsx`、`src/renderer/src/i18n/locales/en.json` 和 `src/renderer/src/i18n/locales/zh.json`。

## 3. 没做完什么

**右键菜单「重试失败任务」未强行接入。** 现有不同智能体后端（Codex、Claude、终端会话）对失败轮次的恢复语义并不统一，直接发送重复提示可能引发非预期副作用。如需支持，可以在确认具体重试动作（重发上一条提示还是仅聚焦会话）后单独补上。

## 4. 证据

### 构建与安装验证

新版应用已通过官方构建链路打包并本地签名，版本号为 `1.4.214-local.1796262574612.c276d0b22a8a`，通过 `codesign --verify --deep --strict` 深度签名校验，并核验包内已包含新的未读蓝点、项目未读数与「全部标为已读」文案。旧版 `/Applications/Tavro.app` 已退出并替换为新版，新版已启动运行（PID 87013），工作区内临时生成的 `dist/` 与 `out/` 构建目录已全部删除。

```sh
codesign --verify --deep --strict /Applications/Tavro.app
rm -rf dist out
open -a /Applications/Tavro.app
```

### 静态检查与单元测试

本次改动的 17 个 TypeScript/TSX 文件全部通过 `oxfmt` 格式化与 172 条 `oxlint` 规则检查，返回 0 警告 0 错误。运行 3 个相关测试文件共 11 项单元测试全部通过，耗时 9.17 秒。

```sh
./node_modules/.bin/oxlint src/renderer/src/components/sidebar/workspace-card/activity/compact-agent-status-presentation.ts src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentBrandAvatar.tsx src/renderer/src/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row.tsx src/renderer/src/components/sidebar/worktree-list/controls/SidebarActivityFilterBar.tsx src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.ts src/renderer/src/components/sidebar/worktree-list/listing/use-sidebar-activity-focus.ts
node config/scripts/test-runtime/execution-policy/run-vitest.mjs run --config config/vitest.config.ts --maxWorkers=2 src/renderer/src/components/sidebar/workspace-card/activity/compact-agent-status-presentation.test.ts src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.test.ts src/renderer/src/components/sidebar/workspace-card/surface/worktree-card-agent-row-menu.test.tsx
```

### 截图

以下 3 张 2x 截图由项目无头 Chromium 组件 Fixture 渲染器生成，覆盖全部执行状态与阅读状态组合，以及顶部三态筛选栏。离屏组件渲染证明真实 DOM 排版、颜色对比度、图标层级和中文字段正常，但不覆盖真实流式状态切换时的单次动画触发时机。

深色主题下全部状态一览，左侧模型图标保持纯粹，右侧统一显示状态图标、未读蓝点与时间。

![侧边栏全状态深色主题](assets/2026-12-03-sidebar-status-redesign/sidebar__workspace-card__activity__CompactAgentBrandAvatar--allStates.dark.png)

浅色主题下全部状态一览，未读成功绿勾鲜明、已读成功绿勾降饱和度、失败红标持久保留。

![侧边栏全状态浅色主题](assets/2026-12-03-sidebar-status-redesign/sidebar__workspace-card__activity__CompactAgentBrandAvatar--allStates.light.png)

顶部「全部 / 未读 / 进行中」三态筛选栏与分组会话行效果如下。

![侧边栏三态筛选与分组深色主题](assets/2026-12-03-sidebar-status-redesign/sidebar__ProjectSessions--grouped.dark.png)

## 6. 怎么自己复核

在仓库根目录运行以下命令可重新生成双主题截图或跑通全部相关单元测试。

```sh
node config/scripts/component-fixtures/fixtures-shot.mjs sidebar/workspace-card/activity/CompactAgentBrandAvatar:allStates sidebar/ProjectSessions:grouped --theme both --scale 2
node config/scripts/test-runtime/execution-policy/run-vitest.mjs run --config config/vitest.config.ts --maxWorkers=2 src/renderer/src/components/sidebar/workspace-card/activity/compact-agent-status-presentation.test.ts src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.test.ts src/renderer/src/components/sidebar/workspace-card/surface/worktree-card-agent-row-menu.test.tsx
```

## 7. 参考

- 设计规范：`docs/STYLEGUIDE.md`
- 呈现规范：`docs/reporting.md`
- 核心状态实现：`src/renderer/src/components/sidebar/workspace-card/activity/CompactAgentBrandAvatar.tsx`

---

改动保留在当前工作区未提交，未触碰仓库内既有其他变更。
