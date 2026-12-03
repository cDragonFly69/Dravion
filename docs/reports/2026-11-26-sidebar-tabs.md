# 侧栏标签与二级工具栏

日期：2026-11-26。范围：R29／R65／R82／R96。

## 结论

右侧栏已经改为保留多个内容标签并安装到客户端。文件、浏览器、终端和侧边聊天可以来回切换，关闭单个标签与收起整个侧栏分开；签名包与正式安装版的实际窗口验证均通过。

## 做完了什么

顶部按 Codex 参考采用一行紧凑标签，选中项使用中性底色，关闭按钮在选中或悬停时出现，“＋”跟随最后一个标签。每个工具自己的操作仍在下方，侧边聊天不再重复显示标题和第二个关闭按钮。

工具和文件现在共用打开顺序与选中状态。重复打开定位原标签，关闭后台项不切页，关闭当前项转到右邻或左邻，最后一项关闭后收起侧栏。切换和收起保留已打开页面，关闭后释放普通页面，浏览器及终端继续遵守原有宿主生命周期。

方向键、Home／End、Delete／Backspace 和中键均可操作标签。标签过多时横向滚动，选中项自动进入可见区域，“＋”固定可用。终端切换时不会夺走标签栏的键盘焦点，减少动态效果设置仍生效。

文件预览绑定当前会话，切换会话同步清掉旧文件，过期回调不能把旧文件重新打开。文件的源码模式、筛选和滚动，以及侧聊草稿在工具切换和侧栏收起后保持。

## 验证范围与限制

已运行本机 REA 与 Craft 静态分析，并按用户截图核对顶部布局。CUA 明确拒绝操作 Codex 应用，因此没有声称已经完成 Codex 运行时的全部交互对照，也不能据此宣称所有隐藏行为达到 1:1。研究摘要记录了工具版本、证据身份及边界；产品没有复制 Codex 私有源码。

本轮只验证 macOS 的真实 Electron 窗口及隔离宿主，未调用在线模型，没有写入真实聊天数据。独立侧聊使用隔离浏览器和可控执行器验证；这不等于 Windows 实机验证。

## 证据

界面回归 699 项通过，类型检查和桌面构建通过；整仓验证 1,968 项通过、1 项跳过。首次架构检查提示清单过期，按仓库规则重新生成清单后通过。[界面日志](assets/2026-11-26-sidebar-tabs/ui-regression.log)、[构建](assets/2026-11-26-sidebar-tabs/build/verification.json)与[整仓结果](assets/2026-11-26-sidebar-tabs/repository-current/verification.json)可追溯。

侧栏窗口通过真实浏览器回环请求、PTY 输入及环境保留、标签关闭与键盘操作；18 次快速切换在下一帧完成，最长 7.1 毫秒，这只代表该隔离场景，不是所有机器的性能保证。最窄 360px 侧栏中，标签自动滚动且“＋”保持可见。[窗口结果](assets/2026-11-26-sidebar-tabs/window-panel-final/result.json)和[测量](assets/2026-11-26-sidebar-tabs/window-panel-final/right-panel-geometry.json)保留原始记录。

文件窗口覆盖 Markdown／PDF、源码、筛选、变更、无完整快照时的当前文件读取，以及会话切换清理。[文件结果](assets/2026-11-26-sidebar-tabs/window-files-fixed/result.json)与[侧聊检查](assets/2026-11-26-sidebar-tabs/side-chat-current/checks.json)证明内容和草稿的连续性。[清理复核](assets/2026-11-26-sidebar-tabs/cleanup-review.json)确认本轮调试端口、进程和临时数据已清理。

正式候选复用同工作区统一签名包 `20261126005352`。4,309 个输入在构建前后及本轮复核时完全一致，归档、原生宿主和构建身份匹配；[构建回执](assets/2026-11-26-conversation-tabs/build.json)与[复用复核](assets/2026-11-26-sidebar-tabs/shared-package-review.json)记录身份。该包的[侧栏专项](assets/2026-11-26-sidebar-tabs/packaged-panel/result.json)和[文件专项](assets/2026-11-26-sidebar-tabs/packaged-files/result.json)均通过，均为真实窗口、隔离数据，无在线模型调用。

首个候选在打包期间遇到并行任务修改三个构建输入，被指纹检查拒绝，未安装；[拒绝记录](assets/2026-11-26-sidebar-tabs/package/rejected.json)保留原因。最终采用的统一包通过完整输入一致性校验，没有跳过保护。

统一安装器已将客户端从 `20261126001339` 更新到 `20261126005352`，安装状态为 passed／verified。390 条消息、175 条分工及配置、知识和附件摘要保持一致，数据库检查正常，旧应用已保留；[安装回执](assets/2026-11-26-conversation-tabs/installation.json)记录完整过程。安装版的[侧栏窗口验收](assets/2026-11-26-sidebar-tabs/installed-panel/result.json)通过，[交付复核](assets/2026-11-26-sidebar-tabs/delivery-review.json)核对安装身份、签名、来源、证据链接和本轮隔离资源清理。

以下图片来自实际隔离窗口，顶部参考仅裁切用户截图中的标签区域，未收录聊天正文。

![Codex 顶部参考](assets/2026-11-26-sidebar-tabs/reference/codex-tabs.png)

![签名包中的侧栏标签与二级工具栏](assets/2026-11-26-sidebar-tabs/sidebar-tabs-preview.png)

![Dravion 深色侧栏](assets/2026-11-26-sidebar-tabs/side-chat-current/side-chat-dark-1440.png)

## 自己复核

打开右侧栏，依次从“＋”打开浏览器和终端，再点击一份文档。它们应保留在同一行标签中，点击各标签可切换；关闭后台标签应保持当前页，收起再展开应保留内容。

在仓库根目录、依赖已安装且客户端为本次安装版的 macOS 上运行下列命令。验收脚本会创建临时数据，并在结束后关闭自己的窗口、PTY 和调试端口。

```sh
DRAVION_SMOKE_BINARY="/Applications/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="$PWD/.build/recheck-sidebar-tabs" \
node apps/desktop-client/scripts/smoke-electron.mjs --right-panel
```

## 参考

需求见[侧栏标签](../requirements.md#sidebar-tabs-20261126)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#sidebar-tabs-20261126)，研究见 [REA／Craft 摘要](assets/2026-11-26-sidebar-tabs/reference/study.json)。

实现位于 `apps/desktop-client/renderer/right-panel-state.ts`、`right-panel-tabs.tsx`、`right-panel.tsx` 和 `preview-workspace-state.ts`；接入使用原 DravionExtension、SideChat 与 TerminalWorkspace。保留已有改动，未提交或推送。
