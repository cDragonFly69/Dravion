# U 侧栏账号入口归并报告

日期：2026-11-20。范围：R29／R82／R96，统一桌面客户端的账号与设置导航。

## 一句话结论

账号、额度及原横杠菜单已统一放进侧栏左下角“账号管理”，新版已安装并重开，可以直接使用。独立连接卡、版本按钮和横杠入口已移除。

## 做完了什么

**常用项直接打开。** 点击“账号管理”后，菜单前部提供“模型与连接”“额度与用量”“外观与主题”。模型连接项沿用真实连接状态，Codex 和 Claude 的账号面板继续在原连接页中管理。

**其他功能归入同一菜单。** 本地插件、连接应用直接可见；“工作空间功能”包含员工管理、知识库、生图区、调度设置、GitHub 和桌面组件。原账号菜单的自动化、团队地图、设置、手机应用、帮助、快捷键、关于与更新仍可访问。

**侧栏更简洁。** 展开、折叠及手机布局共用原账号菜单组件；移除重复的上游用量入口与旧导航组件。页面名称和图标共用一份清单，账号、额度及调度仍使用原宿主，切换管理页保留聊天草稿。

## 证据

本轮先验证源码，再用真实 Electron 窗口操作最终安装包。界面数据全部来自隔离夹具，没有修改真实账号或调用模型；这些证据证明导航、布局与状态保留，不代替真实登录、额度准确性或其他操作系统实机验收。

| 验证 | 结果与证据 |
| --- | --- |
| 原侧栏与项目回归 | [58 项通过](assets/2026-11-20-sidebar-account/sidebar-tests.json)，1.886 秒 |
| 桌面类型检查 | [通过](assets/2026-11-20-sidebar-account/desktop-types-final.json)，1.797 秒 |
| 整仓验证 | [1,554 项通过、10 项条件跳过](assets/2026-11-20-sidebar-account/verify.log)，含边界、来源、架构与类型检查，总计 29.679 秒 |
| 最终安装包界面 | [6 组检查通过](assets/2026-11-20-sidebar-account/installed/result.json)，覆盖功能入口、草稿、键盘、浅深色、窄窗口、折叠侧栏与渲染异常 |

最终包为 0.1.0／20261120221452。首轮打包遇到另一个任务同时更新原生构建记录而中止；核对双方 4,081 个输入完全一致后，复用其完整构建，没有再次并行打包。组合摘要为 `95a61e23b22c75a98e5a8dc4eebfbc0845678b5f095eab8375e9646d1dbbf2c5`，构建前后稳定，严格签名通过；见[包复用记录](assets/2026-11-20-sidebar-account/package-reuse.json)和[完整构建](assets/2026-11-20-claude-interaction-colors/package/build.json)。

同一包已由共享任务的[守卫安装器](assets/2026-11-20-claude-interaction-colors/installation.json)安装并重开。本轮重新核对实际 App 的签名、ASAR 与原生宿主摘要，确认与受测包一致；消息、配置、任务、知识及产物在安装前后保持，日常主进程与宿主正常且无调试参数。完整回执见[安装后复核](assets/2026-11-20-sidebar-account/installed-verification.json)。

首轮包内验收的一次子菜单点击在动画期间超时，失败记录保留在[原始结果](assets/2026-11-20-sidebar-account/packaged/result.json)。未改产品的两轮诊断均通过；[事件记录](assets/2026-11-20-sidebar-account/pointer-check/pointer-events-before-reload.json)显示自动化可以在菜单动画结束前连续点击。共用验收入口随后显式等待动画完成，真实安装包专项通过；仅该验收脚本发生构建后变化，精确摘要见[差异记录](assets/2026-11-20-sidebar-account/post-build-verification-change.json)。没有强制点击、忽略失败或改写产品状态。

以下截图来自最终安装包的隔离窗口，展示实际菜单及布局。所有本轮测试进程、临时夹具和调试端口已结束；本轮额外 App 副本与临时诊断脚本已清理，永久证据保留，见[清理记录](assets/2026-11-20-sidebar-account/cleanup.json)。

![浅色账号管理菜单](assets/2026-11-20-sidebar-account/installed/account-menu-light.png)

![900×640 深色窗口中的工作空间子菜单](assets/2026-11-20-sidebar-account/installed/account-menu-narrow.png)

另有[深色菜单](assets/2026-11-20-sidebar-account/installed/account-menu-dark.png)、[折叠侧栏](assets/2026-11-20-sidebar-account/installed/account-menu-compact.png)及[额度页面](assets/2026-11-20-sidebar-account/installed/account-quota.png)截图。

## 怎么自己复核

打开 Dravion，点击侧栏左下角“账号管理”。依次打开“模型与连接”“额度与用量”，再从“工作空间功能”进入原横杠菜单中的功能；关闭管理页后，当前聊天和未发送草稿应保持。

如需运行自动验收，前置条件是本机 macOS、已安装此版本、仓库依赖可用。以下命令会启动独立测试窗口，使用隔离数据并在结束后关闭；不操作日常窗口里的业务数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/sidebar-account-recheck' \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --sidebar-account
```

## 参考

需求及完成记录可从下面的入口追溯。源码差异以本轮开始时的工作区备份为基线，包含同一工作区中并行的生图区路由、暖色验收改动；这些功能本身不归为本轮新增。

- [需求细化](../requirements.md#sidebar-account-requirements-20261120)与[U 阶段完成记录](../milestones/U-universal-desktop.md#sidebar-account-20261120)。
- [账号菜单适配](../../apps/desktop-client/renderer/DravionSidebarFooter.tsx)、[共用功能清单](../../apps/desktop-client/renderer/workspace-pages.ts)与[原账号组件](../../third_party/openmausbot-ui/src/components/SidebarProfileMenu.tsx)。
- [本轮差异](assets/2026-11-20-sidebar-account/source-changes.diff)、[源码摘要](assets/2026-11-20-sidebar-account/source-changes.json)、[来源登记](../source-provenance.md)与[上游补丁登记](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

未提交或推送，分支仍为 `desktop/scheduler-visuals`；保留已有工作区改动。
