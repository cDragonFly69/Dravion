# 摘要与右栏内容选择

日期：2026-11-26。范围：R29、R65、R82、R96。

## 结论

摘要入口、工具选择页和内容标签已经完成，并已更新到正式客户端。首次展开先选择内容，点击加号可以继续打开其他内容，原终端、浏览器和主聊天草稿保留。安装后正常启动，原有聊天数据与配置保持一致。

## 做完了什么

右上角摘要放在展开按钮左侧，菜单提供更改、来源、子智能体和查看全部。更改进入真实轮次差异，来源展示当前会话文件与图片，子智能体只显示有父分工记录的协作执行。没有记录时显示明确空态。

首次展开显示搜索栏和两列工具卡片，选中后才出现内容标签。加号回到同一选择页，Esc 可以返回原内容，重复选择复用已有标签。文件搜索使用本会话真实产物，URL 由原生浏览器打开。

侧边聊天先选择其他已有会话，主聊天和草稿保持。终端第一次打开自动启动，单个终端只保留内容区；新建、换目录和关闭操作在终端选项中，多终端仍有会话切换。浏览器和终端切换时保留实例，关闭最后终端后不会自行重建。

布局依据用户截图调整：搜索栏高 50px、卡片高 88px、两列间距 8px、右栏默认 400px。浅深色、窄窗口和减少动态效果沿用现有主题与分栏规则。

## 验证范围

目前验证为 macOS 的真实隔离 Electron 窗口，使用临时工作区、真实 PTY 和回环网页，没有在线模型调用。截图参考没有覆盖 Codex 的所有内部行为，因此不将本次实现表述为完整客户端一比一复刻。Windows 共用前端，但本轮没有 Windows 实机证据。

## 证据

聊天 UI 的 48 个文件、785 项测试通过，覆盖选择状态、标签保留、菜单、搜索、失败反馈、子智能体归属和归档会话过滤。[测试结果](assets/2026-11-26-summary-panel-launcher/chat-tests.json)与[输出](assets/2026-11-26-summary-panel-launcher/chat-tests.txt)可核对。桌面[类型检查](assets/2026-11-26-summary-panel-launcher/typecheck.txt)及[生产构建](assets/2026-11-26-summary-panel-launcher/build-ui.txt)通过。

整仓验证在 36.484 秒通过：149 个测试文件通过、3 个跳过，1,997 项通过、10 项跳过，见[回执](assets/2026-11-26-summary-panel-launcher/verify.json)和[输出](assets/2026-11-26-summary-panel-launcher/verify.txt)。首次被新增源码导致的架构清单过期拦截，已用现有脚本更新；原失败[回执](assets/2026-11-26-summary-panel-launcher/initial-verify.json)保留。

签名包 `20261126102433` 已安装，构建耗时 168.021 秒，4,341 个源码输入前后一致，严格签名通过。[摘要与选择页](assets/2026-11-26-summary-panel-launcher/packaged-launcher/result.json)、[文件工作区](assets/2026-11-26-summary-panel-launcher/packaged-content-workspace/result.json)和[完整右栏](assets/2026-11-26-summary-panel-launcher/packaged-right-panel/result.json)三组包内验证通过；[构建回执](assets/2026-11-26-summary-panel-launcher/package/build.json)记录实际版本、哈希和构建命令。

保护安装器已从 `20261126094201` 更新，主进程与原生宿主正常运行。392 条消息、176 条分工、配置、知识与附件摘要均一致，旧应用保存在废纸篓可恢复，多余候选副本已清理，见[安装回执](assets/2026-11-26-summary-panel-launcher/installation.json)。之前启用的严格代理及出口配置继续保留。

正式安装包的[最终专项复测](assets/2026-11-26-summary-panel-launcher/installed/result.json)通过。[最终核对](assets/2026-11-26-summary-panel-launcher/final-review.json)记录包与源码一致性、报告链接、严格代理保留和所有隔离资源的清理结果。

实际窗口通过[选择页专项](assets/2026-11-26-summary-panel-launcher/window-launcher-final/result.json)、[文件工作区](assets/2026-11-26-summary-panel-launcher/window-files/result.json)和[完整右栏回归](assets/2026-11-26-summary-panel-launcher/window-panel-r3/result.json)。首次选择页测量发生在展开动画中，后续等待布局完成；旧回归的翻译和网络标题定位已更新，失败诊断保留在同目录的早期轮次中。

下面是实际隔离窗口截图，文件与会话均为测试数据。

![摘要菜单](assets/2026-11-26-summary-panel-launcher/window-launcher-final/summary-menu-light.png)

![首次展开的工具选择页](assets/2026-11-26-summary-panel-launcher/window-launcher-final/launcher-light.png)

![选中终端后的内容标签](assets/2026-11-26-summary-panel-launcher/window-launcher-final/terminal-light.png)

![深色窄窗口](assets/2026-11-26-summary-panel-launcher/window-launcher-final/launcher-narrow-dark.png)

## 自己复核

在 macOS 仓库根目录、依赖和原生宿主已经准备好的环境中执行以下命令。窗口脚本使用临时 fixture，并在结束后清理本次测试进程、终端和数据；不操作正式聊天数据。

```sh
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-panel-launcher-review node apps/desktop-client/scripts/smoke-electron.mjs --panel-launcher
```

在客户端点击摘要，选择任一内容；再点击右栏加号，选择其他工具，最后点击旧标签确认内容仍在。终端选项支持键盘聚焦和菜单关闭。

## 参考

实现位于 `apps/desktop-client/renderer/right-panel-state.ts`、`right-panel.tsx`、`panel-launcher.tsx` 和 `conversation-summary.tsx`，底层浏览器、终端、文件与侧聊仍使用既有组件。需求与来源见[需求说明](../requirements.md#20-2026-11-26-摘要与右栏内容选择)、[来源登记](../source-provenance.md)，完整记录见[桌面里程碑](../milestones/U-universal-desktop.md#summary-panel-launcher-20261126)。

本轮未提交或推送，保留 `desktop/scheduler-visuals` 上已有并行改动。
