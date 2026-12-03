# DSH 接入与业务权威现状复核

日期：2026-11-15。范围：R96／ADR-070 的当前实现、日常连接与阶段状态纠偏。

## 1. 一句话结论

当前产品仍由 Swift 业务内核管理任务、调度和存储，完整的 DSH 工作区迁移没有完成。新版已经包含 DSH 执行与官方插件机制，但日常私人 Bot 仍使用原外部 CLI 连接。此前“本地补齐完成”的表述只覆盖执行和兼容子项，未交代清楚这项核心缺口。

## 2. 核对并修正了什么

**本地核心是源码。** 当前工作区的 RelayCore 有 126 个 Swift 文件，Relay 有 506 个；构建清单声明普通源码 target，本地不存在被引用的 RelayCore.xcframework。工作区有未提交改动，本次结论不代表远端、开源版或其他 worktree。

**新版确实已运行。** 当前进程来自构建号 20261115154834 的发布包，原安装目录中的版本为 20261114181013。新包仍启动 Swift 宿主，同时带有 DSH 的 Node、执行桥和固定上游来源清单。

**方案和报告已纠偏。** 整合方案原第 3 节停留在首批独立入口状态，现已补上桌面、安装包和插件接入事实。最新阶段表明确列出业务内核、存储和写入权迁移的缺口；旧测试与构建记录按原有证明范围保留。

## 3. 尚未完成的核心工作

**业务权威仍在原宿主。** Mac 主入口创建 NativeRuntime，经 JSONL 调用 DesktopAuthority；它直接创建 RelayStore、RelayScheduler 和 RelayWorkforceHost。DSH 接收的是已由原业务层派发的一次执行，尚无替代原业务权威的新工作区内核。

**数据恢复尚不等于权威迁移。** 已有工具能在原格式和原目录下备份、恢复，并阻止并发写入；尚未实现旧业务数据导入新内核、版本切换、旧写入者退出及失败回滚的完整链路。这是现有实现缺项，R96／ADR-070 已有授权，不需要重新确认总体方案。

**日常连接没有自动转换。** 只读核对发现私人 Bot 的 DSH transport 未设置，源码将它解析为 cli；本机没有配置 dshLocal 连接。包内执行器的隔离验收不能代表日常 Bot 已切换，切换连接本身也不会迁移任务和调度权威。本次保持原配置不变。

## 4. 证据

本次执行的是源码与运行状态检查，没有重跑模型、测试或构建。七个源码文件的行号及 SHA-256、发布包元数据、运行进程和脱敏连接摘要保存在[只读证据](assets/2026-11-15-dsh-authority-status/inspection.json)；文档检查保存在[核对结果](assets/2026-11-15-dsh-authority-status/validation.json)。

| 检查对象 | 直接依据 |
| --- | --- |
| Mac 主入口 | [electron/main.ts](../../apps/desktop-client/electron/main.ts) 第 119–124 行创建 NativeRuntime |
| 宿主源码依赖 | [native/Package.swift](../../apps/desktop-client/native/Package.swift) 第 8–11 行依赖本地 RelayCore／RelayDesktop |
| 任务与调度权威 | [DesktopAuthority.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift) 第 44–55 行创建原数据库、Store、Scheduler 与 Workforce |
| DSH 所处位置 | [LocalDSH.swift](../../platforms/desktop/Sources/RelayCore/LocalDSH.swift) 第 8 行声明适配原业务权威；[Providers.swift](../../platforms/desktop/Sources/RelayCore/Providers.swift) 第 676–677 行按 dshLocal 分派执行 |
| 旧连接行为 | [Connectors.swift](../../platforms/desktop/Sources/RelayCore/Connectors.swift) 第 27–28 行定义缺省 transport；深度核对未保存任何密钥或聊天内容 |

已完成的真实 DeepSeek、插件、生产包和同目录恢复验收仍见[原交付报告](2026-11-15-dsh-plugins-and-compatibility.md)。那些证据不证明新业务内核已经接管工作区。

## 6. 怎么自己复核

在仓库根目录执行以下只读命令即可看到当前业务权威，无需重建已经清理的缓存。

```sh
git branch --show-current
git rev-parse --short=8 HEAD
rg -n 'new NativeRuntime|runtime = native' apps/desktop-client/electron/main.ts
rg -n 'RelayStore|RelayScheduler|RelayWorkforceHost' apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift
rg -n 'No task state|bridge/desktop-bridge' platforms/desktop/Sources/RelayCore/LocalDSH.swift
rg -n 'request.connection.connectorTransport == .dshLocal|return try await localDSH.execute' platforms/desktop/Sources/RelayCore/Providers.swift
```

## 7. 参考

完整目标仍以 [R96](../requirements.md)、[ADR-070](../decisions.md)及[整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)为准。本次状态修正记录在 [DSH 阶段完成记录](../milestones/DSH-local-first.md)。

本次仅新增复核证据和修正文档，留在原分支；未修改产品代码、用户数据或模型配置，未提交、推送或部署。
