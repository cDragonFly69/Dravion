# Codex 旧会话加密校验失败修复报告

日期：2026-11-09

范围：E1／E2 会话恢复，追溯 R19、R20、R29、R61。

## 1. 一句话结论

截图中的旧会话校验失败已补上安全恢复，新版已安装，可以在原聊天继续发送。确认本轮尚无回答或工具活动时，应用会换新会话重试一次，原聊天记录保留。

## 2. 做完了什么

**不再反复续接已失效的会话。** 原来只识别简短的错误措辞，遗漏了截图中的长句以及错误码的常见文本形式；私聊失败后还会保存并复用原会话。现在统一识别并清除失效的执行会话，下次请求不会再沿用它。

**恢复时避免重复执行。** 自动重试必须有原生协议的明确失败回执，且没有回答、推理或工具活动。启动警告不算工具活动；实际活动、未知协议活动和未确认结束的外部调用都不能授权自动重放。登录、权限和模型配置拒绝继续按原规则处理。

**在原聊天继续。** 安全重试复用原用户消息和委派记录，通过原队列重新检查员工启用、模型时段、连接名额及项目占用。重试次数持久保存，重启不会重新获得次数；关闭换新设置时不自动重试，新会话仍失败时停止。

**保留必要背景和失败证据。** 换新时复用已有的历史裁剪功能，带入同一聊天最多约 1,000 tokens 的近期背景，排除未来排队消息和系统错误。原始请求单独保留，失败与成功各有调用记录、过程和用量；原生加密历史及凭据没有被改写。

## 3. 没做完什么

原生全量测试尚未全部通过。最终运行有 9 项等待／本地 HTTP 超时和 1 项工作树状态断言失败；两轮全量中失败过的 14 项独立串行复核全部通过，但这不能替代全量通过。全量运行中的问题仍需单独定位，本次不扩大修复范围，无需你补充配置。

本次使用隔离客户端复现同一错误，没有向真实模型发送业务请求，也没有重放截图中的开发任务。因此，这份验证证明的是应用如何处理失效会话，不能据此判断上游为何无法解密，或保证服务商一定接受新会话。

## 4. 证据

### 回归与仓库检查

修复前，新增回归中的 6 项失败，复现了错误未被识别、失效会话未清除和缺少恢复行为。以下为最终验证；数量按测试声明计，参数化场景不重复计数，测试进程组硬超时均为 60 秒。

| 检查范围 | 结果 | 命令总耗时 |
| --- | --- | --- |
| 会话恢复及相关原生模块 | 128 项登记，127 通过、1 项按原条件跳过 | 27.669 秒 |
| 最终原生全量 | 747 项登记，733 通过、10 失败、4 项按原条件跳过 | 56.049 秒 |
| 两轮失败项独立串行复核 | 14 项通过 | 13.693 秒 |
| 仓库检查 | 231 项通过，边界、许可、类型检查通过 | 16.970 秒 |

回归覆盖私聊、群聊、任务调度、一次换新、关闭恢复、已有活动、未确认调用、重启、上下文长度和排队消息隔离。Codex CLI 与 App Server 使用本地进程和真实协议管道，验证启动警告、工具、正文、推理、未知活动以及缺少结束回执时的处理。

逐项失败名称与统计在 [测试摘要](assets/2026-11-09-codex-encrypted-recovery/test-summary.json)，命令、退出码及中间失败在 [检查记录](assets/2026-11-09-codex-encrypted-recovery/checks.json)。最终全量中的原生界面目标 98 项通过，包含此前的流式滚动回归。

### 签名构建与安装

Release 签名构建用时 222.077 秒。版本 1.1.0、构建号 `20261109212752` 已安装到 `/Applications/Dravion.app`，安装前后严格深度验签通过，安装的主程序与候选包一致。主程序 SHA-256 为：

```text
876f41d346b6c9a3cbf4f8bb0056e3cbc0a74f431f774d0f749a831b455c7005
```

安装前后均为 152 条消息、42 条委派、29 项任务、7 位员工和 6 个连接。关键设置与 Bot 设置摘要相同；工作日集合仅规范排序，其余数组保留顺序。安装器只替换应用包，旧包保存在临时备份中。

新版主窗口已实际打开，显示 0 执行、0 排队。此项只证明安装和启动，不代替真实模型验证；没有把用户界面内容或数据库复制进证据。字段范围、签名与原生观察结果见 [安装记录](assets/2026-11-09-codex-encrypted-recovery/installation.json)。

### 代码可追溯性

本轮差异独立于工作区已有改动保存。11 个代码及测试文件的补丁已在任务基线副本上实际应用，结果与最终源码指纹逐一一致。

证据为 [独立补丁](assets/2026-11-09-codex-encrypted-recovery/source-changes.patch)、[源码指纹](assets/2026-11-09-codex-encrypted-recovery/source-sha256.json)和[检查结论](assets/2026-11-09-codex-encrypted-recovery/review.json)。完整命令输出位于 `/tmp/dravion-codex-encrypted-recovery-20261109/`，随临时目录清理；关键证据已保存在报告目录。

## 6. 怎么自己复核

需要 macOS、完整 Xcode 位于 `/Applications/Xcode.app`、Python 3、Node／npm，以及仓库已有依赖。以下脚本先构建，再运行隔离恢复测试和仓库检查，不调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-09-codex-encrypted-recovery/reproduce.py
```

加上 `--full` 可重跑原生全量。失败或达到 60 秒上限时会明确退出，输出文件保存在脚本打印的临时目录。

在日常应用的原聊天继续发送即可使用新的恢复流程。旧消息和旧错误仍可查看；如果本轮已产生实际活动，应用保留失败并等待新消息，不自动重复执行。

## 7. 参考

完整完成记录写在 [E 会话恢复记录](../milestones/E-digital-workforce.md#codex-encrypted-recovery-20261109)和 [FE 安装验证记录](../milestones/E-frontend-integration.md#codex-encrypted-recovery-20261109)。

- 核心入口：[WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)、[Scheduler.swift](../../platforms/desktop/Sources/RelayCore/Scheduler.swift)。
- 协议证据：[Providers.swift](../../platforms/desktop/Sources/RelayCore/Providers.swift)、[CodexConnector.swift](../../platforms/desktop/Sources/RelayCore/CodexConnector.swift)。
- 回归入口：[SessionRecoveryTests.swift](../../platforms/desktop/Tests/RelayCoreTests/SessionRecoveryTests.swift)。
- 官方协议说明：[Codex App Server](https://developers.openai.com/codex/app-server)、[Reasoning models](https://developers.openai.com/api/docs/guides/reasoning)。

本轮复用项目已有的队列、会话重建、历史裁剪和失败记录，没有导入第三方源码。未提交、未推送，保留 `desktop/scheduler-visuals` 分支已有改动。
