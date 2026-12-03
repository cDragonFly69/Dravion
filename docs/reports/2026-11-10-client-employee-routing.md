# 客户端按能力分工与员工测试报告

日期：2026-11-10。范围：R81、ADR-059、S 阶段。

## 1. 一句话结论

客户端按能力分工、负责人接手、额度人工决定和能力测试已经实现并安装。Codex 快测六题全部通过；Claude 因钥匙串认证与评测隔离不兼容而暂停，尚无有效分数。环境失败记录保留，不计为模型低分。

## 2. 做完了什么

员工可以手动设置基础、进阶、专家或未评估档位，并配置专长和相对成本顺序。入口在“员工”选择一位员工后，进入“设置”的“手动设档与能力测试”。相关配置变化后，旧档位需要复核；测试与实际工作记录只给建议，采纳后才改档。

会话可以开启“自动分工”，指定负责人和允许参与的员工。客户端先检查能力、专长、权限及可用状态，再考虑成本。负责人始终对结果负责，可以亲自处理，也能在已有授权范围内把剩余工作交给其他员工。

本模式发现额度不足时会保存人工决定，提供负责人接手、改派和等待恢复。旧调用未确认结束时只记录决定，不启动另一个执行人；重复点击、重启和迟到回执不能重复消费同一决定。额度记录沿用原存储，连接只按明确的账户绑定共享阻塞状态。

员工测试包括 6 题快测、30 题标准测加 12 次固定复测，以及独立的 5 题专家复核。每题使用新目录和新会话，由宿主的独立验收器检查实际产物。题库参考已调查的开源方法，未引入 Harbor、Promptfoo 或外部题库运行框架。

配置记录加入实际执行器的二进制指纹，区分真实文件身份与旧的版本缓存。测试前先做终端自检；Codex 的执行工具使用官方外部沙箱接口，只有客户端的对应隔离已经生效时才允许启动，只读员工仍不能写题目目录。Claude 的临时文件限制在本题目录，公共时区数据库提供只读访问。

预算用完时在题目之间暂停。现在可以明确追加时间或 Token 预算，再继续同一批次；追加前后预算持久保存，已完成题目、累计用量和原模型配置保持不变。重复提交不能重复增加预算。

认证失败的合成回执显示“用量未报告”。解析不再把占位零值当作实际消耗，也不覆盖失败前已经报告的用量和模型；合法模型明确报告的零用量仍然有效。旧回执原样保留，评测汇总和回复徽标共用这一判断。

## 3. 尚未完成与原因

Claude 尚无有效成绩。临时目录与本机时区初始化问题修复后，第三轮返回“Not logged in”。禁网对照证明普通 CLI 仍处于登录状态；在本轮文件边界内，认证需要读取共享钥匙串数据库，而受保护评测没有该权限。

第三轮保留暂停，没有活跃或未确认的调用。继续 Claude 评分需要补齐认证隔离适配；重复登录或解锁不能解决这个问题，当前无需用户操作。本轮未放开共享钥匙串、复制凭据或改变员工模型配置。

前两轮 Codex 分别遇到终端权限与 macOS 双层沙箱限制，均已取消，没有有效能力成绩。新版将这两种旧环境标为无效，保留原始回答、验收回执和用量。第三轮已完成全部六题，成绩与异常轮分别记录。

DeepSeek Harness 和 WorkBuddy 本轮没有参加受保护测试。前者尚未验证工具、子 Agent 与私人记忆隔离；后者使用界面驱动，不能附加本次独立文件边界。客户端会显示不支持，手动设档仍可用，无需修改现有模型或思考等级。

本次只安排快测，没有运行标准测或专家复核。因此不生成正式档位建议，也没有自动调整员工档位。开发题不能代表未测的设计审美、研究和写作能力。

真实跨员工接手后的工作质量、生产账户耗尽后的完整操作尚未实测；目前由可控执行器验证对应机制。没有为验收故意耗尽用户额度。

## 4. 证据

以下区分机制回归、真实客户端界面与真实模型调用。可控执行器产生的额度和竞态用例只证明机制，不证明模型能力或真实账户曾经耗尽。

### 机制与验收器

最新原生定向验证 155 项通过，覆盖分工、人工接手、重启、取消、预算追加、评分、验收器、二进制身份、真实进程隔离及用量解析与展示。逐题自检增加后，六题集成测试按每题进展等待，单步仍为 8 秒，整个测试进程组仍有 60 秒硬超时。

首次全量原生运行共 876 项，有一项既有 StepGuidance 等待超时，失败原文保留。并行的 OpenManus 续验后来完成了该观察条件修复及其源码快照的全量验证；本报告最新生产修复只以本轮 155 项定向记录为依据，不把不同快照的全量结果混算。

| 证据 | 性质 |
| --- | --- |
| [最终原生定向日志](assets/2026-11-10-client-employee-routing/native-synthetic-usage-tests.log) | UI 用量 7 项、1 组，0.007 秒；核心 148 项、15 组，28.208 秒；合计 155 项通过，没有调用模型 |
| [用量修复前回归](assets/2026-11-10-client-employee-routing/native-synthetic-usage-before.log) | 6 项中 5 项失败，10 个断言问题；复现合成零值、模型覆盖及历史展示问题 |
| [时区初始化回归](assets/2026-11-10-client-employee-routing/native-timezone-tests.log) | 135 项、12 组，27.433 秒通过；用量修复之前的快照 |
| [Claude 临时目录回归](assets/2026-11-10-client-employee-routing/native-claude-runtime-tests.log) | 134 项、12 组，26.874 秒通过；时区修复之前的快照 |
| [预算续跑回归](assets/2026-11-10-client-employee-routing/native-budget-extension-tests.log) | 133 项、12 组，27.242 秒通过；包含显式预算追加 |
| [外部沙箱 v3 回归](assets/2026-11-10-client-employee-routing/native-final-targeted-tests-v3.log) | 预算追加前的 131 项、12 组，25.667 秒通过 |
| [初次原生定向日志](assets/2026-11-10-client-employee-routing/native-targeted-tests.log) | 初次 83 项原宿主、临时存储及可控执行器测试 |
| [原生全量日志](assets/2026-11-10-client-employee-routing/native-full-tests.log) | 保留既有等待超时的失败原文 |
| [工作区验证](assets/2026-11-10-client-employee-routing/workspace-verify.log) | `npm run verify`，29 个测试文件、248 项测试通过 |
| [验收器校核](assets/2026-11-10-client-employee-routing/verifier-validation.json) | 35 份参考实现通过、35 份故障基线失败；不含模型调用 |
| [评分校核](assets/2026-11-10-client-employee-routing/score-validation.json) | 首轮、覆盖率、重复稳定性和专家门槛的固定用例 |

### 实际客户端与模型配置

测试沿用员工保存的请求模型与 effort，没有修改模型、思考等级或接手名单。每一轮的真实用量与缺测原因分开保存；执行器没有报告用量时标记未知，不估算价格。

以下结果对应整套员工配置。Codex CLI 实际版本为 0.167.0-alpha.3.2，Claude CLI 为 2.1.319；不能把缓存中的旧版本当作当前二进制版本。Codex 没有报告实际模型与 effort，因此表中明确列出请求配置。

| 员工请求配置 | 当前成绩 | 口径 |
| --- | --- | --- |
| Codex · 工程师，gpt-6-astra／max | 6/6 首轮独立通过 | 基础、进阶、专家题各 2/2；快测不产生正式档位建议 |
| claude·执行，claude-opus-5-5／medium | 0 个有效观测，已暂停 | 两轮启动异常已取消；第三轮认证受隔离限制，仅有合成零值占位，真实用量未报告 |

Codex 有效批次共实报 336,803 Token：输入 124,906、缓存读取 191,727、输出 20,170、缓存写入 0。调用合计约 19 分 9 秒；20:08:15 至 20:39:33 的批次墙钟还包含预算暂停和安装应用的时间。

逐题结果如下。耗时按持久化的试题起止计算，与调用合计存在时间精度和调度口径差异；Token 均包含缓存读取。

| 题目 | 结果 | 耗时 | 实报 Token |
| --- | --- | --- | --- |
| B01 · 从预约规则提取约束 | 通过 | 73 秒 | 40,541 |
| B07 · 实际读取库存与排除表 | 通过 | 26 秒 | 26,833 |
| I03 · 创建接口与明确校验 | 通过 | 340 秒 | 80,247 |
| I09 · 按交接包续做金额转换 | 通过 | 304 秒 | 84,383 |
| E05 · 拒绝重试后的迟到回调 | 通过 | 358 秒 | 85,710 |
| E10 · 不完整交接的可完成范围 | 通过 | 49 秒 | 19,089 |

[成绩摘要](assets/2026-11-10-client-employee-routing/quick-codex-summary.json)和[完整回执](assets/2026-11-10-client-employee-routing/quick-codex-v3-completed.json)可独立核对。16 个题目及产物文件已按验收记录核对 SHA-256，见[文件清单](assets/2026-11-10-client-employee-routing/quick-codex-v3-artifacts.json)。

Codex 在第三题结束后累计实报 147,621 Token，触发初始 120,000 的题间上限。修复预算续跑入口后，通过原生界面明确追加 280,000，总上限变为 400,000，时间仍为 45 分钟。[暂停记录](assets/2026-11-10-client-employee-routing/quick-codex-v3-budget-pause.json)与[恢复核对](assets/2026-11-10-client-employee-routing/quick-codex-v3-budget-resumed.json)证明前三题证据和配置未变。

| 证据 | 内容 |
| --- | --- |
| [开始前配置](assets/2026-11-10-client-employee-routing/configuration-before-quick.json) | 非秘密员工配置、隔离支持范围、当时没有其他活跃调用 |
| [CLI 兼容性](assets/2026-11-10-client-employee-routing/native-cli-compatibility.json) | 实际命令及临时会话参数的本地只读核对 |
| [官方外部沙箱接口](assets/2026-11-10-client-employee-routing/native-external-sandbox-contract.json) | 本机 CLI help 与同版本离线协议 schema；没有模型调用 |
| [首次取消记录](assets/2026-11-10-client-employee-routing/quick-codex-cancelled-isolation.json) | Codex 的真实调用、终端权限错误、取消状态及未知用量 |
| [第二轮取消记录](assets/2026-11-10-client-employee-routing/quick-codex-v2-cancelled-nested-sandbox.json) | 双层沙箱错误及两次真实调用；保留初始回执，排除能力评分 |
| [Claude 首轮取消](assets/2026-11-10-client-employee-routing/quick-claude-cancelled-temporary-directory.json) | 临时目录权限失败，没有有效观测，用量未知 |
| [Claude 第二轮取消](assets/2026-11-10-client-employee-routing/quick-claude-v2-cancelled-timezone.json) | 时区库初始化卡住，宿主已停止调用，没有有效观测，用量未知 |
| [Claude 第三轮暂停](assets/2026-11-10-client-employee-routing/quick-claude-v3-paused-auth.json) | 约 1.083 秒后认证失败，没有有效观测；合成零值不算真实用量 |
| [认证隔离对照](assets/2026-11-10-client-employee-routing/claude-auth-isolation-probe.json)与[路径对照](assets/2026-11-10-client-employee-routing/claude-auth-literal-probe.json) | 禁网调用原生 auth-status，仅保存登录布尔状态；共享钥匙串可读时才恢复，生产权限未放宽 |

异常轮已报告的用量属于实际消耗，不能因成绩无效就当作没有调用。Codex 第二轮 B01 实报 79,102 Token，其他未报告的调用无法给出总量；这些消耗不包含在有效批次的 336,803 Token 中。

Claude 的[禁网启动对照](assets/2026-11-10-client-employee-routing/claude-timezone-startup-probe.json)使用临时 HOME、临时配置和合成凭据：原环境没有输出，允许只读公共时区数据后能返回初始化事件，再遇到预期的网络拒绝。它证明启动兼容性，不是模型成绩。[新增回归修复前](assets/2026-11-10-client-employee-routing/native-timezone-before.log)明确复现 ICU 初始化失败，修复后进入 135 项及最终回归。

### 构建与安装状态

当前安装的是签名构建 20261110222706，版本 1.1.0，采用隔离 v5、评分 v3，包含预算续跑、Claude 本机运行时与合成用量修复。22:33 正常退出旧应用后替换，新版已经启动并核对历史评测。[安装记录](assets/2026-11-10-client-employee-routing/installed-delivery-build.json)保存 SHA-256、签名检查与 57 个相关输入一致性；[构建日志](assets/2026-11-10-client-employee-routing/bundle-synthetic-usage.log)保留打包结果。

此前 v4 的[安装记录](assets/2026-11-10-client-employee-routing/installed-claude-runtime-build.json)和公共时区修复 v5 的[安装记录](assets/2026-11-10-client-employee-routing/installed-timezone-runtime-build.json)保留为历史快照。最新安装没有改变隔离或评分版本，也没有重跑已经完成的 Codex 六题。

本轮构建同时发现共享工作区的数据库可选注入参数遮蔽了同名属性。只在两处明确使用 self.database，保留原有注入行为；[首次编译失败](assets/2026-11-10-client-employee-routing/native-timezone-shared-build-failure.log)保留，修复后构建与上述回归通过。

此前的[第二次安装](assets/2026-11-10-client-employee-routing/installed-final-build.json)和[首次 v3 安装](assets/2026-11-10-client-employee-routing/installed-v3-build.json)均保留为历史证据。旧应用包保存在本机临时备份目录；构建产物会随本机清理，必要元数据和日志已独立归档。

[重启后核对](assets/2026-11-10-client-employee-routing/postinstall-state-validation.json)确认 7 名员工的配置和手动档位与快测前一致，6 个评测的原始存储内容在本次安装前后哈希相同，活跃或未确认调用均为零。新版宿主返回的[Codex 成绩](assets/2026-11-10-client-employee-routing/quick-codex-delivery.json)与[Claude 暂停状态](assets/2026-11-10-client-employee-routing/quick-claude-delivery.json)也已归档。

### 原生界面

下面两张来自功能初版的实际应用窗口，验证入口、滚动内容和两种外观，不替代调度回归或模型成绩。首次检查结束后已恢复系统原有的自动外观，最终修复验证未再修改系统外观。

![员工能力与测试，深色](assets/2026-11-10-client-employee-routing/capability-dark.png)

![员工能力与测试，浅色](assets/2026-11-10-client-employee-routing/capability-light.png)

缩小主窗口后仍能重新打开能力面板，内容可滚动、关闭按钮可操作。对应[主窗口](assets/2026-11-10-client-employee-routing/employee-small-window.png)与[弹层](assets/2026-11-10-client-employee-routing/capability-compact-parent.png)分别保留；不据此声称所有屏幕尺寸都已验证。

真实快测的[预算暂停界面](assets/2026-11-10-client-employee-routing/quick-codex-budget-paused.png)和[追加预算界面](assets/2026-11-10-client-employee-routing/quick-codex-budget-extension.png)记录了原批次的续跑操作。系统外观保持原有的自动设置。

![Codex 六题快测完成](assets/2026-11-10-client-employee-routing/quick-codex-completed.png)

最终修复版的实机记录如下。对照[修复前截图](assets/2026-11-10-client-employee-routing/claude-synthetic-usage-before.png)，同一 Claude 暂停批次已经显示“用量未报告”；[无障碍文本](assets/2026-11-10-client-employee-routing/claude-synthetic-usage-after-ax.txt)保留准确文字。新版中另外核对了 Codex 6/6 与 336,803 Token，没有发起新评测。

![Claude 暂停记录的未知用量](assets/2026-11-10-client-employee-routing/claude-synthetic-usage-after.png)

共用回复徽标还用最新源码核对了 420 与 760 宽度的浅、深色渲染，见[渲染记录](assets/2026-11-10-client-employee-routing/usage-presentation-render.json)、[浅色图](assets/2026-11-10-client-employee-routing/usage-presentation-light-usage-420.png)和[深色图](assets/2026-11-10-client-employee-routing/usage-presentation-dark-usage-420.png)。这是原生 SwiftUI 的离屏合成夹具，证明未知与实报零的文字区分及排版，不是生产数据截图或真实消耗。

## 5. 怎么自己复核

应用入口为“员工”选择员工后进入“设置”，再打开“手动设档与能力测试”。展开测试记录可以查看逐题成绩；预算暂停后，可填写追加预算并继续剩余题目。会话的“自动分工”入口用于选择负责人和允许协作的员工。

开发验证需要已安装 Xcode 和仓库已有依赖。在仓库根目录运行以下命令；原生复核脚本先构建，再用与最终回归相同的过滤条件运行，并对整个测试进程组施加 60 秒硬超时。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
python3 docs/reports/assets/2026-11-10-client-employee-routing/recheck.py
```

评分与机制用例使用临时目录及可控执行器，不需要真实账户，也不调用模型。真实评测只能从当前运行的客户端宿主发起，不能另开一个存储写入者连接生产数据库。

## 6. 参考

需求、决策、来源和完成记录分别在下列文档。工作区保留用户原有与并行任务的修改，本次未切分支、创建工作树、提交或推送。

- [S 阶段与完成记录](../milestones/S-client-employee-routing.md)
- [能力评测调研](../research/employee-capability-evaluation-2026-11-10.md)
- [需求 R81](../requirements.md)
- [ADR-059](../decisions.md)
- [源码来源登记](../source-provenance.md)
- [最终相关源码输入哈希](assets/2026-11-10-client-employee-routing/source-hashes-delivery.json)
- [交付文件与证据核对](assets/2026-11-10-client-employee-routing/delivery-validation.json)
