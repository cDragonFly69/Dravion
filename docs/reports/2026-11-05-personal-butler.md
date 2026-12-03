# P 私人管家、本地记忆与首批学习资料

日期：2026-11-05。范围：R50–R52，复用 R31–R35。功能已安装可用；用户确认投资项目私人用途书面授权后，七个项目的仓内文字及有用图中文字均已入库。

## 1. 一句话结论

Dravion 现在有独立的私人管家入口，可以持续聊天，结合项目、个人记忆和知识资料制定方案。重要信息保存在本机，按相关性带入回答，用户可以修改或停用记忆。文章涉及的七个项目已按个人用途导入；第三方引用全文仍不能算作已读。

## 2. 做完了什么

**管家聊天。** 无需先创建项目，选择一位已有回答员工即可聊天。换员工仍保留同一段对话，可以指定项目，也可以使用全部项目概况。普通聊天提供回答和方案；需要实际执行的工作沿用“新建任务”。

**本地记忆。** 管家在当前回复中提炼事实、偏好、目标、决定和规则，每轮最多四条。保存必须带当前用户消息中的原话，更新已有记忆必须带卡片 ID 和修订号。页面提供原话、修订、启停、编辑与删除；普通员工自动召回不会带出这些个人记忆。

记忆仍可能被模型误解，原话校验不能保证语义判断正确。删除会保留既有修订和墓碑，也不会删除聊天原文，因此不能理解为永久擦除全部痕迹。

**节省上下文。** 查询在本机分词并检索 SQLite 全文索引，不增加总结模型调用。近期聊天、记忆、资料、项目摘要分别有预算，附加背景合计不超过约 3,200 tokens，每轮使用独立模型上下文。

这是词法 RAG，未引入向量模型，也没有训练模型。3,200 是背景估算上限，不包含当前输入、固定提示、输出与客户端内部消耗。数据保存在本机，召回的相关片段仍会发送给所选模型。

**结合目标提醒。** 用户已确认默认采用“提醒和建议，由我决定”。已有偏好、目标和规则会参与回答，与过去决定冲突时提醒用户；用户随时可以改变决定。

**首批学习。** 七项目累计导入 2,185 份文档，其中 2,172 份为原文或转写，13 份为许可文件，共 2,999 个不同卡片。所有卡片都取得应用入库回执，并以只读查询核对存在。知识库共有 3,001 条，是此次导入加原有两条。

七个项目锁定各自提交，原件、许可、逐文件哈希、导入清单和回执均保存在用户私有资料目录。没有运行上游程序或安装其中的 Skill，也没有把外部正文打包进 Dravion。

| 项目 | 文档数，含许可 | 可检索片段 |
| --- | ---: | ---: |
| HowToLiveBetter | 299 | 647 |
| HowToLiveLonger | 98 | 282 |
| HowToCook | 398 | 403 |
| goutoujunshi | 60 | 63 |
| HowToGetAlong | 125 | 214 |
| up | 280 | 455 |
| investing-for-beginners | 925 | 935 |

补充检查了 64 个 HTML、3 个 PDF、2 个 EPUB、17 个 SVG 和 424 张位图。重复发行版按来源哈希与段落比对记录；独立的题库、阅读说明和图中文字新增 14 篇。书目截图标称 135 条，实际可见 134 条，按实际数量转写；戚风手写图的单位与箭头歧义保留，未猜测补齐。

收到投资项目书面授权声明后，又检查了该项目5个SVG和1张JPG，新增5篇图中文字；JPG字幕已在正文中。投资项目本次新增935个片段，包含919篇正文、5篇图中文字和1份许可。详见 [授权后导入补充报告](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-05-personal-butler-investment.md)。

**EvoFlow 的现状。** 11 月 2 日已有调研，11 月 3 日继续复核。H0–H4 已实现相关场景测试、重启对账、员工工具范围、目标续跑控制、值班与倡议审批。它是设计参考，未导入 EvoFlow 运行时；本次新增的是持续私人对话与个人记忆。

## 3. 没做完什么

本轮仍有明确的资料与验证边界，不能把“入库可检索”写成“所有知识都已理解并核实”。

**引用全文未展开。** 仓库引用的第三方书籍、论文、课程、视频和社交媒体外链保留为线索，未逐一取得并阅读全文。图片的颜色、形状、食物质地等视觉信息也未全部转为文字。若要继续学习某一引用，需要明确具体来源并取得可访问、允许使用的正文。

**Codex 当前连接未通过实测。** 上游返回 HTTP 403，原因是 “This account only allows Codex official clients”。需要使用允许当前连接方式的服务配置才能复测；本机 DeepSeek Harness 的真实聊天已通过，应用没有改动用户凭据。

**完整仓库验证未通过。** 原生串行测试已通过，默认并发曾触发旧 Codex／协议夹具超时。npm verify 两次以及完整串行 Vitest 均超过 60 秒；边界、许可、类型检查和 182 项非工作流测试通过，49 项 Temporal 工作流组未完整结束。服务启动与 RPC 探针均成功，超时根因尚未确定，需要单独定位该测试组，不能标记整仓全通过。

## 4. 证据

验证覆盖持久化、原话约束、上下文预算、模型时段、不会自动派任务，以及真实语料的检索。模拟模型测试、真实模型调用和界面夹具各自证明的范围不同。

### 测试与真实调用

410 项原生测试通过，其中 13 项为私人管家测试。实际语料的七个查询均命中，附加背景约 897–974 tokens；测量不包含模型生成耗时。

投资资料追加后，三个新增检索查询均命中新资料，背景约882–974 tokens。此次只更新用户选择、来源登记和知识库内容，应用代码与安装包保持原版本，未重复调用模型或重跑不相关测试。

- [原生测试摘录](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/native-tests.txt) 与 [完整验证口径和限制](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/verification-notes.txt)。
- [182 项非工作流测试](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/server-unit-tests.txt) 与 [DeepSeek 真实调用](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/real-model-smoke.txt)。
- [最终语料检索样例](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/retrieval-final.json)、[入库统计及核对结果](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/import-summary.json)、[逐文件来源清单](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/source-ledger.json)。
- [逐项格式覆盖](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/learning-coverage.json) 与 [补充采集独立复验](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/supplemental-independent-validation.json)。
- [投资导入与全部回执核对](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/import-summary.json)、[新增检索样例](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler-investment/retrieval.json)。

### 构建与安装

版本 1.1.0，构建号 20261105204010，已安装并运行于 /Applications/Dravion.app。深度严格签名校验退出码为 0。安装前确认没有运行任务、活动调用或待处理导入；旧应用备份保留在用户私有备份目录。

可执行文件 SHA-256 为 `21a726e5a929602756a12bf64fc93d1eb4fe0c343f5cc4d766b3e63dadda9f56`。最终包包含每个检索候选只评分一次、后台构建上下文的性能修复。详见 [构建与现场核查记录](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/build-and-ui.json)。

### 界面

以下使用真实 SwiftUI 页面和虚构测试数据离屏渲染，证明浅深色布局；其中回复不是实际模型生成。安装后的实际窗口另确认了聊天、我的记忆、资料计数和返回聊天，未向用户真实会话发送测试内容。

![浅色管家聊天夹具](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/light-assistant.png)

![深色个人记忆夹具](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/dark-assistant-memory.png)

另外保留了 [深色聊天](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/dark-assistant.png) 和 [浅色记忆](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-05-personal-butler/light-assistant-memory.png)。

## 5. 用户怎么自己复核

在已安装的 Dravion 侧栏打开“私人管家”，先选择回答员工；当前实测可用的是 DeepSeek Harness。输入一条真实偏好，再询问与之相关的计划，可以在“我的记忆”查看实际提炼结果，在消息下方看本轮背景估算。资料搜索可试“西红柿炒鸡蛋”或“生活自查题库”。

自动回归需要本机已有 Xcode／Swift、项目依赖与侧车文件。先在桌面端目录完成构建，再运行测试；下面的 Python 在 60 秒到时终止整个测试进程组。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
swift build --build-tests
python3 - <<'PY'
import os, signal, subprocess
p = subprocess.Popen(['swift', 'test', '--skip-build', '--no-parallel'], start_new_session=True)
try:
    raise SystemExit(p.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('原生测试超过 60 秒，已停止进程组')
PY
```

资料完整性可以无写入复核。以下命令不带 inbox 参数，只校验私有快照并把干跑统计写入临时文件，不会重复导入。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/import-personal-knowledge.py \
  '/Users/dragonfly/Library/Application Support/RelayNative/knowledge-imports/2026-11-05-wechat-butler/import-manifest.json' \
  --receipts /tmp/dravion-butler-primary-audit.json
python3 scripts/import-personal-knowledge.py \
  '/Users/dragonfly/Library/Application Support/RelayNative/knowledge-imports/2026-11-05-wechat-butler/supplemental-manifest.json' \
  --receipts /tmp/dravion-butler-supplemental-audit.json
```

## 6. 参考

需求、决策与实现保持同一条追溯关系；阶段完成记录包含用例名、命令、计时与覆盖边界。

- [P 阶段完成记录](/Users/dragonfly/codeproject/Dravion/docs/milestones/P-personal-butler.md)、[R50–R52](/Users/dragonfly/codeproject/Dravion/docs/requirements.md)、[ADR-042](/Users/dragonfly/codeproject/Dravion/docs/decisions.md)、[来源登记](/Users/dragonfly/codeproject/Dravion/docs/source-provenance.md)。
- [聊天与上下文](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Workforce/PersonalAssistant.swift)、[个人记忆协议](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Knowledge/PersonalMemory.swift)、[管家页面](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/Relay/RelayAssistantView.swift)、[资料导入器](/Users/dragonfly/codeproject/Dravion/scripts/import-personal-knowledge.py)。
- [EvoFlow 调研](/Users/dragonfly/codeproject/Dravion/docs/research/evoflow-2026-11-02.md) 与 [H0–H4 交付](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-02-h-autonomous-employees.md)。

工作区原有改动全部保留，本次未提交、未推送，仍在 desktop/scheduler-visuals 分支。
