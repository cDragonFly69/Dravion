# 任务一直排队的修复报告

日期：2026-11-04（Asia/Shanghai）。范围：桌面端 D1，关联 R18、R29、R37、R43。

## 1. 一句话结论

界面长期显示“排队中／等待恢复”的问题已修复。排队会显示阻塞任务和处理入口，原来的项目占用已经解除；真实 Codex 任务已恢复，并持续返回读取源码和处理任务的进展。

## 2. 做完了什么

排队卡片现在写明哪项任务占用项目、该任务的状态及暂停原因，并提供“查看占用任务”。点击后直接进入旧任务，可以处理原因或停止它；后续任务会在项目释放后继续。等待并发名额时也会说明原因。

调度准入与界面解释共用 `RelayScheduler.blockingRun` 和 `queueWaitReason`。等待原因变化时写入执行记录，相同原因不逐秒重复。项目等待不再误用会话等待字段，未开始的任务不计运行时间。

认证失败现在直接暂停并保留原始原因。明确的 401／403 不再因为错误正文包含 `upstream` 或 `stream disconnected`，被会话恢复或临时错误逻辑反复重试。

真实任务已通过应用内的正常操作恢复。旧任务于 16:06 停止，记录和文件保留；续做任务切换到已安装的 Codex 官方命令行后，曾遇到服务端 429／503，17:19 再次点击“继续”，17:19:58 开始返回真实进展，17:22:57 仍在正常汇报源码检查结果。

同一项目串行、暂停任务持锁、调用退出前不释放，以及外部调用未确认时不得停止的规则继续生效。所有真实任务变更均走应用命令，未直接修改用户状态文件。

## 3. 没做完什么

原业务任务的“进行中移交、定时移交”功能仍由恢复后的任务继续开发；本轮只负责排队故障和恢复，不能把恢复运行写成业务交付。恢复验收时它仍在规划和读取源码，无需你额外操作，后续进展在应用内查看。

## 4. 证据

测试、签名、图片校验和及真实恢复观察记在 [验证摘要](assets/2026-11-04-queue-blocker/verification.txt)。原生测试覆盖认证拒绝不误重试、认证暂停阻塞、停止后恢复、等待日志去重、并发名额等待、未确认共享调用和进程退出前持锁。

最终源码对应的全量结果为：RelayCore 316 项通过，26.279 秒；RelaySession 12 项通过。根目录验证包含边界、许可、类型检查和 231 项测试，全部通过，43.11 秒。续接时核对了原始日志、源码修改时间与最终包，本轮没有重复执行已通过的完整测试。

签名包位于 `platforms/desktop/release/Dravion.app`，版本 1.1.0，构建号 `20261104162111`。续接时重新运行严格签名校验并通过；主程序 SHA-256 为 `184448a6ae1a3bd9c325d10c83f92f915c0c1cd7151e314fdaaf8e5a65c939fa`。

完整构建与测试日志位于 `platforms/desktop/.build/` 下的 `native-tests.log`、`queue-fix-verify.log` 和 `queue-fix-bundle.log`，随构建目录清理；关键结论已保存进仓库证据。构建和原生测试通过不代表云端模型永远可用。

下面的浅深色图使用隔离夹具和实际 SwiftUI 组件生成，已逐张核对文字、按钮和布局。真实窗口也核对了阻塞原因和处理入口；本轮另实际点击“继续”，观察到同一任务恢复和连续进展。截图本身只证明布局，真实恢复以观察记录为证。

![浅色排队原因与入口](assets/2026-11-04-queue-blocker/light-queue.png)

![深色排队原因与入口](assets/2026-11-04-queue-blocker/dark-queue.png)

## 6. 怎么自己复核

在本机已配置 Xcode 和项目依赖的前提下，运行以下命令。原生脚本先构建，再对完整测试进程组施加 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
codesign --verify --deep --strict release/Dravion.app
```

如需手动验证，使用单独的测试项目和已配置可用的连接建立两项同项目任务。第一项暂停后查看第二项，排队卡片应指出第一项，点击“查看占用任务”应进入它。停止第一项后，第二项应自动开始；第一项的执行记录继续保留。

## 7. 参考

本次复用仓库内已有的调度、项目锁、停止命令、测试夹具与渲染器，没有导入第三方代码。相关实现与完成记录如下。

- [D 桌面端完成记录](../milestones/D-desktop-client.md)
- [调度器](../../platforms/desktop/Sources/RelayCore/Scheduler.swift)
- [排队卡片](../../platforms/desktop/Sources/Relay/RelayRunBoard.swift)
- [排队回归测试](../../platforms/desktop/Tests/RelayCoreTests/QueueTests.swift)
- [调度不变量](../../platforms/desktop/IMPLEMENTATION.md)

改动保留在原分支 `desktop/scheduler-visuals`，未提交、未推送。本次续接没有新建聊天或子 agent。
