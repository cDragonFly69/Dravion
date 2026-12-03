# C1 原生测试超时修复报告

日期：2026-11-09。范围：原生全量回归、E 阶段单轮快照与会话恢复。

## 1. 一句话结论

调度等待超时已在本轮全量运行中消失，快照读取也不再占住主线程。C1 尚未通过整体验收：本地 HTTP 和部分系统能力测试仍失败，因此依赖 C1 的审查反馈持久化与独立后台宿主暂未实施。

## 2. 做完了什么

**快照期间仍能推进调度。** 原先宿主在 MainActor 上同步遍历文件、执行 Git 并等待子进程，其他调度事件与计时器只能等待。现在同一快照存储的副本共用串行队列，宿主异步等待捕获结果，仍按调用前快照、员工执行、调用后快照、结果回写的顺序处理。

捕获逻辑保留在 [CheckpointStore.swift](../../platforms/desktop/Sources/RelayCore/Workforce/CheckpointStore.swift)，收尾写回在 [WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)。等待快照时不持有数据库事务；调用与工作区占用在收尾之后才释放。

**停止请求不会被快照收尾覆盖。** 调用前快照完成后检查取消状态；恢复失败会话时，在调用后快照完成后重新读取当前 assignment，并检查停止请求。新增用例证明停止后既不会留下恢复队列，重新打开宿主也不会再次执行该调用。

纯文件快照测试从 MainActor 移出，断言保持原样。新增主线程响应测试与停止恢复测试分别在 [ReceiptBatchTests.swift](../../platforms/desktop/Tests/RelayCoreTests/ReceiptBatchTests.swift) 和 [SessionRecoveryTests.swift](../../platforms/desktop/Tests/RelayCoreTests/SessionRecoveryTests.swift)。

## 3. 没做完什么

**原生全量没有退出 0。** 默认入口实际执行后失败。最终在独立构建目录复核全部测试，仍有 39 条 issue，其中没有调度等待超时。两项原 HTTP 用例在创建本机监听服务时得到 `Operation not permitted`，本轮无法验证它们原先的请求超时是否已消除。

其余失败包括本机网络权限、屏幕和剪贴板、WebKit，以及 Vision OCR。独立的白色 JPEG OCR 探针同样得到 `Foundation._GenericObjCError.nilError`；这定位到了系统 OCR 调用，但未证明具体系统服务为何失败。需要可用的 macOS 图形、OCR 和回环网络环境重新运行全量；仍失败的项目须继续追因。

**C2、C3 保留明确依赖。** 本轮仅完成这两项的任务简报和现状核对，尚未实现审查标记持久化、评论投递或独立后台宿主，也没有截图、后台两次触发或重启恢复的验收证据。它们继续等待 C1 全量通过。

## 4. 证据

最终构建退出 0，用时 83.99 秒。定向测试 83 项、9 个套件全部通过，测试报告用时 7.743 秒；包含工具启动开销的测试进程用时 13.980 秒。最终全部测试进程用时 36.814 秒、退出 1。构建与测试期间核对的 690 个源码和资源文件没有变化。

原七项逐项的根因边界、完整用例名、命令与输出摘要在 [验证记录](assets/2026-11-09-native-suite-timeouts/validation.md)。本轮增量、原测试文件及测试入口的前后哈希在 [源码与执行指纹](assets/2026-11-09-native-suite-timeouts/source-hashes.json)。这些证据不依赖临时构建目录长期存在。

本轮没有删除原测试，也没有放宽原测试、HTTP 请求或 60 秒测试进程组时限。七项旧用例所在文件与测试入口均和本轮开始时逐字节一致。新增响应测试自己的等待上限为 2 秒。

仓库级验证由同轮平台修复统一执行，最终结果汇总在 [本轮交付报告](2026-11-09-six-task-continuation.md)。它不能替代原生全量或真实客户端验收。

## 6. 怎么自己复核

在可以访问本机回环网络与 macOS 图形服务的开发环境中，先运行原入口。依赖须已按桌面开发约定准备好，且不要与另一项 SwiftPM 构建共用正在写入的构建目录。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

本轮沙箱下使用仓库已有的 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 选项，以及位于可写临时目录的模块缓存。最终为避开共享构建锁，复制已有依赖缓存后指定独立 scratch 目录；完整命令和相同的 60 秒进程组限制见验证记录。没有修改宿主系统权限或生产配置。

## 7. 参考

本轮追溯到 [C1 任务简报](../tasks/2026-11-09-c1-native-suite-timeouts.md)、[原七项失败记录](assets/2026-11-09-codex-example-agents/validation.md) 和 [E 阶段完成记录](../milestones/E-digital-workforce.md#native-suite-and-platform-followup-20261109)。C2、C3 分别见 [审查反馈简报](../tasks/2026-11-09-c2-review-feedback.md) 与 [后台宿主简报](../tasks/2026-11-09-c3-background-host.md)。

改动保留在原工作区与原分支。未提交、切分支、推送或部署；已有进度节流等并行改动保留，不计作 C1 成果。
