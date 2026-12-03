# R97　将 Dravion 会话嵌入 Code 原生侧栏

日期：2026-11-29。范围：R97 Code 模式、原生会话复用与主题一致性。

## 1. 结论

Dravion 会话已经进入 Code 工作台内部的原生侧栏，能够继续聊天、选择模型与账号，并随原生分隔条调整宽度。独立 App 已构建并完成隐藏窗口验收；本轮没有替换日常安装版。

## 2. 做完了什么

**会话在工作台内部。** 包内桥扩展注册 VS Code 的 Secondary Sidebar 视图，原生工作台管理标题、收起、位置、宽度及恢复。删除本机 Code 的外部分栏和重复“智能体会话”标题，保留原来的多会话标签。底部使用 Code 自己的状态栏。

**复用同一聊天。** 原有 React 工作台通过稳定 portal 合成到原生视图正文的准确矩形内，账号、模型、执行器、journal 和 Tiptap 编辑器仍由 Dravion 管理。没有另开窗口，也没有创建一套聊天数据。聊天 DOM 仍处在宿主 renderer；这是原生视图占位加宿主合成，不是把特权 API 注入扩展 webview。

**布局与主题跟随。** 原生侧栏关闭后聊天隐藏并退出键盘导航，顶部“智能体会话”可重新打开。拖动 Code 的分隔条后位置和宽度同步，重载记住宽度。聊天使用原生 sidebar 背景，深浅主题和菜单继续共用上一轮主题管线；字体设置保留。

**默认视图。** 没有显式 Copilot 外观设置的独立 Code 项目配置默认隐藏内置 Copilot 入口，打开 Dravion。已有显式设置不覆盖。桥扩展版本更新至 1.1.0；只接受受管 iframe 的来源、窗口、会话和有限视口矩形，不把完整聊天或凭据传给扩展。

## 3. 边界与未完成事项

本轮未替换 `/Applications/Dravion.app`，只读核验其版本仍为 `1.4.214-local.20261129.first-message`。新版位置见下方，不能把本轮截图理解为日常窗口已升级。正常退出旧版后可打开新包；没有强制结束用户进程或写入真实账号配置。

用户截图中的“工作台未连接”在隔离新包中没有出现，旧安装版的原生扩展日志未显示 Dravion 桥激活。没有在日常配置中重启或复现，因此不宣称旧实例的该提示已经修好。未保存文件保护仍保留。

此次实测为 macOS arm64 的本机 Code；远程文件原型继续采用原分栏，本轮未实机验证 Windows、Linux、远程主机。模型请求使用明确标记的本地合成 CLI，不证明真实账号或在线服务的可用性。

## 4. 证据

截图来自新版独立 App 的隐藏窗口，固定视口 1440×960，并补充 1100×800。它们证明实际渲染和交互，不是设计稿。

![Code 内部的 Dravion 会话，原生分隔条调整至 429px](assets/2026-11-29-code-native-chat/packaged-hidden/02-native-sidebar-dark.png)

![浅色主题使用原生侧栏背景](assets/2026-11-29-code-native-chat/packaged-hidden/03-native-sidebar-light.png)

验收保留命令、失败和修复后的结果。关键结果如下。

| 验证 | 结果与入口 |
| --- | --- |
| 安全边界、项目会话 | 定向 3 文件、9 项通过；扩展文件归属和未保存保护 6 项通过。[定向](assets/2026-11-29-code-native-chat/verification/focused.txt)、[扩展](assets/2026-11-29-code-native-chat/verification/extension-invariants-final.txt) |
| 完整 verify | 205.563 秒，四工程类型、导入边界、289 文件、1,568 项通过，15 批，每进程最多 60 秒。[结果](assets/2026-11-29-code-native-chat/full-verify/result.json) |
| changed gate | 42 类中 34 类通过，包括格式、lint、类型、代码质量和测试；8 类既有失败为 main-sync-fs、main-blocking-api、recurring-timer、main-blocking-helper、3 项本地化及其他组件 React 编译。未修改基线或真实索引。[输出](assets/2026-11-29-code-native-chat/scoped-gate-output.txt)、[索引回执](assets/2026-11-29-code-native-chat/scoped-gate-result.json) |
| 构建与打包 | 桌面 20.927 秒、Web 2.773 秒、打包 59.905 秒；标准终端助手 PTY 自检通过。[构建](assets/2026-11-29-code-native-chat/verification/build-iteration-3.txt)、[打包](assets/2026-11-29-code-native-chat/verification/package.txt) |
| 真实隐藏 UI | 最终开发构建 20.015 秒、独立包 25.044 秒通过；发送第二回合、原历史追加、草稿与编辑器身份、模型账号菜单、原生隐藏恢复、拖动、重载、另开文件夹并返回、错误来源消息拒绝。[包内回执](assets/2026-11-29-code-native-chat/packaged-hidden/code-themes-electron-result.json) |

包内几何校验显示宿主会话与原生正文坐标一致：初始宽 289px，拖动后 429px，重载后 430px。窗口缩窄仍保持对齐。页面异常为零，测试全程隐藏，观察到的测试进程退出并清理临时资料。

独立包是 `.dravion/code-native-chat/package/mac-arm64/Dravion.app`，版本 `1.4.214-local.20261129.native-chat`。名称、图标、arm64、本机深度签名、1,342 个 renderer 资源、468 个 main 资源和 preload 与构建比对通过。ASAR SHA256 为 `cae20eb1bde4d3fa79cbac2811e5720e44a0137178cceaaafe4e183a52338aea`。[包回执](assets/2026-11-29-code-native-chat/package-result.json)

沙箱签名校验曾返回 `CSSMERR_TP_NOT_TRUSTED`，同一包在已授权本机信任环境只读复核通过，未重新签名绕过失败。早期 UI 失败分别为布局异步断言、发送后旧 DOM 身份断言和固定坐标命令入口；保留原记录，最终改用真实命令中心、等待几何收敛并验证同一编辑器实例。

## 5. 自行复核

在本仓库使用 Node 24、pnpm 12.18.0，先运行 `npm run verify`。构建产物会随 `.dravion` 清理，报告、截图及回执保留在仓库。

退出旧安装版后，可在 Finder 打开 `/Users/dragonfly/codeproject/Dravion/.dravion/code-native-chat/package/mac-arm64/Dravion.app`。进入项目的 Code 模式，检查右侧 Dravion 会话、拖动分隔条、切换模型账号、收起后重新打开，并切回协作确认草稿。

自动重跑包内验收时使用新的证据目录，避免覆盖原记录：

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  pnpm exec tsx docs/reports/assets/2026-11-29-code-native-chat/verify-theme-sync.mts \
  .dravion/code-native-chat/package/mac-arm64/Dravion.app /private/tmp/dravion-native-chat-recheck
```

## 6. 参考

本轮源码变更与之前主题任务分开归档：[补丁](assets/2026-11-29-code-native-chat/source-changes.diff)、[指纹](assets/2026-11-29-code-native-chat/source-changes.json)。未提交、推送或修改真实 Git index。[需求](../requirements.md#r97-code-native-chat-20261129)、[阶段记录](../milestones/OT-desktop.md#code-native-chat-20261129)、[ADR-077](../decisions.md#adr-077)。
