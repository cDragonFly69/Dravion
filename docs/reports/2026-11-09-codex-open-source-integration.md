# Codex 开源工具接入

日期：2026-11-09（Asia/Shanghai）。范围：G2、G3、R18、R26、R61、R71。

## 1. 一句话结论

开源工具已接入源码，真实 CLI 已跑通子 agent、计划、命令、MCP、文件修改和原会话续聊。整体回归仍有超时失败，日常安装版尚未更新。

## 2. 做完了什么

**可以在当前聊天使用原生协作。** 普通 Codex 聊天现在区分原生子 agent 与 Dravion 任务派发：用户明确要求或项目规则要求时可以使用原生工具，由主 agent 等待、核对，并按当前接口确认结束；用户本轮禁止委派仍优先。其他客户端的直接处理提示保持原样，普通消息的派发标记仍被宿主拒绝。

**调用配置来自同一处。** `RelayCodexNativeTools` 为 CLI、新建 App Server 会话及续接提供原生子 agent、计划工具配置。真实测试发现原生 `update_plan` 默认关闭，现已显式传入 `tools.update_plan.enabled=true`。命令、文件修改、图片查看、已安装技能继续由 Codex 自己运行；Dravion 的能力说明和浏览器沿用现有 MCP 通道。

**过程保留实际含义。** 新接收计划更新与本地图片查看事件，继续过滤外来线程／轮次并去重；CLI 的 `error` 条目保留为诊断提示，因为实际配置警告也使用该类型。真正的失败状态仍显示错误。计划已更新、子任务返回与主调用完成分别表达。

配置只随本次调用传递，不写用户全局设置。保留只读／可写阶段、批准策略、额外写目录、未授权 MCP 禁用，以及共享调用未确认时保留项目锁的原有边界。原生子 agent 的模型选择、并发和用量由 Codex 管理；提示词要求沿用主调用设置，但本轮没有实现跨原生子线程的独立模型时段检查或预算统计。

真实验收还发现命令已经输出却一直等待退出的问题。无模型测试确认执行器继承了 Swift 后台线程屏蔽 SIGCHLD 的设置，现已在公共进程启动边界清空子进程信号屏蔽，保留原管道隔离、取消和权限语义。

## 3. 没做完什么

默认原生全量的最终复核仍有 8 项调度等待或本地 HTTP 超时，根因尚未定位。没有放宽超时或跳过失败项；定向通过不能替代全量稳定性结论，当前没有需要用户提供的资料或权限。

App Server 的协议适配已通过本地夹具，其真实模型链路、本地图片实读、共享桌面服务与安装版界面尚未完成本轮验收。CLI 运行时没有流出所有新式子 agent 活动事件；验收用官方只读会话记录核对，不能宣称每个 CLI 子步骤都有实时进度。

本轮没有安装、重启或部署。用户禁止部署，源码构建结果不等同于日常运行版已经更新。云端连接器、第三方应用授权及其他客户端的私有宿主工具不属于本次接入范围。

## 4. 证据

证据保存在 [验证记录](assets/2026-11-09-codex-open-source-integration/validation.md)。最终构建和 88 项定向测试通过，根仓库边界、许可、类型检查及 231 项测试通过；这些测试覆盖配置、新建与续接、只读阶段、计划和图片事件、诊断提示、子进程退出及普通消息不派发。

新增 `RelayCodexNativeSmoke` 通过生产 `RelayProviders` 做显式运行的验收。它只建立临时项目与临时 MCP 数据，要求实际读文件、计划、创建并等待一个子 agent、MCP 读取、修改并复读文件、原会话续接。子结果通过官方只读会话协议独立核对，缺少证据返回失败。

最终真实 CLI 验收 100.405 秒退出 0，输出 `CODEX_NATIVE_TOOLS_AND_RESUME_PASSED`。实际 MCP 读取 1 次，子结果、两行文件与原会话续接均通过；[脱敏结果](assets/2026-11-09-codex-open-source-integration/native-tools-result.json) 保留工具类型和完成状态。

前四次真实尝试分别发现计划工具默认关闭、旧验收时限不足、关闭接口假设错误及命令退出信号问题；修正和实际失败结果均保存在验证记录中，没有按模型的一句成功声明判定通过。

## 5. 用户怎么自己复核

需要 Xcode、项目已解析的 Swift 依赖、Node.js 22+、已安装的 Codex 和可用登录。单元测试使用项目脚本的 60 秒硬上限；真实验收会使用账号额度，必须给一个新的临时目录和账号实际支持的模型。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
# 以下为真实调用，使用全新的临时目录；最后两个参数是模型和官方二进制路径。
.build/debug/RelaySmoke codex-native-tools /private/tmp/dravion-native-tools-check .sidecars cli gpt-6-astra /Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

`codex-native-tools` 也接受 `codexAppServer`，该模式关闭 CLI 保底以免把另一传输的成功混算为本传输通过。共享桌面服务不在该真实验收入口中。

## 6. 参考

源码位于 `platforms/desktop/Sources/RelayCore/CodexNativeTools.swift`、`Providers.swift`、`CodexConnector.swift`、`ProcessRunner.swift` 和 `Workforce/`；真实验收入口为 `platforms/desktop/Smoke/RelayCodexNativeTools.swift`。阶段记录见 [D 桌面端](../milestones/D-desktop-client.md)，来源与许可证见 [来源登记](../source-provenance.md)。

官方资料核对日期为 2026-11-09：`https://learn.chatgpt.com/docs/app-server`、`https://learn.chatgpt.com/docs/agent-configuration/subagents`、`https://github.com/openai/codex/blob/rust-v0.167.0/codex-rs/core/config.schema.json`。本机能力仍以实际安装版本和真实调用证据为准。
