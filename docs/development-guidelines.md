# 开发准则：源码复用优先

R97 最终范围是在 Orca 源码上直接二开，保留整体 UI 和原生功能，只迁入指定工具能力及模型控件。Orca 源码现位于仓库根的 `src/`、`config/`、`tests/` 等原生目录；不再接入 T3 时间线或旧 Workspace，旧目录表仅保留为历史。当前实施和证据见 [OT 阶段](milestones/OT-desktop.md)。

> 目标：用最少的手写代码打造“究极体”基座。本准则对所有参与开发的人和 AI Agent 生效，优先级高于个人习惯。

## 1. 核心规则

1. **先找，再写。** 实现任何一个非平凡的模块（大约超过 50 行、或者是通用能力）之前，必须先搜索：
   - 本机 `~/codeproject/` 下已有的项目；
   - GitHub 开源项目（`gh search repos`、`gh search code`、Web 搜索），可以大量搜索、多看几个候选；
   - 已经拷贝进本仓库的项目（`platforms/`、`packs/*/upstream/`、`third_party/`）。
2. **能直接用就直接拷。** 找到合适的实现后，把源码**直接拷贝到本仓库**的对应位置（§2），然后在本仓库里修改。不使用 git submodule，也不依赖外部仓库的实时状态。
3. **不限来源。** 任何项目都可以拿来用，包括本机的任何项目和 GitHub 上的任何仓库。许可证不会挡住“拷贝和修改”，但会决定**能不能随产品交付**，所以每次拷贝都要按 §4 登记，交付前按 §5 把关。
4. **改动要可追溯。** 第一次导入时保持原样，单独提交一次（提交信息写 `import: <name>@<commit>`）；之后的修改另外提交。这样随时可以和上游对比，也方便以后挑选上游的修复。
5. **只写胶水和不变量。** 自己写的代码集中在 `apps/`、`packages/`，只负责把复用来的东西粘在一起，以及承载必须由我们掌握的规则（状态机、权限、审批、校验）。

## 2. 拷贝到哪里

| 拷贝的是什么 | 放在哪里 | 例子 |
| --- | --- | --- |
| 一个完整的系统（独立部署、独立进程） | `platforms/<name>/` | `platforms/admin`（scaffold-master）、`platforms/model-gateway`（new-api） |
| 工具或能力的源码（MCP server 等） | `packs/<name>/upstream/`；同目录放 `pack.yaml` 和 Dockerfile | `packs/rea/upstream`（REA） |
| 被 Dravion 代码直接 import 的库或模块 | `third_party/<name>/` | — |
| 几十行以内的代码片段 | 直接放进 `apps/` 或 `packages/` 里使用它的文件 | 在文件顶部注释写明来源 URL、提交和许可证 |

## 3. 拷贝时必须做的事

- 带上原项目的 `LICENSE`、`NOTICE`、版权头和第三方声明文件，**不能删**。
- **绝对不拷贝**：`.env` 等真实配置、密钥和证书、数据库文件（`*.db`、`data/`）、日志、用户数据、`.git`、`node_modules`、构建产物、包管理器缓存、大体积截图。拷贝后用 grep 扫一遍密钥特征（`sk-…`、`AKIA…`、`BEGIN PRIVATE KEY`），命中的要人工确认。
- 原项目里有未提交的修改时，按工作区现状拷贝，并在登记表里注明“基于 `<commit>` + 未提交修改”。
- 被拷贝项目自己的 `AGENTS.md`、`DESIGN.md` 等开发规范，在修改该目录时继续遵守。

## 4. 来源登记

每次导入都在 `docs/source-provenance.md` 加一行：名称、来源（URL 或本机路径）、基于的提交或版本、导入日期、许可证、许可类别（§5）、放在哪里、导入时排除了什么、和上游相比做了哪些修改。

## 5. 许可类别与交付把关

拷贝和本地修改不受限制；**交付**（SaaS 上线、私有化给客户）前，按类别检查：

| 类别 | 典型许可 | 用法 | 交付前要做的事 |
| --- | --- | --- | --- |
| A 宽松 | MIT、Apache-2.0、BSD、ISC、Unlicense | 可以拷进任何目录，可以和 Dravion 代码混合 | 保留版权和 NOTICE；Apache-2.0 修改过的文件要标注 |
| B 文件级弱 copyleft | MPL-2.0、EPL-2.0、LGPL | 可以使用；修改过的**那些文件**必须保持原许可 | 提供修改过文件的源码 |
| C 强 copyleft | GPL、**AGPL** | 只放在 `platforms/` 或 `packs/*/upstream/` 中，**作为独立程序运行**，Dravion 只通过网络、命令行或 MCP 和它通信；**不能把它的代码片段拷进 `apps/`、`packages/`** | AGPL：向使用该服务的用户提供修改后的完整源码；私有化交付时随附源码 |
| D 受限 / 源码可见 | SSPL、BSL、Elastic、Sustainable Use（n8n）、带附加条款的 Apache（Dify）、Commons Clause、各项目的 `enterprise/` / `ee/` 目录 | 可以拷来研究、在本地评估 | **默认不能交付**，需要商业授权，或者在交付前替换掉；由用户决定 |
| E 无许可证 | 仓库里没有 LICENSE | 视为保留所有权利，同 D | 同 D |

许可边界检查默认拒绝未经授权的 C/D/E 类代码进入 `apps/`、`packages/`、`third_party/`；C 类的既有独立服务边界继续保留。

**2026-11-01 本轮授权采纳（ADR-030、R28）：** 用户已声明取得 OpenBot、Lancer、OpenCode、Vibe Kanban、Agent Orchestrator、AionUi、Goose、OpenHands、Paradev 的相关授权。按 `docs/source-provenance.md` 中的 `AUTH-20261101-USER` 逐模块登记并实施，不因 OpenBot／Paradev 的受限根许可重复要求确认。原始 LICENSE、NOTICE 与许可类别仍保留；E0 将有效授权记录纳入边界检查的定向例外，限定来源、版本、模块与用途，不全局关闭检查。本轮文档记录不代表第三方代码已经导入，也不虚构未提供的授权文件。

## 6. 其他工程约定

新建或改动界面时，先写清用户在这一页要完成的动作。让主操作的位置、控件的名称和结果反馈说明用法，删去重复介绍同一件事的标语、提示和次要标签。如果删去一句解释就找不到入口，先调整布局。保留错误恢复、权限确认和无障碍名称。

评审时走一遍同一个动作：用户能否完成它，开发者能否通过已有组件修改它，智能体能否从可访问名称、真实状态和回执判断结果。用原有流程和一份旧配置回归。此约定采纳自[氟西汀的独立开发建议及 Dravion 实例](research/2026-11-18-independent-app-design.md)。

- 默认使用简体中文写文档和沟通；先给结论，再给依据。
- 重复且规则明确的工作优先复用脚本、工作流或自动化；需要新建时先参数化、验证再复用。持续执行不逐轮调用模型，模型只处理首次编排、变化、判断和异常。遵循 `docs/agent-scheduling.md` 的重复工作原则。
- 修复问题要追根因；不加静默 fallback、模拟成功或过宽的 try/catch。
- 不在代码和配置里写密钥，使用环境变量或 OpenBao。
- 改动之后按适用性执行：针对性测试 → 类型检查 → 构建 → 冒烟；单测硬超时 60 秒。
- 架构决策写进 `docs/decisions.md`；里程碑进度写进 `docs/implementation-plan.md`。
