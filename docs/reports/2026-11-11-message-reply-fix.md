# Dravion 消息发送与回复修复

用户反馈“发送消息不回复”。实际调用已经发出并结束，但失败回执被界面过滤；失败后的重试按钮也没有对应到原生重试命令。两处已经修复，安装版也通过真实消息收到了正文回复。

## 根因

原生宿主在调用失败后会写入一条系统消息，内容以“这次调用失败：”开头，并带 `usage.status=failed`。Dravion 投影把所有系统消息都标成普通“宿主通知”，界面在未开启工具过程时又隐藏普通活动，所以用户只看到自己的消息，看不到失败原因。

重试入口由原 OpenMausBot 的失败卡片触发 `/edit` 请求，但 Dravion 宿主没有实现这个端点。即使失败行可见，按钮也会请求不存在的接口。

本次还确认了外部连接状态：Bot 原先的回答员工 Codex 使用失效令牌，返回 `401 Unauthorized`；切换到 `claude-opus-5-5` 后又遇到 Anthropic 账户验证和外部 `429`。这些不是 Dravion 的收件或消息写入缺失。

## 实现

原生失败消息现在通过共享的失败卡片协议投影为 `error: <原因>`，保留 `terminal` 和非成功终态。ChatView 会显示红色错误卡片、完整详情和“重试”，不再依赖 `showToolCalls`。

Bot 的 `/api/bots/assistant/messages/:id/edit` 现在只支持“原消息不变”的失败重试，并调用原生 `assistant.retry`。它不会复制用户消息，也不会把改写历史正文伪装成成功；改写内容会明确提示直接发送新消息。

实现位于 [projection.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/projection.ts:254)和 [server.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/server.ts:246)，回归测试位于 [projection.test.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/test/projection.test.ts:306)与 [server.test.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/test/server.test.ts:186)。

## 验证

安装后，之前隐藏在数据库里的两条 `401` 和新产生的 `429` 都直接显示成失败卡片。点击“重试”后，界面进入新的执行版本并显示工作中；用户消息没有被重复插入。

随后将 Bot 回答员工切换到“Claude · 复审”的客户端默认模型，发送“请只回复：消息回复已修复”。原生消息序号 `40` 为用户消息，序号 `41` 为员工正文“消息回复已修复”，assignment 为 `completed / ended`。这证明发送、收件、调用、回写和界面刷新链路均可工作。

仓库总验证为 44 个文件、538 项测试全部通过；桌面工作区 15 个文件、290 项测试通过；包内基础 smoke 10 项、旧缺陷回归 7 项通过。

## 安装与边界

最新安装版为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111185524`，签名通过。`app.asar` SHA-256 为 `b6c549f5c25c6031ea11305cc32cb45182ae205ea3b08ff386e746cf5d3ea2c1`，原生宿主为 `e67655bec8ad41f7e8868e18be759591e270f7a068cc5c5c0e9da7c3e8ec7590`。

旧包和本轮构建目录已分别移入 `/Users/dragonfly/.Trash/Dravion-message-reply-install-20261111-185647` 与 `/Users/dragonfly/.Trash/Dravion-message-reply-build-artifacts-20261111-1903`，均可恢复。仓库内不再保留 `release`、`dist`、`resources` 或 SwiftPM `.build`。

Codex 自定义 CLI 令牌仍需单独更新；`claude-opus-5-5` 的账户验证和外部 `429` 也可能继续出现。现在遇到这些情况会明确显示并提供重试，不会静默消失。Windows 实机和公证不在本轮范围内。

完整证据见[验证记录](assets/2026-11-11-message-reply/validation.md)、[失败与重试截图](assets/2026-11-11-message-reply/retry-visible.png)与[真实回复截图](assets/2026-11-11-message-reply/reply-success.png)。
