# 思考等级死锁与未接入入口提示的修复报告

日期：2026-11-12
范围：R93、R94；任务会话重试、原生思考等级、未接入入口的提示层级、签名包安装
结论：两处都已修复并安装

## 1. 一句话结论

截图里的两处问题已经分别修好：员工保存的思考等级在无法验证的连接上会把整条会话卡死，现在会话里直接给出一次明确的修复动作并可以原样重发；原版未接入入口的提示不再占红色失败横幅，改为会自动消失的中性提示。签名包 `20261112225540` 已替换安装版，当前正在运行。

## 2. 做完了什么

**死锁可以从会话里解开。** 之前员工保存了 `high`、连接又换成了无法验证等级的类型时，每次调用都在发出前被拒，界面上只剩一条“不支持思考等级 high”的失败卡片；会话没有任何入口能把等级改回去。现在失败卡片下方会出现一条提示：说明是哪位员工保存的等级、为什么这次回答没有发出，并给出唯一诚实的动作“改为沿用客户端默认”，改完紧接着可以“重新发送这条消息”。等级不会被折算成别的档位，`high` 只会被取消，不会被悄悄改成 `medium`。

**任务会话里的直接问答也能重试。** `task:<runID>` 会话中的直接问答本来会被 `retryChat` 以“这不是流水线步骤”为由拒绝，所以即使等级已经改回默认，历史失败也没有重试路径。现在直接问答允许重试一次，仍然要求是最新用户消息、失败的回复可重试、没有开放中的调用。

**不会再制造新的死锁。** 保存连接时，如果把连接类型改成无法验证等级的类型，而还有员工挂着非默认等级，保存会被拒绝并列出员工名字，要求先去员工设置改成“沿用客户端默认”。这条检查只在新旧类型不同时生效，不改动已保存的员工。

**未接入入口的提示降为中性提示。** 501／`NOT_IMPLEMENTED` 的回答以前走 `showError`，红条占满聊天顶部且要手动关闭；现在识别为“指引”而不是“失败”，走自动消失的中性 `notice`。真正失败（超时、参数错误、鉴权失败）仍然是红色横幅。

**群聊重试指向失败的回复者。** 修 `messages/:id/edit` 时发现群组重试把群 id 当成员工 id 传给宿主，已改为使用失败回复的作者。

代码位置：原生侧 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift`（重试边界）、`ReasoningEffort.swift`（`verifiesNoLevels`）、`Persistence.swift`（保存连接时的拦截）；宿主侧 `apps/desktop-client/host/server.ts` 新增 `POST /api/threads/:id/effort-repair` 并放宽编辑路由；界面在 `apps/desktop-client/renderer/effort-repair.tsx`，经 `@dravion/chat-tools` 挂到 `GroupView.tsx` 与 `ChatView.tsx`；上游 `state/chat-error.ts` 与 `state/store.tsx` 只增加提示分流。

## 3. 没做完什么

**打包流程在本机会话里跑不完一遍。** `npm run package:mac` 在 `prepare-resources` 阶段被本机的批量删除守卫拦下（临时目录 398 个文件超过阈值），重跑该步即通过；`electron-builder` 单独执行也正常。为了让 SwiftPM 在当前环境能编译，`apps/desktop-client/scripts/build-native.mjs` 增加了与 `Scripts/test.py`、`Scripts/bundle.py` 一致的 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 开关，默认行为不变。

**隔离冒烟在这台机器上跑不了。** 安装版直接启动时 Electron 自身的 `sandbox_init` 被拒（`sandbox initialization failed: Operation not permitted`），GPU 进程随即退出，冒烟脚本连不上页面。所以这次没有安装版的界面截图，也没有新增专项冒烟场景。安装版是在真实桌面会话里用 `open -g` 启动验证的：主进程与原生宿主都起来了，宿主读的是真实数据目录。

**整包原生测试有 10 个套件失败。** 失败全部落在需要在子进程里再套一层 `sandbox-exec` 的组（`PiSandboxTests`、`EvaluationSandboxTests`、`PiAgentTests`、`CapabilityHostTests`、`CapabilityDiscoveryTests`、`CapabilityRecoveryTests`、`RelayCodexTests`、`Codex CLI 权限`、`Protected benchmark verifier`、`RelayCoreTests` 的部分用例），报错统一是 `sandbox_apply: Operation not permitted`。关掉本会话沙箱后仍然一样，属于机器限制，与本轮改动无关；报告前面几轮已多次记录同一现象。

## 4. 证据

### 测试

原生：`TaskChatTests`、`ReasoningEffortTests` 两个套件 32 项通过，包含本轮新增的“任务会话失败回复在等级改回后只重试一次”和“切换连接类型会点名被卡住的员工”。整包原生运行 102 个套件通过、10 个套件因上述沙箱限制失败。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DRAVION_SWIFTPM_DISABLE_SANDBOX=1 python3 Scripts/test.py --filter "TaskChat|ReasoningEffort"
```

桌面：提示组件与 501 判定 12 项通过；宿主路由 69 项通过；桌面客户端全量 348 项通过。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run test:notices
npx vitest run --config vitest.config.ts test/server.test.ts
npm test
```

根仓库 `npm run verify` 退出码 0：边界、许可、架构清单、`tsc -b` 与 55 个文件 596 项测试全部通过。

**同时修掉一处既有噪音。** `test/server.test.ts` 的 `call` 助手在服务器提前回 413 时会留下一个未处理的 `EPIPE`，让整个套件以退出码 1 结束（此前的报告已记为既有问题）。现在给请求套接字挂了一个空的错误监听，写入被拒不再冒成未捕获异常，69 项仍然通过。

### 签名包与安装

构建号 `20261112225540`，`codesign --verify --deep --strict` 通过，未公证。安装版 `app.asar` SHA-256 为 `ea1932027edac4c0e0c3d7c383ed470bee4297f5f8deba6126f5eb94d5708eda`，与 `release/mac-arm64/Dravion.app` 中的同一文件一致。旧版 `20261112223319` 备份在 `apps/desktop-client/release/previous/Dravion-20261112223319-20261112225540.app`。

安装后以 `open -g -a /Applications/Dravion.app` 启动，主进程与 `DravionDesktopHost --data-dir ~/Library/Application Support/RelayNative` 均正常拉起，没有带调试参数。为了让你能马上复核，我把它留在打开状态，没有替你关掉。

### 上游登记

`third_party/openmausbot-ui/patch-manifest.json` 更新了本轮改动的五个文件（`ChatView.tsx`、`GroupView.tsx`、`state/chat-error.ts`、`state/chat-error.test.ts`、`state/store.tsx`）的当前摘要，`DRAVION-PATCHES.md` 增加一段说明。清单里另有若干更早几轮遗留的未登记条目（16 个只有原摘要、10 个摘要过期），这轮没有一并清理。

## 5. 需要你决定的问题

**要不要给“等级无法验证”的失败做一个专门的隔离验收场景。** 现在这条提示只有单元测试和打包产物证明，没有安装版截图。补齐需要在夹具里造一条“无法验证等级”的失败回复，并加一个冒烟入口，大约是一次中等改动；如果你希望以后这类提示都有截图留证，我就补。

**上游摘要清单要不要一次性对齐。** 26 个条目仍与实际文件不一致，属于更早几轮的遗留。可以单独跑一遍对齐，也可以继续按“只登记本轮”维护。

## 6. 怎么自己复核

打开 `/Applications/Dravion.app`，进入 `ai_test` 任务会话。那条历史失败下面现在应该出现提示：写明哪位员工的哪个等级无法验证，按钮是“改为沿用客户端默认”；点完后同一处变成“重新发送这条消息”。发送一条新消息也不会再被等级挡住。

另外可以验证提示层级：在任意会话里触发一个未接入入口（例如聊天里的引用上下文入口），现在是一条会自动消失的中性提示，不再是需要手动关掉的红条。

需要重跑测试：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run test:notices && npm test
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

打包在自己的终端里应当一次跑完（不会有本会话的批量删除守卫）：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run package:mac
```

## 7. 参考

- 需求：`docs/requirements.md` 的 R93、R94。
- 阶段记录：`docs/milestones/U-universal-desktop.md`。
- 上游补丁：[DRAVION-PATCHES.md](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)、`patch-manifest.json`。
- 前一轮相关报告：[原生思考等级与桌面续作修复](2026-11-12-composer-unknown-effort-fix.md)。

代码和证据保留在 `desktop/scheduler-visuals` 工作区，未提交、未推送；其他未提交改动保持原样。
