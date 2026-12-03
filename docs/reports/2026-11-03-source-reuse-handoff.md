# 源码复用开发文档交付报告

日期：2026-11-03
范围：四家源码复用、EvoFlow 设计补强及执行 Agent 的分批开发任务
结论：执行手册已写好，可以直接交给另一名 Agent 开始编码。

## 1. 一句话结论

可复用模块已经整理为七个顺序推进的开发批次，包含来源、导入位置、实际接入点、兼容要求与验收条件。执行 Agent 可以从源码核实和能力门控开始，不需要重做整轮选型。

## 2. 做完了什么

主入口是[源码复用执行手册](../milestones/Q-source-reuse-execution.md)。第 0 节是一段可直接复制的执行指令，第 2 节写清各家拿哪些源码，第 5 节逐批说明怎么修改和验证。

T3 Code、Orca、Lancer、Codeg 被纳入实际源码复用计划。原文保存、Swift 移植、TypeScript 直接消费和仅供测试参照分别表达，防止复制了文件却没有接入产品。EvoFlow 沿用设计参考边界，恢复、预算和评测仍有明确实施任务。

手册保留了用户已经授权的员工自动写、装、调脚本，以及现有模型时段、会话席位、完成策略和主窗口交互规则。同步给 Q 规范、阶段索引、来源登记和研究增加了编码入口。

## 3. 没做完什么

本轮按用户要求交付开发文档，未执行源码导入或产品编码。QR0–QR6 都保持待执行，由用户指定的编码 Agent 按手册推进；这不是等待补充许可或再次确认文档。

源码计划的 43 个文件条目中有 8 个只核实了路径和 Git blob，尚未读取内容与收敛依赖。它们已明确列为 QR0 的开工检查，不能宣称为可直接独立运行的模块。

## 4. 证据

本次是文档交付，验证对象是开发任务的路径、来源、内容一致性和改动范围。产品测试没有在本轮重跑，既有研究测试仅作为历史参考。

| 证据 | 内容 |
| --- | --- |
| [逐文件源码计划](assets/2026-11-03-source-reuse-handoff/source-plan.json) | 8 组复用或参考模块、43 个文件条目、固定提交、blob、已有 SHA-256 与 8 个内容待查项 |
| [文档校验](assets/2026-11-03-source-reuse-handoff/document-validation.json) | Markdown 链接、来源版本、文档哈希、JSON 有效性、diff 与产品文件未改动检查 |
| [先前源码研究证据](assets/2026-11-03-agent-workspaces-quality/sources.json) | 本次手册引用的原有固定版本研究，不重复声称新的运行验收 |

## 6. 怎么自己复核

打开手册第 0 节复制执行指令，或把整个文档路径交给编码 Agent。QR1／QR2 是最先交付的产品改进，其余按依赖继续；每批都需要在手册末尾更新实际状态和报告链接。

核对源码时从 source-plan 中的固定提交链接进入。`verification` 为 `path_and_blob_verified_content_review_pending` 的内容须在导入前检查，EvoFlow 条目的 `reuse_mode` 为 `design_only_no_source_import`，不能当成复制清单。

## 7. 参考

执行入口为 [Q 源码复用执行手册](../milestones/Q-source-reuse-execution.md)，能力和模块语义以 [Q 规范](../milestones/Q-executor-capability-and-module-trust.md)为准，来源登记见 [source-provenance](../source-provenance.md)。本轮仅修改文档和交接证据，未提交或推送。
