# 侧栏项目文件夹与会话分支

Tavro 侧栏的项目名称前现在有带颜色的文件夹。即使 Dravion 和 Kernex 使用同一张头像，也能按颜色和目录名找到各自的项目。改动已进入本地桌面构建，系统安装版尚未更新。

![浅色侧栏中共享一个头像的 Dravion 和 Kernex](assets/2026-12-02-sidebar-project-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--siblingProjectFolders.light.png)

## 项目如何区分

已设置项目色的仓库沿用该颜色，其余从已有项目色板中分配。色板用完会循环使用，目录名始终可见。展开时文件夹打开，收起时合上。已设置的头像和自定义图标移到名称右侧，文件夹组继续使用树形图标。内层 Git 仓库保留缩进和类型标签。[项目行实现](../../src/renderer/src/components/sidebar/worktree-list/rows/project-header-identity.tsx)

## 会话在哪个分支改文件

在已有工作区里点「新建聊天」，会话沿用这个工作区的目录和当前检出的分支。同一工作区中的两个会话能看到彼此尚未提交的文件改动。可以在聊天输入框下方核对当前目录和分支。[会话创建目标](../../src/renderer/src/lib/agent-session/launch/structured-agent-session-launch-intent.ts) · [输入框下的目录和分支](../../src/renderer/src/components/native-chat/composer/controls/NativeChatComposerWorkspace.tsx)

截图中 Git 项目行右侧的「＋」打开「新建工作区」。选「新分支」会创建独立工作树并检出新分支，之后在这个工作区打开的会话都在这份目录里改文件。也支持使用现有分支。普通文件夹工作区直接使用指定目录。[项目行入口](../../src/renderer/src/components/sidebar/worktree-list/rows/header-create-workspace-target.ts) · [分支选项](../../src/renderer/src/components/new-workspace/branch-selection/ComposerBranchChoice.tsx) · [Git 工作树创建](../../src/main/git/worktrees/creation/worktree-add.ts) · [文件夹工作区创建](../../src/renderer/src/components/sidebar/workspace-creation/folder/folder-workspace-composer-submit.ts)

旧版 Dravion 的「新建项目会话」只登记对话和所属项目。团队执行任务时另有创建任务工作树的流程。两处可追溯到本仓库的提交 `c276d0b22`，文件分别为 `apps/desktop-client/host/workspace-conversations.ts` 和 `apps/desktop-client/host/workspace-runs.ts`。

## 验证与复核

真实侧栏组件使用合成项目资料生成了 8 张浅色、深色截图。其中两个项目使用同一张图片，夹具核对了二者在折叠时都显示头像，并且文件夹的渲染颜色不同。窄侧栏另核对了内层仓库标签、父子连接线和活动文件夹行。[深色折叠](assets/2026-12-02-sidebar-project-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--siblingProjectFolders.dark.png) · [浅色展开](assets/2026-12-02-sidebar-project-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--nestedFolderRepositoryIdentity.light.png) · [窄侧栏深色](assets/2026-12-02-sidebar-project-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--nestedFolderRepositoryNarrow.dark.png)

项目外观的 4 个既有用例全部通过。两处首字母用例的预期同步到现有 Tavro 样本名。Web 类型检查、7 个改动文件的格式和 lint，以及 Electron 生产构建均通过。整仓增量检查在 `git merge-base origin/main HEAD` 返回 1 时退出，当前两条历史没有共同祖先。[R97 完成记录](../milestones/OT-desktop.md#sidebar-project-folders-20261202)

在仓库根目录准备 Node 24、pnpm 12.18.0、项目依赖及离屏 Chromium 后，可用以下命令重现。截图工具会临时监听本机回环端口。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 60 pnpm test src/shared/repository/appearance/repo-mark-appearance.test.ts --maxWorkers=2
timeout 180 pnpm fixtures:shot sidebar/worktree-list/rows/ProjectHeaderIdentity --theme both
pnpm fixtures:shot --stop
```
