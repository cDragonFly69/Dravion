# 首次发送等待优化与运行版本核对

日期：2026-11-29（Asia/Shanghai）。范围：R97／OT 的 Codex 原生会话首次发送。

## 1. 当前结论

优化已完成，新版已安装并通过隐藏窗口验收。截图中的长等待主要涉及 WebSocket 重试，而用户窗口仍是没有传输修复的旧版；当前窗口尚未切换，因此不能宣称线上等待已经缩短。

## 2. 做完了什么

**核对真实耗时和运行包。** 截图对应 2026 年 11 月 28 日 23:34:36 开始的回合，总耗时 129.287 秒；启动后 116.189 秒才切换 HTTPS，随后 11.922 秒收到正文。原记录包含多次请求超时。切换前也包含启动准备，不能把这 116 秒全部算成纯网络等待。

当前运行的是 `1.4.214-local.20261128.free-model-routing`，其编译代码没有 HTTPS 别名和模型元数据修复。之前安装的 `orca-refresh` 与 `project-context` 包已经包含这些修复，但单实例仍由旧进程占用。本轮沿用已有修复，没有重复实现或改动所选模型。

**减少首次准备。** 新建会话复用同一次启动已经读取的有效供应商配置，相关路径从两次读取减为一次。显式选择优先，已有会话保留原服务商；未读到配置时仍明确失败。供应商 ID 保留原字符串，避免复用时悄悄改成另一个 ID。

必要的供应商配置读取现在最多等待 3 秒，调用方指定更短期限时继续遵守。这个期限仅针对本地配置 RPC，不缩短模型响应或 MCP 初始化的期限。没有降推理等级、换模型、删上下文或停用用户工具。

**安装可使用的新版。** `/Applications/Dravion.app` 已更新为 `1.4.214-local.20261129.first-message`。包含已有 HTTPS、元数据、Code 退出恢复及项目上下文功能。原安装包保留在 `.dravion/first-message-latency/previous-installed/Dravion.app`，不修改账号、聊天或真实 Code 配置。

## 3. 尚未完成与保存提示

用户仍在旧窗口，尚未完成正常退出和切换。此前 Code 桥接未激活，旧版无法确认未保存状态，可能因此持续拦截退出；“没有运行任务”不能证明编辑器状态已确认。本轮没有强杀旧进程或绕过保存保护。

本机两个 Code profile 的用户设置均未配置自动保存，Dravion 初始化也未开启。聊天持久化与编辑器自动保存是不同流程；没有磁盘备份文件不能证明内存中没有草稿。请先在 Code 中执行“全部保存”，再正常退出并从应用目录打开新版；如果仍被拦截，保留原窗口。

真实账号的线上首字时间未重测，不能承诺从 129 秒降到 12 秒。首轮其他准备耗时也尚未逐项归因。本轮没有真实模型请求、真实账号变更或远端／WSL 实机验收。

## 4. 验证证据

本轮重新执行了定向测试、完整回归、生产构建、签名与隐藏 App 验收。关键结果如下；所有证据保存于仓库，旧任务结果只作为明确标注的参考。

| 检查 | 结果与证据 |
| --- | --- |
| 原回合复核 | 只读数据库、白名单输出：[时间线](assets/2026-11-29-first-message-latency/diagnosis.json) |
| 运行包对照 | 旧进程缺修复、新包含修复：[安装前](assets/2026-11-29-first-message-latency/running-builds.json)、[安装后](assets/2026-11-29-first-message-latency/final-builds.json) |
| 首次准备前后对照 | 相同夹具运行真实启动实现，配置读取 2 次降至 1 次，模型／effort／tier 保留：[回执](assets/2026-11-29-first-message-latency/startup-probe.json) |
| 真实子进程超时 | 默认 3,002ms、更短期限 102ms 明确失败，未发 `thread/start`／`turn/start`，两次进程均关闭：[回执](assets/2026-11-29-first-message-latency/config-timeout-probe.json) |
| 定向回归 | 3 文件／19 项通过，4.148 秒、单进程硬超时 60 秒：[回执](assets/2026-11-29-first-message-latency/verification/target-tests.txt) |
| 完整 `npm run verify` | 四工程类型、导入边界、287 文件／1,566 项通过，199.074 秒；15 批每批硬超时 60 秒：[完整记录](assets/2026-11-29-first-message-latency/full-verify/result.json) |
| 增量门禁 | 28 类中 23 类通过；其他文件的同步 I/O、SQLite、阻塞 helper、定时器及已有翻译项共 5 类失败，未放宽基线：[原文](assets/2026-11-29-first-message-latency/scoped-gate-output.txt)、[归属](assets/2026-11-29-first-message-latency/gate-analysis.json) |
| 构建与打包 | 桌面 24.411 秒、Web 2.544 秒、打包 42.324 秒；真实 daemon／PTY 自检通过：[桌面](assets/2026-11-29-first-message-latency/verification/build-electron.result.json)、[打包](assets/2026-11-29-first-message-latency/verification/package.txt) |
| 包资源与签名 | ARM64、本机签名通过，1,339 renderer／468 main／1 preload 与构建一致：[包回执](assets/2026-11-29-first-message-latency/package-result.json)、[安装回执](assets/2026-11-29-first-message-latency/installation.json) |
| 包内发送与保存 | 23.678 秒完成，配置读取 1 次、无页面异常；同时验证共享内容、排除和重载保存：[回执](assets/2026-11-29-first-message-latency/packaged-app-result.json) |

包内首次发送至 journal 完成记录为 209ms，使用合成 provider，仅证明本机发送和持久化链路，不代表线上模型延迟。以下是真实隐藏 Electron 截图，视口 1440×960；所有测试窗口及其临时资料已经清理。

![包内首次发送及合成回复](assets/2026-11-29-first-message-latency/packaged-first-message.png)

安装包 ASAR SHA256 为 `c88af0e9b79b768096955c3b292630dab2578c84e4b3252ec47e6a4d07611a14`。首次沙箱签名验证报告 `CSSMERR_TP_NOT_TRUSTED`，同一包本机校验通过。独立超时探针首次缺少 worker 构建入口，改用已有直接进程模式并维持清理事件循环后通过；产品未为测试增加回退。[失败与修正](assets/2026-11-29-first-message-latency/validation-attempts.json)

已有传输修复的真实 CLI 隔离对照证明新建／续接均为零 WebSocket 尝试，并保留历史与账号头；它使用本机合成 HTTP、禁止外网，属于此前任务证据，不计入本轮实测。[原报告](2026-11-29-message-usage-codex-runtime.md)

## 5. 自己复核

安装检查不启动应用。正常退出旧版后，从访达的“应用程序”打开 Dravion；不要再打开旧构建目录中的 App。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
```

本机已有 Node 24、pnpm 12.18、仓库依赖时，可重跑配置读取前后对照。脚本根据永久补丁在临时目录还原修改前源码，核对前后哈希，不改产品文件；如果源码后来变化，会明确拒绝不匹配的比较。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-first-message-latency/run-check.py \
  --name startup-review --timeout 60 -- \
  node docs/reports/assets/2026-11-29-first-message-latency/probe-startup.mjs
```

## 6. 参考与变更范围

本轮产品只修改三份启动／配置文件并扩展一个性能契约；保留原分支、已有迁移及并发会话改动，没有提交或推送。真实 Git index 未改变。

[R97 需求](../requirements.md#r97-first-message-latency-20261129)、[OT 完成记录](../milestones/OT-desktop.md#first-message-latency-20261129)、[来源登记](../source-provenance.md#first-message-latency-20261129)、[源码差异](assets/2026-11-29-first-message-latency/source-changes.diff)及[最终检查](assets/2026-11-29-first-message-latency/final-inspection.json)提供追溯入口。

保存提示的背景见 [Code 退出诊断](2026-11-29-code-exit-repair.md)，本次只读配置摘要见[保存状态检查](assets/2026-11-29-first-message-latency/code-save-status.json)。
