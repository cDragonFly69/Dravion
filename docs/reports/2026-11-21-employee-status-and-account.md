# 员工状态取消弹窗与账号界面续作

日期：2026-11-21。范围：R29／R53／R82，U 阶段；续接“你好”聊天的最后要求与账号配色验收。

## 当前结果

“本轮结束”等员工状态文字现在只展示状态，点击侧栏这一行直接进入聊天，不再打开工作详情弹窗。账号入口与浅深色界面已完成验收，签名更新已安装并重开。

## 做完了什么

共享员工状态从按钮改为普通文字，移除点击事件、弹窗状态、工作列表、专用导航与无用样式。顶部状态也同步取消弹窗，运行、等待、失败、结束与断线状态仍来自原宿主；额度可从原独立入口查看。具体修改见[本轮源码差异](assets/2026-11-21-employee-status-and-account/source-changes.diff)。

原聊天已实现的账号行继续采用头像、真实显示名、工作区状态和箭头，旁边保留桌面组件入口。菜单中的账号、额度、外观、插件与工作空间页面均可访问；浅色暖纸、深色炭灰和陶土色按钮完成正式包复验。补齐七个上游主题／账号文件的摘要登记，没有新增运行依赖。

## 验证范围

本轮实际运行 macOS Electron 签名 App，使用临时工作区和明确标记的合成账号、已结束分工；没有调用真实模型或进行账号登录。Windows／Linux 实机和真实账号额度不在本轮验收范围。

另一聊天同时修改右侧栏和翻译入口。本次用已经验证的冻结前端构建更新现有签名包，未重新构建并行修改中的工作区；宿主与归档内其他代码逐文件保持。基础构建号仍为 `20261121161859`，本次前端修订时间为北京时间 2026-11-21 17:34:38，并以归档 SHA-256 区分版本。

## 证据

自动验证覆盖状态计算、账号与侧栏回归、原生窗口交互和安装数据一致性。截图取自最终签名包的隔离窗口，展示本轮点击结果与视觉，不代表真实模型执行质量。

| 检查 | 结果与证据 |
| --- | --- |
| 专项与类型检查 | [76 项通过，类型检查通过](assets/2026-11-21-employee-status-and-account/targeted-verification.json)，每进程 60 秒硬上限 |
| 整仓检查 | [npm run verify 通过](assets/2026-11-21-employee-status-and-account/repository-final/verification.json)，1,571 项通过、1 项既有跳过，24.012 秒 |
| 最终包账号与状态 | [九项检查通过](assets/2026-11-21-employee-status-and-account/gui-packaged/result.json)，包含点击不弹窗、八个页面入口、草稿、键盘、长名称、900×640 与折叠侧栏 |
| 最终包主题 | [十八项检查通过](assets/2026-11-21-employee-status-and-account/appearance-packaged/result.json)，覆盖十三套主题、浅深色对比度、按钮交互和持久化 |
| 构建与签名 | [构建回执](assets/2026-11-21-employee-status-and-account/package/build.json)，284 个指定输入稳定，严格签名通过；384 个归档路径比对，仅 renderer 路径变化 |
| 安装与数据 | [安装回执](assets/2026-11-21-employee-status-and-account/installation.json)，受测包安装并重开，320 条消息、139 条分工及全部数据摘要保持 |
| 清理与最终复核 | [清理记录](assets/2026-11-21-employee-status-and-account/final-verification.json)，正式进程无调试参数，本轮临时目录和候选副本已清理 |

初次整仓检查因源码清单过期停止，运行原 `architecture:snapshot` 后通过。开发验收先遇到原生宿主缺失、旧快照拦截方式与合成记录缺少 threadID；分别复用已安装宿主、使用经认证读取的隔离快照并补齐字段后通过。失败记录和[清理记录](assets/2026-11-21-employee-status-and-account/early-smoke-cleanup.json)保留，没有放宽产品校验或隐藏异常。

下面浅色截图是在点击“本轮结束”与顶部状态之后取得，页面仍为聊天；深色截图展示账号菜单。

![点击状态文字后保持聊天界面](assets/2026-11-21-employee-status-and-account/gui-packaged/workspace-light.png)

![深色账号菜单](assets/2026-11-21-employee-status-and-account/gui-packaged/account-menu-dark.png)

## 自行复核

打开已安装的 Dravion，点击侧栏员工下方“本轮结束”等状态，应进入该员工聊天且没有详情弹窗。点击聊天顶部“空闲”等状态也不弹窗。左下角账号入口可查看模型、额度和外观，打开并关闭菜单后草稿应保留。

下面命令复跑同一套隔离窗口检查；需要本机 macOS、已安装的 Dravion 与仓库 Node 依赖。脚本自动关闭其启动的测试 App 并删除测试工作区，不向真实模型发消息。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT=apps/desktop-client/.build/status-account-recheck \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --sidebar-account
```

## 参考

需求见[员工状态记录](../requirements.md#employee-status-display-20261121)及[账号界面记录](../requirements.md#claude-account-surface-requirements-20261120)，详细完成记录见[U 阶段](../milestones/U-universal-desktop.md#employee-status-account-20261121)。实现位于[EmployeeActivity.tsx](../../apps/desktop-client/renderer/EmployeeActivity.tsx)和[状态样式](../../apps/desktop-client/renderer/employee-workbench.css)，复用及许可见[来源登记](../source-provenance.md)。

保留原分支 `desktop/scheduler-visuals` 与其他未提交改动，未提交或推送。开发期新建 agent 会话数为零。冻结构建与测试缓存随本轮清理，永久证据保存在报告同名 assets 目录；旧安装包留在废纸篓，未清空废纸篓。
