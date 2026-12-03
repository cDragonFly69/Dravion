# R97 运行中预设同供应商模型与思考等级报告

日期：2026-12-02
范围：OT 桌面阶段，聊天运行中的模型与思考等级切换
结论：同账号或同 API 供应商下运行中修改模型和思考等级已在源码、单测、构建和组件夹具中修通，本机已安装应用尚未重新打包替换。

## 1. 一句话结论

会话正在运行或仍有排队消息时，用户现在可以直接在当前账号或 API 供应商下切换模型并拖动思考等级滑块，修改不会中断当前回合，并会自动带入后续排队消息和下一轮发送。更换不同的 API 供应商或订阅账号仍保持运行中锁定，避免中途切换凭据和进程环境。当前改动已通过定向验证和桌面构建，但日常打开的已安装桌面应用还没有替换为新构建版本。

## 2. 做完了什么

**拆分同供应商选项修改与跨供应商切换。** 此前无论改模型、调思考等级还是换供应商，都会统一走停掉空闲子进程再重启的通道，导致运行中全部锁死。现在策略层区分了供应商切换权限与同源选项权限，只要账号、供应商和端点标识未变，运行中可以直接更新会话路由和已选参数，不停止当前子进程。改动放在 `src/shared/cc-switch/cc-switch-types.ts`、`src/main/cc-switch/cc-switch-session-policy.ts`、`src/main/cc-switch/cc-switch-session-selection.ts`、`src/main/cc-switch/cc-switch-ipc.ts` 和 `src/main/native-chat/agent-session-wire/options/structured-agent-session-launch-change.ts`。

**保障当前回合收尾与重置默认思考等级。** 运行中修改思考等级或将其切回默认档位时，正在收尾的旧回合回报 `ran-options` 不会再与新路由冲突报错。若用户把明确设置过的思考等级切回默认，Codex 和 Claude 会在当前回合结束后、下一轮发送前自动平滑重启空闲子进程以恢复默认行为。改动放在 `src/main/runtime/agent-session/records/agent-session-record-options.ts`、`src/main/codex/structured/turns/codex-structured-message-options.ts`、`src/main/codex/structured/session-lifecycle/codex-structured-session-state.ts`、`src/main/codex/structured/session-lifecycle/codex-structured-session-start.ts`、`src/main/codex/structured/session-lifecycle/codex-structured-session-adapter.ts`、`src/main/claude/structured/claude-structured-session-state.ts`、`src/main/claude/structured/launch/claude-structured-spawn-options.ts` 和 `src/main/claude/structured/launch/claude-structured-options.ts`。

**解锁运行中的模型列表与思考滑块界面。** 当会话绑定了管理账号或 CC Switch 供应商且正在运行时，模型菜单中属于当前供应商的模型行和底部思考等级滑块不再变灰禁用，也不再在滑块下方显示更换供应商的锁定提示。点开左下角提供商切换菜单时，切换其他供应商或客户端配置仍保持禁用并给出明确提示。改动放在 `src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx`、`src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx`、`src/renderer/src/components/native-chat/session/options/controls/native-chat-model-settings.ts` 和 `src/renderer/src/components/native-chat/session/options/controls/NativeChatOfficialModelCatalog.fixture.tsx`。

## 3. 没做完什么

**本机安装版未替换。** 本次只完成了仓库内的 Electron 生产构建，没有重新签名打包并替换 `/Applications/Tavro.app`。原因是重新打包并替换日常运行的应用需要停掉正在使用的桌面进程并执行签名安装；需要你确认后，再执行打包替换或从源码运行新构建。

**真实外部 CLI 回合未在本次联调。** 本次使用合成主机夹具和离线组件夹具完成了状态机与交互验证，没有向真实 Codex 或 Claude 线上账号发起运行中多回合调用。原因是真实调用依赖线上会话额度与实时工具执行；更新安装包后，你可以在任意进行中的聊天里直接切换模型和思考等级复验。

**仓库既有错误未顺带改动。** `pnpm tc:node` 仍有两处既有更新器类型错误（`src/main/updater/lifecycle/updater-install-execution.ts` 和 `src/main/updater/mac-install/updater-mac-install-preflight.ts`），`src/main/cc-switch/cc-switch-provider.test.ts` 也有一处既有 `reasoningConfigured` 字段断言漂移。这些均不在本次改动范围内，本次修改的 18 个文件零报错。

## 4. 证据

### 测试

定向状态机测试 1 个文件、14 项全部通过（耗时 8.39 秒），覆盖 Claude 与 Codex 在运行中同供应商更新模型和思考等级、拒绝跨供应商切换、运行中重置默认思考等级、旧回合 `ran-options` 收尾不冲突、排队消息继承新参数以及空闲更新保持可切换状态。代码格式与 `oxlint` 在全部 18 个修改文件上 0 报错、`pnpm tc:web` 0 报错。完整汇总见 `docs/reports/assets/2026-12-02-running-model-effort-selection/verification-summary.txt`。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm test src/main/cc-switch/cc-switch-session-change.test.ts --maxWorkers=2
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm tc:web
```

### 构建

`pnpm run build:electron-vite` 退出码 0，主进程 14,686 个模块、preload 450 个模块（沙箱契约校验通过）、renderer 444 个 chunk（压缩后 11,397.1 KB，构建耗时 14.69 秒）。该构建证明所有主进程、preload 与前端改动可完整打包，不代表已替换 `/Applications/Tavro.app`。

### 截图

以下截图来自无头 Chromium 渲染的真实生产组件夹具（`NativeChatOfficialModelCatalog:running*`，6 张浅深主题截图在 8.66 秒内全部通过断言并清理了夹具服务）。组件夹具证明运行中界面解锁状态、点击切换模型、键盘调节思考等级及供应商菜单继续锁定；不证明真实线上 Codex 或 Claude CLI 进程的端到端响应。

![运行中同供应商模型列表与思考滑块保持可用](assets/2026-12-02-running-model-effort-selection/native-chat__session__options__controls__NativeChatOfficialModelCatalog--running.light.png)

![运行中直接切换模型并调整思考等级后的界面状态](assets/2026-12-02-running-model-effort-selection/native-chat__session__options__controls__NativeChatOfficialModelCatalog--runningUpdated.light.png)

![运行中打开提供商菜单时仍锁定跨供应商切换](assets/2026-12-02-running-model-effort-selection/native-chat__session__options__controls__NativeChatOfficialModelCatalog--runningSourcesLocked.light.png)

## 6. 怎么自己复核

在仓库根目录且已安装依赖（Node 24 与 `.dravion/orca-toolchain` 内的 pnpm 12.18.0）的条件下，运行下面三条命令即可复现定向测试、交互式夹具截图和桌面构建。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm test src/main/cc-switch/cc-switch-session-change.test.ts --maxWorkers=2
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot 'native-chat/session/options/controls/NativeChatOfficialModelCatalog:running*' --theme both --out docs/reports/assets/2026-12-02-running-model-effort-selection
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot --stop
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm run build:electron-vite
```

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/OT-desktop.md`（`#running-model-effort-selection-20261202`）
- 呈现规范：`docs/reporting.md`
- 需求编号：R97
- 验证摘要：`docs/reports/assets/2026-12-02-running-model-effort-selection/verification-summary.txt`

---

源码与报告留在当前工作区，未提交或推送，未替换 `/Applications/Tavro.app`。
