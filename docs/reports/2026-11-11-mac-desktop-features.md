# U6 Mac 新壳功能接入报告

日期：2026-11-11。
范围：U 阶段第 10 节，Mac 终端、额度、刘海、听写、Widget 与会话浏览器接入。
结论：Mac 新壳已接入本轮功能，最终开发签名包通过隔离交互验收。

## 1. 一句话结论

现在可以在保留 OpenMausBot 原页面与头像的新壳里使用本机终端、查看额度、设置刘海面板，并让当前员工在授权范围内读取或操作浏览器。最终 Mac 应用包已经构建并通过包内交互验证。真实账户联网读数、麦克风识别和系统 Widget 添加尚未实测，Windows 本轮没有继续补齐。

## 2. 做完了什么

本轮把原 Mac 服务接到共用前端，使用同一份业务状态。新增操作从聊天顶栏和“Dravion 功能”进入，原有聊天、头像自定义及浅深色切换继续可用。

**本机终端。** 顶栏可展开输入框下方的终端，支持目录、多标签、收起和高度调整。刷新页面或切换聊天保留 shell 与输出，关标签和退出应用会回收其进程。实现见[终端界面](../../apps/desktop-client/renderer/terminal.tsx)与[原生终端服务](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopTerminals.swift)。

**额度与账户设置。** 新增“额度与用量”页面，可以刷新读数、选择显示账户和查看任务消耗，详细账户设置仍使用原生窗口。它复用旧客户端的 APIUse Store；本轮截图使用明确标注的隔离样例。实现见[设置界面](../../apps/desktop-client/renderer/desktop-settings.tsx)与[额度服务](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopUsage.swift)。

**刘海面板。** 新壳可启停、展开和恢复面板位置，原面板的会话、员工和任务导航返回新壳。原生窗口的启停、键盘响应和导航回调已验证。实现见[桌面组件服务](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopCompanion.swift)。

**会话浏览器。** 员工可读取当前会话页面，写操作需要交还控制权；人工接管、导航、折叠和关闭会撤销旧权限。独立浏览器不继承其他会话的作用域，密码字段禁止填入。实现见[浏览器窗口](../../apps/desktop-client/electron/browser.ts)及其[真实页面验收](../../apps/desktop-client/test/browser-electron.fixture.ts)。

**听写与 Widget 桥。** 输入框接入原 Apple Speech 服务，取消后迟到的授权不会启动录音。应用包包含同组签名的原生 helper 和 Widget，以及原有数据发布服务。实现见[听写服务](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopDictation.swift)与[打包签名脚本](../../apps/desktop-client/scripts/macos-sign.mjs)。

## 3. 没做完什么

下面这些状态没有用界面截图或交叉构建替代实测。本轮不需要额外审批，限制已留在能力声明和阶段记录中。

**真实账户与录音。** 隔离验收主动拒绝真实账户窗口、模型调用和录音，因此尚未确认实际联网读数及听写质量。自行实测时，先正常退出占用同一数据目录的旧客户端，再打开新壳；听写需要在系统弹窗授予相应权限。

**系统 Widget 与公证。** 数据桥、资源与开发签名已检查，但本轮没有安装应用、在系统图库添加 Widget 或进行公证。系统添加需要用户安装后在 macOS“编辑小组件”中操作，当前包仍是开发签名包。

**尚未接入的能力。** 系统屏幕预览、通用电脑控制和实时语音通话没有对应的新壳宿主实现；浏览器下载与转录因缺少同步撤权通知而未开放。这些需要继续开发，当前没有用户设置可以开启。

**Windows。** 用户选择本轮先补 Mac，因此 Windows 的终端、额度、刘海、听写和 AI 浏览器仍未补齐；安装、凭据存储与进程取消也需要 Windows 实机验证。

## 4. 证据

验证使用临时数据和固定回复，没有调用真实模型。截图、关键输出与哈希都保存在本报告同名的 assets 目录，可独立于构建目录查阅。

### 测试

最终测试结果如下，完整结论行见[验证摘录](assets/2026-11-11-mac-desktop-features/validation-output.txt)，统计与进程清理见[验证摘要](assets/2026-11-11-mac-desktop-features/validation.json)。

| 范围 | 结果 |
| --- | --- |
| 新客户端 | 234 项通过，0.616 秒；类型检查与构建通过 |
| 新原生宿主 | 25 项通过，2.492 秒 |
| 旧客户端回归 | 895 项通过，分四个测试运行记录 |
| 根仓库 verify | 482 项通过，22.78 秒；边界、许可与类型检查通过 |
| 最终应用包 | [基础交互 10 组](assets/2026-11-11-mac-desktop-features/packaged-baseline.json)、[新增功能 14 组](assets/2026-11-11-mac-desktop-features/packaged-mac-features.json)、[原生协议 7 组](assets/2026-11-11-mac-desktop-features/packaged-native-smoke.json)通过 |
| 浏览器工具 | [真实页面 10 组](assets/2026-11-11-mac-desktop-features/browser-tool-smoke.json)通过 |

旧客户端首轮有两项测试报 `.locked`；对应 suite 的 22 项定向复测和随后完整回归均通过。本轮没有修改锁实现，偶发原因尚未定位；失败用例名称与原始错误保留在验证摘录中。

### 构建

可用产物为 [Dravion.app](../../apps/desktop-client/release/mac-arm64/Dravion.app)，版本 0.1.0，构建号 20261111112802，arm64。外层应用、原生 helper 与 Widget 同属 Apple Development 签名，App Group 和资源校验通过；完整哈希及随包许可数量见[打包验证](assets/2026-11-11-mac-desktop-features/macos-package-verification.json)。

### 截图

下图来自最终应用包的真实窗口与 PTY，终端中的验证输出来自实际键盘输入。深色版本也已[留存](assets/2026-11-11-mac-desktop-features/terminal-dark.png)。

![浅色界面下的真实终端](assets/2026-11-11-mac-desktop-features/terminal-light.png)

额度页面使用固定样例验证布局、刷新及账户选择，不代表真实账户余额。下图为深色版本，另有[浅色截图](assets/2026-11-11-mac-desktop-features/quota-light.png)。

![深色额度与用量页面](assets/2026-11-11-mac-desktop-features/quota-dark.png)

刘海面板图由测试中的真实 NSPanel 内容 view 抓取，证明原生视图渲染；它不证明系统 Widget 注册。[桌面组件设置页](assets/2026-11-11-mac-desktop-features/companion-dark.png)来自最终应用包。

![原生刘海面板](assets/2026-11-11-mac-desktop-features/native-companion.png)

浏览器另存了[包内会话入口](assets/2026-11-11-mac-desktop-features/session-browser.png)与[实际工具页面](assets/2026-11-11-mac-desktop-features/browser-tool-page.png)。前者显示空白页和作用域状态，读写动作与撤权结果以真实页面验收为准。

## 6. 怎么自己复核

在这台 Mac 上，依赖和应用包已经准备好，可直接运行下方两条验收。每条会创建临时数据、启动最终应用包、保存截图，并在结束后关闭本次窗口及子进程；无需账户密钥，不影响正在使用的旧客户端。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" DRAVION_SMOKE_OUTPUT="$PWD/.build/self-review-baseline" node scripts/smoke-electron.mjs
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" DRAVION_SMOKE_OUTPUT="$PWD/.build/self-review-mac" node scripts/smoke-electron.mjs --mac-features
```

每组应返回 passed，并完成 process exit and fixture cleanup。换机器复核需 macOS 14 或更新的 Apple Silicon Mac、项目依赖和应用包；重新构建还需 Xcode、xcodegen、原执行器资源及开发签名证书，具体命令见[客户端 README](../../apps/desktop-client/README.md#打包)。

## 7. 参考

实现、用例、命令和包哈希均可从下面的记录继续追溯。完整原始日志留在构建目录，可随构建目录清理；关键证据已复制到本报告目录。

- [U 阶段第 10 节完成记录](../milestones/U-universal-desktop.md#10-mac-功能续作完成记录)。
- [需求 R82、R79、R48、R18、R13 与 G3](../requirements.md)，以及 [ADR-061](../decisions.md)。
- [源码来源登记](../source-provenance.md)与[来源校验](assets/2026-11-11-mac-desktop-features/source-verification.json)。

工作留在已有 desktop/scheduler-visuals 分支，保留原工作区改动。本轮未提交、推送或安装覆盖旧应用；测试启动的终端、浏览器、原生宿主和开发服务均已退出。
