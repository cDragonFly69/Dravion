# OpenManus 续验与文件锁修复

日期：2026-11-10。范围：R23／R29，以及 R68／R78／R80 实施后的验证遗留项。

## 1. 一句话结论

来源检查阻断已解除，重复关闭文件描述符的缺陷已修复，原先崩溃的并发组合现在通过。全量原生测试仍有其他失败，修复尚未打包安装；日常应用继续使用上一轮已经安装的版本。

## 2. 做完了什么

**研究仓库恢复独立存放。** 经用户允许，关闭迁移前的开发预览，将 OpenMausBot 原样移到 /Users/dragonfly/codeproject/OpenMausBot。90,456 个目录项的元数据摘要、仓库提交和四份许可文件摘要在迁移前后相同。没有删除依赖、改写许可或放宽来源检查；完整仓库验证已经通过。

**锁失败不再误关其他资源。** 协作数据库原先在抢锁失败时关闭描述符，失败初始化随后触发析构，再关闭一次。另一线程可能在这两次关闭之间取得相同的描述符编号，导致快照管道受到影响。媒体缓存存在同类路径；知识库的分散清理也一并收为单一所有权。

现在由 RelayFileLock 在成功抢锁后才持有描述符，失败只清理局部资源，成功对象只释放一次。三个调用方继续保留单写者报错和权限边界，媒体锁仍拒绝符号链接；锁使用 O_CLOEXEC，子程序执行新映像时不会继续持有它。

**原组合完成续验。** 51 项文件锁及存储相关测试、201 项原并发组合测试均通过。后者与上轮崩溃时使用相同命令和过滤条件，没有拆组。完整仓库验证通过边界、来源、类型检查和 248 项测试。

## 3. 没做完什么

全量原生验证仍未通过：849 项测试中有 5 项失败，产生 6 条失败断言。4 项属于同工作区正在开发的能力评测与派单功能；另 1 项步骤恢复用例在全量运行中超过自身 5 秒等待窗口，随后独立复验在 3.104 秒通过。这次复验不替代全量通过，也没有修改超时或删除用例。

本轮没有生成或安装新的发行包。正式应用仍为 1.1.0／20261110162856，包含上一轮三项 OpenManus 机制，不包含这次文件锁修复。共享工作区的能力评测代码仍在变化，待相关失败修复并完成发行验收后才能将其作为新版交付；本轮不需要用户再做授权。

原来的 12 个预览进程已经退出。迁移后的 17:24，另一个 Codex 进程在新目录重新启动了预览；它们不属于本轮启动或迁移前关闭的进程，本轮保留这组后续工作。具体进程范围见清理记录。

## 4. 证据

### 自动验证

以下均来自本轮实际执行。每个测试进程组有 60 秒硬上限，没有触发超时终止；原生构建单独计时。

| 检查 | 结果 | 进程耗时 |
| --- | --- | --- |
| [原生构建](assets/2026-11-10-openmanus-verification-followup/native-build-verified.log) | 通过 | 4.062 秒 |
| [文件锁与存储回归](assets/2026-11-10-openmanus-verification-followup/native-lock-regression.log) | 51 项／7 组通过 | 7.749 秒 |
| [原并发组合](assets/2026-11-10-openmanus-verification-followup/native-original-combination.log) | 201 项／16 组通过 | 13.946 秒 |
| [完整仓库验证](assets/2026-11-10-openmanus-verification-followup/repository-verify.log) | 29 文件／248 项通过 | 24.399 秒 |
| [全量原生](assets/2026-11-10-openmanus-verification-followup/native-full-suite.log) | 849 项中 5 项失败 | 36.089 秒 |
| [失败用例复验](assets/2026-11-10-openmanus-verification-followup/native-full-failures-recheck.log) | 步骤用例通过，另 4 项仍失败 | 10.118 秒 |

构建前后登记的 713 个 Swift／清单输入相同。本轮五份文件锁源码及测试在归档时仍与构建输入相同；其他会话后续修改的文件单列在 [源码核对](assets/2026-11-10-openmanus-verification-followup/validation-source-check.json)，不能把本次快照的结果推广为后续工作区全部通过。

### 根因与迁移

旧版真实断点显示，抢锁失败后的析构入口持有的描述符 7 已无效，F_GETFD 返回 -1。修复后的断点在锁正常析构时读到有效描述符 3，F_GETFD 返回 1。两次调试都在断点后主动结束，属于生命周期观测，不计作单元测试通过。

最初的压力用例在旧实现上也通过，因此不能声称它稳定复现了崩溃。旧实现的重复关闭由源码和失败初始化断点共同确认；当前通过的原并发组合为修复后的回归证据。旧调试日志显示的源码行来自修改后的文件，须结合日志中的旧字段名 lock 和 [修复差异](assets/2026-11-10-openmanus-verification-followup/implementation.diff) 阅读。

完整资料包括 [旧版断点](assets/2026-11-10-openmanus-verification-followup/workforce-failed-init-trace.log)、[修复后断点](assets/2026-11-10-openmanus-verification-followup/filelock-release-trace.log)、[目录迁移](assets/2026-11-10-openmanus-verification-followup/research-relocation.json)、[原预览退出](assets/2026-11-10-openmanus-verification-followup/preview-shutdown.json) 和 [清理记录](assets/2026-11-10-openmanus-verification-followup/cleanup-check.json)。测试使用隔离临时数据，没有将正式数据库、聊天或记忆内容纳入证据。

## 6. 怎么自己复核

在 Apple Silicon macOS 上，需要完整 Xcode、Node 22 以上和本仓库现有依赖。下列脚本先构建，再运行两组定向测试、全量原生测试及仓库验证；任何一项失败最终都返回非零，新日志写入独立临时目录。它不会安装应用、移动仓库或调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-openmanus-verification-followup/recheck.py
```

全量失败的精确用例名、构建期间的编译阻断、旧版压力测试口径和哈希在 [验证记录](assets/2026-11-10-openmanus-verification-followup/validation.md)。当前日常应用版本可查 [安装版本快照](assets/2026-11-10-openmanus-verification-followup/installed-version.json)。

## 7. 参考

本次只处理前一份报告留下的来源阻断和文件描述符问题；原报告与历史证据保留。

- [上一轮实施报告](2026-11-10-openmanus-step-guidance.md)、[D 完成记录](../milestones/D-desktop-client.md)、[E 完成记录](../milestones/E-digital-workforce.md)、[实施计划](../implementation-plan.md)、[来源记录](../source-provenance.md)。
- [公共文件锁](../../platforms/desktop/Sources/RelayCore/FileLock.swift)、[生命周期测试](../../platforms/desktop/Tests/RelayCoreTests/FileLockLifetimeTests.swift)、[本轮修复差异](assets/2026-11-10-openmanus-verification-followup/implementation.diff)。
- [两处编译修正](assets/2026-11-10-openmanus-verification-followup/compilation-fixes.diff)、[源码摘要](assets/2026-11-10-openmanus-verification-followup/source-sha256.json)、[证据校验表](assets/2026-11-10-openmanus-verification-followup/evidence-sha256.json)。

代码保留在 desktop/scheduler-visuals 分支，已有改动继续保留。本轮没有创建分支、工作树、提交或推送。
