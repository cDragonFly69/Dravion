# R97 工作区项目分组核验

日期：2026-11-30  
范围：R97 工作区侧栏按项目分组及折叠  
结论：请求的项目分组和折叠功能已存在，本轮核验源码，没有新增产品代码。

## 1. 一句话结论

Tavro 工作区侧栏默认按项目归类，项目行和整个 Projects 区域都可以折叠。分组、排序和折叠状态沿用现有工作区视图设置。可通过侧栏工作区列表右上角的视图菜单切换分组方式。

## 2. 做完了什么

**核对分组入口。** 默认选项为 Project，且视图菜单可切换 None、Status、PR 或 Project；项目分组由现有项目目录及工作区列表规划器生成。

**核对折叠状态。** 每个项目标题行及 Projects 顶层标题都提供折叠操作。状态写入现有 UI 偏好存储并在启动时恢复。

## 3. 没做完什么

**截图对照未执行。** 本轮只核对了源码，没有启动桌面窗口，所以没有生成当前界面截图；需要在 Tavro 中打开左侧工作区列表查看实际布局。

## 4. 证据

以下是源码核验，不是桌面运行截图或新增自动化测试。

- 默认分组包含 Project：`src/shared/workspace-view/workspace-view-options.ts`
- 分组选择控件：`src/renderer/src/components/sidebar/worktree-list/controls/SidebarGroupByToggle.tsx`
- 项目行折叠：`src/renderer/src/components/sidebar/worktree-list/rows/SectionHeader.tsx`
- 整个 Projects 区域折叠：`src/renderer/src/components/sidebar/chrome/SidebarHeader.tsx`
- 折叠状态持久化：`src/renderer/src/store/slices/ui/ui-slice-preference-actions.ts`

## 6. 怎么自己复核

在 Tavro 主侧栏查看 Projects 区域。点击项目名称可折叠该项目；点击 Projects 标题可折叠整个区域。打开工作区视图菜单可切换 Project、Status、PR 或 None 分组。

## 7. 参考

- Orca 工作区列表与项目折叠实现，以上述源码为准。
- 本轮没有修改代码，也没有提交。
