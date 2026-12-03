# U 员工多会话与双栏记录页

日期：2026-11-16。范围：R19／R29／R66／R82／R92，续接 2026-11-15 的员工多会话要求。

## 1. 一句话结论

员工聊天现在支持新建多个独立会话。“会话”按钮打开占据窗口主要空间的双栏页面：左侧列出当前员工的全部会话，点击后右侧显示对应历史，并能直接继续聊天。源码、签名包和隔离窗口验收均已完成，本轮未替换当前正式安装。

## 2. 做完了什么

**双栏查看。** 打开会话页后，员工导航让出空间，左侧固定会话列表，右侧保留原聊天界面。历史按原分页加载，消息、附件和输入框使用同一套组件；切换会话不会关闭列表。“返回员工”恢复导航并保留当前聊天。界面位于 `apps/desktop-client/renderer/EmployeeConversations.tsx`，原 `ChatView.tsx` 只增加容器挂点。

**新建与查找。** 聊天顶部和会话页左侧均可新建，列表支持搜索、最近活动排序、当前项和进行中状态。新建过程中阻止重复点击，失败显示原错误并允许重试；未创建成功时保留旧会话。样式位于 `apps/desktop-client/renderer/employee-conversations.css`。

**独立保存与继续。** 消息和草稿分别恢复，后台回复仍写回发起调用的会话，其他员工的列表不混入。重新点击员工、刷新界面后保留已选会话。Host 按员工串行处理创建与切换，修复并发创建返回另一条会话身份的问题；原线程、调用、存储和执行权限继续复用。

## 4. 证据

验证摘要已保存到[verification-summary.json](assets/2026-11-16-employee-conversations/verification-summary.json)。下表耗时包含命令启动；所有后端测试命令均使用 60 秒进程组硬上限。

| 验证范围 | 结果 | 耗时 |
| --- | --- | --- |
| Host 与投影 | 219 项通过，覆盖独立会话、续聊、归属拒绝、并发和失败后继续 | 1.04 秒 |
| 桌面模块全量 | 423 项通过、5 项原有跳过 | 16.16 秒 |
| 聊天界面回归 | 85 项通过，含会话页、草稿保留与加载后选择恢复 | 1.50 秒 |
| 员工侧栏回归 | 47 项通过 | 2.18 秒 |
| `npm run verify` | 边界、53 项来源许可、架构、辅助测试、类型检查和 689 项测试通过 | 20.07 秒 |

桌面类型检查通过。旧简洁导航和首次加载会把副会话改回主会话，两次原始失败摘录保存在[prior-regressions.json](assets/2026-11-16-employee-conversations/prior-regressions.json)；最终回归覆盖了这两个入口。

UI／Host 构建耗时 16.28 秒，最终打包耗时 53.76 秒，签名严格检查通过。Mac ARM64 包版本为 0.1.0，构建号 20261115172108；完整 ASAR／原生宿主摘要和签名命令见[build.json](assets/2026-11-16-employee-conversations/build.json)。

最终包的五组业务流程、渲染检查和进程清理全部通过，见[result.json](assets/2026-11-16-employee-conversations/result.json)。[布局和会话结果](assets/2026-11-16-employee-conversations/conversations.json)记录宽窗口左侧 280px、右侧 1160px；800×640 窗口仍保持左右两栏。[渲染诊断](assets/2026-11-16-employee-conversations/renderer-diagnostics.json)中的页面、控制台和接口错误均为空。

截图来自实际 Electron 签名包，消息由隔离夹具生成，没有调用真实模型或使用私人聊天。此证据覆盖 Mac ARM64，不代替 Windows 实机验收。

![浅色双栏会话页：左侧选择，右侧查看历史并继续聊天](assets/2026-11-16-employee-conversations/employee-conversations-light.png)

[查看深色页面](assets/2026-11-16-employee-conversations/employee-conversations-dark.png)和[窄窗口中的历史续聊](assets/2026-11-16-employee-conversations/employee-conversations-narrow.png)。

## 6. 怎么自己复核

在已安装仓库依赖的本机 checkout 中执行以下命令。需要 Node.js 22+、Python 3；窗口复核使用本轮生成的 Mac ARM64 包，以临时数据启动，完成后自动关闭并清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-16-employee-conversations/run-check.py notices 60 npm run test:notices -w @dravion/desktop-client
python3 docs/reports/assets/2026-11-16-employee-conversations/run-check.py verify 60 npm run verify
env -u DRAVION_NATIVE_HOST \
  DRAVION_SMOKE_BINARY="$PWD/apps/desktop-client/.build/employee-conversations/package/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
  DRAVION_SMOKE_OUTPUT="$PWD/.build/employee-conversations-review/ui" \
  node apps/desktop-client/scripts/smoke-electron.mjs --employee-conversations
```

使用时进入任一普通员工聊天，点“新建会话”或“会话”。在左侧来回选择两段聊天，右侧应切换到各自的原始记录；输入未发送草稿再切换，返回时草稿仍在。

原始构建日志和独立 App 位于 `apps/desktop-client/.build/employee-conversations/`，会随构建目录清理。报告中的截图、验证摘要、[代码补丁](assets/2026-11-16-employee-conversations/source.patch)和[源码指纹](assets/2026-11-16-employee-conversations/source-fingerprints.json)已保存到报告资产目录。

## 7. 参考

需求、实现边界和逐项命令可从以下记录追溯。本轮沿用已有 OpenMausBot 前端和 Dravion 宿主，没有导入新执行器或消息存储。

- [U 阶段完成记录](../milestones/U-universal-desktop.md#employee-conversations-20261116)
- [目标与需求](../requirements.md)及 [ADR-061](../decisions.md)
- [源码来源登记](../source-provenance.md)

改动保留在 `desktop/scheduler-visuals`，未提交或推送。工作区既有及并行修改保留；生成的架构清单反映当前工作区，不把其他任务的 DSH 改动归入本次功能。
