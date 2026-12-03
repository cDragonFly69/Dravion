# 侧栏空闲状态与执行动画

日期：2026-11-25。范围：R29／R53／R82／R89。

## 1. 一句话结论

已安装并重新打开新版。正式窗口的空闲员工只显示“空闲”；执行时保留头像光环，并在对应行右侧显示加载转圈。原来的粗蓝色思考等级状态条保持。

## 2. 做完了什么

空闲副标题去掉上一轮结果、消息摘要和“暂无进行中的工作”。历史详情仍在原会话中，暂停、停用、排队、待确认和连接中断继续显示真实状态。

加载转圈复用现有员工执行状态与 Lucide 图标，只在存在真实运行工作时显示。停止、结束或连接中断后移除；减少动态、窗口失焦和离屏沿用统一动效策略。头像、点击、重命名和模型提示沿用原组件。

## 3. 没做完什么

本次请求没有剩余事项。运行效果使用隔离执行器验证，没有为了验收向真实模型发送消息。

## 4. 证据

侧栏组件 92 项测试、状态投影 6 项测试及桌面类型检查通过。整仓校验最终为 144 个文件、1,892 项测试通过，10 项按原配置跳过；记录分别为[侧栏](assets/2026-11-25-sidebar-activity/sidebar-tests.log)、[状态](assets/2026-11-25-sidebar-activity/activity-tests.log)、[类型](assets/2026-11-25-sidebar-activity/desktop-typecheck.json)和[整仓](assets/2026-11-25-sidebar-activity/repository-verify.json)。各套件存在覆盖重叠，不相加统计。

首次校验要求刷新架构清单，刷新后一次既有插件进程测试启动时 PID 读数为 0；单独复核及完整重跑通过，没有修改插件代码。[原失败](assets/2026-11-25-sidebar-activity/repository-verify-plugin-startup.log)与[最终日志](assets/2026-11-25-sidebar-activity/repository-verify.log)保留。

四组签名包窗口验收通过，包括[侧栏与会话](assets/2026-11-25-sidebar-activity/sidebar-window/result.json)、[工作区](assets/2026-11-25-sidebar-activity/workspace-authority/result.json)、[输入与思考控件](assets/2026-11-25-sidebar-activity/composer-controls/result.json)、[长任务](assets/2026-11-25-sidebar-activity/long-task/result.json)。动画通过两次计算样式的旋转矩阵变化验证；另检查正确行归属、头像光环、减少动态、失焦和停止后移除。

下面两张图来自包内真实 Electron 窗口，数据为隔离夹具，分别展示浅色运行与深色空闲。正式应用另经辅助功能树和截图目视核对，8 个员工副标题均为“空闲”，见[实际窗口观察](assets/2026-11-25-sidebar-activity/installed-observation.json)。

![浅色运行行右侧转圈](assets/2026-11-25-sidebar-activity/sidebar-window/sidebar-running-light.png)

![深色空闲行](assets/2026-11-25-sidebar-activity/sidebar-window/sidebar-idle-dark.png)

已安装 `0.1.0 / 20261125145927`。4,247 个构建输入前后一致，严格签名通过，安装版与验收包一致；382 条消息、171 项分工以及配置、知识库和附件摘要全部保留。[构建](assets/2026-11-25-sidebar-activity/package/build.json)、[安装记录](assets/2026-11-25-sidebar-activity/installation.json)和[进程及端口清理](assets/2026-11-25-sidebar-activity/cleanup-verification.json)均可复核。

## 6. 怎么自己复核

打开已安装的 Dravion 查看左侧员工列表。正常发送任务时，对应行右侧出现转圈；回复结束后恢复“空闲”。点击输入框模型入口，仍可看到已恢复的粗蓝色思考等级条。

本机已安装仓库依赖时，可运行以下验证。窗口命令使用隔离数据，并自动关闭自己的进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:sidebar -w @dravion/desktop-client
npm run verify
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-sidebar-review \
node apps/desktop-client/scripts/smoke-electron.mjs --employee-conversations
```

## 7. 参考

改动复用原状态投影和动画门控，没有增加状态存储或运行依赖。

- [需求](../requirements.md#sidebar-activity-20261125)、[阶段记录](../milestones/U-universal-desktop.md#sidebar-activity-20261125)、[源码来源](../source-provenance.md)。
- 界面逻辑：`apps/desktop-client/renderer/EmployeeActivity.tsx`；上游行布局：`third_party/openmausbot-ui/src/components/Sidebar.tsx`。
- 样式：`apps/desktop-client/renderer/employee-workbench.css` 与 `apps/desktop-client/renderer/interaction-effects.css`。
- [源码审查与摘要](assets/2026-11-25-sidebar-activity/source-review.json)。

保留工作区已有改动，未提交或推送。旧应用由安装器保留在废纸篓备份目录，未清空废纸篓。
