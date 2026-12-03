# 输入区、会话停止与桌面工具续修

## 一句话结论

新版已安装并正常重开。输入框周围的黑框已消除，浅色和深色模式下都与聊天区同色。停止当前一轮后，队列会继续处理下一条消息。

## 做完了什么

这次续修按原会话里提出的六项需求逐一核对。

1. 输入框外侧与聊天背景共用颜色。会话自定义颜色显示为标题右侧的 8 px 圆点，默认颜色没有圆点，选择后刷新仍保留。
2. 14:24 那次请求记录的模型是 `gpt-6-astra`，`gpt-5.6-luna` 来自 Codex 的模型元数据警告。该轮后来取消，服务端没有返回实际模型。现在实时消息和恢复的历史消息都会用当轮模型识别这类无关警告，真正的失败和当前模型的诊断仍然可见。
3. 停止按钮从宿主取回当前执行标识。窗口重载、事件流重连或从侧边聊天操作时，停止请求都指向当时的会话和执行。队列中下一条消息可正常开始。
4. 豆包已绑定的文字会话可承担项目只读调研。宿主在派工及开工时都核验能力，豆包桥只接收会话标识和文字。要求逐项限制工具的分工仍由支持相应权限的执行器承担。
5. 设置中的“网络”直接显示代理规则。右栏的实时 Token 继续可用。“客户端更新”读取 Claude、ChatGPT、Codex、WorkBuddy 桌面应用及 Claude Code、Codex CLI 的本机版本。桌面版按钮打开对应应用，可从其菜单检查更新。支持自动升级的 CLI 会在确认后调用原安装渠道。
6. 首次点击右上角侧栏按钮会打开紧凑的单列菜单，输入可筛选工具、查找本会话文件或打开网址。选择工具后再展开侧栏。已经打开侧栏时，加号菜单保留当前页，Escape 返回触发按钮。

## 验证范围

本报告的截图取自签名候选包的隔离工作区。安装版复测得到相同的输入区像素值和工具菜单尺寸。豆包验收使用测试执行器回执跑完本机协作流程，未调用真实模型。客户端更新验收读取了本机安装版本，使用测试清单核对发布状态，未升级第三方应用。

## 证据

仓库完整验证用时 33.68 秒，2,104 项通过、10 项按原配置跳过。聊天界面回归 853 项通过，设置回归 196 项通过，更新服务 11 项通过。测试组之间有交叉，分别列出。[仓库验证](assets/2026-11-26-desktop-followup/repository.json) · [聊天](assets/2026-11-26-desktop-followup/chat.json) · [设置](assets/2026-11-26-desktop-followup/settings.json) · [更新服务](assets/2026-11-26-desktop-followup/updater.json)

**背景与色点。** 签名包在 1,280 和 900 px 两种宽度下，输入框背板和聊天区实测同色，深色为 RGB(24,24,24)，浅色为 RGB(255,255,255)。标签在 1,280 和 760 px 下通过浅深色核对，自定义色点为 8 × 8 px。[输入区实测](assets/2026-11-26-desktop-followup/background-metrics.json) · [色点实测](assets/2026-11-26-desktop-followup/tab-actions-geometry.json) · [深色窄窗截图](assets/2026-11-26-desktop-followup/tab-color-dot-深色-760.png)

![深色输入框与聊天背景](assets/2026-11-26-desktop-followup/background-dark-1280-detail.png)

**停止与调研。** 实际点击重载后的“停止本轮”，中断请求携带原尝试的标识，返回 HTTP 200。第一条进入 cancelled，队列下一条进入 ended。另一项隔离验收从聊天发起豆包协作，完成派工、成员回复和负责人汇总，全程未写入项目文件。[停止回执](assets/2026-11-26-desktop-followup/queue-stop.json) · [重载后停止按钮](assets/2026-11-26-desktop-followup/queue-stop-after-reload.png) · [豆包分工](assets/2026-11-26-desktop-followup/doubao-team.json) · [原生能力核对](assets/2026-11-26-desktop-followup/system-capabilities.json)

Swift 的 24 项针对性测试覆盖文本桥的启动目录和参数、会话绑定、取消与未确认状态，以及可执行能力清单。[Swift 回归记录](assets/2026-11-26-desktop-followup/swift-tests.json)

**设置与工具菜单。** 在签名窗口里实际保存、重载并恢复了临时代理规则。客户端页读取到本机五个已安装客户端，单独的 Codex 桌面应用显示未安装。首次打开工具菜单前后聊天区实测均为 1,440 px，菜单宽 272 px，每行高 32 px。加号和 Escape 操作后，原终端的 PID 及浏览器标签均保留。[代理设置截图](assets/2026-11-26-desktop-followup/network-settings-proxy.png) · [版本读取](assets/2026-11-26-desktop-followup/client-updates.json) · [菜单尺寸](assets/2026-11-26-desktop-followup/panel-launcher-geometry.json)

![右上角工具菜单](assets/2026-11-26-desktop-followup/launcher-light.png)

深色、760 px 窄窗口下，菜单仍锚定在加号旁，选项可以用键盘选择。[深色窄窗截图](assets/2026-11-26-desktop-followup/launcher-narrow-dark.png)

![设置中的客户端更新](assets/2026-11-26-desktop-followup/settings-client-updates.png)

**安装。** 已安装 Dravion 0.1.0，构建号为 `20261126190624`。打包前后 4,405 个输入的指纹一致，严格签名通过。安装版与通过验收的候选包具有相同的应用与原生宿主摘要。[构建记录](assets/2026-11-26-desktop-followup/package/build.json) · [候选包六组窗口](assets/2026-11-26-desktop-followup/candidate-windows.json) · [安装回执](assets/2026-11-26-desktop-followup/installation.json)

随后从已安装的应用逐组打开隔离窗口，复测输入区背景、会话标签、停止与队列、网络和更新设置、工具菜单及右侧栏。六组均通过。每组窗口均正常退出，临时工作区和其中的测试数据均已清理。[安装版六组窗口实测](assets/2026-11-26-desktop-followup/installed-windows.json)

安装器在替换前确认活动或未确认工作为零。重开后，402 条消息、181 项分工及配置、知识和附件摘要均与安装前一致。旧版保留在废纸篓的专用目录。打包后仅校正了三个外部验收脚本的断言，涉及历史数据的时间范围、已确定的控件布局及终端命令回显。[验收脚本变更清单](assets/2026-11-26-desktop-followup/package/acceptance-script-changes.json)

## 自己复核

打开 Dravion，给一个会话标签选择颜色，再切换浅色和深色。输入框四周应与聊天区同色。关闭右栏后首次打开工具，观察聊天区宽度。选中终端，点击加号，再按 Escape，原终端应仍然可用。

在设置的“网络”里修改代理规则，可直接保存。在“客户端更新”里点击“检查版本”会重新读取版本。真实 CLI 升级需要另行点击并确认。

在已安装依赖的 macOS 仓库根目录可以重跑完整仓库检查。窗口验收脚本使用单独的临时目录，逐个打开并关闭测试窗口。

```sh
npm run verify
npm run test:notices -w @dravion/desktop-client
python3 docs/reports/assets/2026-11-26-desktop-followup/verify-windows.py \
  --app /Applications/Dravion.app \
  --expected docs/reports/assets/2026-11-26-desktop-followup/package/build.json \
  --output "$(mktemp -d)" background conversation-tab-actions queue-stop request-usage panel-launcher right-panel
```

## 参考

需求与阶段记录保存了这次修订的范围，旧版背景报告保留了原始色差的像素证据。[需求](../requirements.md#desktop-followup-20261126) · [D 阶段记录](../milestones/D-desktop-client.md#desktop-followup-20261126) · [黑框原始复现](2026-11-25-composer-background.md) · [源码复用记录](../source-provenance.md)
