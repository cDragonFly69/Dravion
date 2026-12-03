# UA 统一「新建智能体」入口与按需建树规划报告

日期：2026-12-02
范围：需求追踪、ADR-083、UA0 至 UA4 分阶段实施计划
结论：架构决策与分阶段实施计划已完成登记，待你确认后即可启动第一阶段编码。

## 1. 一句话结论

本轮完成了统一「新建智能体」入口、草稿按需建树以及子工作区本地审查和合并的架构决策与分阶段规划。现有底座已核对清楚，不需要另建第二套工作区或会话存储。目前还没有改动任何业务代码，等你确认规划细节后立即进入第一阶段开发。

## 2. 做完了什么

本轮把已经确认的产品方向拆成了可直接落地的文档和源码映射，每项决策都能对应到当前仓库的真实模块。

**登记需求与架构决策。** 明确了四种代码使用方式、工作区作为目录与分支唯一权威、侧栏统一替换为单一「新建智能体」入口，以及首期聚焦子工作区本地审查、显式合并与可配置自动合并规则的边界。内容写在 `docs/requirements.md` 和 `docs/decisions.md` 的 `ADR-083`。

**梳理现有源码复用映射。** 核对了现有会话启动、父子工作区谱系、待创建草稿移交、Git 差异对比与冲突处理、工作区待审查状态和文件夹工作区创建路径，确认可以直接复用原有底座，只需补齐纯本地草稿阶段与宿主侧子工作区合并操作。详细映射写在 `docs/milestones/UA-unified-agent-workspace.md` 第 3 节。

**拆定五个可独立验收的实施阶段。** 按先后依赖划分了 `UA0`（状态模型与草稿抽象）、`UA1`（统一入口与四模式路由）、`UA2`（独立任务与子工作区首条发送按需建树）、`UA3`（完成转待审查与子工作区本地审查及显式合并）和 `UA4`（可配置自动合并规则与全场景回归），每个阶段都定义了退出条件与验证方式。完整任务写在 `docs/milestones/UA-unified-agent-workspace.md` 第 5 节，并在 `docs/milestones/README.md` 和 `docs/implementation-plan.md` 同步登记。

## 3. 没做完什么

**业务代码与界面实现尚未开始。** 本轮按你选定的推进顺序先完成 ADR 与分阶段计划，因此没有修改 `src/` 目录，也没有运行构建或界面截图验收。等你确认本规划后，我将直接从 `UA0` 开始编写代码并逐阶段交付验证证据。

## 4. 证据

本轮交付物均为文档与源码路径核对结果，没有产生运行测试或截图证据。

- 需求条目：`docs/requirements.md`（`r97-unified-agent-workspace-20261202`）
- 架构决策：`docs/decisions.md`（`ADR-083`）
- 分阶段实施计划：`docs/milestones/UA-unified-agent-workspace.md`
- 索引同步：`docs/milestones/README.md`、`docs/implementation-plan.md`

文档只证明架构边界、复用路径与验收标准已经固定，不代表任何代码行为或界面效果已经通过运行验证。

## 5. 需要你决定的问题

计划中有两处交互默认约定已经写进 `UA-unified-agent-workspace.md` 第 7 节，如果认同默认方案可直接告知开始 `UA0`，若有调整请直接指出。

**入口点击后的第一步形态。** 点击侧栏项目加号后，可以立刻打开带顶部模式切换条的轻量会话草稿，直接开始写需求；也可以先弹一个紧凑模式选择弹窗，选完再进入会话。默认倾向直接进入带模式切换条的草稿，减少一次弹窗点击，同时把分支名和工作项关联折叠在头部高级设置里。

**未填名称时的草稿自动命名。** 独立任务或子工作区在草稿态没手动改名时，首次发送可以默认按首条消息或现有名称生成器自动生成工作区名和分支名，也可以强制要求发送前手动输入。默认倾向自动生成并允许发送前随时改写，更符合打开就能写需求的轻量体验。

## 6. 怎么自己复核

在仓库根目录执行以下命令，可以核对本轮新增与改动的文档位置以及规划中引用的全部现有源码路径是否存在。

```sh
git status -sb docs/requirements.md docs/decisions.md docs/implementation-plan.md docs/milestones/README.md docs/milestones/UA-unified-agent-workspace.md docs/reports/2026-12-02-unified-agent-workspace-plan.md
```

## 7. 参考

- 阶段文档与完整设计：`docs/milestones/UA-unified-agent-workspace.md`
- 架构决策：`docs/decisions.md`（`ADR-083`）
- 需求追踪：`docs/requirements.md`（`r97-unified-agent-workspace-20261202`）
- 呈现规范：`docs/reporting.md`

---

本轮仅修改上述文档，未创建 Git 提交，保留在当前工作区分支 `desktop/scheduler-visuals`。
