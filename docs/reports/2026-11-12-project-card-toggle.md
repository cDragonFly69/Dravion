# 项目卡片整块点击与安装版更新

日期：2026-11-12。范围：R65、R66、R82；U 阶段的项目会话侧栏与 macOS 安装交付。

## 1. 一句话结论

项目卡片现在可以通过图标、名称和空白区域收起或展开，键盘操作也有效。新版已经替换安装并正常重开，原有数据保留。

## 2. 做完了什么

**整块卡片可点击。** 原先只有小箭头切换列表，卡片主体只选中项目。现在二者共用原来的展开状态；从其他会话切过来时，选中效果不会把刚收起的列表重新打开。

**操作保持独立。** 点击子任务继续打开原任务，折叠后再展开仍保留当前任务。右键菜单、新建按钮与箭头各自处理自己的操作；Enter 和空格键与鼠标行为一致。没有子列表的卡片和图标栏保持原来的选择行为。

**安装版已更新。** 已安装版本为 0.1.0，构建号 `20261112162117`，位置是 `/Applications/Dravion.app`。替换前保存旧应用备份，安装器只替换应用包，没有修改数据目录；安装位置复验完成后，日常主程序及原生宿主正常重开。

前一轮 Bot 技能接入和重复工作优先自动化的原则也包含在这个包内。构建、卡片验收与技能轨迹回归均复用现有脚本执行，卡片专项以后可直接重跑。

## 4. 证据

验证使用临时项目和真实 Electron 窗口，没有向日常聊天发送测试消息。卡片专项记录了 24 次状态检查，包含连续点击、跨会话选中、键盘、子任务、右键菜单与浅深色外观。

| 验证 | 结果 |
| --- | --- |
| 侧栏 DOM 测试 | 36 项通过，其中新增 8 项卡片回归 |
| 桌面客户端 | 320 项测试通过，类型检查通过 |
| 根仓库 `npm run verify` | 568 项测试通过；边界、许可、架构检查和类型检查通过 |
| 完整 macOS 包 | 构建成功，严格签名检查通过 |
| 卡片 Electron 专项 | 开发产物、签名包、安装位置各 7 项检查通过 |
| 包内技能轨迹回归 | 5 项检查通过，包含四次工具调用的关联及浅深色展示 |

原始结论行见[命令与测试摘要](assets/2026-11-12-project-card-toggle/validation.txt)。完整临时日志位于 `.build/project-card-toggle/`，随构建目录清理；关键结论、图片与结果已经复制到本报告的证据目录。

安装后的浅色展开状态如下，任务列表在项目卡片下方显示。

![浅色展开](assets/2026-11-12-project-card-toggle/project-card-expanded-light.png)

安装后的深色收起状态如下，当前项目仍被选中。

![深色收起](assets/2026-11-12-project-card-toggle/project-card-collapsed-dark.png)

另外两种状态可查看[浅色收起](assets/2026-11-12-project-card-toggle/project-card-collapsed-light.png)与[深色展开](assets/2026-11-12-project-card-toggle/project-card-expanded-dark.png)。逐次点击结果保存在[卡片检查记录](assets/2026-11-12-project-card-toggle/project-card-checks.json)，安装位置的退出与清理结果见[安装复验](assets/2026-11-12-project-card-toggle/installed-checks.json)。

安装包和验收包的 `app.asar`、原生宿主摘要一致，构建前后记录的 2594 份源码没有变化，见[源码核对](assets/2026-11-12-project-card-toggle/source-checks.json)及[安装记录](assets/2026-11-12-project-card-toggle/install.json)。旧应用备份位置也在安装记录中。四个调试端口均已关闭，所有隔离窗口与临时数据已清理，见[清理记录](assets/2026-11-12-project-card-toggle/debug-cleanup.json)。

技能回归使用此前真实 Pi 工具回执在新包中回放，证明原生宿主与界面接线；没有重新请求在线模型，也不表示此前服务商的 401 已解决。原始工具链及在线模型边界仍以[技能接入报告](2026-11-12-bot-skill-autonomy.md)为准。本轮只验收 macOS 安装版。

## 6. 怎么自己复核

打开安装版，在“项目群聊”中找到有多个任务的项目，依次点击图标、名称和空白处。列表应每次切换一次，选中的任务保持不变；右键只打开菜单，卡片聚焦后 Enter 和空格键也能切换。

在已安装依赖的本仓库中，可以直接运行同一份隔离验收。脚本结束后自动关闭测试窗口并清理临时数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=.build/project-card-review \
node apps/desktop-client/scripts/smoke-electron.mjs --project-card
```

## 7. 参考

实现位于 [Sidebar.tsx](../../third_party/openmausbot-ui/src/components/Sidebar.tsx)，回归测试位于[侧栏测试](../../apps/desktop-client/renderer/sidebar-workspace.test.tsx)与[卡片自动验收脚本](../../apps/desktop-client/scripts/smoke-project-card.mjs)。上游补丁说明和当前摘要已同步，完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md)的“项目卡片整块点击与安装完成记录”。

本轮保留 `desktop/scheduler-visuals` 分支和全部已有及并行改动，没有提交、推送或新建工作树。
