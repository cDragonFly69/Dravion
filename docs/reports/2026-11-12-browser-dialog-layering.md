# 浏览器遮挡应用弹窗修复

日期：2026-11-12。范围：R82、R59；U 阶段的应用弹窗、浏览器右栏和主题背景。

## 1. 一句话结论

已修复右侧网页盖住“应用”弹窗的问题。应用和设置弹窗现在完整显示，关闭后恢复原网页、标签和输入内容，深色模式也不会露出白色底块。当前安装版已通过隔离窗口验证。

## 2. 做完了什么

**弹窗完整可见。** 复用 OpenMausBot 已有的原生视图遮挡检测，让浏览器与应用弹窗、设置、菜单和 HTML dialog 共用同一规则。模态背景覆盖整个窗口；即使卡片本身不碰到右栏，网页也不能穿过遮罩。

**关闭后恢复浏览。** 弹窗只暂停网页显示，保留标签、地址及页面内输入。最后一个弹窗关闭后才恢复；真正关闭浏览器仍释放页面。被遮挡页面的旧 Agent 授权会撤销，恢复显示不会自动恢复旧授权。

**深色背景一致。** 浏览器底层改用现有主题颜色，消除网页暂时隐藏后露出的白块。应用的布局、字体和配色体系沿用现有组件。

## 4. 证据

所有截图来自隔离的真实 Electron 窗口，使用本地测试网页，没有使用用户聊天或真实模型。截图验证弹窗呈现，独立浏览器测试另行检查原生视图确实隐藏、页面没有销毁、旧授权不能复活。

| 验证 | 结果 |
| --- | --- |
| 仓库 `npm run verify` | 50 个测试文件、560 项测试通过；边界、许可、架构清单和类型检查通过 |
| 桌面客户端 | 21 个测试文件、312 项测试通过；TypeScript 检查通过 |
| 原生浏览器回归 | 13 项检查通过，包含遮挡期间新增标签、调整尺寸、输入保留和撤权 |
| 完整签名包 | 基础 smoke 11 项、弹窗专项 6 项通过 |
| 当前安装版 | 弹窗专项 6 项通过，包含浅色、深色、搜索输入、嵌套弹窗和退出清理 |

原始摘要见 [测试结果](assets/2026-11-12-browser-dialog-layering/test-summary.json)、[原生浏览器检查](assets/2026-11-12-browser-dialog-layering/native-browser-checks.json)、[包内基础回归](assets/2026-11-12-browser-dialog-layering/packaged-baseline-checks.json)、[包内弹窗回归](assets/2026-11-12-browser-dialog-layering/packaged-ui-checks.json)及[安装位置复验](assets/2026-11-12-browser-dialog-layering/installed-ui-checks.json)。本次使用的 8 个调试端口均已关闭，见[清理记录](assets/2026-11-12-browser-dialog-layering/debug-port-cleanup.json)。

浅色安装版中，右侧网页已正确让出弹窗和遮罩。

![浅色应用弹窗](assets/2026-11-12-browser-dialog-layering/applications-light.png)

深色安装版中，弹窗内容完整，右栏底色与主题一致。

![深色应用弹窗](assets/2026-11-12-browser-dialog-layering/applications-dark.png)

设置弹窗也使用同一显示规则：[浅色截图](assets/2026-11-12-browser-dialog-layering/settings-light.png)、[深色截图](assets/2026-11-12-browser-dialog-layering/settings-dark.png)。

独立验证包为 0.1.0，构建号 `20261112142706`，通过严格签名检查。安装位置复验使用构建 `20261112141825`；两者的界面与 Electron 壳 `app.asar` 摘要相同，都是 `256fb6829bdef1a30da337f6f5a220c05ec3b5dbfee8b45e90bb3ded23272fcb`。完整信息见[构建记录](assets/2026-11-12-browser-dialog-layering/build-info.json)。本轮实机覆盖 macOS，未以这些结果代替 Windows 实机验证。

## 6. 怎么自己复核

在已安装依赖的本仓库中，使用下面的命令运行安装版隔离验收。脚本创建临时数据和本地网页，结束后自动关闭测试窗口并清理，不向日常会话发送消息。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=.build/browser-dialog-review \
node scripts/smoke-electron.mjs --browser-overlays
```

人工复核时，先打开右侧浏览器，在网页输入框里输入文字；再打开“连接应用”或设置，检查弹窗右缘、关闭按钮和搜索框。关闭弹窗后，原网页和输入应保持原样。

## 7. 参考

实现和完整完成记录分别位于 [U 阶段](../milestones/U-universal-desktop.md)、[共用遮挡 Hook](../../third_party/openmausbot-ui/src/hooks/use-native-view-obscured.ts)、[浏览器界面](../../apps/desktop-client/renderer/browser.tsx)和[原生浏览器控制器](../../apps/desktop-client/electron/browser.ts)。复用来源与修改摘要已更新到[来源登记](../source-provenance.md)和[上游补丁记录](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

本轮保留了工作区已有及并行改动，在既有 `desktop/scheduler-visuals` 分支完成，未提交。
