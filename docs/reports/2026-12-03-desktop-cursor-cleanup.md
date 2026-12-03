# 桌面残留鼠标图标清理

日期：2026-12-03。范围：用户反馈的桌面悬浮鼠标图标，本机维护。

## 结论

桌面上的鼠标图标已清除。它来自 ChatGPT 的电脑操作辅助程序，是虚拟鼠标指示，并非 Tavro 的操作按钮。

## 处理结果

通过系统窗口列表和单窗口截图确认，图标属于 `ChatGPT Computer Use` 的 `Software Cursor` 窗口。辅助程序标识为 `com.openai.sky.CUAService`，窗口置顶层级为 102，与用户截图一致。

系统隐藏请求被辅助程序拒绝，随后通过 macOS 正常退出该辅助程序。退出后的同次检查中已没有虚拟鼠标，Tavro 保持原进程和原窗口。稍后独立复查确认辅助程序没有重新运行，桌面仍有 Tavro 窗口。

这次处理清除了当前残留窗口，没有修改 Tavro 产品代码。以后再次使用电脑操作工具时，工具仍可能重新启动并显示虚拟鼠标，本次不作永久关闭承诺。

## 证据

以下证据来自本机真实窗口检查，仅证明图标归属与本次清理结果。

- [处理前窗口归属](assets/2026-12-03-desktop-cursor-cleanup/before.json)：辅助程序 PID 18311，虚拟鼠标窗口 107783；Tavro PID 26299，窗口 111461。
- [隐藏请求未被接受](assets/2026-12-03-desktop-cursor-cleanup/after-hide.json)：保留失败结果。
- [正常退出回执](assets/2026-12-03-desktop-cursor-cleanup/after-quit.json)：`quitAccepted: true`、`cursorVisible: false`，Tavro 进程和窗口标识未变。
- [独立复查](assets/2026-12-03-desktop-cursor-cleanup/verification.json)：`helperPids: []`、`cursorVisible: false`。此时 Tavro 为 PID 44854、窗口 111510；本次处理没有重启或替换 Tavro，不推定其他操作造成的进程变化。

操作脚本的 Node 语法检查、四份 JSON 解析和改动空白检查通过。仓库门禁执行一次，仍在 `git merge-base origin/main HEAD` 失败；[原始输出](assets/2026-12-03-desktop-cursor-cleanup/gate.txt)已保存，不宣称整仓检查通过。本次没有产品源码变更或重新构建。

下图只截取了该辅助程序的虚拟鼠标窗口。

![已定位的虚拟鼠标](assets/2026-12-03-desktop-cursor-cleanup/cursor-before.png)

## 自行复核

在本机普通终端执行下面的只读命令。`cursorVisible: false` 表示检查时屏幕上没有该图标；脚本不启动浏览器或操作 Tavro。

```sh
/usr/bin/osascript -l JavaScript /Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-12-03-desktop-cursor-cleanup/cursor-window.jxa.js inspect
```

## 参考

操作脚本保存在[证据目录](assets/2026-12-03-desktop-cursor-cleanup/cursor-window.jxa.js)，正常退出前会核验 PID 对应的应用标识。完整记录见 [OT 阶段](../milestones/OT-desktop.md#desktop-cursor-cleanup-20261203)。
