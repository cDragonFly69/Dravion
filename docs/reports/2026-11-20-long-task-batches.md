# 长程分批任务报告

日期：2026-11-20。范围：R19、R23、R24、R29、R46、R78、R96；ADR-071。

## 1. 当前结论

长程任务已接入现有调度器并安装到本机，可以选择自动逐批推进或逐批确认，在执行计划中控制进度、下载交接材料。正式包隔离验收通过，原有聊天记录与配置已保留。

## 2. 做完了什么

**按批次完成长任务。** 在员工聊天输入 `/goal` 开启任务模式后，可选择“长程自动推进”或“长程逐批确认”，填写有效运行预算。宿主保留用户原始目标，先规划 2–8 个可独立验收的批次；同一员工可以兼任规划和执行。普通任务的默认行为不变。

每批都要运行项目实际配置的测试命令，真实退出码为零、已安排的审查也通过，才能继续。失败、等待回答、预算不足和停止未确认保持原来的暂停或失败状态。预算在步骤之间检查，单次正在进行的调用不因为批次预算耗尽而被突然截断。

**每批有清楚的交接。** 员工长期身份保留，原生执行会话按任务和批次隔离；新批次使用新会话，批内提问与恢复可以续接。计划包含目标、规格修订、批次状态、验收、完成报告、未完成项和恢复提示，来自同一任务记录，没有第二套可写任务库。

工作资料新增“执行计划”，显示批次进度，可以下载 Markdown、修改下一批目标并确认继续。暂停、恢复、回答问题、追加预算和核实外部停止都使用原宿主命令；按当前状态显示操作，确认批次和追加预算不会被一个通用“恢复”按钮替代。

在“补充任务要求”保存的调整会进入后续执行上下文，不会自动解除暂停。每次调用前的计划同时保存到原阶段资料，历史报告按上下文预算有界携带并标注截断；目标和约束装不下时明确拒绝调用。

**入口与原界面保持可用。** 项目只有一项任务时也能展开，首次派单后可以找到对应任务。长程选项在输入框内单独换行，官方厂商默认头像和既有底部布局继续保留。

## 3. 验证边界与未完成项

本轮没有使用真实模型跑数小时任务，验收使用隔离项目、受控执行器和实际本机测试命令。因此已证明派发、批次推进、会话身份和文件流程，不把这些证据当成长期模型质量、Token 节省或服务稳定性的实测。用户不需要提供凭据才能使用已交付功能。

本轮只面向 macOS 桌面入口；Windows 和 Linux 未做实机验收。长程任务暂不与隔离工作树或单人 Goal 循环组合，组合选择会明确拒绝。应用关闭或电脑关机后不承诺继续运行，也没有新增监督模型、定时轮询模型或无限批次。

扩大原生回归时，旧 SwiftUI 的 `readingHistoryStaysPutAndReturningToBottomResumesFollowing` 和 `appendedAndGrowingRepliesFollowWhileReadingOldHistoryStaysPut` 各出现三项滚动断言失败，分别单独重跑仍失败。这些旧界面代码不在本轮修改范围，未把失败删除或改成跳过；本轮不宣称整个原生 UI 测试集通过，用户当前 Electron 界面另行验收，无需用户处理测试环境。

## 4. 证据

单元与集成测试覆盖状态机和边界；桌面 smoke 使用真实 Electron、原生宿主、文件写入与 shell 测试，但模型回复为合成。各集合存在重叠，不相加。

| 验证 | 结果与覆盖 | 证据 |
| --- | --- | --- |
| Workspace 长程任务与原流水线 | 35 项通过；自动两批、人工确认、批内续接、跨批新会话、失败、预算、原用户授权及重启不重放 | [测试记录](assets/2026-11-20-long-task-batches/checks/workspace-runs.log) |
| 原生长程与既有场景 | 19 项通过；旧数据兼容、真实测试门禁、会话池、预算、未知调用、计划截断与原始目标 | [最终原生记录](assets/2026-11-20-long-task-batches/checks/native-final.log) |
| 当前页面控制入口 | 6 项通过；明确确认、未知调用保护、问题回答、正预算追加、宿主拒绝和成功终态 | [控制入口测试](assets/2026-11-20-long-task-batches/checks/plan-controls.log) |
| 桌面类型检查与构建 | TypeScript、前端与 Electron 构建通过；原生 Debug 构建通过 | [最终类型检查](assets/2026-11-20-long-task-batches/checks/typecheck-controls.log)、[最终前端与 Host](assets/2026-11-20-long-task-batches/checks/build-controls.log)、[原生构建](assets/2026-11-20-long-task-batches/checks/build-native.log) |
| 全仓 verify | 91 个文件、1,157 项通过；2 个文件、6 项按原配置跳过 | [最终记录](assets/2026-11-20-long-task-batches/checks/verify-controls.log) |
| 开发界面配合最终原生实现 | 两种推进方式各两批、各两次实际测试；页面点击确认、测试中暂停恢复、原生派发、计划下载、追加要求和资料副本通过 | [完整 smoke](assets/2026-11-20-long-task-batches/development-smoke-controls/result.json)、[实际批次](assets/2026-11-20-long-task-batches/development-smoke-controls/native-batches.json) |
| 最终签名包长程验收 | 原生派单、人工确认、自动两批、暂停恢复、下载计划、追加要求及真实测试全部通过 | [最终包回执](assets/2026-11-20-long-task-batches/delivery-long-task/result.json)、[实际批次](assets/2026-11-20-long-task-batches/delivery-long-task/native-batches.json) |
| 最终签名包窗口回归 | 24 组几何检查通过；三类会话、浅深色、终端、长草稿和 100%–150% 缩放 | [窗口回执](assets/2026-11-20-long-task-batches/delivery-chat-layout/result.json)、[几何记录](assets/2026-11-20-long-task-batches/delivery-chat-layout/chat-bottom-geometry.json) |
| 最终签名包官方头像 | 四家厂商原图、无 Q 版五官、浅深色、减少动态及私人 Bot 动效通过 | [头像回执](assets/2026-11-20-long-task-batches/delivery-avatars/result.json) |
| 本机安装 | 签名和包指纹一致，正常退出并重启，聊天与配置未变 | [安装记录](assets/2026-11-20-long-task-batches/installation.json)、[验收指纹](assets/2026-11-20-long-task-batches/validation.json) |
| 旧 SwiftUI 扩展回归 | 两个滚动测试失败，独立复验仍未通过 | [扩大回归原记录](assets/2026-11-20-long-task-batches/checks/native-wide-initial.log) |

最终安装版本为 `0.1.0 / 20261120012743`，位置 `/Applications/Dravion.app`。构建前后 21,176 项输入指纹一致，严格签名校验通过；[构建记录](assets/2026-11-20-long-task-batches/build-delivery/build.json)与[源码指纹](assets/2026-11-20-long-task-batches/build-delivery/source-after-build.json)永久保存。

2026-11-20 01:33（上海时间）完成安装。安装前后均为 312 条消息、135 项委派、零活动或未确认调用，消息和配置 SHA-256 一致，数据库检查为 `ok`。主程序与原生宿主正常运行，没有调试或夹具参数。旧应用保留在废纸篓，未清空；本次生成的三份候选应用已清理，测试进程及临时数据也已退出删除。

首次桌面验收发现了单项项目任务无法展开，已修复；其余两次失败分别来自测试在会话切换完成前打开面板、以及展开了交付报告而非计划资料。失败诊断与清理回执保留在 `development-smoke`、`development-smoke-2`、`development-smoke-3`。初次通过记录为 `development-smoke-4`；随后发现控制入口只存在于旧项目页，已补齐当前计划页面，并以实际按钮点击重验。`development-smoke-controls` 使用初次 Release 包的最终原生宿主配合当前前端，完整正式包另行验收；初次包 `build/` 不用于安装。

第二次签名包 `build-final/` 的长程和头像专项通过；窗口脚本在 900×640 两次失败，原始证据保留于 `packaged-chat-layout`、`packaged-chat-layout-recheck`。原因是标题换行的测量晚于窗口尺寸更新，原测试先滚动，再增加了 40 像素顶部留白。输入框始终位于窗口内，但取样时滚动距离还差 40 像素。

窗口脚本改为等待实际布局稳定后主动滚到底部，保留原几何与可点击断言；同一个包的 24 组验收全部通过，见 [稳定布局复验](assets/2026-11-20-long-task-batches/packaged-chat-layout-settled/result.json)。未因此改动聊天布局代码或放宽成功标准。为使最终源码、验证脚本和交付包一致，重新构建 `build-delivery/`，其后的正式包验收和安装记录作为最终证据。

实际界面的长程选项与底部发送操作完整可见，员工使用官方图标。以下截图来自最终签名包的隔离验收。

![长程模式与完整输入框](assets/2026-11-20-long-task-batches/delivery-long-task/long-task-composer-light.png)

逐批确认时，计划页显示进度和可编辑的下一批目标；补充要求不会代替确认。

![计划页确认下一批](assets/2026-11-20-long-task-batches/delivery-long-task/long-task-plan-paused.png)

## 5. 怎么自己复核

在已有测试命令的项目中打开一位员工的聊天，输入 `/goal` 和需要完成的目标，选择长程方式及预算后发送。任务出现在侧栏“项目群聊”的项目下；打开任务后点击“生成文件”，在“执行计划”查看进度、确认下一批或暂停恢复。这里也可以保存补充要求、下载计划和核对阶段资料。

本轮自动测试需要已安装项目依赖、Xcode 和本机 Electron。以下命令在仓库根执行，所有模型执行均使用隔离夹具，原生测试进程由脚本限制为 60 秒。

```sh
timeout -k 5 60 npm test -w @dravion/desktop-client -- test/workspace-runs.test.ts
python3 platforms/desktop/Scripts/test.py --filter 'LongTaskTests|ScenarioTests' --locked --log .build/long-task-recheck.log
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT=/tmp/dravion-long-task-recheck node apps/desktop-client/scripts/smoke-electron.mjs --long-task
```

## 6. 参考与来源

学习依据是小石谈记（AI版）的[原作品](https://www.douyin.com/video/7703863811018607882)及 OpenAI Cookbook 的 [ExecPlan 文档](https://github.com/openai/openai-cookbook/blob/main/articles/codex_exec_plans.md)。实际核对作品页、章节和分布采样画面；没有完整听写音轨。永久保留[无签名来源摘要与媒体指纹](assets/2026-11-20-long-task-batches/reference.json)，媒体仅在临时构建目录中，不随报告分发。

实现复用现有 `RelayScheduler`、`RelaySessionPool`、`WorkspaceRuns`、工作资料和队列。参考视频不成为本仓指令，没有复制第三方运行时代码。需求见[需求记录](../requirements.md)，决策见 [ADR-071](../decisions.md)，阶段完成记录见 [DSH](../milestones/DSH-local-first.md#long-task-batches-20261120)和 [H](../milestones/H-autonomous-employees.md#long-task-batches-20261120)，复用范围见[来源登记](../source-provenance.md)。

代码保留在原 `desktop/scheduler-visuals` 工作区，保留已有改动；未提交或推送。
