# WorkBuddy 思考等级与消息重试修复

日期：2026-11-11
范围：WorkBuddy 员工私聊、思考等级兼容、失败重试和长提示词粘贴
结论：旧 `high` 已显式改为“客户端默认”，员工私聊的“重试”已能复用原消息创建新 attempt，最终安装版收到了 WorkBuddy 正文回复。

## 1. 一句话结论

截图里的问题不是一个错误，而是三层连续失败：WorkBuddy 员工仍保存旧思考等级 `high`，实际客户端不支持可验证的等级参数；修正等级后，“重试”按钮又没有接入员工私聊；继续修复后，WorkBuddy 5.9.3 对约 2,570 字的系统提示词无法稳定确认粘贴。三处都已处理，最终消息在 20:26:46 收到真实正文，原用户消息没有被重复插入。

## 2. 做完了什么

**WorkBuddy 员工已恢复为客户端默认。** 旧值没有被静默折算成其他等级，而是通过员工设置显式改为“沿用客户端默认”。因此 WorkBuddy 仍使用它在应用中选择的模型，Dravion 不再发送一个无法验证的 `high` 参数。配置结果已持久化，见 [installed-app.json](assets/2026-11-11-workbuddy-effort-retry/installed-app.json)。

**员工私聊的“重试”已经接入原生命令。** 之前只有 Bot 的 `/assistant` 路径支持重试，WorkBuddy 等员工私聊点击后会落到“该原版入口尚未接入”。现在 `chat.retry` 会验证失败消息、员工、频道和原用户消息，复用冻结的项目上下文创建新 assignment，不复制用户消息，也不重新改派。实现位于 [WorkforceHost.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift:591)、[Commands.swift](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift:25)和 [server.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/server.ts:243)。

**长提示词改走文件交接。** 约 2,570 字的系统提示词虽然能被 WorkBuddy 显示，但 Electron 的输入框回读无法稳定确认完整内容。阈值现在从 6,000 收紧到 1,500 字：完整提示词写入任务文件，WorkBuddy 输入框只接收文件路径和末尾 1,000 字要点。实际内容没有删减，只改变了交接方式，见 [WorkBuddyApp.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift:245)。

**WorkBuddy 输入前先建立真实键盘焦点。** 文本区被辅助功能标记为聚焦，并不等于 Electron 网页控件拥有键盘焦点。桥接层现在会先点击输入框中心，再执行 Cmd+V；长文本的回读窗口也随长度增加并保持硬上限，见 [main.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Helpers/WorkBuddyBridge/main.swift:445)。

## 3. 没做完什么

本轮没有修改 WorkBuddy 应用自身，也没有绕过登录、权限或风控。若 WorkBuddy 窗口被用户关闭、开着系统弹窗或切换到不同项目，桥接仍会拒绝在错误窗口发送，并保留明确失败原因。

Windows 实机、Mac 公证和其他客户端的账号状态不在本轮范围内。Codex 自定义令牌 `401`、Claude 账户验证和外部 `429` 仍按上一轮的外部条件处理。

## 4. 证据

### 测试

仓库验证为 44 个测试文件、539 项通过，耗时 14.47 秒。原生全量包括 WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 761 项和浏览器 6 项，全部通过。最终包基础 smoke 10 项、旧缺陷与连接页回归 8 项通过。

```sh
npm run verify
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

完整证据见[验证记录](assets/2026-11-11-workbuddy-effort-retry/validation.md)。

### 最终真实回复

最终安装版复用了用户消息序号 `11`（`msg-2e258ddc-eaf`），新的 attempt 为 `asg-ded624da-94f.o1.a1`。调用状态为 `succeeded`，assignment 为 `completed / idle / ended`，WorkBuddy 报告模型 `DeepSeek-V4.1-Flash`。

数据库 `quick_check` 为 `ok`，运行中的 assignment 和未确认调用均为 0。原始消息与各 attempt 的关系见 [message-flow.txt](assets/2026-11-11-workbuddy-effort-retry/message-flow.txt)。

### 构建

安装版为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111202439`。`app.asar` SHA-256 为 `33b6472dc6a6dceba9bfa8c4afcbc9dee6121c0756dc675e34021923c77b589a`，原生宿主为 `36ac612e3c632489568be228894ac1ff2b5cdd4fb9a9048db78157c68c2cd21d`，WorkBuddy 侧车为 `9fa6fc69cf190f7e0803b3dfcf401bcf66f5808af0e6ec37753f9f3b101eb9f7`。严格签名校验通过。

### 截图

截图来自最终安装版的 WorkBuddy 私聊。历史失败卡片保留，底部是最终真实回复：

![WorkBuddy 最终回复](assets/2026-11-11-workbuddy-effort-retry/workbuddy-success.png)

## 5. 怎么自己复核

应用当前保持打开在 WorkBuddy 私聊。可以看到用户消息只有一条“你好”，右侧版本切换保留旧失败版本，当前版本是 WorkBuddy 的完整正文回复。再次点击失败版本的“重试”会复用原用户消息创建新的 attempt。

```sh
plutil -p /Applications/Dravion.app/Contents/Info.plist |
  rg 'CFBundleIdentifier|CFBundleShortVersionString|CFBundleVersion'
codesign --verify --deep --strict --verbose=2 /Applications/Dravion.app
```

## 6. 参考

- 阶段文档：[U 统一桌面客户端](milestones/U-universal-desktop.md)
- 验证记录：[validation.md](assets/2026-11-11-workbuddy-effort-retry/validation.md)
- 需求追踪：[requirements.md](requirements.md)

没有提交、切分支、推送或部署。旧应用和约 3.5 GB 本轮构建目录均已移入废纸篓，来源路径写在验证记录中，可恢复。
