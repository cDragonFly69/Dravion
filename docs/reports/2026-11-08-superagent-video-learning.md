# Super-agent 视频学习与 Dravion 对照

日期：2026-11-08。范围：用户提供的小白debug抖音视频；关联 G3、R12、R18、R21、R25、R33、R47。本次交付为学习笔记和核对证据。

## 1. 结论

最值得借鉴的是让系统接管持续跟进和会话协调，把人的注意力留给决策与验收。Dravion 已有总 Agent、数字员工、任务群、并发工作树和启动恢复等基础；下一步值得研究的是消息直通、执行期间的指令处理，以及独立的进展检查。

这是学习结论和候选方向，不代表新增需求已经确认或产品能力已经完成。官方明确把公开实现定位为研究原型，并说明它与设计文章、内部实现并不完全一致。[官方说明](https://github.com/deepseek-ai/dsh-superagent-prototype)

## 2. 学到了什么

视频把持续协作拆成六组机制。下表是按实际字幕和画面整理的简述，时间可用于回到原视频复核。

| 视频位置 | 机制 | 解决的问题 |
| --- | --- | --- |
| 00:36–01:54 | Router 负责沟通与分派，Worker 承担具体任务 | 减少用户逐个管理会话的负担 |
| 01:55–02:52 | 外部事件先过规则，再交模型判断 | 避免对每条环境消息调用模型 |
| 02:53–04:02 | 同一话题订阅直通，待处理事件合批 | 减少重复路由与排队 |
| 04:03–04:45 | 长操作异步启动，完成后回传事件 | 执行期间仍能接收补充或停止指令 |
| 04:46–05:54 | 分离推理循环、持久状态与执行设备 | 将任务生命周期与单台设备解耦 |
| 05:55–06:23 | 外部 Watchdog 检查进展与偏航 | 发现进程仍存活但任务已停滞的情况 |

官方原型把工作实体与执行会话分开：Ticket 表示获准开展的工作，Assignment 连接具体执行器，Thread 聚合相关事件。收到消息、实际执行和任务结束分别有自己的状态。[领域模型](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/001-domain.md)

实现上，Engine 统一修改领域状态，外部副作用在事务提交后执行；新到的消息可通过 Harness inbox 在下一步交给会话。这比只在提示词里要求“记住任务、随时响应”更值得学习。[架构文档](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/007-architecture.md)

产品层面的启发同样直接：只在用户需要行动或已有可用结果时通知；普通运行细节留在任务记录里。官方理念文档把节省人的注意力作为设计依据。[理念文档](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/000-philosophy.md)

### 对 Dravion 的判断

以下是本次对工作区源码和已有报告的静态对照，不是重新运行产品后的验收。候选方案应接入现有本机调度器和平台 Temporal，不建立第二套任务状态权威。

| 对照项 | 已有依据 | 候选补充 |
| --- | --- | --- |
| 任务分派与并发 | [架构 §4](../architecture.md)、[工作树协作报告](2026-11-07-parallel-worktrees.md) | 明确轻量路由职责，避免每次普通交互再启动规划链 |
| 任务消息跟进 | [TaskChat.swift](../../platforms/desktop/Sources/RelayCore/Workforce/TaskChat.swift) 已关联 run、成员、消息顺序和命令身份 | 把外部话题映射到稳定任务，再投递给已有负责人 |
| 执行中插话 | 同文件的 taskChatPredecessor 会等待同一会话运行中或状态未确认的调用 | 按执行器能力提供可验证的消息收件、消费和停止回执；不能把排队显示成已处理 |
| 持久与恢复 | [Scheduler.swift](../../platforms/desktop/Sources/RelayCore/Scheduler.swift) 已有启动对账、epoch 和有界恢复 | 验证设备下线后的等待、重新连接和执行归属 |
| 主动工作与监督 | [值班预算报告](2026-11-03-qr6-duty-budget.md)、[WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift) 已有心跳倡议 | 独立检查产物和任务进展；值班找活与监督现有任务需要分别验收 |

我建议先研究消息直通与异步交互，因为它们直接影响“补一句话能否送达”和“一个长任务会不会挡住其他事”。进展监督排在其后；已有的并发、预算、权限和完成策略应继续复用。

### 三处需要保留判断

2026-11-08 追问补充：用户指出实际可能更耗 token。核对到的[设计文章转载 §7.1](https://offloop.org/zh-CN/learn/exploring-deepseek-super-agent-design)确实报告，Super-agent 用更多缓存读取 token 换取更短、更稳定的完成时间。前一版笔记只提醒不能推导节省比例，没有把这项已报告的代价写清楚。

| 方案 | 每次实验 token（万） | 完成时间 P95（分钟） |
| --- | --- | --- |
| 单 Session＋Subagent 工具，中性提示 | 605 | 29.5 |
| 单 Session＋Subagent 工具，优先委派提示 | 1082 | 29.0 |
| Super-agent，开启直通 | 2323 | 15.7 |
| Super-agent，去掉直通 | 3177 | 15.5 |

数据来自转载中的[实验表格](assets/2026-11-08-superagent-video-learning/experiment-results.webp)；正文将这一开销说明为缓存读取 token，图片标题只写 token。按此口径，Super-agent 为两种单 Session 方案的约 3.84 倍和 2.15 倍，不能把它描述为普遍省 token，也不能将该倍数直接当作总账单倍数。

视频在 03:30–03:33 将路由判断次数下降约 30% 推到 token 同比例下降，混淆了比较对象和口径。直通的收益是同一套 Super-agent 内部由 3177 万降至 2323 万，约减少 26.9%；这不代表低于单 Session。本文未取得原始发布页，实验依据为标明作者的全文转载与其表格，未独立复现实验。

实验每组运行 5 次，约 300 条消息中有约 20 条工作请求，编码由只消耗时间的工具模拟；它衡量调度行为，不能证明真实开发的质量、总费用或 Dravion 的收益。对节省 token 优先的使用方式，我建议简单任务默认直接执行，确定性路由与进程监测用代码完成，需要语义判断时再调用模型；复杂并行任务另行比较每个验收通过任务的总用量。

视频把相关事件的后续投递概括为直通。公开原型的规则更细：订阅到达既有 Ticket 的人工消息跳过 Eval，其他事件仍可能进入评估。学习时应保留事件类型与授权范围，不能理解成所有后续消息一律绕过判断。[领域模型](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/001-domain.md)

对视频最后“谁监督 Watchdog”的提问，我的工程建议是用进程管理器监测存活，用预算、重试上限、任务进展指标和明确升级条件约束干预。避免无限叠加监督 Agent；语义判断也不能代替测试、产物和实际回执。

### Dravion 运行起来是否更省

2026-11-08 再次追问后的判断：单人直接执行有明确减少编排调用的依据，更可能省 token；完整多人流程尚不能判断优于 Super-agent。这是基于当前工作区的静态分析，未运行同模型、同任务、同验收标准的两套系统对照。

省调用的证据在实际执行路径中。[TaskDispatch.swift](../../platforms/desktop/Sources/RelayCore/Workforce/TaskDispatch.swift) 的 dispatchPreparedTask 直接建任务；无协作者时设置 directRoleID，[Scheduler.swift](../../platforms/desktop/Sources/RelayCore/Scheduler.swift) 随后用程序生成单项任务而不调用规划模型。测试阶段调用 workspace.verify，未配置质量检查或复审员工时跳过相应模型调用。

消息路由也有确定性路径：[WorkflowWalk.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkflowWalk.swift) 对明确提及、回复对象及唯一成员等情况直接确定接收者；模糊情况仍交给负责人处理。这里省的是判断接收人的调用，执行员工处理消息仍有用量。

多人模式的代价同样明确。每批工作树合并前都有主理人模型审查；若额外配置质检和复审，还会各调用一次。一个包含两名执行员工、单批完成且全部通过的任务，在规划、两个执行、批审、质检、复审全部启用时有六次执行器调用；每次执行器调用内部可能包含多轮 LLM 请求，六次不能直接换算成 token 倍数。

上下文已有减量设计：[SessionPool.swift](../../platforms/desktop/Sources/RelayCore/SessionPool.swift) 按哈希省略未变的注入块，工作树执行只带当前任务与直接依赖，报告摘要有长度限制。但原生会话仍会保留历史，省略重复注入不等于历史不再产生缓存读取用量；审查还会读取 diff 和测试输出，不能只按提示词摘要估计成本。

因此，我更看好按需派发、单人完成、程序验证的路径；大量小任务都经过多员工与多层审查时，没有更省的保证。当前历史实测是 README 小任务和心跳场景，不可与对方约 300 条消息的模拟实验直接比较。有效比较应统计每个验收通过任务的全部输入、缓存读写、输出及失败重试，并单独看耗时和人工介入次数；本次没有启动付费模型测试。

## 3. 核对边界

学习覆盖全片的逐秒字幕采样及关键画面，并查阅官方原型文档。没有进行音频逐字转写、原型部署或性能复现实验；OCR 存在错字，报告只保留核对后的概括。

本次没有修改产品源码、需求、ADR 或里程碑状态，也未导入第三方源码。候选方向没有被计作 K3 采集器或其他开发阶段的完成。

## 4. 证据

页面确认作者为小白debug，显示发布时间为 2026-11-03 09:26。媒体实测为 468.207 秒、1920×1080，含 HEVC 视频和 AAC 音轨；共抽取 468 个逐秒字幕帧供 OCR 阅读。

[来源与媒体核对记录](assets/2026-11-08-superagent-video-learning/source-verification.json)保存作品 ID、规范地址、媒体指纹及核对方法。未将完整视频、全文字幕或临时媒体签名地址放进仓库。

下面六张图来自原视频，按标注时间抽取，用于核对作者表达；它们不是 Dravion 的功能截图，也不证明原型运行效果。

![原视频关键帧：职责分层、订阅、异步交互、状态与执行环境、监督、原型边界](assets/2026-11-08-superagent-video-learning/video-keyframes.jpg)

## 5. 怎么自己复核

打开[原视频](https://www.douyin.com/video/7703746638380125466)，按表中的时间查看对应解释，再对照官方 README 和领域模型。本次打开的浏览器页面已经关闭，原有浏览器与代理保持原样。

本地证据检查只需 Python 3。以下命令核对来源记录及关键帧存在，不运行产品或调用模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import json
from pathlib import Path
p = Path('docs/reports/assets/2026-11-08-superagent-video-learning')
d = json.loads((p / 'source-verification.json').read_text())
assert d['video_id'] == '7703746638380125466'
assert d['analysis']['subtitle_frames'] == 468
assert (p / 'video-keyframes.jpg').is_file()
print('来源记录与关键帧存在；媒体时长：', d['media']['duration_seconds'], '秒')
PY
```

仅新增学习文档和证据，验证采用来源、文件和引用检查，未运行 npm run verify 或产品构建。

## 6. 参考

学习材料是一条用户指定的视频和官方原型文档；Dravion 对照采用当前工作区，不将已有报告中的历史测试结果当作本次复测。

- [需求与目标](../requirements.md)：G3、R12、R18、R21、R25、R33、R47。
- [架构](../architecture.md)：§4 总 Agent、数字员工、自动化与状态归属。
- [K 个人知识库](../milestones/K-knowledge-base.md)：K3 视频分析的既有规划，本次未改变状态。
- 官方仓库与三份主要文档链接见正文，访问日期均为 2026-11-08。

文件留在现有 desktop/scheduler-visuals 工作区，未提交、未推送；原有改动保持原样。
