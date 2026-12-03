# 输入框窗口内布局修复

日期：2026-11-19。范围：R82、R18，桌面客户端 D 阶段。

## 结论

已安装并启动新版。输入区参与窗口内部的高度分配，聊天历史独立滚动，展开终端后仍保留输入框和发送按钮。员工默认继续使用对应厂商的官方图标，聊天记录和配置保持一致。

## 做完了什么

私人 Bot、员工私聊和群聊共用相同的布局规则。输入区从绝对定位改为正常的纵向布局；历史区域可收缩并独立滚动，不再用整块输入框高度作为末尾空白。会话列表展开、长错误详情与多行草稿不会改变底部布局边界。

终端按聊天容器扣除标题栏和输入区后的剩余高度调整上限。输入区增长、窗口缩小或界面放大时，终端自动让出空间；拖动和键盘调整使用同一个有效高度。既有终端进程、标签和草稿保存方式保留。

前一轮已恢复的 Claude Code、OpenAI、DeepSeek、WorkBuddy 官方默认头像在本次正式包再次通过验收。私人助手球球、上传图片和显式自选头像继续保留。

## 验证范围与限制

用户澄清的是应用窗口内部的输入框越界，本轮单独验证内部布局。旧签名版在 1000×640 的真实窗口、150% 缩放、终端拉高及多行草稿时，输入区顶部为 −19.33 CSS 像素，发生可重复裁切；新版相同私人 Bot 场景为 98.67 CSS 像素，输入区完整位于标题和终端之间。

这次复现的是内部布局越界，但没有还原原截图当时的完整窗口与缩放状态，因此不将上述顶部裁切冒充原截图的底部现象。修复后对输入区上下边界、底部操作与终端边界均做了检查。系统锁屏阻止了当前日常窗口的 CUA 检查；正式包验收使用隔离 Electron 实例、真实窗口调整和原生截图。

所有界面验证使用临时数据和合成执行器。没有向真实模型发送测试消息，也未修改截图中的服务端 403 策略。

## 证据

正式包完成 24 组几何检查，涵盖浅深色的三个窗口尺寸，以及私人 Bot、员工会话列表、群聊在终端收起／展开和 100%、125%、150% 缩放下的布局。另检查长草稿、最后一条展开错误及发送按钮可点击性。截图来自 Electron 原生 capturePage，避免缩放时浏览器截图裁剪造成误判。

- [正式包布局结果](assets/2026-11-19-chat-composer-viewport/packaged-layout/result.json)与[逐项几何数据](assets/2026-11-19-chat-composer-viewport/packaged-layout/chat-bottom-geometry.json)。
- [旧版失败与清理记录](assets/2026-11-19-chat-composer-viewport/before-native/result.json)及[失败几何](assets/2026-11-19-chat-composer-viewport/before-native/layout-failures.json)。
- [完整验证摘要](assets/2026-11-19-chat-composer-viewport/validation.json)：定向 144 项通过；类型检查、构建通过；全仓验证 1152 项通过、6 项既有跳过。
- [输入控件](assets/2026-11-19-chat-composer-viewport/packaged-controls/result.json)、[官方头像](assets/2026-11-19-chat-composer-viewport/packaged-avatars/result.json)、[会话切换与草稿](assets/2026-11-19-chat-composer-viewport/packaged-conversations/result.json)、[真实终端回归](assets/2026-11-19-chat-composer-viewport/terminal-development/result.json)均通过，无渲染异常。真实终端回归使用开发构建，其余为正式签名包。

长错误展开后，输入框和底部按钮完整显示。

![长错误详情与完整输入框](assets/2026-11-19-chat-composer-viewport/packaged-layout/chat-bottom-dark-1000x640.png)

员工会话列表展开、150% 缩放和多行草稿同时存在时，终端按剩余空间缩小。

![员工会话、长草稿与终端](assets/2026-11-19-chat-composer-viewport/packaged-layout/layout-engineer-true-1.5.png)

版本 0.1.0／20261119234315 已替换本机应用。构建前后 21,168 个输入摘要一致，严格深度签名检查通过。安装前后 312 条消息摘要、135 项委派数量及配置摘要一致，数据库检查为 ok；原版保存在废纸篓，测试候选副本已清理。

[构建记录](assets/2026-11-19-chat-composer-viewport/build/build.json)和[安装记录](assets/2026-11-19-chat-composer-viewport/installation.json)保存包指纹及数据核对结果。失败和成功的隔离实例均正常退出，无遗留调试进程。探索性截图和长日志保留在构建目录，随构建清理，不作为交付证据。

## 自己复核

在本机已安装新版、仓库依赖齐全的情况下，可以运行以下命令。它只启动隔离实例，不更改日常聊天，也不调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-chat-composer-check \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --chat-layout
```

也可在聊天窗口中展开长错误详情、输入多行草稿，再展开终端并缩小窗口；输入区应留在终端上方，发送按钮可见。无需实际发送草稿。

## 参考

本次修改沿用已有 OpenMausBot 组件、输入高度测量和终端挂点，没有引入新的会话或发送实现。

- [R82 需求](../requirements.md)与[D 阶段完成记录](../milestones/D-desktop-client.md)。
- [私人聊天布局](../../third_party/openmausbot-ui/src/components/ChatView.tsx)、[群聊布局](../../third_party/openmausbot-ui/src/components/GroupView.tsx)、[终端高度约束](../../apps/desktop-client/renderer/terminal.tsx)。
- [来源补丁记录](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)与[前一轮屏幕边界及官方头像报告](2026-11-19-chat-bottom-official-avatars.md)。
