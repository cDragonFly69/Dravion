# D 本机终端面板报告

日期：2026-11-09  
范围：R79、R18、R25，D 桌面端本机交互终端，ADR-056  
结论：终端已接入真实本机 shell，按最新要求从右上角展开，显示在聊天输入框下方。

同日续做已经把终端随最终 Release 1.1.0／20261109172244 安装到正式应用，并在最终包复核浅深色布局、真实文件读写、草稿与 shell 跨换页保留及退出清理。最新状态见 [导航与榜单续做报告](2026-11-09-navigation-github-fix.md) 和 [最终终端证据](assets/2026-11-09-navigation-github-fix/completion-terminal-interaction.json)。下文保留首次交付的历史状态与全量测试限制，不将早期调试构建证据改写成 Release 证据。

## 1. 一句话结论

终端已经可以在本机执行命令、切换目录和读写文件。入口位于窗口右上角，展开后显示在输入框下方，收起或切换页面仍保留终端会话和未发送草稿。浅色与深色窄窗口的真实操作已验证。当前交付为已签名的调试构建，本任务没有替换日常使用的安装版。

## 2. 做完了什么

**输入框下方的终端。** 点击右上角终端图标，或者按 Control + 反引号，可展开和收起底部面板。Bot、工作台与会话使用同一个终端工作区；会话详情和文件预览保留原有侧栏。布局在 `platforms/desktop/Sources/Relay/Terminal/RelayTerminalView.swift`，入口在 `platforms/desktop/Sources/Relay/RelayRootView.swift`。

**可以操作本机。** 每个标签启动独立 PTY 和账户登录 shell，支持持续目录、环境变量、中文输入与路径、上下键历史、Tab 补全和 Ctrl+C。新标签优先继承当前终端目录，也可以从目录菜单选择文件夹。会话实现在 `platforms/desktop/Sources/Relay/Terminal/RelayTerminalSession.swift` 与 `RelayTerminalWorkspace.swift`。

**多标签和尺寸调整。** Command+T 新建终端；焦点在终端时，Command+W 关闭当前标签。面板高度可调整，字符行列随尺寸同步；收起面板只隐藏视图，关闭标签和退出应用才回收本终端会话内的前后台作业。原生文本选取、复制、粘贴及字号菜单可用。

**复用终端引擎。** SwiftTerm v1.20.0 的 MIT 源码保留在 `third_party/swiftterm`，Ghostty 用作视觉参考。保留原始文件哈希、许可证和改造说明，应用内携带资源与许可；适配集中在 PTY 信号、文件描述符隔离和进程回收。终端没有注册成 Agent 工具，不改变既有模型调度及文件授权。

## 3. 没做完什么

**原生全量测试仍有时序问题。** 同一轮全量运行有六项调度或本地 HTTP 测试等待超时；这六项独立复跑全部通过，但尚未定位全量运行时超时的根因，因此不宣称原生全量通过。终端专项测试通过，此问题无需用户调整配置；失败名称和复跑结果已保留，供对应测试维护时追查。

**没有覆盖当前安装版。** 本轮完成签名打包与隔离窗口验证，产物位于 `platforms/desktop/release/local-terminal/Dravion.app`。本任务没有执行安装或重启日常应用；日常应用的后续安装变更由其对应任务记录。本报告里的“已验证”指本轮构建。

## 4. 证据

### 测试与交互

终端六项测试全部通过，覆盖真实 TTY、持续目录与环境、中文双宽字符、尺寸同步、Ctrl+C、多标签、子进程清理、失败退出、原生历史／补全／中文组合态，以及宿主文件描述符和信号隔离。该套件耗时 3.775 秒；同轮会话目标报告 94 项通过。原生全量各目标报告 22、94、585、5 项，其中三个已有条件测试跳过，Core 目标有六项超时；独立复跑六项共 0.327 秒通过。

根仓库 `npm run verify` 退出 0，边界、许可、类型检查和 28 个文件的 231 项测试通过，测试耗时 15.17 秒。完整结果摘要见 [测试证据](assets/2026-11-09-local-terminal/test-results.txt)，完整命令与六项名称见 [验证记录](assets/2026-11-09-local-terminal/validation.md)。

真实窗口验证了草稿保留、收起后继续使用原 shell、Bot 与会话页切换、多标签目录继承与环境隔离、Command+W、Control+反引号、Ctrl+C，以及高度从 260 点调整到 300 点再恢复。两次验证应用均正常退出，所属 shell 已消失；本地文件复读及 PID 证据见 [原生交互记录](assets/2026-11-09-local-terminal/native-interaction.json)。中文输入法组合态由 AppKit 输入协议测试验证，未宣称系统拼音候选窗实测。

### 构建

已签名调试构建为 1.1.0，构建号 `20261109123359`。严格深度签名校验退出 0，终端资源包及 MIT 许可均存在。主程序 SHA-256 为 `53d4ed0fd746fb893ac051d58f292b6c48a20e1fafab283eb14b89d4e6fe3e5c`，详见 [构建与来源核对](assets/2026-11-09-local-terminal/build-and-provenance.json)。

应用包和完整构建日志位于忽略目录，可能随构建清理；本报告引用的截图、摘要与核对数据已保存在仓库。未修改既有构建警告，亦未据此宣称无警告构建。

### 截图

以下是实际运行的 AppKit／SwiftUI 窗口截图，使用隔离界面数据和真实本机 zsh，没有发送模型消息。验证副本仅更换应用标识并重新签名，以便与日常应用同时运行；截图分别为 1240×820 点浅色、1020×700 点深色窗口。早期离屏终端渲染出现 AppKit 图层伪影，没有采用为最终外观证据。

![浅色：右上角按钮展开终端，未发送草稿保留在终端上方](assets/2026-11-09-local-terminal/terminal-light.png)

![深色窄窗口：输入框与终端同时可见，真实命令读回中文文件](assets/2026-11-09-local-terminal/terminal-dark-narrow.png)

## 6. 怎么自己复核

前置条件是 macOS 14 或更新版本、项目现有 Xcode／Swift 环境和已准备的桌面依赖。从仓库根运行根验证；原生构建与终端测试按下面的命令执行。测试进程组保留 60 秒硬上限；共享构建目录被其他 SwiftPM 进程占用时会等待，不应并发启动另一轮构建。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests
python3 - <<'PY'
import os, signal, subprocess
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer')
process = subprocess.Popen(['swift', 'test', '--skip-build', '--filter', 'RelayTerminalTests'],
                           env=env, start_new_session=True)
try:
    raise SystemExit(process.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit('终端测试超过 60 秒，已停止测试进程组')
PY
```

打开本轮应用后，点击右上角终端图标，执行 `pwd`，进入一个测试目录并写入文件。收起再展开后用 `pwd` 确认目录仍在；新建第二个标签后关闭它，第一标签应继续运行。不要把收起面板当成停止命令；停止命令使用 Ctrl+C，结束会话使用标签关闭按钮。

## 7. 参考

需求、决策、完成记录与来源登记分别见下列文档。

- [R79 需求](../requirements.md)
- [ADR-056](../decisions.md)
- [D 阶段完成记录](../milestones/D-desktop-client.md)
- [SwiftTerm 来源登记](../source-provenance.md)
- [呈现规范](../reporting.md)

本轮没有提交、推送或切分支，工作保留在 `desktop/scheduler-visuals`。仓库包含其他任务的并行改动，本报告只覆盖本机终端。
