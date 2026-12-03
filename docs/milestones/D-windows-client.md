# D-Windows：Windows 首版与高收藏交互

日期：2026-11-06。需求来源为 R53、R54，架构依据为 ADR-043；用户本次启动 Windows 版本，取代 ADR-041 的暂缓决定。

## 1. 目标和范围

交付可解压运行的 Windows x64 客户端和 NSIS 安装器。优先复用本机现成的 Electron 任务系统，不重写 SwiftUI，也不改变 Mac 的数据与执行规则。

首版包含项目、角色、CLI／API 连接、配置与历史持久化，以及规划、执行、测试、复审。任务只能在真实项目测试成功、质检与复审通过后完成；失败和取消保留明确状态。

首版不包含 Mac 后增的私人管家、知识库、群聊／协作、后台工作流、Widget、模型时段、常驻会话与平台设备租约。两端数据独立，不支持相互覆盖数据目录或跨端同步；这是本轮实现范围，不是用户逐项确认的裁剪清单。

## 2. 来源与结构

基线为用户本机 `/Users/dragonfly/codeproject/test/agent-console` 的 Electron 0.1.0，共导入 33 个源码／配置文件。基线无 Git revision、无项目 LICENSE；按用户的本次客户端请求与源码复用约定迁移，不能把整套系统标成第三方 MIT 项目。

原始文件 SHA-256 保存在 `platforms/desktop-windows/source-manifest.json`。排除原有 native、依赖、构建产物、运行数据、凭据和日志。React、Electron、OpenCode、Phosphor、cross-spawn 与 Shining Text 的第三方声明独立保留。

代码放在 `platforms/desktop-windows`。`electron/core` 复用原调度、执行器、持久化和项目检查，`platform.ts` 集中 Windows 的路径与命令差异；渲染层继续走隔离的 preload IPC，不打开 Node 集成或远程页面权限。

## 3. 平台行为

Windows 可发现 PATH 中的 `.exe` 和 npm `.cmd`；PATH 名称大小写归一，项目锁处理盘符、大小写、父子目录和 UNC。项目测试明确交给 `cmd.exe`，模型提示作为参数或标准输入，不能拼接为测试命令。

取消任务调用 `taskkill /T /F` 结束托管子进程树。API 凭据使用 Electron safeStorage，Windows 上依赖系统 DPAPI；系统加密不可用时显式报错，不写明文替代。渲染快照只显示是否存在密钥。

任务预算默认 30 分钟，可设 1–180 分钟，排队不计时；测试命令单次 1–60 秒；返工默认 0 次，最多 3 次。同仓库串行，不同项目最多同时执行 2 个任务。Token 只记录执行器报告的输入和输出，没有任务总 token 或费用硬预算，也没有 Mac 的会话席位和模型时段策略。

## 4. 界面和打包

保留 Dravion 像素 BOT、灰色侧栏、Phosphor 图标和墨色按钮。三项交互来源是 Spotlight Card（9050 收藏）、Liquid Glass Button（6804 收藏）和 Shining Text（1601 收藏）；前两项只作视觉参考，后者保留 MIT 原文与许可。来源口径、排除候选和收藏证据见 [selection.json](../reports/assets/2026-11-06-desktop-ui-windows/selection.json)。

Electron 固定为 45.1.0，electron-builder 为 26.18.0，内置 OpenCode 为 1.19.5 的 Windows x64 baseline；下载按锁文件 SHA-512 校验。打包脚本清理本次生成的 sidecars 后写入目标平台运行时，避免夹带 Mac 二进制。

NSIS 最初因旧工具包含 Intel macOS makensis 而报 `spawn Unknown system error -86`。最终固定 electron-builder 官方 `toolsets.nsis = 1.2.1`，使用它提供的工具成功交叉构建；没有安装 Rosetta 或使用 Wine。排查中安装的 Homebrew NSIS 没有参与最终打包。

## 5. 2026-11-06 完成记录

源码适配、macOS 上的 Electron 实际执行与 Windows 交叉打包已完成。Windows 实机验收未完成，不能用下列 Mac 结果替代 Windows 上的安装、DPAPI、CLI 和进程取消验收。

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 核心与平台测试 | 20 项中 19 项通过，1 项 Windows 原生 `.cmd` 测试按平台跳过；1.238 秒 | [windows-verify.txt](../reports/assets/2026-11-06-desktop-ui-windows/windows/windows-verify.txt) |
| 类型和生产构建 | TypeScript、Vite、主进程构建退出 0 | 同上 |
| API 协议工具循环 | Chat Completions、Responses、Anthropic Messages 三种均通过 | [api-smoke.txt](../reports/assets/2026-11-06-desktop-ui-windows/windows/api-smoke.txt) |
| 真实 Electron 流程 | 15 类断言通过；实际 OpenCode 写文件、项目测试、失败、取消、加密、重启恢复、布局与动效 | [electron-smoke-report.json](../reports/assets/2026-11-06-desktop-ui-windows/windows/electron-smoke-report.json) |
| 资源和平台验包 | EXE 架构、ZIP 完整性、许可、目标 sidecar、无私有配置；SHA-256 固定 | [artifacts.json](../reports/assets/2026-11-06-desktop-ui-windows/windows/artifacts.json) |
| 进程清理 | 测试报告记录两个 Electron PID 已退出；临时协议服务已关闭 | Electron 测试报告和交付复核 |

测试进程硬超时为 60 秒，超时结束整组进程并保留错误。Electron 冒烟针对真实应用与 IPC，但模型回复来自明确的本机协议夹具，不证明任何云端账号或模型推理能力。首次失焦断言受 Playwright 默认焦点模拟干扰，关闭模拟后使用真实 BrowserWindow blur 复验通过；随后修正 CDP detach 和有界退出，最终报告才记录成功。

交付包为 `platforms/desktop-windows/release/Dravion-BOT-0.1.0-win-x64-setup.exe` 和同目录 ZIP。未配置 Windows 签名证书；安装器未签名。持久证据位于本阶段链接的 reports/assets 目录，生成日志和二进制仍可按脚本重新构建。

## 6. 复核方式

构建需要 Node.js 22.12+、npm、Git 与系统 tar；启动交付应用不需要另外安装 Node，但实际项目可能需要自己的开发依赖。安装与运行说明见 `platforms/desktop-windows/README.md`。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop-windows
npm ci
npm run verify
npm run setup
node scripts/prepare-sidecars.mjs
npm run smoke:api
npm run smoke
npm run package:win
```

Windows 实机补验需在 Windows 10/11 x64 安装／解压交付物，检查首次启动、保存并重新读取密钥、`.cmd` 参数、一次实际项目执行与取消。测试源码可直接执行 `npm run verify`；用 `DRAVION_APP_EXECUTABLE` 指向解压后的 EXE 可执行 `npm run smoke`。本机只有 macOS，当前没有这组 Windows 运行证据。

人可读报告见 [界面与 Windows 首版交付](../reports/2026-11-06-desktop-ui-windows.md)。没有修改用户日常 Mac 安装，没有提交、推送或创建分支。
