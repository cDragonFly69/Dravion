# 侧栏删除智能体与文件夹悬停分隔线

侧栏的智能体右键菜单已补上「删除智能体」，鼠标悬停仓库或文件夹组标题时显示底部分隔线。当前安装版的独立副本已完成桌面交互验证。

## 用户可见的变化

右键智能体时，菜单使用该行对应的聊天和主机。选择「删除智能体」后沿用聊天删除确认框，取消后两个聊天都保留，确认后只有目标聊天从侧栏和会话列表消失，另一个聊天仍能打开历史记录。

鼠标移入仓库或文件夹组标题时，标题底部出现一条 1 像素的横线。悬停标题右侧按钮时也能看到，移到智能体行或内层仓库后隐藏。浅色和深色主题沿用侧栏边框色，标题位置与行高保持稳定，折叠的标题也能显示分隔线。

## 验证限制

常规增量检查在 `git merge-base origin/main HEAD` 退出，当前分支与该远端引用缺少共同祖先。该检查需要有效的 Git 比较基线才能继续，整仓门禁尚未通过。

## 验证结果

9 项定向检查通过，覆盖菜单中的删除范围、同工作区多个聊天、子智能体、终端行、旧会话、跨主机定位和配对版本固定。Web 类型检查、13 个源码文件的格式与 lint 检查，以及 11 个语言文件的 JSON 格式检查通过。[定向检查](assets/2026-12-02-sidebar-agent-delete-folder-hover/targeted-tests.txt) · [类型检查](assets/2026-12-02-sidebar-agent-delete-folder-hover/typecheck-web.txt) · [格式](assets/2026-12-02-sidebar-agent-delete-folder-hover/source-format.txt) · [lint](assets/2026-12-02-sidebar-agent-delete-folder-hover/source-lint.txt) · [增量门禁](assets/2026-12-02-sidebar-agent-delete-folder-hover/changed-check.txt)

桌面验证在 1280 × 800 隐藏窗口内运行，使用独立临时资料与两个合成 Codex 会话。激活第一个聊天后，右键第二个聊天并取消删除，两者都保留。再次确认删除后，第一个聊天的历史仍包含原始提问，查找第二个聊天得到 `not-found`。本次测试进程残留为 0。[桌面回执](assets/2026-12-02-sidebar-agent-delete-folder-hover/desktop.json) · [确认框](assets/2026-12-02-sidebar-agent-delete-folder-hover/delete-confirm.png) · [删除结果](assets/2026-12-02-sidebar-agent-delete-folder-hover/after-delete.png)

完整右键菜单中可以看到删除入口。

![删除智能体菜单](assets/2026-12-02-sidebar-agent-delete-folder-hover/delete-menu.png)

仓库标题和实际文件夹组的悬停效果如下。桌面脚本同时检查移出后消失、标题按钮上悬停保持显示、位置与行高稳定。[深色仓库](assets/2026-12-02-sidebar-agent-delete-folder-hover/folder-hover-dark.png) · [深色文件夹组](assets/2026-12-02-sidebar-agent-delete-folder-hover/group-hover-dark.png)

![浅色仓库悬停](assets/2026-12-02-sidebar-agent-delete-folder-hover/folder-hover-light.png)

![浅色文件夹组悬停](assets/2026-12-02-sidebar-agent-delete-folder-hover/group-hover-light.png)

安装位置 `/Applications/Tavro.app` 的版本为 `1.4.214-local.1796215752510.c276d0b22a8a`。测试副本与安装版的全部 18,289 个文件或链接条目一致，包含 ASAR 外的 renderer 资源。ASAR SHA-256 为 `41761d28786446ee614f48489017981978a231638614f8378d3e8aec2bd1dfc8`，macOS 系统环境下深度严格签名校验通过。[安装内容与签名回执](assets/2026-12-02-sidebar-agent-delete-folder-hover/installation.json)

## 实现与兼容性

此前智能体行复用工作区菜单，隐藏了删除工作区的入口，却缺少聊天删除入口。现在行标记携带自身的 pane key，打开菜单时通过已有聊天标签映射固定删除目标，复用 `useDeleteTavroChat` 的确认和主机删除流程。Bots 的同类菜单复用同一个删除菜单项。

子智能体借用父 pane 的激活行为不参与删除目标解析。远端会话保留配对版本，缺少有效主机或配对时不生成删除目标。运行中的聊天和受保护的聊天由既有主机删除流程处理。

验证时另外修正了当前侧栏筛选的问题。它引用了不存在的行类型和工作区关系类型，并判断了错误的行标记。现使用已有的 `HostSectionRow`、`WorktreeLineage` 和 `item` 标记，使筛选与真实列表一致并恢复 Web 类型检查。

## 复核方法

在 macOS 的仓库根目录使用 Node 24 与 pnpm 12.18.0，执行以下命令。桌面命令需要允许启动后台应用。脚本在独立临时资料中创建和删除合成聊天，结束时关闭本次测试进程。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 60 pnpm test src/renderer/src/components/sidebar/workspace-card/surface/worktree-card-agent-row-menu.test.tsx src/renderer/src/components/sidebar/workspace-actions/context-menu/worktree-agent-chat-delete-target.test.ts src/renderer/src/components/sidebar/worktree-list/listing/sidebar-activity-focus-filter.test.ts --maxWorkers=2
timeout 120 pnpm tc:web
node --import tsx docs/reports/assets/2026-12-02-sidebar-agent-delete-folder-hover/verify-desktop.mts /Applications/Tavro.app/Contents/MacOS/Tavro
```

## 需求与证据

本次对应 R97 的侧栏补充需求。完成记录与原始交互回执、截图、定向检查均保存在仓库中。[需求](../requirements.md#r97-sidebar-agent-delete-folder-hover-20261202) · [OT 完成记录](../milestones/OT-desktop.md#sidebar-agent-delete-folder-hover-20261202) · [复核脚本](assets/2026-12-02-sidebar-agent-delete-folder-hover/verify-desktop.mts)

删除入口复用原有聊天删除流程，仓库与文件夹组在共享标题组件中显示分隔线。[删除目标](../../src/renderer/src/components/sidebar/workspace-actions/context-menu/worktree-agent-chat-delete-target.ts) · [删除菜单项](../../src/renderer/src/components/agent/TavroChatDeleteMenuItem.tsx) · [标题组件](../../src/renderer/src/components/sidebar/worktree-list/rows/SectionHeader.tsx)
