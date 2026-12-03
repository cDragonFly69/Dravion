# OpenManus 步骤提示与纠偏实施报告

日期：2026-11-10。范围：R68／R78／R80，D、E、FE 阶段，ADR-060。

## 1. 一句话结论

步骤摘要、一次性纠偏和工具失败分类已实现，桌面新版已安装并可使用。暂停恢复保留原请求，纠偏只附在已有的下一次调用。完整仓库验证仍有来源登记阻断，原生并发组合也有一次未解决的崩溃，不能宣称所有验证通过。

## 2. 做完了什么

**每次调用知道当前步骤。** 宿主从真实任务、会话和协作回执生成目标、已验证、未完成、本步、验收五项提醒，最多 500 估算 tokens。稳定背景继续去重，合批时引用整批原文，避免重复强调前几条消息。实现集中在 RelayStepBrief、SessionPool 和两条既有调度入口。

**重复时只纠偏一次。** 同一步骤连续三次完整结果重复，且没有不同的结果、新计划或实际文件变化时，过程区说明原因。下一次原有调用才附纠偏，同一原请求最多一次；暂停、恢复、重启和协作分支保留消费记录。流式片段、轮询和同一原生事件重放不计数，权限、预算和未知调用保护继续有效。

**失败结果保留依据。** 工具网关区分参数错误、执行失败、权限拒绝、待用户处理和结果未知，全部禁止自动重试。完整输出先判错再截断，混合结果保留每项证据；回读已保存的长结果保持原来的截断说明。会话 route 同样明确参数、权限与未知结果。网关代码已在仓库通过验证，本轮没有部署服务端。

以上复用 Dravion 现有代码，没有导入 OpenManus 的 Python 运行时或 PlanningFlow，也没有接管 Codex／Claude 内部的工具循环。

## 3. 没做完什么

完整仓库验证没有通过。已有的 OpenMausBot 研究目录未登记来源，且含企业许可文件，不能用本次 OpenManus 的 MIT 来源记录代替。目录和检查规则均保留；消除该阻断需要另行核对它的来源、版本及许可，确定正式登记或研究目录的位置。

原生全部测试没有重跑。较大的相关测试并发组合曾在既有快照读取管道处出现 NSFileHandleOperationException，原因文本为 Bad file descriptor。分为相关功能组后全部通过，但这不证明并发崩溃已修复；后续定位需要检查该管道的文件描述符生命周期。本次没有删测试或放宽超时。

真实模型对照只覆盖两条合成文件问答，不能证明长任务质量、内部循环改善或总体成本下降。当前本机功能无需额外配置即可使用；本轮不要求用户作新的产品决定。

## 4. 证据

### 自动验证

最终原生分组 218 项通过，覆盖步骤摘要、重复检测、消费持久化、原生消息解析、授权 route、暂停恢复、合批与未知执行。网关 27 项属于仓库 248 项之内，不重复计数。

| 检查 | 结果 | 进程耗时 |
| --- | --- | --- |
| [原生定向](assets/2026-11-10-openmanus-step-guidance/native-targeted.log) | 47 项／8 组通过 | 11.674 秒 |
| [原生回归](assets/2026-11-10-openmanus-step-guidance/native-regression.log) | 171 项／11 组通过 | 13.837 秒 |
| [工具网关](assets/2026-11-10-openmanus-step-guidance/gateway-tests.log) | 27 项／2 文件通过 | 1.847 秒 |
| [仓库单测](assets/2026-11-10-openmanus-step-guidance/repository-tests.log) | 248 项／29 文件通过 | 15.305 秒 |
| [类型检查](assets/2026-11-10-openmanus-step-guidance/typecheck.json) | 通过 | 0.552 秒 |
| [完整 verify](assets/2026-11-10-openmanus-step-guidance/repository-verify.log) | 边界通过，来源登记失败 | 1.562 秒 |

每个测试进程组均设置 60 秒硬上限。完整命令、失败尝试和证据口径见 [验证记录](assets/2026-11-10-openmanus-step-guidance/validation.md)。

### 真实模型对照

Codex CLI 使用 gpt-6-astra／max，两组各两次调用，均通过 paid 总额 65、pending IDs 为 B 的文件问答验收，四次都有真实用量和原生接收回执。下表是整组总量；发送提示估算不包含客户端自己的其他上下文。

| 口径 | 无步骤摘要 | 有步骤摘要 |
| --- | --- | --- |
| 发送提示估算 | 1,840 tokens | 2,306 tokens |
| 上报非缓存输入 | 34,267 tokens | 34,316 tokens |
| 上报缓存读取 | 45,248 tokens | 61,783 tokens |
| 上报输出 | 1,639 tokens | 1,215 tokens |
| 实际调用数 | 2 次 | 2 次 |

新增提示估算为 466 tokens。实验顺序固定，缓存条件不同，不据此计算节省比例。原始结果见 [benchmark.json](assets/2026-11-10-openmanus-step-guidance/benchmark.json)。

### 发行与数据

Release 1.1.0／20261110162856 已安装到 /Applications/Dravion.app，严格深度验签通过。打包耗时 212.618 秒，1,038 个登记构建输入在安装前保持不变；发行与安装主程序 SHA-256 均为 75448fe0c5335163c75fe02924264b32560fff856f25dc9902a1b8419f20e459。

旧版正常退出并保留回退包。替换前后 164 条消息、47 项委派、29 项任务和 23 份输入历史内容摘要一致；状态配置摘要一致，七位员工档案仅 memoryImport 字段摘要变化。没有把正式聊天、数据库或记忆正文放进证据目录，详见 [安装记录](assets/2026-11-10-openmanus-step-guidance/installation.json) 和 [数据比较](assets/2026-11-10-openmanus-step-guidance/data-comparison.json)。

### 原生窗口

以下是实际发行包派生的隔离应用，浅色 1240×820、深色 1020×700，使用合成消息与可控执行器。九项界面检查通过；它们证明真实界面与宿主调度行为，不代表真实模型执行了协作任务。

![浅色窗口：暂停后恢复，过程区显示一次纠偏及接收状态边界](assets/2026-11-10-openmanus-step-guidance/light-correction.jpg)

![深色小窗口：完整显示纠偏原因，保留后续消息队列](assets/2026-11-10-openmanus-step-guidance/dark-correction.jpg)

浅色同一请求恢复两次，三次调用的纠偏标记为 false、true、false；两种外观最终均只有一个协作者、一个原线程汇总，后续消息顺序完成。见 [界面检查](assets/2026-11-10-openmanus-step-guidance/ui-checks.json)、[浅色执行](assets/2026-11-10-openmanus-step-guidance/light-execution-checks.json) 和 [深色执行](assets/2026-11-10-openmanus-step-guidance/dark-execution-checks.json)。QA 已全部退出。

## 6. 怎么自己复核

在 Apple Silicon macOS 上，需已安装 Xcode、Node 22 以上及本仓库原有依赖；本次环境为 macOS 27.2、Xcode 27.2、Node 26.12.1。脚本仅执行隔离测试，不安装应用或调用真实模型，新结果写入新的临时目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-openmanus-step-guidance/recheck.py
```

现有来源问题仍在时，脚本会保留完整 verify 的失败，同时执行独立类型检查和单测，最后返回非零。真实模型对照需主动运行下列命令，会产生四次模型调用；目录必须是从未使用过的新路径。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
.build/out/Products/Debug/RelaySmoke step-guidance-benchmark \
  /tmp/dravion-step-benchmark-new .sidecars codex-cli gpt-6-astra max cli
```

## 7. 参考

需求与实现可从以下入口追溯；完整用例名和验证限制在验证记录中展开。

- [需求](../requirements.md)、[ADR-060](../decisions.md)、[来源登记](../source-provenance.md)、[更新后的调研](../research/openmanus-2026-11-10.md)。
- [D 完成记录](../milestones/D-desktop-client.md)、[E 完成记录](../milestones/E-digital-workforce.md)、[FE 完成记录](../milestones/E-frontend-integration.md)、[H5 原草案替代说明](../milestones/H-autonomous-employees.md)。
- [步骤摘要源码](../../platforms/desktop/Sources/RelayCore/Executor/RelayStepBrief.swift)、[重复观察源码](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceActivity.swift)、[工具失败分类](../../apps/tool-gateway/src/tool-outcome.ts)。
- [源码摘要](assets/2026-11-10-openmanus-step-guidance/source-sha256.json)、[实现差异](assets/2026-11-10-openmanus-step-guidance/implementation.diff)、[交付检查](assets/2026-11-10-openmanus-step-guidance/delivery-check.json)、[证据校验表](assets/2026-11-10-openmanus-step-guidance/evidence-sha256.json)。

本轮留在 desktop/scheduler-visuals 分支，保留已有工作，没有创建分支、工作树、提交或推送。
