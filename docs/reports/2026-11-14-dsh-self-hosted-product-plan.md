# Dravion 完整功能、架构与个人服务器方案

2026-11-14 后续确认：用户已批准本地首版、可选个人服务器，团队共享与托管 SaaS 后置，并授权 DSH 整体实施。当前范围与进度见 [R96／ADR-070 启动记录](2026-11-14-dsh-local-first-start.md)及 [DSH 阶段](../milestones/DSH-local-first.md)。下文保留确认前的原始方案报告，其“待确认”和历史证据不作为当前状态；当前文档复核使用新报告中的命令，旧校验清单保留在确认前基线。

日期：2026-11-14。范围：全功能清单、DSH 二开、长期员工协作、个人服务器及 FredTalk 借鉴计划。

## 1. 一句话结论

完整候选方案已经成稿，建议首版保留本地使用，并允许用户部署自己的服务器实例。产品可供很多人各自使用；多人共享实例与托管服务需要另行交付。DSH 整体迁移和云端运行尚未实现，首版部署范围仍待确认。

## 2. 做完了什么

**产品与部署。** 说明 VPS 本身就是服务器、应部署哪些组件、用户需要配置什么，以及何种情况下关闭本机后员工仍能工作。详见[完整方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。

**功能与现状。** 整理十五个功能域，覆盖既有需求编号及历史证据；区分已有主链、部分接入、当前界面缺口、跨平台限制和候选设计。[功能清单](assets/2026-11-14-dsh-self-hosted-product-plan/feature-inventory.json)是本轮兼容修复之前的文档基线。

**架构与开发顺序。** 分开员工、Agent、DSH、模型、业务任务、执行会话、宿主和电脑，明确状态单写、外部会话恢复和旧数据迁移。六个迁移阶段各有可演示的退出条件。

**借鉴功能。** 将 T3、OpenMausBot、ThinkRail、OpenMontage 和 Vorssaint 的方法纳入 [FT 开发计划](../milestones/FT-reuse-features.md)。同轮完成的两项兼容修复及测试另见[功能交付报告](2026-11-14-fredtalk-reuse-plan.md)，不与整体架构迁移混记。

## 3. 没做完什么

整体 DSH 替换、个人服务器部署、完整云电脑及数据迁移尚未执行。原因是用户此前明确要求先审阅方案、确认后再实现整体设计；现在已有具体设计可供确认。

首版是否继续同时交付 SaaS 尚未确定。当前推荐与旧 G6／R05 有范围差异，需要确认后才修改需求与 Accepted ADR；现有服务端能力和代码继续保留。

## 4. 证据

本报告的证据证明文档结构、源码依据与功能归类，不证明新架构已经可运行。

- [功能清单与需求映射](assets/2026-11-14-dsh-self-hosted-product-plan/feature-inventory.json)：十五域的能力、状态、历史证据与明确缺口。
- [当前文件指纹](assets/2026-11-14-dsh-self-hosted-product-plan/current-review.json)：本轮读取范围、分支及来源文件。
- [文档校验结果](assets/2026-11-14-dsh-self-hosted-product-plan/document-validation.json)：本地链接、JSON、需求归类与 Mermaid 语法检查。
- [DSH／Super-agent 来源](assets/2026-11-14-dsh-superagent-architecture-discussion/upstream-sources.json)及[云电脑来源](assets/2026-11-14-dsh-superagent-architecture-discussion/cloud-computer-sources.json)：固定提交与核对范围。

## 5. 需要决定的范围

建议首版采用“本地可用、个人服务器可选”，之后交付多人共享实例及托管 SaaS。这样先验收员工执行、协作和个人数据迁移；如果仍要求 SaaS 同时上线，须把团队身份、隔离、配额和运营验收放回首版。

这是用户原先要求的方案确认环节，不是常规修复的额外审批。

## 6. 怎么自己复核

在当前仓库及已经安装的依赖环境中运行以下命令。校验只读取文档和证据，并重新生成文档校验结果，不调用模型或访问服务器。

```sh
cd /Users/dragonfly/codeproject/Dravion
node docs/reports/assets/2026-11-14-dsh-self-hosted-product-plan/validate-docs.mjs
git diff --check
```

## 7. 参考

设计依据包括[需求](../requirements.md)、[原架构](../architecture.md)、[既有决策](../decisions.md)、[阶段索引](../milestones/README.md)及[源码复用规则](../development-guidelines.md)。本轮没有提交、推送、购买云资源或部署服务。
