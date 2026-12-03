# DSH 本地运行底座：首批交付

日期：2026-11-14。范围：R96／ADR-070、DSH0 首批源码与运行控制适配。状态：首批定向验收通过，DSH0 整体验收及 DSH1–DSH5 继续实施。

## 1. 一句话结论

首批本地运行底座已能从固定源码构建、启动，创建和恢复会话、执行文件工具并可靠停止；已用真实运行时与本地合成模型验证。日常桌面应用尚未迁入，完整本地产品、长期员工协作和个人服务器仍未交付。

## 2. 做完了什么

本次已按用户确认的本地首版、可选个人服务器范围开始实施，保留现有前端，团队共享与托管 SaaS 后置。R96／ADR-070 已写入需求、架构和 DSH0–DSH5 计划，既有权限、用量、恢复及三种完成策略继续有效。

**可以构建和启动自己的 DSH。** 固定源码、许可和逐文件指纹已入仓，构建程序生成 Node 宿主库、所需模块入口和 CLI，并实际启动 Dravion 私有 profile。入口见[本地运行说明](../../apps/runtime-host/dsh/README.md)；本轮未构建或替换日常 App。

**会话和执行身份可以持续追踪。** 独立控制入口支持两轮会话、流式输出、模型配置持久化、同一请求去重和精准停止。旧 run 的取消不会影响新 run；进程被强制终止后能恢复原身份，未知执行继续保留保护，不自动重放。

**工具失败和权限拒绝有真实记录。** 已验证工作区内写文件、越界拒绝，以及没有审批桥时明确拒绝提权并保留审批审计。AUTH 错误保持失败，用户显式发起新 run 后可恢复；普通回合结束不会改写先前错误或冒充产品任务验收通过。

**关闭不再额外等待输入流。** 自有 stdio 插件停止、持久化后关闭其拥有的 stdin，修复宿主已回应停止却继续存活的问题。同一条件下，修复后从 shutdown 回执到 PID 退出为 24 毫秒；没有修改 SDK 或缩短超时，这不代表模型推理提速。

## 3. 没做完什么

DSH0 仍缺旧数据迁移、旧写入者隔离样例和完整 MCP 兼容。当前通过的是两个新 DSH 宿主的互斥，尚未验证旧 RelayCore／Portable 与新底座的迁移切换；接下来需补这些实现和隔离样例，无需再次批准已确认范围。

DSH1 的桌面迁移未做。当前是独立运行控制入口，Swift 工具租约桥、交互审批、外部 Bot 和原产品任务仍未接入；DSH2–DSH5 的完整功能迁移、长期协作、个人服务器、跨平台与发布验收也未完成。

全仓验证未取得通过：前置检查和类型检查完成后，包含 Temporal worker 的全量 Vitest 在总进程组 60 秒上限被终止。记录未报告功能断言失败，不能据此写成通过；后续仍需在既定硬时限内完成可复现的全仓验证。

本轮验证使用隔离数据和官方 localhost 合成模型，没有读取用户凭据或旧数据、调用付费模型、提交／推送、安装 App 或部署服务器。实际测试环境只有 Mac arm64，不能推及 Windows、Linux 或真实模型质量。

## 4. 证据

定向验证为 41／41 项 Node 测试和 4／4 项 Python 导入器测试通过，其中 8 项使用真实 DSH 与官方本地合成模型。各进程组硬限 60 秒，验证步骤合计 11.708 秒，包含源码校验；逐文件结果及代码指纹均已永久保存。

| 范围 | 本轮结果 | 可复核材料 |
| --- | --- | --- |
| 固定源码与依赖 | 21,630 个原始文件／链接；仅排除两份环境示例；锁文件安装退出 0，52.636 秒 | [导入记录](assets/2026-11-14-dsh-local-first-start/source-import.json)、[安装记录](assets/2026-11-14-dsh-local-first-start/source-install.json) |
| 最终构建与真实启动 | 退出 0，17.291 秒；含四个混合模块的 Node 入口、CLI 检查、真实 profile 启停和前后源码校验 | [构建记录](assets/2026-11-14-dsh-local-first-start/runtime-build.json)、[结果](assets/2026-11-14-dsh-local-first-start/runtime-build-result.json)、[输出摘录](assets/2026-11-14-dsh-local-first-start/runtime-build-excerpt.txt) |
| 本地运行控制 | 定向用例全部通过；执行身份、停止、恢复、权限和失败语义已验 | [验证与源码指纹](assets/2026-11-14-dsh-local-first-start/runtime-verification/verification.json)、[交付汇总](assets/2026-11-14-dsh-local-first-start/delivery-evidence.json) |
| 关闭故障前后对照 | 修复前回执后 2 秒未退出、SDK 清理 10,014 毫秒；修复后 PID／锁 24 毫秒退出 | [修复前](assets/2026-11-14-dsh-local-first-start/stdio-shutdown-before.json)、[修复后](assets/2026-11-14-dsh-local-first-start/stdio-shutdown-after.json) |
| 全仓验证 | 前置检查通过；60.014 秒后 SIGKILL，未取得全仓通过 | [进程结果](assets/2026-11-14-dsh-local-first-start/repository-final-verify.json)、[原始输出](assets/2026-11-14-dsh-local-first-start/repository-final-verify.txt) |
| 最终输入与清理 | 24 个已测源码／脚本指纹一致；本次私有 profile 残留 PID 为 0 | [最终核对](assets/2026-11-14-dsh-local-first-start/final-input-and-process-check.json) |
| 文档与历史 | 当前引用和编号核对；历史清单作为子集验证，旧报告正文 hash 保留 | [文档校验](assets/2026-11-14-dsh-local-first-start/document-validation.json)、[编辑前记录](assets/2026-11-14-dsh-local-first-start/document-baseline.json) |

独立关闭对照保存各自当时的源码 hash；最终交付版本以统一验证清单为准。永久材料覆盖关键结果，未保留的完整编译输出可随构建目录清理。

## 5. 用户怎么自己复核

需要 Node.js ≥ 24.9.0、pnpm 11.28.5、Python 3.12 和本机原生编译工具；本轮使用 Node 26.12.1、Mac arm64。以下从仓库根目录运行，首次构建按锁文件安装依赖，依赖齐备后可省略 `--install`。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run runtime:build -- --install
npm run runtime:verify
```

启动检查使用两个相互独立的新目录，只启动并关闭真实 Host，不调用模型。`--check` 应打印包含版本、能力和权限的 ready 事件，并正常退出。

```sh
dravion_check_root="$(mktemp -d "${TMPDIR:-/tmp}/dravion-runtime-check.XXXXXX")"
mkdir -p "$dravion_check_root/data" "$dravion_check_root/workspace"
npm run runtime:local -- --data-dir "$dravion_check_root/data" --workspace "$dravion_check_root/workspace" --check
```

`runtime:verify` 自动按文件设置 60 秒进程组硬限。另存复验材料可使用 `npm run runtime:verify -- --evidence-dir /absolute/new-evidence-directory`；不要覆盖本报告的历史证据目录。文档复核为 `python3 docs/reports/assets/2026-11-14-dsh-local-first-start/validate-docs.py`，仅更新本次文档校验结果。

## 6. 参考

完整阶段任务、验收映射与本轮逐文件结果见 [DSH 阶段 §10](../milestones/DSH-local-first.md#10-完成记录)。范围依据为 [R96](../requirements.md)、[ADR-070](../decisions.md)和[整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。

运行接口与源码说明见 [apps/runtime-host/dsh/README.md](../../apps/runtime-host/dsh/README.md)，主要实现为 [controller.mjs](../../apps/runtime-host/dsh/controller.mjs)、[plugin.mjs](../../apps/runtime-host/dsh/plugin.mjs)与 [client.mjs](../../apps/runtime-host/dsh/client.mjs)。旧 DSH 讨论与 FredTalk 报告保留原文，来源清单中的四份合成 fixture 在后续 Git 发布时仍须显式保留。
