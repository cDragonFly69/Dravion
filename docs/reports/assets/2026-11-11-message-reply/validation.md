# 消息发送与回复验证记录

本轮修复了 Bot 消息实际失败但界面静默、以及失败后“重试”请求没有落到原生命令的问题。安装版已收到真实模型回复“消息回复已修复”。

## 自动验证

- 仓库总验证：44 个测试文件、538 项测试通过。
- 桌面工作区：15 个测试文件、290 项测试通过。
- 包内基础 smoke：10 项检查通过。
- 包内旧缺陷回归：7 项检查通过。
- 新增投影测试确认 `usage.status=failed` 的原生系统消息会变成可见失败卡片，而不是被普通工具活动过滤。
- 新增 HTTP 测试确认 Bot 失败回复的重试只调用一次原生 `assistant.retry`，不会重复插入用户消息；改写历史正文仍明确返回不支持。

## 实机验证

升级前，数据库里已经有 `这次调用失败：401 Unauthorized`，但界面没有显示。新包安装后，两条旧 `401` 和后续 `429` 都直接显示为红色失败卡片，最新一条带“重试”按钮。

点击“重试”后，界面生成了新的执行版本并进入“工作中”，没有复制用户消息。`claude-opus-5-5` 路径连续返回外部 `429 Service Unavailable`；切换到 Claude Code 客户端默认模型后，真实请求在消息序号 `40` 发出，序号 `41` 收到正文“消息回复已修复”，对应 assignment 终态为 `completed / ended`。

界面证据：[失败与重试](retry-visible.png)和[真实回复](reply-success.png)。

## 安装状态

`/Applications/Dravion.app` 为版本 `0.1.0`、构建号 `20261111185524`，签名检查通过。`app.asar` SHA-256 为 `b6c549f5c25c6031ea11305cc32cb45182ae205ea3b08ff386e746cf5d3ea2c1`，原生宿主为 `e67655bec8ad41f7e8868e18be759591e270f7a068cc5c5c0e9da7c3e8ec7590`。

旧应用位于 `/Users/dragonfly/.Trash/Dravion-message-reply-install-20261111-185647/Dravion-before-message-reply-fix.app`，本轮构建目录位于 `/Users/dragonfly/.Trash/Dravion-message-reply-build-artifacts-20261111-1903`，两者均可恢复。当前 Bot 的回答员工是“Claude · 复审”，使用 Claude Code 客户端默认模型；用户仍可在 Dravion 功能中切换。

## 外部边界

Codex 的当前自定义 CLI 令牌仍返回 `401 Unauthorized`，这需要更新对应账号或令牌；`claude-opus-5-5` 路径还返回过 Anthropic 账户验证与 `429`，属于外部账号或服务状态。界面现在会如实显示这些错误并允许重试，不再把失败伪装成“没有回复”。
