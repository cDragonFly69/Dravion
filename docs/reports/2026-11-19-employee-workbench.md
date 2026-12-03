# 员工状态、会话交接与账号额度

## 结论

约定的前三项功能已完成并更新到本机 Dravion：可以查看员工实际工作、预览并交接选定消息、查看共用账号额度。Mac 签名安装包的两种宿主验收均已通过。

## 做完了什么

员工列表的状态行和聊天顶部状态按钮可以打开“工作与额度”。工作状态与最近公开进展来自既有调用记录，区分运行、排队、等待和执行未确认；点击“打开工作会话”回到实际发起工作的会话。现有 Q 版头像和整行聊天入口保持。

聊天顶部新增“交接”。选择消息、接收员工和后续要求后，先查看完整发送正文，确认后进入接收员工的独立会话。界面最多选择 20 条消息，正文最多 48 KB；超限明确报错。附件和私有记忆不随交接转移，目标员工沿用自己的项目和权限。

聊天顶部、工作卡及交接选人区显示额度。“Dravion 功能”的“模型与连接”新增额度账号选择和保存，明确关联客户端实际登录的账号。只有显式绑定且提供方匹配的账号才能显示读数；共用同一账号的员工共用一份额度，运行占用按员工去重。未知、过期、停用、读取失败和用尽分别呈现，没有新增抓取器或轮询。

交接复用原会话、持久队列与发送去重。重复确认、宿主重启、已收件但响应丢失均有回归；源消息或目标配置变化会要求重新预览。状态与额度共用一条快照订阅，员工数量增加不会新增对应数量的事件连接。

## 本批边界

本批实现此前约定的前三项。并排展示多个会话、跳转原生应用同一会话仍属于后续两项，没有计入完成。

额度提供方沿用现有可核验的 Codex、Claude 连接映射；其他类型、未绑定账号或未上报读数显示未知。你的现有连接没有绑定额度账号，需要在“模型与连接”中选择实际登录账号后保存；没有自动替你猜测或修改。由独立 Claude 账号档案管理的连接继续使用该档案入口。交接选择器展示当前已载入的最近消息，附件需要在目标会话另行提供。

实机验收在 macOS 完成。执行器、消息与额度使用隔离样例，没有调用付费模型或把样例额度当作真实订阅余额；Windows 没有在本轮进行实机验收。

## 证据

以下测试覆盖消息归属、状态判断、账号映射、交接边界及现有聊天行为。后端测试命令均有 60 秒硬超时，具体命令与输出结论见[验证记录](assets/2026-11-19-employee-workbench/verification.json)。

| 检查 | 结果 |
| --- | --- |
| 状态、额度、交接与两种 Runtime 专项 | 6 文件、77 项通过 |
| 桌面全部测试 | 761 项通过、29 项条件跳过 |
| 全仓 `npm run verify` | 1,030 项通过、6 项条件跳过；边界、许可、架构、类型检查通过 |
| 聊天通知回归 | 354 项通过 |
| 侧栏回归 | 47 项通过 |
| 额度 DOM、绑定保存与键盘交互 | 10 项通过 |
| 桌面类型检查与构建 | 通过 |

签名包版本为 0.1.0，构建号为 20261119205436。21,146 个登记输入在构建期间保持一致，严格深度验签通过；见[构建回执](assets/2026-11-19-employee-workbench/build.json)和[输入摘要清单](assets/2026-11-19-employee-workbench/source-inputs.json)。

已安装到 `/Applications/Dravion.app` 并启动。安装前后 310 条消息、134 项任务和配置摘要一致，数据库检查为 `ok`；主进程与原生宿主正常运行且没有调试参数。旧版保留于本轮废纸篓备份目录，测试候选副本已清理。详见[安装记录](assets/2026-11-19-employee-workbench/installation-final.json)。

同一签名包分别在原生宿主与新工作区宿主上走完账号绑定、重载、选择消息、预览、确认及目标会话执行。两组均有 8 项检查通过、无渲染异常；页面、进程和临时数据均已清理。见[原生宿主回执](assets/2026-11-19-employee-workbench/native/result.json)、[新工作区回执](assets/2026-11-19-employee-workbench/workspace/result.json)及各目录的 `fixture-cleanup.json`。

额度组件另有独立[键盘和窄屏验收](assets/2026-11-19-employee-account-quota/smoke.json)，证明 Enter 打开、Escape 关闭并恢复焦点，以及 360px 下不横向溢出；这组组件证据不替代上述真实安装包验收。

连接设置的[额度账号绑定截图](assets/2026-11-19-employee-workbench/native/employee-quota-binding-light.png)来自最终安装包。最后实机配置核对发现用户尚无显式绑定，已补上该入口后重新构建、重跑两组验收并更新安装；最终包以本报告中的构建号为准。

浅色工作卡直接展示原调用与共用账号，图中读数明确标为隔离样例。

![员工工作与账号额度](assets/2026-11-19-employee-workbench/native/employee-status-quota-light.png)

深色交接页左侧选消息、右侧选接收员工与要求。完整正文在下一步预览；[浅色预览](assets/2026-11-19-employee-workbench/native/employee-handoff-preview-light.png)和[800×640 窄窗口](assets/2026-11-19-employee-workbench/native/employee-handoff-narrow.png)也已核对。

![选择交接材料](assets/2026-11-19-employee-workbench/native/employee-handoff-selection-dark.png)

首次视觉检查发现文件栏展开后标题与工具按钮重叠，已改为按聊天容器宽度换行，最终包的几何检查为 `overlap=false`。新增 schema 后架构清单检查提示过期，已通过仓库脚本重新生成并完整复验。现有 Socket 监听器警告及构建体积提示未造成失败，没有屏蔽它们。

## 怎么复核

先在“Dravion 功能”的“模型与连接”中为 Codex／Claude 连接选择实际登录的额度账号并保存。打开员工聊天，点击状态查看工作和额度，再通过“交接”选择一条消息、另一位员工和后续要求。预览阶段不会启动目标员工，确认后才会投递。

在本仓库依赖已安装、本机已安装此版本的前提下，下面两次运行使用隔离数据，不改变正式聊天。每次结束都会关闭本次启动的测试程序。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-employee-workbench-native \
node apps/desktop-client/scripts/smoke-electron.mjs --employee-workbench

DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-employee-workbench-workspace \
node apps/desktop-client/scripts/smoke-electron.mjs --employee-workbench
```

## 参考

范围追溯到 R19／R20／R29／R77／R78／R82／R92／R96；外部交互参考与仓内复用边界记入[源码来源](../source-provenance.md)。没有导入 Dimo 或 Agent Frontdesk 的运行引擎。

实现入口为[员工状态](../../apps/desktop-client/renderer/EmployeeActivity.tsx)、[交接界面](../../apps/desktop-client/renderer/EmployeeHandoff.tsx)、[交接宿主](../../apps/desktop-client/host/employee-handoff.ts)及[额度组件](../../apps/desktop-client/renderer/EmployeeAccountQuota.tsx)。完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md#employee-workbench-20261119)；DSH 的其余迁移目标仍按原计划单独验收。
