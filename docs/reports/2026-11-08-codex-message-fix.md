# Codex 员工消息发送修复

日期：2026-11-08（北京时间）

范围：R18、R19、R20、R61；本机 Codex 工程师连接配置与实际私聊验证。

## 1. 一句话结论

Codex 工程师已经恢复回复，实际发送和同一会话续聊均成功。当前使用已有的“Codex 官方命令行”连接和 `gpt-6-astra`，配置已在日常应用生效，无需重新打包。

## 2. 做完了什么

这次有两层配置问题。原员工使用 `gpt-5.6`，上游在 15:00、15:11、15:13 明确返回该模型不属于当前分组。改为本机 Codex 当前使用的 `gpt-6-astra` 后，正式应用的 App Server 调用仍在 15:31 返回 `403 Forbidden: This account only allows Codex official clients`。

通过员工设置把工程师切到已经存在的“Codex 官方命令行”连接。应用调用已安装的官方 Codex CLI，实际会话来源为 `exec`；没有伪装 App Server 客户端身份，也没有新增重试或自动换模型逻辑。

只改变工程师的模型和连接两个字段，思考等级仍为 `max`，原职责、启用状态和权限逐字段核对一致。设置由正在运行的应用保存，未直接写运行中的配置或数据库。代码沿用现有 `RelayRoleEditor`、`RelayProviders` 和 `RelayWorkforceHost`，本轮没有业务源码修改。

![已保存的 Codex 工程师配置](assets/2026-11-08-codex-message-fix/cli-settings.png)

## 4. 证据

最终验收来自正式安装的 Dravion 1.1.0／`20261108151739`，通过员工私聊输入框发送，随后只读核对数据库与本轮客户端记录。两次请求都明确要求只回复验证标记，不调用工具、不改文件、不记录记忆。

| 验证 | 北京时间 | 实际结果 |
| --- | --- | --- |
| 首次发送 | 15:34:56 至 15:35:22 | 返回 `CODEX_MESSAGE_OK`，26 秒 |
| 同一会话续聊 | 15:36:24 至 15:36:46 | 返回 `CODEX_RESUME_OK`，22 秒 |

两条调用均为 `completed`、`callState = idle`，各执行一次。客户端会话 ID 相同，成功轮数从 1 增至 2；两轮均使用 `gpt-6-astra`／`max`，工具调用数为 0。完整回执截图在重新打开该私聊后采集，只裁掉无关历史和其他聊天；本轮不将聊天列表自动刷新时序计为验收结论。

![实际私聊发送与续聊回执](assets/2026-11-08-codex-message-fix/cli-live-chat.png)

配置和回执的永久证据如下。JSON 只保存白名单字段，未复制凭据、服务商地址、数据库或用户历史正文。

- [原模型拒绝记录](assets/2026-11-08-codex-message-fix/diagnosis.json)与[正式 App Server 拒绝记录](assets/2026-11-08-codex-message-fix/app-server-live-failure.json)。
- [最终配置差异](assets/2026-11-08-codex-message-fix/configuration-change.json)。
- [首次私聊结果](assets/2026-11-08-codex-message-fix/cli-live-first-turn.json)、[续聊结果](assets/2026-11-08-codex-message-fix/cli-live-resume.json)和[客户端会话核对](assets/2026-11-08-codex-message-fix/cli-session-verification.json)。

早期隔离 App Server 往返曾成功，用时 44.446 秒，但不能证明正式应用可用；正式复测的 403 已如实保留，最终通过依据是上述官方 CLI 私聊结果。隔离夹具首次因未注册 `native-reader` 报 `EMPLOYEE_DISABLED`，在隔离数据中注册员工和连接后才完成模型调用，见[隔离验证记录](assets/2026-11-08-codex-message-fix/provider-round-trip.json)。

本轮修复本机配置，没有重建应用或重跑全量源码测试。未重发此前的业务请求，也未验证任务执行、群聊、Bot 或多人移交；这些不计入本次通过范围。原始临时数据位于本轮系统临时目录，会随临时目录清理；必要证据已保存到报告同名 assets 目录。

## 6. 怎么自己复核

在当前 Dravion 中打开“员工”，选择“Codex · 工程师”的“设置”，应看到连接为“Codex 官方命令行”、模型为 `gpt-6-astra`。点“私聊”可直接看到两条验证回复。

如果需要再次发起最小验证，在私聊输入“只回复 OK，不调用工具、不修改文件、不记录记忆。”即可。已有配置即时生效，旧失败消息保留为历史记录。

## 7. 参考

阶段记录见 [D 桌面客户端完成记录](../milestones/D-desktop-client.md)与 [E 数字员工完成记录](../milestones/E-digital-workforce.md)的“Codex 员工消息发送配置修复”条目。需求对应 [R18、R19、R20、R61](../requirements.md)，配置错误处理沿用 [ADR-046](../decisions.md)。

保存入口是 [RelayForms.swift](../../platforms/desktop/Sources/Relay/RelayForms.swift)，调用入口是 [Providers.swift](../../platforms/desktop/Sources/RelayCore/Providers.swift)，会话续接使用 [WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)。

本轮保留 `desktop/scheduler-visuals` 分支及共享工作区已有改动，没有提交、推送或创建工作树。
