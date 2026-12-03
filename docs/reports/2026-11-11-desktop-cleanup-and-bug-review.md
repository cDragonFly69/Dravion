# 桌面安装清理与实机巡检报告

日期：2026-11-11。范围：R82 的本地安装收尾、旧产物清理和最新 Mac 客户端实机巡检。

更新：本文列出的 8 个问题已在同日的[桌面客户端缺陷修复报告](2026-11-11-desktop-bugfixes.md)中修复并重新安装。本文保留当时的巡检状态，用于追溯问题发现过程。

## 1. 一句话结论

旧应用副本、旧构建和旧系统登记已经清掉，只保留最新安装版，应用目前仍打开在主聊天页。启动、聊天、终端、额度和绝大多数页面可正常使用，但巡检发现了 8 个可复现问题，其中最需要先修的是员工暂停状态不一致、通知功能不可用和额度账户无法区分。

## 2. 做完了什么

**旧应用与旧产物已清理。** 仓库内 9 个 `release`、`.build` 和 `dist` 目录，以及备份中的 3 个旧 App 和 1 个旧 App 压缩包，共约 22 GB，已移到专用废纸篓目录。最新安装版、`RelayNative` 用户数据和 `AppGroup` 备份没有删除。

**系统只保留最新入口。** 61 个初始 App/框架路径、55 个 Widget 扩展和后续 16 个 LaunchServices 缓存路径已经注销；旧 Widget 进程已停止。现在只有 `/Applications/Dravion.app` 的 Widget 登记。

**最新版已实机打开。** 主窗口、会话、员工、项目、知识库、收件箱、后台工作、自动化、浏览器、模型与连接、调度设置、GitHub、额度与用量、桌面组件和应用设置都已实际打开检查。输入框只写入了测试草稿并清除，没有发送消息，也没有调用真实模型。

## 3. 发现的问题

下面的问题按影响排序。它们都来自这次最新安装版的真实界面和对应源码，不是静态猜测。

| 优先级 | 问题 | 实际表现 | 影响 |
| --- | --- | --- | --- |
| 高 | 员工暂停状态不一致 | 侧栏显示 Codex 已暂停，员工页却显示已启用，表单仍是启用状态 | 用户无法判断员工是否真的接新工作 |
| 高 | 桌面通知不可用 | 设置页显示通知被阻止，并要求去浏览器站点设置允许，但主窗口没有该入口 | 完成提醒实际不可用，提示也无法照做 |
| 高 | 额度账户同名 | 多个账户余额不同，却都叫 DeepSeek · Claude Code | 无法判断余额属于哪个账户，容易改派错 |
| 中 | 会话标题被拼接 | “继续完成任务你好 继续完成任务”等多行消息被合成一句 | 会话列表难以辨认 |
| 中 | 项目路径被裁切 | 项目卡片中的绝对路径从两端丢失 | 同名项目或工作树容易混淆 |
| 中 | 用量首次进入为空 | Token 监控已开启，但必须手动点“重新读取”才显示数据 | 用户会误以为没有记录 |
| 中 | 浏览器地址栏不清晰 | 默认没有可见输入框边界，只显示英文 Search or enter address | 不清楚在哪里输入网址 |
| 中 | 设置中英文混杂 | 账户、外观、主题和导入区仍有整段英文 | 与简体中文界面不一致，理解成本高 |

员工页没有读取快照里的 `paused` 字段，只根据 `enabled` 显示状态。额度页沿用旧客户端的账户标签，没有处理同名标签。会话标题生成时把非链接消息的所有行直接拼在一起。浏览器地址栏在未聚焦时使用透明背景，简体中文资源也缺少该占位文字。

主进程当前对所有网页权限都返回拒绝，因此设置页只能显示“通知被阻止”。桌面通知需要使用 Electron 原生通知桥接，或者先隐藏这个不可用开关，不能继续提示用户去浏览器站点设置。

## 4. 证据

最新版构建号为 `20261111155116`，`app.asar` SHA-256 为 `dee8ad6e2212a5681d4bc6f4145ca609573fef450592d14bad05e41459e9a516`，原生宿主为 `89aab44e5dc22b782e446f9dbe1e1c913eb531cc066a32b055c9f174200e4f86`。`codesign --verify --deep --strict` 通过。

清理清单、系统登记和用户数据核对见 [cleanup-result.json](assets/2026-11-11-desktop-cleanup-and-bug-review/cleanup-result.json)，逐项问题和源码位置见 [bug-review.json](assets/2026-11-11-desktop-cleanup-and-bug-review/bug-review.json)。

巡检时业务数据库 `quick_check` 为 `ok`，消息数仍为 186，活跃或未确认分工为 0。应用和原生宿主当前各有一个进程，说明应用正在正常运行。真实界面截图包含用户对话和账户余额，因此没有保存进仓库。

![最新版隔离窗口效果](assets/2026-11-11-merged-desktop-install/composer-light.png)

上图来自同一构建的隔离 fixture，只用于展示最新版主界面效果，不代表真实账户或真实模型结果。具体 bug 的界面证据以本次实机检查记录和源码定位为准。

## 5. 建议修复顺序

先修员工暂停状态和额度账户同名，这两项会直接影响派单和账户判断。随后修通知桥接与提示，再处理项目路径、会话标题、用量首次加载、浏览器地址栏和设置本地化。

本轮没有修改源码。需要继续修 bug 时，可以按上表逐项做，先补回归测试，再重新打包和安装。

## 6. 怎么自己复核

最新应用已经打开。可以直接检查侧栏与“Dravion 功能 → 员工”的 Codex 状态，再进入“额度与用量 → 账户额度”查看同名账户，最后在“应用设置 → 通知”查看被禁用的开关。

命令行可以重新核对安装和系统登记：

```sh
shasum -a 256 /Applications/Dravion.app/Contents/Resources/app.asar
codesign --verify --deep --strict /Applications/Dravion.app
pluginkit -m -A -D -v -i ai.dravion.desktop.universal.Widget
```

## 7. 参考

阶段记录见 [U 阶段第 13 节](../milestones/U-universal-desktop.md#13-旧产物清理与实机巡检2026-11-11)。相关源码为 `apps/desktop-client/renderer/people.tsx`、`apps/desktop-client/electron/main.ts`、`platforms/desktop/Sources/Relay/APIUse/App/AppSettings+Accounts.swift`、`platforms/desktop/Sources/Relay/APIUse/Usage/UsageLedger.swift`、`apps/desktop-client/renderer/desktop-usage.tsx` 和 `third_party/openmausbot-ui/src/components/browser/ChromeRow.tsx`。

清理内容暂时保留在 `/Users/dragonfly/.Trash/Dravion-cleanup-20261111-1725`，仍可恢复；清空废纸篓后才会释放对应磁盘空间。没有提交或推送代码。
