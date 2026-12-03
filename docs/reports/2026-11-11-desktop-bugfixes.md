# 桌面客户端缺陷修复报告

日期：2026-11-11。范围：R82 的桌面安装版缺陷修复与安装后复验。

## 1. 一句话结论

上一轮巡检确认的 8 个问题已经修复，并通过安装后的真实 Electron 窗口、原生宿主和仓库测试。最新版构建号是 `20261111180028`，已安装到 `/Applications/Dravion.app` 并保持打开。

## 2. 做完了什么

**员工状态。** 员工页现在明确区分“已启用”“已暂停”“已停用”，并增加暂停接单和恢复接单操作。暂停会写入原宿主的全局员工状态，原先“配置启用”和“当前可接单”混在一起的问题已消除。

**通知。** 主窗口现在只放行通知权限，摄像头、麦克风、定位、剪贴板和屏幕等网页权限仍全部拒绝。设置页通知开关已可用，被系统阻止时的说明也改为系统通知设置，不再错误指向浏览器站点设置。

**额度账户。** 同名额度账户会自动追加“账号 1、账号 2”等稳定序号。实际账户额度页已确认三个 `DeepSeek · Claude Code` 余额可以区分。

**会话标题。** 当消息以“线程链接 + 后续指令”开头时，标题只使用链接标签；多行消息只使用首行。UsageLedger 缓存版本升到 11，旧标题会重新扫描。实机中的“继续完成任务你好 继续完成任务”已变为“继续完成任务你好”。

**项目路径。** 项目列表把用户主目录压成 `~`，完整路径保留在悬浮提示中，路径从左侧开始并正确省略，不再两端被裁切。

**用量首次读取。** 打开“额度与用量”且监控已开启时，会自动开始读取一次。手动重新读取仍保留，用于刷新或失败后重试。

**浏览器地址栏。** 地址栏恢复可见背景、边框和聚焦描边，占位文字改为“搜索或输入网址”，输入内容左对齐。相关最大化、全屏和错误提示也补齐了中文。

**设置本地化。** 账户、外观、主题、语言与输入、从 Grok Bot 迁移、通知以及语音配置提示等残留英文已翻译，常见设置页在简体中文下不再混排整段英文。

## 3. 没做完什么

Windows 实机仍未验证。共享界面和逻辑已通过 macOS 与隔离测试，但不能据此证明 Windows 10／11 的通知、安装和进程行为。

Mac 包仍未公证，系统小组件添加到桌面的实际操作也没有在本次修复中重新验收。它们不影响本轮 8 个问题的修复结论，但仍是发布前的平台边界。

## 4. 证据

安装版直接对 `/Applications/Dravion.app` 运行回归和基础 smoke，均使用临时 fixture，没有调用真实模型。回归覆盖中文化、通知提示、浏览器地址栏、项目路径、员工暂停/恢复和用量自动读取；基础 smoke 覆盖启动、两轮聊天、历史重载、头像、浅深色和浏览器标签。

| 检查 | 结果 |
| --- | --- |
| 安装版专项回归 | 5 项功能检查和进程/数据清理通过 |
| 安装版基础 smoke | 9 项用户可见行为和进程/数据清理通过 |
| 包内原生协议 smoke | 7 项通过，未调用真实模型 |
| 原生宿主单元测试 | 43 项通过，6 个 suite，2.853 秒 |
| 会话标题定向测试 | 4 项通过，包含链接标题和缓存版本 |
| 桌面工作区 | 15 个文件、288 项测试通过 |
| 仓库总验证 | 44 个文件、536 项测试通过，耗时 17.73 秒 |

安装包的 `app.asar` SHA-256 为 `4b8349e694b83665ba6cc9eb3cd5056224516c28a8630dcac01a574aa728bf9b`，原生宿主为 `dfee784265c6ab087006c525bb5ce1a6ac8e40e9136bcf6d1f83c39580469537`。安装前后签名校验通过，替换前活跃调用为 0，业务数据未被安装器修改。

机器可读结果见 [回归检查](assets/2026-11-11-desktop-bugfixes/regression-checks.json)、[安装结果](assets/2026-11-11-desktop-bugfixes/install-result.json)、[原生 smoke](assets/2026-11-11-desktop-bugfixes/native-smoke.json)和[总验证摘要](assets/2026-11-11-desktop-bugfixes/validation.md)。

![安装版浅色主界面](assets/2026-11-11-desktop-bugfixes/installed-home-light.png)

![安装版深色聊天](assets/2026-11-11-desktop-bugfixes/installed-chat-dark.png)

## 5. 怎么自己复核

应用已经打开。可以直接进入“Dravion 功能 → 员工”检查暂停接单，进入“额度与用量 → 账户额度”查看同名账户序号，再进入“会话用量”检查链接标题。

命令行可重新核对安装包：

```sh
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar
codesign --verify --deep --strict /Applications/Dravion.app
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/bugfix-recheck \
  node scripts/smoke-electron.mjs --regression-fixes
```

## 6. 参考

阶段完成记录见 [U 阶段第 14 节](../milestones/U-universal-desktop.md#14-缺陷修复完成记录2026-11-11)。主要改动位于 `apps/desktop-client/renderer/people.tsx`、`desktop-settings.tsx`、`desktop-usage.tsx`、`controls.tsx`、`styles.css`、`apps/desktop-client/electron/main.ts`、`apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift`、`platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopUsage.swift`、`platforms/desktop/Sources/Relay/APIUse/Usage/UsageLedger.swift` 和 `third_party/openmausbot-ui/src/locales/zh.json`。

上一份安装包保存在 `/Users/dragonfly/Library/Application Support/Dravion Backups/20261111-180117-bugfixes-final/Dravion-before-bugfixes.app.zip`。中间备份已移入废纸篓。按仓库约定未提交、未推送，保留 `desktop/scheduler-visuals` 分支和全部既有改动。
