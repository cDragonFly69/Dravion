# 豆包对话保存与资料学习报错修复

日期：2026-11-14。范围：R61、R82、R91；统一桌面客户端的豆包调用与会话浏览器。

## 1. 结论

豆包的对话绑定可以持久保存，现有实现已经这样做，重启回读也已验证。截图中的失败发生在向豆包发送消息之前：当前豆包 App 接入方式不能读取 Dravion 浏览器中的资料，旧提示却把另一轮的“员工已连接”状态当成了失败原因。

这处判断和误导提示已修复，并通过专项测试。本轮没有替换日常使用的安装包，也没有验证或改变豆包自身的账号登录状态。

## 2. 做完了什么

对话保存继续复用原有连接配置。新增回归先保存豆包对话编号和标题，再创建新的存储实例回读；资料学习被拒绝之后再次回读，绑定仍保留，豆包发送组件没有启动。没有新增凭据缓存或第二份会话记录。

浏览器能力判断统一使用既有执行器能力档案，移除了调用入口中重复维护的客户端排除列表。不支持读取资料时明确说明当前接入方式的限制，并提示选择支持页面读取的员工，避免让用户反复打开浏览器重试。

失败原因改为由本次浏览器获取过程直接返回，删除了共享的“最近不可用原因”接口。正常状态仍供界面展示；缺少会话、插件停用、连接未建立和页面不可用，都使用当前请求的实际原因。普通聊天仍可在没有浏览器工具时继续。

生产构建后的隔离启动检查也已通过。原验收脚本把公开进度当成额外回复，现按消息协议区分进度与正文，并额外检查实际保存的员工消息只有一条；流式正文与最终保存记录仍须使用同一身份，原有停止与鉴权检查继续执行。

## 3. 未完成的范围

豆包 App 目前仍不能通过这条接入方式执行 Dravion 的资料学习流程。连接桥只操作豆包界面，没有浏览器工具注入接口；保存对话绑定不会增加这种能力。此类链接需要交给已接入页面工具的员工处理，例如 Codex 或 DeepSeek Harness。

仓库全量后端测试未取得通过结果。总验证命令先完成静态检查，随后触及 60 秒上限；将 `npm test` 单独计时后仍超过 60 秒，已终止本次测试进程组。没有将超时改成成功，也没有为本次修复扩展到无关后端代码。

## 4. 证据

专项验证使用隔离数据和模拟执行器，不向真实豆包会话发送测试消息。它证明对话绑定的保存与回读、调用前拒绝和错误归属，不证明豆包账号永不过期，也不证明豆包已能理解网页或视频。

| 验证 | 结果与口径 |
| --- | --- |
| RelayCore、浏览器与媒体相关回归 | 35 项通过；其中 29 项核心测试耗时 3.034 秒，6 项原生页面测试耗时 0.918 秒 |
| 桌面宿主测试 | 89 项通过，耗时 3.274 秒；包含上一轮成功后，本轮缺少会话或页面不可用的回归 |
| 仓库前置检查 | 边界、许可证、架构清单、类型检查通过；架构审计 4 项与集成启动规则 6 项通过 |
| 全量后端测试 | 单独运行超过 60 秒，未获得最终结果 |
| 生产配置构建 | `DravionDesktopHost` 的 Release 构建通过，耗时 223.00 秒 |
| 隔离启动检查 | 通过，耗时 3.486 秒；一条用户消息、一条保存的员工回复，公开进度保留，未调用真实模型 |

旧代码先出现预期失败：对话绑定已经恢复，但报错仍要求“打开本会话浏览器并重试”。修复后同一用例通过。完整命令、结果摘要和构建信息见[验证记录](assets/2026-11-14-doubao-persistence-and-learning/validation.json)。

用户截图只保留了报错区域，去掉了聊天正文和侧栏身份信息。下图是修复前的原始现象，不是修复后的界面验收。

![原报错误用了另一轮浏览器连接状态](assets/2026-11-14-doubao-persistence-and-learning/reported-error.png)

本次准确变更保存在[源码补丁](assets/2026-11-14-doubao-persistence-and-learning/source-change.patch)，修改前后指纹见[源码核对记录](assets/2026-11-14-doubao-persistence-and-learning/source-review.json)。完整临时输出位于 `platforms/desktop/.build/doubao-*.log`，随构建目录清理；永久结论不依赖这些日志。

## 6. 自行复核

在 macOS 上使用已安装的 Xcode、Node.js 和本仓已解析依赖，按顺序运行以下命令。两个 Swift 包共用构建目录，应串行验证；脚本分别对单测进程设有 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py --locked --filter 'SourceLearningTests|BrowserTests|MediaTests|RelayCoreTests/doubao'
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node scripts/test-native-unit.mjs
node scripts/build-native.mjs
DRAVION_NATIVE_HOST='/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Release/DravionDesktopHost' node --import tsx scripts/test-native.mjs
```

重点查看 `doubaoBindingSurvivesRestartAndUnsupportedLearningDoesNotSend` 和 `learningFailureCannotReuseAnotherCallsConnectedStatus`。前者检查磁盘回读与没有误发消息，后者检查失败原因不会沿用先前的连接成功状态。

## 7. 参考

本轮沿用 R82 的豆包后台接入与 R91 的真实资料学习要求，没有导入新的第三方模块。完成记录见 [U 统一桌面客户端](../milestones/U-universal-desktop.md#doubao-persistence-learning-20261114)，能力边界见 [ADR-033、ADR-045](../decisions.md)。

实现涉及 `platforms/desktop/Sources/RelayCore/Browser/BrowserTools.swift`、`platforms/desktop/Sources/RelayCore/Providers.swift`、原生 `RelayBrowserWorkspace.swift` 和通用桌面 `DesktopBrowser.swift`。保存逻辑继续使用 `RelayStore.saveConnection` 与原有状态文件。

改动保留在原分支 `desktop/scheduler-visuals`，没有提交、推送或替换已安装应用；保留了任务开始前的工作区改动。本轮没有新建开发会话或子 Agent。
