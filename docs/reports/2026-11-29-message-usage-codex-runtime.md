# 消息用量、操作菜单与 Codex 等待修复

日期：2026-11-29。范围：R97 原生会话的消息操作、用量归属、Codex 传输与模型元数据。

## 1. 一句话结论

消息用量和操作菜单已接入，Codex 的标准 OpenAI 会话改为直接使用 HTTPS。隔离验证确认新会话、旧会话续接和合成 OAuth 均能收到回答，且不再尝试 WebSocket；真实线上延迟尚未重测。

独立新版已完成打包、签名和包内文件检查，系统安装版尚未替换。使用新版并重新打开原聊天后，新启动的 Codex 进程会应用修复，聊天历史继续保留。

## 2. 做完了什么

回复底部新增“用量”入口。点击可查看总 token、提供方与请求模型、缓存命中率、未缓存输入、缓存读取和输出；存在缓存写入时单独列出。完整回合与仅记录最近一次请求分别标注，未记录的数据不会显示成零。

“···”菜单提供回复和复制消息 ID。回复沿用原引用输入逻辑，复制的是这条消息的稳定 ID；复制失败会提示。新按钮及相邻复制、滚动按钮的点击区域至少为 32px，图标为 16px。

用量写入持久 journal 的具体回合，再按 turnScope 关联回复。Codex 用累计计数差值求本轮消耗，重复帧不重复加，旧回合延迟帧不改变新回合基线，子智能体事件不覆盖主会话。Claude 使用 CLI 的 result.usage；其统计范围遵循 CLI 原始口径，可能包含子任务和附属调用。

传输修复保留原模型和认证。由于本机 CLI 拒绝覆盖内置 openai provider，Dravion 创建仅供自身进程使用的 HTTPS 别名；已有 OpenAI 会话通过原生续接机制保留历史，界面仍是原聊天。自定义 provider 和自定义 Command 保持原路径，ORCA_CODEX_TRANSPORT=websocket 可以关闭该优化。

模型目录修复只补缺少的同名模型。本机缓存存在 gpt-6.1-sol 时，将其元数据追加到会话专用目录；不把它替换成 Astra，不改用户原目录或配置，也不将目录当成模型白名单。准备过程使用最终选定模型，支持根配置、profile 与 CLI 参数的相应覆盖。

## 3. 验证边界

本轮没有用真实账户向线上模型追加请求，因此不能承诺“真实回答只需几十毫秒”，也未进一步判定原 WebSocket 超时来自代理、网络还是服务端。下面的时延仅来自本机合成接收端，证明跳过了协议重试。

界面验证覆盖组件渲染、键盘、菜单回调及剪贴板桥接；没有把它当成真实账户会话的 Electron 端到端发送验证。复杂项目级多层 Codex 配置未穷举，本次目录修复针对已定位的全局自定义目录及上述覆盖方式。

全仓门禁仍有 8 类既有迁移问题，涉及同步数据库／文件调用、定时器、翻译遗留项和 React 编译兼容性。最终检查列出的失败文件均不属于本轮修改文件；本轮格式、lint、类型、代码质量、关联测试、导入边界及新 schema 检查均通过。

## 4. 证据

真实安装的 Codex CLI 0.172.0 在临时 HOME、合成凭据、禁止外网的环境中完成四组验证。每组实际请求模型均为 gpt-6.1-sol，每次回合只产生一次 HTTP 模型请求。

| 场景               | WebSocket 尝试 | 首个 HTTP | 合成回答完成 | 元数据警告 |
| ------------------ | -------------: | --------: | -----------: | ---------- |
| 原路径，API key    |              7 |  7,322 ms |     7,350 ms | 有         |
| 修复后，新会话     |              0 |     37 ms |        56 ms | 无         |
| 修复后，旧会话续接 |              0 |     21 ms |        55 ms | 无         |
| 修复后，合成 OAuth |              0 |  6,559 ms |     6,610 ms | 无         |

基线接收端主动返回 HTTP 426，没有复现原网络的 116 秒超时。OAuth 场景包含压缩请求解码和本机进程开销，不与真实服务延迟等同。续接请求确认包含原历史，OAuth 请求确认保留对应账号头。窗口读数从缺失元数据时的 258,400 恢复为缓存元数据对应的 475,000，原配置与目录未改。

完整结果见 [CLI 对照](assets/2026-11-29-message-usage-codex-runtime/runtime-probe.json)、[界面 12 组检查](assets/2026-11-29-message-usage-codex-runtime/rendered.json)、[定向测试](assets/2026-11-29-message-usage-codex-runtime/target-tests.txt)、[最终门禁](assets/2026-11-29-message-usage-codex-runtime/gate-output.txt)和[失败归属核对](assets/2026-11-29-message-usage-codex-runtime/gate-analysis.json)。

最终定向测试为 5 文件、19 项通过，每个测试进程有 60 秒硬超时。增量门禁以本轮 41 个文件为选择范围，42 类检查中 34 类通过，耗时 64.199 秒；失败文件与本轮修改文件交集为空，没有登记为全仓通过。

以下为隐藏浏览器中的真实组件截图，明暗主题、缺失数据、零值、缓存写入及窄屏均另有记录。

![消息用量浮层](assets/2026-11-29-message-usage-codex-runtime/screenshots/native-chat__usage__NativeChatMessageUsage--turn.dark.png)

![消息操作菜单](assets/2026-11-29-message-usage-codex-runtime/screenshots/native-chat__messages__actions__NativeChatMessageMenu--menu.light.png)

桌面生产构建、预加载脚本与 renderer 启动资源图验证通过，Web 资源投影通过。[桌面构建](assets/2026-11-29-message-usage-codex-runtime/build.json) · [最终主进程构建](assets/2026-11-29-message-usage-codex-runtime/main-build.json) · [Web 资源](assets/2026-11-29-message-usage-codex-runtime/web-build.json)

独立应用为 [Dravion.app](/Users/dragonfly/codeproject/Dravion/.dravion/message-usage-codex-runtime/package/mac-arm64/Dravion.app)，版本 1.4.214-local.20261129.message-usage，macOS ARM64、本机 ad-hoc 签名，未公证分发。打包耗时 66.048 秒，自带 daemon／PTY 检查通过；1,339 个界面资源、468 个主进程文件、1 个预加载文件及 3 个许可文件与最终构建一致。

包内 ASAR SHA256 为 2c0161e4d4bd0c270095fa908431dd9c1c3fc332b432a0238907d404e2b7fb08。[打包回执](assets/2026-11-29-message-usage-codex-runtime/package-build.json)与[签名／内容校验](assets/2026-11-29-message-usage-codex-runtime/package-result.json)作为可保留证据；应用二进制位于本机构建目录，可能随构建清理。

首次打包因缺少 Web 投影清单失败，补齐后重新打包成功。沙箱内签名验证返回 CSSMERR_TP_NOT_TRUSTED，系统正常校验环境下通过，未改变签名策略。[初次打包结果](assets/2026-11-29-message-usage-codex-runtime/package-first-build.json) · [其他验证修正记录](assets/2026-11-29-message-usage-codex-runtime/validation-attempts.json)

## 5. 怎么自己复核

在本仓库已安装 Node 24、pnpm 12.18.0 及依赖的环境中，可运行以下定向检查。CLI 对照读取本机模型缓存中的元数据，测试认证全部合成；不读取真实认证文件。隐藏 UI 和 CLI 对照需要允许回环监听。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_BACKGROUND_LAUNCH=1
timeout 60 pnpm test \
  src/main/codex/structured/launch/codex-runtime-model-config.test.ts \
  src/main/codex/structured/journal/codex-turn-token-usage.test.ts \
  src/main/codex/structured/threads/codex-route-thread-open.test.ts \
  src/main/codex/structured/threads/codex-reported-permission-mode.test.ts \
  src/shared/agent-session/conversation-context/agent-session-turn-usage.test.ts \
  --maxWorkers=2
timeout 180 node docs/reports/assets/2026-11-29-message-usage-codex-runtime/verify-rendered.mjs
timeout 60 node docs/reports/assets/2026-11-29-message-usage-codex-runtime/run-runtime-probe.mjs \
  --cli /opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex \
  --catalog /Users/dragonfly/.codex/models_cache.json
```

## 6. 参考

需求与完整记录见 [R97 增量](../requirements.md#r97-message-usage-codex-runtime-20261129)、[OT 完成记录](../milestones/OT-desktop.md#message-usage-codex-runtime-20261129)和[来源登记](../source-provenance.md)。原始问题的证据见 [WebSocket 诊断](2026-11-28-codex-websocket-timeout.md)及[上下文容量分析](2026-11-28-context-window-display.md)。

改动保留在原 desktop/scheduler-visuals 工作区，未提交、推送或修改真实 Git 索引。仓库其他任务已有修改继续保留。

源码对照见[本轮补丁](assets/2026-11-29-message-usage-codex-runtime/source-changes.diff)和[文件指纹](assets/2026-11-29-message-usage-codex-runtime/source-changes.json)。隐藏浏览器、测试服务和本轮临时验证 Git 目录的处理见[清理回执](assets/2026-11-29-message-usage-codex-runtime/cleanup.json)。
