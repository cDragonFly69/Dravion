# 夹具验证

最终复跑生成 10 张截图，耗时 1.932 秒，无页面错误。覆盖新样式和传统样式的活动项目卡片、非活动项目行、普通和长目录底栏，以及实际项目标题身份组件对 POSIX 与 Windows 路径的显示，均包含浅色和深色主题。断言确认活动卡片和标题只显示文件夹名、非活动卡片不显示活动标记、底栏长目录会截断，悬浮仍保留完整路径。

组件标题夹具显示 `Dravion` 和 `new-api`，并检查对应完整路径仍保存在 `title`。首次在沙箱内启动截图服务时，绑定 `127.0.0.1` 被权限策略拒绝（`EPERM`）；按桌面验证约定以后台应用模式重新运行后通过。截图完成后确认没有夹具服务残留。

复核命令：

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 timeout 180 pnpm fixtures:shot \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolder \
  sidebar/workspace-card/identity/WorktreeCardIdentity:currentProjectFolderClassic \
  native-chat/composer/controls/NativeChatComposerWorkspace:folderWorkspace \
  native-chat/composer/controls/NativeChatComposerWorkspace:narrowLongFolder \
  sidebar/worktree-list/rows/ProjectHeaderIdentity:folderNames \
  --theme both
pnpm fixtures:shot --stop
```
