# Bot 排队时切换员工与立即回答

日期：2026-11-07。范围：R62、ADR-049、P／FE 的 Bot 排队交互。

## 一句话结论

已安装并验证。Bot 的待回复卡片可以直接切换员工，也可以让当前员工立即处理这一条消息；原消息保持不变。

## 做完了什么

排队卡片现在显示回答员工、等待原因和两个操作按钮。选择“切换员工”会把原待回复记录交给另一位已启用且支持 Bot 会话的员工，同时更新下方默认回答员工；其他排队消息保持各自的接收人。

“立即回答”只为当前消息临时放开员工工作时间。员工保存的工作时间和下一条消息不受影响；模型时段、模型可用状态、启用状态、调用名额及未确认调用保护继续生效。如果仍有其他阻挡，卡片保留具体原因，并显示“已请求立即回答”。

根因是原排队卡片只有说明文字，宿主也没有修改待回复记录或单条放开工作时间的入口。现在由同一宿主重新读取并校验原记录，复用现有调度器；已预约执行、正在运行、已经结束和未确认结束的调用不能重复启动。切换员工会清除上一位员工的单次时间例外。

## 验证边界

按钮实测使用隔离数据和本地失败执行器，验证了真实控件、调度及持久化行为，没有测试真实模型的回答质量。日常应用原有待回复消息已保留，安装后只检查按钮显示；原有账户或模型权限错误不属于这次修复。

默认并行的仓库验证仍出现四个 Temporal 测试套件初始化超时。独立服务启动探针正常，改为一个测试 worker 后全部通过；没有修改产品或测试逻辑来掩盖超时，也不把默认并行验证记为通过。本项不需要用户确认才能使用。

## 证据

自动化结果和原生实点分别保存，避免把截图当成行为验证。Bot 针对性 20 项通过；原生全量登记 508 项，实际 506 项通过、2 项按原有条件跳过。仓库边界、许可和类型检查通过，串行测试 28 个文件、231 项通过，用时 44.71 秒。

详细命令、五个新增用例和失败记录见 [验证记录](assets/2026-11-07-bot-queue-controls/validation.md)、[测试原文摘要](assets/2026-11-07-bot-queue-controls/test-results.txt) 与 [结构化结果](assets/2026-11-07-bot-queue-controls/test-results.json)。

原生窗口分别点过两个按钮。只读核对确认每条测试消息仍对应原记录、只调用一次、未创建新任务，工作时间未被改写；证据在 [交互与数据检查](assets/2026-11-07-bot-queue-controls/ui-verification.json)。下图为隔离原生窗口展开“切换员工”菜单。

![隔离原生窗口中的排队卡片与员工菜单](assets/2026-11-07-bot-queue-controls/native-menu.png)

浅色、深色及 1020×700 窄窗口均完成离屏检查，两按钮和说明没有截断。离屏图仅证明布局；实点行为由上面的原生窗口和记录检查证明。

![浅色窄窗口的 Bot 排队操作](assets/2026-11-07-bot-queue-controls/light-bot-queue-narrow.png)

已安装版本为 1.1.0，构建号 `20261107213352`。发行包与安装包主程序 SHA-256 一致，严格签名检查通过；哈希、旧版备份位置、源码指纹和八张截图清单见 [构建与证据清单](assets/2026-11-07-bot-queue-controls/manifest.json)。

## 用户怎么自己复核

打开 Bot，找到待回复卡片。选择“切换员工”可以改由另一位员工处理原问题；点击“立即回答”会为这一条临时放开当前员工工作时间。若仍在排队，原因会显示在按钮上方。

开发验证需要本机已安装完整 Xcode 和项目依赖，在仓库执行以下命令。原生脚本会先编译，再对测试进程组执行 60 秒硬超时；仓库验证的结果边界见上一节。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

隔离渲染的可复制命令和仓库串行复核命令保存在 [验证记录](assets/2026-11-07-bot-queue-controls/validation.md)。不要对日常数据目录运行夹具命令。

## 参考

本轮需求和操作边界已写入 [R62](../requirements.md)、[ADR-049](../decisions.md) 及 [桌面端约定](../../platforms/desktop/AGENTS.md)。完整完成记录见 [P 阶段](../milestones/P-personal-butler.md) 和 [FE 阶段](../milestones/E-frontend-integration.md)，复用来源见 [来源登记](../source-provenance.md)。

主要实现为 [Bot 视图](../../platforms/desktop/Sources/Relay/RelayAssistantView.swift)、[Bot 宿主命令](../../platforms/desktop/Sources/RelayCore/Workforce/PersonalAssistant.swift)、[工作宿主](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift) 与 [调度器](../../platforms/desktop/Sources/RelayCore/Scheduler.swift)。

保留原工作区改动，仍在 `desktop/scheduler-visuals` 分支，未提交、未推送。隔离应用已退出，本轮没有启动调试浏览器。完整临时日志随构建目录和临时目录清理，必要结论与截图已保存在本报告的证据目录。
