# OpenManus 验证遗留完成报告

日期：2026-11-10。范围：R23／R29、R68／R78／R80，以及同工作区 R81 改动的集成回归。

## 1. 一句话结论

本次继续任务已完成，原先失败的验证现已通过。步骤摘要、一次性纠偏和工具失败分类维持已交付行为；全量原生与完整仓库检查均通过，当前安装包也包含公共文件锁实现。

## 2. 做完了什么

**恢复与协作按实际阶段验证。** 原步骤测试把三次调用和两段真实退避压在同一个等待窗口里，协作与会话恢复也有类似问题。测试现在分别等待调用开始和最终回写，仍检查顺序、调用次数、原会话及只纠偏一次；生产重试策略没有改动。

**交互与失败清理有确定的观察条件。** 悬停测试复用已有的状态等待，不再把睡眠结束视为界面已展开。员工技能测试在重启抛错后允许清理空宿主，原始异常继续向测试框架抛出，不再被清理时的强制解包崩溃覆盖。本轮只修改五个测试文件。

**原来的五项失败均完成复验。** 档位日期精度、无效 effort 夹具、沙箱进程信息读取和评测目录规范化四项已由并行的 R81 工作修正，本轮核对实现并纳入全量回归，不将这些生产修复重复计作本轮编写。旧失败日志和本轮全部失败尝试都保留。

## 3. 验证范围

本次继续任务没有遗留的测试失败。原生结果对应登记的源码快照，不能代替 R81 自己的真实模型快测或标准测。原 OpenManus 小样本实验的效果范围保持原结论，本轮未追加真实模型调用或服务端部署。

本轮没有修改应用界面或生产代码，因此没有重复安装。当前安装包由并行 R81 工作更新；这里只读核对版本、主程序摘要、签名及公共文件锁符号，不把该安装操作记为本轮执行。

## 4. 证据

### 自动验证

最终全量原生包含 RelayCore 742 项、RelaySession 108 项、WorkBuddyBridge 22 项及 RelayBrowser 6 项，共 878 项。定向测试属于这批全量中的子集，不重复计入总数。

| 检查 | 结果 | 进程耗时 |
| --- | --- | --- |
| [原生构建](assets/2026-11-10-openmanus-regression-completion/native-build.log) | 通过 | 3.703 秒 |
| [最终定向](assets/2026-11-10-openmanus-regression-completion/native-targeted.log) | 61 项／7 组通过 | 10.231 秒 |
| [完整原生](assets/2026-11-10-openmanus-regression-completion/native-full.log) | 878 项／102 组通过 | 38.697 秒 |
| [完整仓库验证](assets/2026-11-10-openmanus-regression-completion/repository-verify.log) | 边界、来源、类型及 29 文件／248 项通过 | 17.010 秒 |

每个测试进程组都有 60 秒硬上限，本次未触发终止。完整原生使用未经筛选的 swift test --skip-build，没有拆组、删测试或全局串行。718 个登记的 Swift／清单输入在最终构建及验证期间保持一致，见 [源码核对](assets/2026-11-10-openmanus-regression-completion/validation-source-check.json)。

归档时并行 R81 已继续修改部分生产源码并新增文件，这些后续变化不在上述通过结果内。本轮五个测试修正仍与验证版本一致；后续变更的名称及摘要单列在 [归档源码核对](assets/2026-11-10-openmanus-regression-completion/delivery-source-check.json)。

### 当前安装包

本机为 1.1.0／20261110180240，严格深度验签退出 0。主程序 SHA-256 为 05270854a9edf2e54e762be64dd05221301804d8f0129d816734af88b9cc4298，与 R81 安装记录一致；符号检查确认包含 RelayFileLock 初始化与析构实现。见 [本轮只读快照](assets/2026-11-10-openmanus-regression-completion/installed-version.json)。

上轮报告中的“锁修复尚未安装”是当时状态，现由以上快照更新。旧报告及其证据没有改写；测试日志使用隔离夹具，没有将正式聊天、数据库或记忆正文复制到证据目录。

## 6. 怎么自己复核

需要 Apple Silicon macOS、完整 Xcode、Node 22 以上及仓库原有依赖。下列脚本先构建，再运行定向、全量原生和完整仓库检查；任一失败或构建输入在运行中变化都会返回非零，新日志写入独立临时目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-openmanus-regression-completion/recheck.py
```

脚本不安装应用，也不调用真实模型。精确用例、失败原因、完整命令和每次尝试的结果见 [验证记录](assets/2026-11-10-openmanus-regression-completion/validation.md)。

## 7. 参考

本报告更新前两轮的验证状态，原实现、迁移与文件锁修复的证据继续在原报告中保留。

- [最初实施报告](2026-11-10-openmanus-step-guidance.md)、[文件锁续验报告](2026-11-10-openmanus-verification-followup.md)、[R81 独立交付报告](2026-11-10-client-employee-routing.md)。
- [D 完成记录](../milestones/D-desktop-client.md)、[E 完成记录](../milestones/E-digital-workforce.md)、[实施计划](../implementation-plan.md)、[来源登记](../source-provenance.md)。
- [本轮代码差异](assets/2026-11-10-openmanus-regression-completion/implementation.diff)、[文档差异](assets/2026-11-10-openmanus-regression-completion/documentation.diff)、[修改文件摘要](assets/2026-11-10-openmanus-regression-completion/source-sha256.json)、[证据校验表](assets/2026-11-10-openmanus-regression-completion/evidence-sha256.json)、[交付检查](assets/2026-11-10-openmanus-regression-completion/delivery-check.json)。

代码留在 desktop/scheduler-visuals 分支，保留已有工作，未创建分支、工作树、提交或推送。没有中断其他会话的正式应用、模型测试或 OpenMausBot 新预览。
