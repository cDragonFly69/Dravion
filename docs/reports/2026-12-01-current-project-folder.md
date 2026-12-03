# R97 当前项目文件夹标识报告

日期：2026-12-01  
范围：OT 桌面阶段，输入框工作目录与侧栏项目标题  
结论：用户可以直接从输入框和侧栏识别当前文件夹，路径详情仍然可查看。

## 1. 一句话结论

输入框底栏、活动工作区卡片和项目分组标题现在都以文件夹名提示当前项目。可见文字保持简洁，悬浮仍能查看完整路径，底栏也可以复制路径。

## 2. 做完了什么

**项目标题。** 侧栏项目标题依据当前路径显示文件夹名，像 `~` 这样的自定义别名不再覆盖目录名；跨主机聚合标题保留项目名，因为它们没有唯一的工作目录。完整路径继续显示在悬浮提示中，实现位于 `src/renderer/src/components/sidebar/worktree-list/rows/project-header-identity.tsx` 和 `SectionHeader.tsx`。

**当前目录提示。** 输入框底栏和侧栏活动工作区标识都只显示目录名，不再显示“项目文件夹”或“当前项目”前缀；非活动工作区不显示活动目录标记。底栏保留文件夹图标、完整路径悬浮提示及点击复制，位于 `src/renderer/src/components/native-chat/composer/controls/NativeChatComposerWorkspace.tsx` 和 `src/renderer/src/components/sidebar/workspace-card/template/card-identity-parts.tsx`。

## 3. 没做完什么

**完整增量门禁未通过。** `check:changed` 有 10 项失败，报告了主进程更新器类型错误、迁移和主进程 ratchet、本地化目录及 React compiler 基线问题；临时索引上的 CSS 扫描也无法运行。没有失败指向本次 UI 文件。定向 renderer 类型检查、Oxlint 和格式检查均通过；要通过全仓门禁，需先修复这些其他模块的问题。

## 4. 证据

### 夹具与代码检查

五种组件夹具各生成浅色和深色截图，共 10 张，耗时 1.932 秒，页面无错误。它们覆盖新旧侧栏卡片、活动和非活动行、普通与长目录底栏，以及实际项目标识组件对 POSIX 和 Windows 路径的显示。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  TAVRO_BACKGROUND_LAUNCH=1 timeout 180 pnpm fixtures:shot \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolder \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolderClassic \
  native-chat/composer/controls/NativeChatComposerWorkspace:folderWorkspace \
  native-chat/composer/controls/NativeChatComposerWorkspace:narrowLongFolder \
  sidebar/worktree-list/rows/ProjectHeaderIdentity:folderNames --theme both
```

定向 Oxlint、Oxfmt 和 `pnpm tc:web` 均通过。完整隔离增量门禁对 19 个目标文件运行 31 项检查，其中 21 项通过、10 项因仓库现有问题失败，没有 UI 文件检查错误；结果记录在 [门禁结果](assets/2026-12-01-current-project-folder/scoped-gate-result.json) 中。该门禁使用临时 Git 索引，真实索引 SHA-256 保持为 `a4481fa8527a5433a54ad68da75f946ffefe77f57ffb30c92cc34f13ece64bc0`。

### 截图

这些是从正式组件离屏渲染的截图，证明名称、图标、主题和截断效果；它们不证明完整 Electron 窗口或安装包行为。

![侧栏活动工作区与目录名](assets/2026-12-01-current-project-folder/sidebar-active-light.png)

![输入框底栏只显示目录名](assets/2026-12-01-current-project-folder/composer-folder-light.png)

![项目标题兼容 POSIX 和 Windows 路径](assets/2026-12-01-current-project-folder/sidebar-project-title-light.png)

![项目标题深色主题](assets/2026-12-01-current-project-folder/sidebar-project-title-dark.png)

## 5. 怎么自己复核

从仓库根目录运行以下命令即可重现 10 张截图：

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 timeout 180 pnpm fixtures:shot \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolder \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolderClassic \
  native-chat/composer/controls/NativeChatComposerWorkspace:folderWorkspace \
  native-chat/composer/controls/NativeChatComposerWorkspace:narrowLongFolder \
  sidebar/worktree-list/rows/ProjectHeaderIdentity:folderNames --theme both
pnpm fixtures:shot --stop
```

## 6. 参考

- [OT 桌面里程碑](../milestones/OT-desktop.md#current-project-folder-20261201)
- [R97 需求](../requirements.md#r97-current-project-folder-20261201)
- [报告规范](reporting.md)

---

保留当前分支和工作区状态；没有提交代码或安装新构建。
