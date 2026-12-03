# WorkBuddy 自动打开与任务派发

日期：2026-11-06。范围：R18、R26、R29，桌面端 WorkBuddy App 连接。

## 1. 当前结论

WorkBuddy 自动打开、恢复窗口、派发任务和接回结果已完成实机验证，新版已安装并正常启动。原任务连续三轮均只新增一条消息，最终签名版也通过最小化后的续接；旧应用副本和编译缓存已清理。

## 2. 已完成的修改

**先准备再派发。** 检测连接和执行入口共用 `prepare`，最多启动或重新打开一次 WorkBuddy，等待页面、输入框及模型出现。恢复隐藏／最小化窗口后再次读取，检测连接与任务执行互斥。读取结果仍走不抢前台的 `snapshot`。

**按完整目录选择项目。** 新任务通过系统文件框输入完整目录，核对路径输入、文件框导航及首页项目。文件框可能不在 Electron 的 `AXWindows` 中，因此同时读取 `AXFocusedWindow`；系统文件列表只保留控件，不遍历大目录的全部文件。

**确认输入，只发送一次。** 输入前检查焦点，粘贴后核对完整草稿，发送前检查项目、模型和原轮次。发送按钮暂未启用时等待状态改变；AX 动作回执不明确时不做第二次点击。发送后仍要求新增的用户消息与原文一致，结果连续两次稳定才接收。

**失败可辨认。** 安装缺失、启动失败、页面未就绪、已有系统对话框、目录无效或路径确认失败都有独立错误。准备失败不写发送意图；原消息已经可能发送的恢复失败继续保留原调用和项目锁，不新建替代任务。

实测补齐了系统文件框的按键通道：只有确认对应面板存在且 WorkBuddy 在前台时使用系统事件，普通消息仍定向发送。剪贴板缺少已声明的 UTF-16 数据时，由同项 UTF-8 原文等价编码保存；其他无法读取的格式仍明确停止。正文读取按节点排除作者和耗时标签，不误删正文里的同样文字。

全量回归还暴露共享子进程启动器会继承其他调用的管道，导致读不到输入结束。现在使用 `POSIX_SPAWN_CLOEXEC_DEFAULT`，只传递本次显式设置的标准输入输出。确定性测试先复现失败，修复后通过，并恢复默认并行全量测试通过。

## 3. 实机与自动测试

WorkBuddy 版本为 5.9.3，当前模型为 DeepSeek-V4.1-Flash。测试使用独立临时项目，消息只要求返回标记，不让模型调用工具、读写文件或访问网络。没有恢复或重发日常业务任务。

冷启动前确认 WorkBuddy 主进程已退出，`RelaySmoke workbuddy-send` 自动拉起应用。早期文件框、剪贴板和并行回归失败均保留在[失败与修复记录](assets/2026-11-06-workbuddy-automation/initial-failures.txt)。发送前失败没有新增消息；没有通过放宽时限、重发已发送消息或模拟成功取得验收结果。

最终 `python3 Scripts/test.py` 默认并行执行退出 0：22 项桥接、47 项界面、389 项核心测试通过，整个测试进程组仍限制 60 秒。`npm run verify` 退出 0，28 个文件、231 项测试通过。覆盖启动一次、窗口延迟、目录校验、文件框剪枝、准备失败不发送、恢复失败保留 pending、正文和剪贴板兼容、子进程管道隔离。见[验证摘要](assets/2026-11-06-workbuddy-automation/verification.txt)。

自动测试不替代真实派发。下面各场景均使用本机 WorkBuddy 验收，三轮都在同一任务内，最后 pending 已清除。

| 场景 | 实际结果 | 证据 |
| --- | --- | --- |
| 首次完整派发 | 返回 FIRST_OK | [首轮输出](assets/2026-11-06-workbuddy-automation/first-turn.txt) |
| 原任务续接 | 返回 SECOND_OK，用户消息总数为 2 | [轮次核对](assets/2026-11-06-workbuddy-automation/two-turns.json) |
| 关闭主窗口 | snapshot 报窗口缺失；prepare 约 3.16 秒重新打开原任务 | [恢复结果](assets/2026-11-06-workbuddy-automation/reopen.json) |
| 最终签名桥最小化续接 | 返回 SIGNED_OK，总共 3 条用户消息 | [签名版轮次和哈希](assets/2026-11-06-workbuddy-automation/signed-roundtrip.json) |
| 安装后检测连接 | 显示已连接、验收任务及当前模型，未发送消息 | [连接卡片摘录](assets/2026-11-06-workbuddy-automation/installed-probe.txt) |

下面是真实签名桥完成第三轮后的窗口截图，已裁去无关历史任务侧栏。

![最终签名版接回第三轮回答](assets/2026-11-06-workbuddy-automation/signed-turn.png)

## 4. 安装和清理

已将 1.1.0／`20261106201603` 安装到 `/Applications/Dravion.app` 并启动。主程序、桥、小组件的 SHA-256 和严格签名校验见[安装记录](assets/2026-11-06-workbuddy-automation/artifact.json)。安装前调度器为 0 执行、0 排队、0 等待，历史暂停任务保持暂停。

安装验证后移除了 `release/` 中的 6 个应用副本、`.build/` 和本轮临时验收目录，总计约 4.06 GB（删除前 `du` 分配空间口径，不等于 APFS 可用空间即时增量）。清单见[清理记录](assets/2026-11-06-workbuddy-automation/cleanup.json)。源码、永久证据和日常用户数据保留；下次构建需要重新编译。

## 5. 验证边界

本轮验证限于这台 Mac 的 WorkBuddy 5.9.3。自动化仍要求屏幕解锁、WorkBuddy 已登录及 Dravion 已获辅助功能权限；不会代答客户端权限或登录确认。不可见旧任务、同名任务歧义和界面结构不兼容会明确报错。

WorkBuddy 不向连接器上报本次 token 用量，用量保持“未上报”，不能解释为零消耗。轮次结束依赖界面信号及连续两次稳定读取，不等于官方 API 的完成事件。本轮短消息验收未验证所有长任务或未来客户端版本。

## 6. 复核入口

在已登录 WorkBuddy、Dravion 已具备辅助功能权限且屏幕解锁的前提下，可以先退出 WorkBuddy，再在 Dravion 的 WorkBuddy 连接卡片点“检测连接”，应自动打开并显示当前页面和模型。派发测试须用独立项目，首次任务和续接均应只新增一条用户消息。

安装校验可直接执行以下命令。重新跑测试需要本机 Xcode 和既有项目依赖；缓存已清理，会先重新构建。

```sh
/usr/libexec/PlistBuddy -c 'Print CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
```

## 7. 参考

实现位于 `platforms/desktop/Helpers/WorkBuddyBridge/main.swift`、`Preparation.swift`、`Sources/RelayCore/WorkBuddyApp.swift` 和 `ProcessRunner.swift`。阶段证据见 [D 完成记录](../milestones/D-desktop-client.md)，源码复用与接口依据见 [来源登记](../source-provenance.md)。本轮保留 `desktop/scheduler-visuals` 分支及工作区已有改动，未提交、推送或修改用户凭据。
