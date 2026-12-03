# R80 会话协作、员工暂停与消息队列报告

日期：2026-11-10

范围：R80／ADR-058，D、E、FE 阶段的会话协作与运行控制

结论：已完成实现、原生窗口验收和日常应用更新。

## 1. 一句话结论

普通会话现在可以安排明确授权的员工协作，并在原会话接回结果。员工全局暂停、输入框上方的消息队列，以及输入后切换为发送的交互已经可用。新版已安装启动，本次证据覆盖隔离执行器和真实原生窗口。

## 2. 做完了什么

**在原会话协作。** 当前员工通过 route 提出分工，宿主校验本轮用户授权并持久保存。当前调用释放项目后协作者才执行，全部结束后只续接一次原会话汇总；后续消息继续等待。每轮最多两位协作者，不增加常驻路由模型。实现见 [ConversationRouting.swift](../../platforms/desktop/Sources/RelayCore/Workforce/ConversationRouting.swift)。

**暂停员工的所有工作。** 暂停会阻止该员工的新调用，并取消其所有会话和项目中的当前调用；已经完成的步骤与排队消息保留。确认原调用结束后才能继续，其他员工可独立完成的项目步骤继续执行。标题控制指定员工，输入框按当前会话实际参与员工控制，避免 @ 其他员工时停错人。实现见 [EmployeePause.swift](../../platforms/desktop/Sources/RelayCore/EmployeePause.swift)。

**继续输入并排队。** 执行中空输入显示暂停，有文字或附件时显示发送。发送后消息出现在输入框上方，只有尚未开始的完整消息可以移除；暂停期间仍可排队。空回车不会触发暂停，草稿、附件与输入历史沿用原组件。实现见 [ConversationQueue.swift](../../platforms/desktop/Sources/RelayCore/Workforce/ConversationQueue.swift) 和 [WorkbenchShared.swift](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchShared.swift)。

**显示实际发言人。** 验收中发现协作者头像正确，但名字沿用了当前私聊员工。已改为逐条根据消息作者解析姓名；DeepSeek 的协作回复现在显示 DeepSeek。改动见 [WorkbenchPeople.swift](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchPeople.swift) 与 [本次续接差异](assets/2026-11-10-conversation-routing-queue/continuation-author-fix.diff)。

## 3. 没做完什么

**真实模型联合执行未实测。** 本次没有向真实 Codex、DeepSeek 账号发送协作任务。隔离执行器验证了路由、取消和汇总的宿主行为，但不能证明模型一定会主动使用 route，也不覆盖外部账号、额度与服务可用性。这部分需以账号可用时的一次明确协作任务复核。

**原生全量未重跑。** 本次运行了与改动有关的定向测试和仓库验证，没有重新运行全部原生测试，也没有改变此前全量测试的未完成结论。完整复核仍需在具备原生全量前置条件的环境运行项目原有测试脚本。

## 4. 证据

### 测试与构建

最终定向测试包含界面 15 项、核心 95 项；另有前一轮调度 20 项，之后未再修改调度代码。测试进程均设 60 秒硬上限，以下数字按实际执行口径列出。

| 验证 | 结果 | 进程耗时 | 证据 |
| --- | --- | --- | --- |
| 原生定向 | 110 项通过 | 14.450 秒 | [结果原文](assets/2026-11-10-conversation-routing-queue/final-targeted-results.txt) |
| 调度回归 | 20 项通过 | 10.322 秒 | [结果原文](assets/2026-11-10-conversation-routing-queue/scheduler-results.txt) |
| npm run verify | 29 文件、242 项通过；边界、许可、类型检查通过 | 17.430 秒 | [结果原文](assets/2026-11-10-conversation-routing-queue/final-repository-results.txt) |
| Swift 测试构建 | 通过 | 5.830 秒 | [构建记录](assets/2026-11-10-conversation-routing-queue/final-build-result.json) |
| Release 打包 | 通过 | 212.322 秒 | [打包记录](assets/2026-11-10-conversation-routing-queue/final-bundle-result.json) |

安装版本为 1.1.0，构建号 20261110145137。发行包和安装包的主程序 SHA-256 一致，严格深度验签通过；两个 QA 副本重签名前后的机器代码一致。909 个登记构建输入在打包和安装检查时均未变化，详见 [安装预检](assets/2026-11-10-conversation-routing-queue/install-preflight.json)、[安装记录](assets/2026-11-10-conversation-routing-queue/installation.json) 和 [签名结果](assets/2026-11-10-conversation-routing-queue/installed-signature.txt)。

### 原生窗口

截图来自发行包派生的原生 QA 应用，使用合成消息、隔离数据和可取消的等待执行器；连接指向不可执行真实任务的测试配置。它们证明实际按钮、键盘、队列与作者显示，不作为真实模型执行证据。

浅色窗口中，输入文字后右侧按钮变为发送，待处理消息位于输入框上方。

![浅色：执行中输入新消息，队列位于输入框上方](assets/2026-11-10-conversation-routing-queue/final-light-send.jpg)

深色窗口中，暂停确认后显示继续入口，原请求和后续消息保留。

![深色：员工暂停后保留请求与队列](assets/2026-11-10-conversation-routing-queue/final-dark-paused.jpg)

协作者与原负责人各自显示正确姓名。汇总和后续消息结束后，队列及输入框暂停按钮消失。

![深色：实际作者正确，执行完成后队列消失](assets/2026-11-10-conversation-routing-queue/final-dark-complete.jpg)

浅深色共 15 项操作检查通过，正式安装后另核对 4 项控件状态。两组执行记录均证明唯一协作者、唯一汇总、原线程续接及后续消息顺序，见 [界面检查](assets/2026-11-10-conversation-routing-queue/ui-checks.json)、[浅色执行核对](assets/2026-11-10-conversation-routing-queue/final-light-execution-checks.json)、[深色执行核对](assets/2026-11-10-conversation-routing-queue/final-dark-execution-checks.json) 和 [正式控件检查](assets/2026-11-10-conversation-routing-queue/installed-ui-checks.json)。

### 安装与数据

更新前没有正在执行、排队或未确认的调用。旧应用正常退出并保留回退包，新版已启动；本次 QA 进程全部退出，未启动调试浏览器，见 [清理记录](assets/2026-11-10-conversation-routing-queue/qa-cleanup.json)。

替换前后 164 条消息、47 项委派和 29 项任务的内容摘要保持，23 份输入历史的内容摘要也一致。旧版退出时输入历史的字节摘要已经变化，内容基线取自旧版退出后、替换应用前。

启动后的连接配置与员工档案摘要有变化；旧基线未保留逐字段值，因此不声称全部设置完全相同，也未手工写回这些配置，详见 [数据比较](assets/2026-11-10-conversation-routing-queue/data-comparison.json)。

姓名测试辅助代码的读取限制、一次截图工具错误，以及执行器结束日志与宿主落盘之间的观察时序，均保留在 [完整验证记录](assets/2026-11-10-conversation-routing-queue/validation.md)。没有把失败尝试写成通过。

## 6. 怎么自己复核

本次环境为 macOS 27.2、Xcode 27.2。以下命令要求项目的 Node、Swift 依赖和 sidecar 已准备好，并在可运行原生窗口测试的桌面会话中执行；复核脚本会重新构建、运行两组定向测试和仓库验证，每个测试进程组硬限 60 秒，不发送真实模型请求、不更新安装包。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-conversation-routing-queue/recheck.py
codesign --verify --deep --strict --verbose=2 /Applications/Dravion.app
```

在已安装应用的员工私聊中可查看标题处的暂停按钮。实际使用时，明确要求当前员工与指定同事协作；执行期间输入新消息，检查发送后入队、暂停后保留、继续后顺序处理。此操作会产生真实模型调用，不属于上方脚本的隔离测试。

## 7. 参考

本次只更新 R80 的交付状态，不扩大 D、E、FE 整个阶段的完成声明。

- [需求 R80](../requirements.md) 与 [ADR-058](../decisions.md)。
- [D 完成记录](../milestones/D-desktop-client.md)、[E 完成记录](../milestones/E-digital-workforce.md)、[FE 完成记录](../milestones/E-frontend-integration.md)。
- [实现不变量](../../platforms/desktop/IMPLEMENTATION.md)、[来源登记](../source-provenance.md)、[源码摘要](assets/2026-11-10-conversation-routing-queue/source-sha256.json)。
- [呈现规范](../reporting.md) 与 [证据文件校验表](assets/2026-11-10-conversation-routing-queue/evidence-sha256.json)。

保留原分支 desktop/scheduler-visuals 和工作区已有改动，未提交、推送或创建工作树。完整构建日志、QA 副本和中间夹具留在临时／构建目录，随这些目录清理；本报告使用的证据已另存于仓库。
