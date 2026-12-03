# MonkeyAI 接入与 Dravion 使用价值评估

日期：2026-11-17。范围：只读核对本地工作区、R96／ADR-070、既有验收记录和 MonkeyAI 官方介绍；没有实施接入、修改运行代码或改变既定方案。

## 1. 一句话结论

MonkeyAI 可以作为候选外部能力接入，但当前没有现成适配，也没有兼容性实测。建议先评估具体办公产物能力，不整套叠加账号、任务、知识与模型管理。Dravion 对多项目、多执行器和可重复工作有价值，当前最影响价值兑现的是完整迁移与可靠交付。

## 2. 核对结果与建议

Dravion 当前方向是本地优先、个人服务器可选，团队共享和托管 SaaS 后置。MonkeyAI 官方定位偏团队办公与统一资源管理。两者的知识、技能、模型和管理入口有较多重叠；完整引入需要处理两套身份、授权、任务和用量，不能只增加一个页面就当作完成整合。

下表是本次评估建议，不是新增的已批准实施计划。MonkeyAI 能力来自官方介绍，尚未逐一验证其开源实现、部署依赖或实际质量。

| 候选能力 | 对 Dravion 的判断 | 建议 |
| --- | --- | --- |
| PPT、文档、表格、设计产物 | 有机会补足具体交付场景 | 选一个实际任务对照验证，并核对源码、模板与依赖是否齐全 |
| 技能与工作方法 | 现有员工技能可承接部分内容 | 先核对格式、依赖和权限，避免把技能正文当作完整可运行能力 |
| 团队资源与额度管理 | 与原管理平台、模型网关存在重叠；团队范围目前后置 | 暂不再增加一套管理权威 |
| 整套 Agent 运行与工作台 | 与 DSH、WorkspaceHost 和现有前端重叠 | 保留现有主链，确有独特能力时再做独立适配 |

技术上已有执行器接入位置：`apps/runtime-host/src/workspace-host.ts` 的 `WorkspaceAgent` 声明运行、取消、执行事件和可选工具租约。若采用 MonkeyAI 的执行能力，可考虑在这个接口实现适配，提交任务、查询／接收事件并收回产物。前提是先验证 MonkeyAI 实际提供相应接口；本次不宣称它已经支持 ACP 或可作为现成 MCP 服务调用。

接入后，Dravion 仍负责自己的任务、分工、授权和完成判定，外部任务 ID 只做执行映射。文件产物需要进入现有证据收集，取消必须确认实际结束，用量未上报时保留未知。仅能打开外部网页属于入口整合，不等于任务、权限和结果已经接通。

MonkeyAI 官方仓库标为 AGPL-3.0。按本仓库现有开发规则，此类源码作为独立程序放在 `platforms/` 或 `packs/*/upstream/`，经接口通信；不得将其代码片段直接混入 `apps/`、`packages/`。这里陈述的是本仓规则，不对未核对的具体模块许可作额外判断。

对使用价值的判断是有条件的。若日常需要多个项目、不同执行器、长期员工记忆、重复流程和可追溯交付，Dravion 能减少人工切换、转交上下文和整理结果。若主要是单项目的一次性聊天或编程，多一层宿主和适配的收益就较小。

建议用真实工作衡量：能否独立交付、人工介入次数、失败后能否续做、总耗时和模型用量。本次没有做用户工作负载对照，因此不承诺固定提速、节费比例或商业成熟度。

## 3. 当前能力边界

2026-11-16 的工作区迁移报告已更新至 2026-11-17，记录真实 DSH、重启续聊、技能与文件证据，以及原前端的隔离验证。这比 11 月 15 日“业务权威尚未迁出”的报告更新，不能用旧报告否定已经完成的迁移子项。

完整迁移仍未结束。当前源码中经典开发流水线 `asTask` 明确返回 501，新工作区 MCP 入口只声明技能的 `list` 和 `describe`。报告继续列出完整协作、普通任务预算与候补、全工具租约、知识高级操作、个人服务器和跨平台验收等缺口；旧链已经具备的功能不能自动算作新链已完成。

本次没有部署或试跑 MonkeyAI，没有替换日常 App，也没有迁移真实数据。用户当前请求是可行性与价值评估，实施和真实任务对照尚不属于本次交付；继续评估不需要重新批准已有的 R96 本地开发范围。

## 4. 证据

本次证据是源码阅读、明确的未支持分支和既有验收记录，不是重新跑过测试或实际测得的产品收益。工作区包含大量既有未提交改动，本报告以读取时的工作区为准；主要文件 SHA-256 与 Git 基线保存在[核对记录](assets/2026-11-17-monkeyai-integration-assessment/source-review.json)。

| 结论 | 依据 |
| --- | --- |
| 本地优先、团队后置、一个工作区一个写入者 | `docs/decisions.md` 的 ADR-070；`docs/requirements.md` 的 R96 |
| 新工作区接收真实调用并保存业务事实 | `apps/desktop-client/host/workspace-runtime.ts`；`apps/runtime-host/src/workspace-host.ts` |
| 迁移标记选择旧或新入口 | `apps/desktop-client/electron/main.ts`；`apps/desktop-client/host/workspace-bootstrap.ts` |
| 新工具目录仍限于员工技能 | `apps/desktop-client/host/workspace-tools.ts` 的 `tools` 和 `acquire` |
| 完整迁移与生产发布尚未完成 | `docs/reports/2026-11-16-dsh-workspace-migration.md` 第 3 节 |
| 未发现现成 MonkeyAI 接入记录 | 对 `docs apps packages packs infra` 搜索 `monkeyai|monkeycode|百智`，排除上游、依赖和构建目录，在新增本报告前无匹配；不将此窄搜索等同全仓证明 |

## 6. 怎么自己复核

需要本地仓库与 ripgrep。下面的只读命令可以核对关键接口和缺口，不启动服务，不使用模型凭据。

```sh
cd /Users/dragonfly/codeproject/Dravion
rg -n 'export interface WorkspaceAgent|supportsTools' apps/runtime-host/src/workspace-host.ts
rg -n 'asTask|NOT_IMPLEMENTED' apps/desktop-client/host/workspace-runtime.ts
rg -n 'name: "list"|name: "describe"|names:' apps/desktop-client/host/workspace-tools.ts
rg -n 'desktopAuthority|openSystemWorkspace' apps/desktop-client/electron/main.ts
```

## 7. 参考

本报告不改变里程碑完成状态。实际运行证明继续引用原阶段及其证据目录；本次没有提交、推送或修改产品代码。

- [DSH 阶段与完成记录](../milestones/DSH-local-first.md)
- [工作区迁移报告，更新至 2026-11-17](2026-11-16-dsh-workspace-migration.md)
- [Claude 账号模块的当前验证范围](2026-11-17-claude-accounts-implementation.md)
- [整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)
- [源码复用规则](../development-guidelines.md)
- [MonkeyAI 官方仓库](https://github.com/chaitin/MonkeyCode)
- [MonkeyAI 官方部署与运行说明](https://github.com/chaitin/MonkeyCode/blob/main/monkeyai/README.md)
