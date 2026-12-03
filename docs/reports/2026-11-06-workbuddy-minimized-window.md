# WorkBuddy 新建任务失败（E_UI_CHANGED）修复

日期：2026-11-06。范围：R18（桌面端 WorkBuddy App 直连）。

## 1. 一句话结论

这次失败的原因是 WorkBuddy 主窗口被最小化了，消息没有发出。修好后的新版已经装好，可以直接在 Dravion 里点“从失败处继续”。

## 2. 发生了什么

任务「补齐第二期 A 核对发回的三处会话页问题」换给 WorkBuddy · 工程师后，两次新建任务都在 7～8 秒后报 E_UI_CHANGED（18:40 和 18:47）。两次都停在发送之前：任务登记里这条任务的标题为空，也没有待确认的回合，所以 WorkBuddy 里不会有重复任务。

逐步实测后，问题落在“粘贴后核对草稿”这一步：
- WorkBuddy 主窗口当时处于最小化状态（`AXMinimized = true`）；
- 桥接程序只做了“激活应用”，应用到了前台，但最小化的窗口不会自动恢复，按键没有窗口接收，粘贴落空；
- 辅助功能仍能读到界面，所以前面几步都正常，直到核对等满约 7 秒，最后报出笼统的“页面未进入预期状态”。

修复前在同样的状态下试过 ⌘V、单个字母键和系统事件通道的 ⌘V，都没有进入输入框。手动恢复窗口后再粘贴，1705 字的全文逐字对上。

## 3. 改了什么

桥接程序在输入前先把 WorkBuddy 的任务窗口恢复回来：取消隐藏、取消最小化、提到最前，等窗口就绪再输入。每次按键前也会检查窗口没有被重新最小化。

万一仍没粘进去，现在报的是能看懂的原因，不再报 E_UI_CHANGED：
- `E_PASTE_FAILED`：内容没有粘贴进输入框，消息没有发出；
- `E_WINDOW_HIDDEN`：窗口被最小化或隐藏，Dravion 没能恢复，消息没有发出。

两条提示都会写明处理后从失败处继续即可。这条规则已记入 `platforms/desktop/AGENTS.md` 的 WorkBuddy 条目。

## 4. 没做完什么

修复后没有让真实任务重新发一次，因为那会以你的名义在 WorkBuddy 里新建任务并消耗额度。请你在 Dravion 里对这个任务点“从失败处继续”，看 WorkBuddy 是否被恢复到前台并收到消息。

测试草稿用过一次你的剪贴板，结束后已经恢复。WorkBuddy 窗口现在是恢复状态，首页草稿已清空。

## 5. 证据

在窗口被最小化的状态下，用新版桥接源码按原流程实测了“激活、聚焦输入框、粘贴并严格核对”，全程没有按发送。结果如下，原始输出在 `assets/2026-11-06-workbuddy-minimized-window/after-fix-minimized-paste.txt`：

```text
minimized=true ready=false
activate ok ready=true front=com.tencent.workbuddy.mac
view=home project=选择工作空间
paste verified: draft chars=1705 equal=true in 1.5s
draft after clear: empty
```

失败事件的时间、窗口状态和修复前的对照实验记在 `assets/2026-11-06-workbuddy-minimized-window/diagnosis.txt`。没有附整屏截图，因为截图里有你其他应用的内容。

全量 385 项原生测试中，第一次只有 Codex 计时测试 `gracefulTimeoutKeepsItsTimeoutReason` 超时，单独重跑通过，它和本次改动无关。WorkBuddy 相关的 27 项测试全部通过，新增的两个错误码都有各自的说明。

新版构建号是 20261106185849，替换了 20261106162919。`codesign --verify --deep --strict` 通过，校验和如下：
- 主程序 `Relay`：`f317ee1bdab623552ca72e204540ae28ab671b122c3aa64c6acfe799899c5bb1`
- `sidecars/workbuddy-bridge`：`ff67f67d2dfdece504f6be86b0ed8883633dc15d6fc88e07edd422a7f6807691`

本机仍只有 `/Applications/Dravion.app` 一个应用，打包目录已删除。

## 6. 用户怎么自己复核

1. 在 Dravion 里打开这个任务，点“从失败处继续”。
2. 想复现原问题，可以先把 WorkBuddy 最小化到程序坞，再让 Dravion 给 WorkBuddy 派一项新任务。WorkBuddy 应该自己弹回前台并收到消息。

## 7. 参考

- 修复：`platforms/desktop/Helpers/WorkBuddyBridge/main.swift` 的 `restoreWindow`、`windowReady`、`activate`、`paste`
- 错误说明：`platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift` 的 `explain`
- 测试：`platforms/desktop/Tests/WorkBuddyBridgeTests/WorkBuddyBridgeTests.swift`
- 完成记录：`docs/milestones/D-desktop-client.md` 末节
