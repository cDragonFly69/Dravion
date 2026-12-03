# FredTalk 借鉴功能：兼容修复与开发方案

2026-11-14 后续确认：用户已批准本地首版、可选个人服务器及 DSH 整体实施，团队共享和托管 SaaS 后置。当前承接关系见 [R96／ADR-070 启动记录](2026-11-14-dsh-local-first-start.md)、[DSH 阶段](../milestones/DSH-local-first.md)及 [FT 计划](../milestones/FT-reuse-features.md)。下文保留本轮兼容修复的原始结果与确认前状态，测试数字、补丁和 hash 不改写。

日期：2026-11-14。范围：FT2 任务续聊验收条件、FT4 工具目录撤权，以及五项目的完整借鉴计划。

## 1. 一句话结论

两项现有链路缺口已经修复并通过定向回归：任务续聊保留原验收条件，停用插件不再出现在重新获取的工具列表中。完整借鉴功能已形成分阶段方案；规格快照、阶段资料包、视频制作和云端运行仍待开发。本轮没有替换日常安装包。

## 2. 做完了什么

**续聊保留验收条件。** 员工在任务群只读讨论或直接执行后续请求时，都能看到原子任务的编号、负责人、状态、依赖和验收文字。提示明确区分原任务要求、旧结果和本轮工作，最新用户要求仍优先；旧任务已经成功也不会让本轮失败变成已验收。修改见[任务续聊](../../platforms/desktop/Sources/RelayCore/Workforce/TaskChat.swift)。

**插件目录与实际权限一致。** MCP 重新获取工具列表时读取当前租约状态，停用、卸载或关闭后的工具不再列出。重新启用插件只让新租约恢复，旧租约仍失效；共享服务及无关工具保持工作。目录与调用复用同一撤权判定，见[本地租约](../../platforms/desktop/Sources/RelayCore/LocalPluginAccess.swift)及[工具发现](../../platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift)。

**方案和需求。** 更新[需求](../requirements.md)、[完整产品方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)、[FT 开发计划](../milestones/FT-reuse-features.md)与[来源登记](../source-provenance.md)。借鉴范围包含真实执行器身份、规格与验收、阶段资料包、按需模块、视频制作 Pack 和个人服务器多端入口。

两项修复不新增模型调用。续聊会多带入原本遗漏的验收文字，实际输入 token 随内容增加；本轮没有进行真实模型成本或性能对照。

## 3. 没做完什么

完整规格快照、需求与证据逐项关联、持久阶段资料包、执行器事实面板、视频 Pack 和多端云宿主没有实现。它们需要新的契约、界面或部署工作，已在 FT1–FT6 中写明入口、复用方式和验收；整体 DSH 替换仍按用户此前要求，在完整方案确认后实施。

全仓验证未取得通过结果：必要检查和类型检查完成后，Vitest 阶段触及本轮 60 秒硬限制并被终止。不能把定向回归通过写成全仓通过；当前两项改动的可复现证据如下。

本轮编译并验证了开发宿主，没有重新打包、公证、覆盖安装或验收 Windows／Linux，也没有调用付费模型、创建云资源或执行真实 GitHub 写入。

## 4. 证据

测试使用隔离目录、合成内容和既有假执行器。它们验证上下文、撤权、恢复和宿主协议，不证明模型理解质量或新架构可运行。

| 验证 | 结果与证明范围 |
| --- | --- |
| TaskChatTests | 25 项通过，4.214 秒；包含新增的两种续聊路径，以及旧验收通过但本轮失败的场景 |
| LocalPluginMCPTests／LocalPluginCatalogTests | 8 项通过，0.480 秒；覆盖停用、重新启用、卸载、关闭、无关工具与 pending 调用取消 |
| 原生宿主 | Debug 及测试目标构建成功 |
| 隔离宿主冒烟 | 通过启动、无刷新循环、发送去重、流式到持久化身份、过期停止、实际停止及 HTTP 鉴权 |
| npm run verify | 边界、来源许可、架构、两组脚本测试与类型检查通过；全量 Vitest 在 60 秒上限终止 |

原始结论及命令见[验证记录](assets/2026-11-14-fredtalk-reuse-plan/verification.json)和[关键输出](assets/2026-11-14-fredtalk-reuse-plan/verification-excerpts.txt)。完整临时日志在记录列出的路径，可随临时目录清理；上表关键结果已保存在仓库。

补丁分别为[工具目录修复](assets/2026-11-14-fredtalk-reuse-plan/module-fix.patch)与[续聊验收修复](assets/2026-11-14-fredtalk-reuse-plan/taskchat-acceptance.patch)。它们相对本轮编辑前的文件生成，适用于检查本轮增量；不代表整个已存在的未提交工作区差异。

[静态缺口审计](assets/2026-11-14-fredtalk-reuse-plan/spec-artifact-gap.md)、[模块审计](assets/2026-11-14-fredtalk-reuse-plan/module-gap.md)和[固定上游来源](assets/2026-11-14-fredtalk-reuse-plan/upstream-source-review.json)记录了下一阶段设计依据。审计中的“未测试”是子任务交回时的状态，最终结果以上表为准。

## 5. 需要决定的范围

整体设计的待确认项集中在[产品方案报告](2026-11-14-dsh-self-hosted-product-plan.md)：是否首版优先本地和个人服务器，随后交付共享团队／SaaS。这里的两项兼容修复已按本次要求完成，不需要重复批准。

## 6. 怎么自己复核

需要当前 macOS、Xcode、仓库已安装的依赖及已解析的 Swift 包。以下使用原测试入口构建，再给插件定向测试设置 60 秒进程组上限；不会调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --filter TaskChatTests --locked
node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 - <<'PY'
import os, signal, subprocess
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer')
cmd = ['swift', 'test', '--package-path', 'apps/desktop-client/native', '--scratch-path', 'platforms/desktop/.build', '--disable-automatic-resolution', '--skip-build', '--filter', 'LocalPluginMCPTests|LocalPluginCatalogTests']
p = subprocess.Popen(cmd, env=env, start_new_session=True)
try:
    raise SystemExit(p.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('插件测试超过 60 秒，已终止进程组')
PY
```

## 7. 参考

本轮对应 R23／R26／R29／R71／R78／R95，完成记录在 [FT 阶段](../milestones/FT-reuse-features.md)。原调研见 [FredTalk 五项目](2026-11-14-fredtalk-github-projects.md)，总方案仍保留前端、权限、原生会话、数据和三种完成策略。

当前分支为 desktop/scheduler-visuals。保留全部既有工作，没有创建分支、提交或推送。
