# 高收藏交互与 Windows 首版交付

日期：2026-11-06。范围：R53、R54；D 原生桌面交互与 D-Windows 首版。

## 1. 一句话结论

Dravion 的高收藏交互优化已经完成，Windows 首版安装器和免安装包已生成。Mac 真窗口和 Electron 的实际任务流程已验证；Windows 安装与运行尚未在 Windows 机器上验收，产物未签名。

## 2. 做完了什么

**界面反馈。** 卡片增加指针聚光，墨色按钮增加克制的玻璃边缘，运行文字使用渐变扫光。Mac 保留现有排版、侧栏与业务，统一处理减少动态、减少透明度和窗口活动状态；修复了 AppKit 窗口误用 SwiftUI 场景状态导致光效不触发的问题。

收藏量按适用于任务客户端的同类候选优先，并非选用全站宣传型 Hero 或大型 3D 展示。没有新增零收藏或未知收藏的组件，已有数字滚动、点阵等也没有冒称本次最高收藏组件。

| 来源 | 核对收藏数 | 本次用法 |
| --- | ---: | --- |
| Spotlight Card | 9050 | 聚光视觉参考；许可 unknown，不复制源码 |
| Liquid Glass Button | 6804 | 按钮高光视觉参考；许可 unknown，不复制源码 |
| Shining Text | 1601 | MIT 原文留存，适配原生文字和 Windows CSS |

收藏数字是 2026-11-06 的公开页面快照。选择口径、跳过的更高收藏条目和证据在 [selection.json](assets/2026-11-06-desktop-ui-windows/selection.json)，MIT 原文、许可和哈希在 `third_party/21st-interactions`，许可已随两端打包。

**Windows 客户端。** 首版可管理项目、角色与 CLI／API 连接，执行规划、开发、真实项目测试和复审，保存配置与运行历史。适配了 Windows 路径、`.cmd`、Git、项目锁、测试命令和进程树取消；内置 Electron 与 OpenCode，不需要为了打开应用另装 Node。

可以使用 [Windows x64 安装器](../../platforms/desktop-windows/release/Dravion-BOT-0.1.0-win-x64-setup.exe)，或下载 [免安装 ZIP](../../platforms/desktop-windows/release/Dravion-BOT-0.1.0-win-x64.zip)，完整解压后运行其中的 Dravion BOT.exe。使用步骤见 [客户端说明](../../platforms/desktop-windows/README.md)。

## 3. 没做完什么

**Windows 实机与签名。** 当前开发机是 macOS，没有 Windows 运行环境和代码签名证书。因此交叉构建成功不等于 Windows 安装、DPAPI、原生 CLI 与取消验收通过；需在 Windows 10/11 x64 跑完阶段文档中的复核流程，签名发布另需有效证书。

**功能对等。** Windows 首版复用已有 Electron 本机任务系统，没有包含 Swift 版后增的管家、知识库、群聊／协作、后台工作流、Widget、模型时段、常驻会话和平台租约，两端数据不互通。任务设时间和返工上限，暂不具备总 token 或费用硬预算；这些不是已经完成的移植功能。

Mac 新版已构建在 [Dravion.app](../../platforms/desktop/release/Dravion.app)，本轮用隔离夹具验证，没有覆盖用户日常安装或运行真实用户任务。真实发送后的完整动画时序未单独录屏验收；截图只证明静态帧和对应交互状态。

## 4. 证据

**测试和构建。** 仓库验证 231 项通过；Mac 原生测试 356 项通过，测试进程限制 60 秒；原生包通过严格签名与 plist 检查。Windows 客户端在 Mac 上的 20 项测试中 19 项通过，1 项原生 `.cmd` 测试明确跳过，类型和生产构建通过。

Windows Electron 冒烟实际运行了界面、IPC、OpenCode 写文件、项目测试、失败、取消、凭据加密和重启恢复；三种 API 协议工具循环也通过。模型回复是本机夹具，未调用云端账号。可读摘要见 [验证记录](assets/2026-11-06-desktop-ui-windows/verification-summary.txt)，完整断言见 [Electron 报告](assets/2026-11-06-desktop-ui-windows/windows/electron-smoke-report.json)。

Windows 包的大小、SHA-256、PE 架构、ZIP 和许可检查见 [产物记录](assets/2026-11-06-desktop-ui-windows/windows/artifacts.json)；Mac 版本、构建号和签名见 [Mac 产物记录](assets/2026-11-06-desktop-ui-windows/mac/artifact.json)。Mac 共享打包目录后来还纳入了其他任务的改动，记录分别标明本轮交互验证版本和当前产物。持久验证证据均另存于本报告的 assets 目录。

**Mac 真窗口。** 下图来自独立测试进程：输入后发送按钮启用，清空后禁用，Token 卡片仍能打开详情，聚焦光晕可见。没有发送任务，测试窗口已关闭。

![Mac 实际窗口聚焦状态](assets/2026-11-06-desktop-ui-windows/mac/native-focused.png)

**Windows 界面。** 下图是在 macOS 上运行同一 Electron 客户端取得，证明渲染与业务流程，不冒充 Windows 系统截图。

![Electron 客户端完成真实项目测试](assets/2026-11-06-desktop-ui-windows/windows/dravion-success.png)

浅深色和辅助功能静态图也已留存：[Mac 浅色](assets/2026-11-06-desktop-ui-windows/mac/after-light-effects.png)、[Mac 深色](assets/2026-11-06-desktop-ui-windows/mac/after-dark-effects.png)、[减少动态与透明度](assets/2026-11-06-desktop-ui-windows/mac/after-dark-effects-reduced.png)、[Electron 深色](assets/2026-11-06-desktop-ui-windows/windows/dravion-overview-dark.png)。Mac 辅助功能对比通过夹具注入加强限制，没有修改用户系统设置。

## 5. 怎么自己复核

Mac 验证需要本仓库现有 Xcode／Swift 环境。Windows 项目从源码构建需要 Node.js 22.12+、npm、Git 和 tar；项目执行所需的语言环境与账号仍由使用者配置。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py --configuration debug
cd ../desktop-windows
npm ci
npm run verify
npm run setup
node scripts/prepare-sidecars.mjs
npm run smoke:api
npm run smoke
npm run package:win
```

`prepare-sidecars` 不带参数准备当前开发机运行时；`package:win` 会重新准备 Windows 运行时。不要用 Windows sidecar 在 Mac 直接跑 smoke。Windows 安装后的实际验收步骤见阶段文档第 6 节。

## 6. 参考

需求和实现边界已同步记录，代码保留在当前工作分支，没有提交或推送。

- [D 原生桌面完成记录](../milestones/D-desktop-client.md)
- [D-Windows 完成记录与复核步骤](../milestones/D-windows-client.md)
- [需求 R53／R54](../requirements.md)、[ADR-043](../decisions.md)、[源码来源](../source-provenance.md)
- 本轮主要原生修改：`platforms/desktop/Sources/Relay/RelayInteractionMotion.swift`、`RelayInteractionEffects.swift`、`RelayFixtureRenderer.swift` 与 `Scripts/bundle.py`。
