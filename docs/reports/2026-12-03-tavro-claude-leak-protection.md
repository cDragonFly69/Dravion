# Tavro 内置「Claude 防泄漏保护」功能落地报告

日期：2026-12-03。范围：按已确认的三项设计决策在 Tavro 桌面端落地「Claude 防泄漏保护」开关、自动代理探测、局域网 Kernex 直连放行与实时环境体检，并完成 ARM64 打包签名与 `/Applications/Tavro.app` 替换安装。

## 1. 一句话结论

Tavro 现已内置「Claude 防泄漏保护」功能，默认仅在使用 Claude 会话时自动开启并读取本机系统代理，断线即阻断发送不回退直连，同时自动放行局域网 Kernex；Claude 聊天输入栏新增实时防泄漏盾牌按钮和 4 项环境体检弹窗，设置页与输入栏完全联动。14 个改动文件全部通过格式与静态检查，8 项受管网络单元测试通过，新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app`（同时包含本轮 Antigravity 账号模型同步与图标替换）。

## 2. 做完了什么

### 三档模式与自动系统代理探测

在 `src/shared/network/managed-network.ts`、`src/main/network/managed/network-policy.ts`、`src/main/network/managed/system-proxy-probe.ts` 和 `src/main/network/managed/network-service.ts` 中新增 `auto` 模式（设为默认）：

- **仅 Claude 自动保护（默认）**：启动 Claude 会话时自动接管，通过 macOS `scutil --proxy`（或其他平台环境变量）自动读取系统代理（如 `http://127.0.0.1:7890`），也支持在设置页手动覆盖；一旦探测到可用代理即缓存，代理离线时按缓存地址 fail-closed 阻断，不静默回退直连。
- **始终全局严格 / 关闭**：支持在输入栏或设置页一键切换，全局模式提示重启一次 Tavro 以应用 Chromium 进程级 `--host-resolver-rules` 与 `--disable-quic`。
- **局域网 Kernex 自动直连**：在 `network-policy.ts` 中新增 `privateLanHost` 识别 `10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`169.254.0.0/16` 与 `.local`；Claude 通道访问局域网端点（如 `192.168.0.103:18082`）自动直连，外部域名全部走本地受管代理 `CONNECT <域名>:443` 远端解析。
- **WebRTC 与 QUIC 同步保护**：`src/main/network/managed/network-desktop.ts` 在 `auto` 或 `proxy` 模式下即禁用 QUIC 并设置 `setWebRTCIPHandlingPolicy('disable_non_proxied_udp')`。

### 输入栏盾牌入口与实时 4 项环境体检

新增 `src/main/network/managed/claude-leak-health.ts`、IPC 通道 `settings:managed-network:health-check`（`network-settings-ipc.ts`、`settings-api.ts`、`settings-bridge.ts`）以及前端组件 `src/renderer/src/components/native-chat/composer/controls/ClaudeLeakProtectionChip.tsx`：

- **输入栏盾牌**：仅在 Claude 会话输入栏显示，实时呈现「防泄漏已开」「全局防泄漏」「代理离线」「防泄漏已关」状态。
- **一键切换与体检弹窗**：点击盾牌可直接切换「仅 Claude／全局严格／关闭」，并执行 4 项只读体检——上游代理 TCP 连通性、macOS TUN 路由、系统 DNS 指向与物理网卡公网 IPv6 暴露；发现 IPv6 等系统层风险时提供一键复制修复命令，不越权修改系统网络配置。
- **设置页同步**：`src/renderer/src/components/settings/advanced/network/ManagedNetworkSettingsSection.tsx` 已同步新增「Auto-protect Claude sessions (recommended)」选项与可选手动覆盖输入框。

## 3. 没做完什么

**全量 `tc:web` 与 `tc:node` 仍有与本轮无关的既存类型错误。** 报错分别位于未修改的 `NativeChatPaneHeader.fixture.tsx`（3 处）和 `updater-install-execution.ts`／`updater-mac-install-preflight.ts`（3 处）；本轮新增和修改的 14 个文件均为 0 类型错误。

## 4. 证据

14 个新增和修改文件通过 `oxfmt` 与 `oxlint`（0 警告、0 错误）。

受管网络单元测试 `src/main/network/managed/network-protection.test.ts`（5 项）与 `src/main/network/managed/network-request-observer.test.ts`（3 项）共 8/8 全部通过，覆盖 `privateLanHost` 局域网放行、`auto` 模式配置校验、凭据清理和代理覆盖审计。

ARM64 签名打包完成并通过 `codesign --verify --deep --strict` 深度校验，已原子替换安装至 `/Applications/Tavro.app` 并启动运行，临时 `dist/`、`out/` 与旧备份已清理，安装回执见[installation.json](assets/2026-12-03-tavro-claude-leak-protection/installation.json)。

## 6. 用户怎么自己复核

1. 打开刚启动的 `/Applications/Tavro.app`，新建或切到一个 Claude 会话。
2. 在输入框左下角点击「防泄漏已开」盾牌，确认上游代理显示 `http://127.0.0.1:7890` 且 4 项体检状态清晰可见。
3. 尝试切换到「关闭」再切回「仅 Claude」，或在「设置 → 高级 → 网络」确认状态同步。

## 7. 参考

- 新增与修改源码：`src/shared/network/managed-network.ts`、`src/main/network/managed/system-proxy-probe.ts`、`claude-leak-health.ts`、`network-listeners.ts`、`network-service.ts`、`network-policy.ts`、`network-desktop.ts`、`network-settings-ipc.ts`、`src/preload/api/preferences/settings-api.ts`、`settings-bridge.ts`、`src/renderer/src/components/native-chat/composer/controls/ClaudeLeakProtectionChip.tsx`、`NativeChatComposerActions.tsx`、`src/renderer/src/components/settings/advanced/network/ManagedNetworkSettingsSection.tsx`。
- 安装回执：[installation.json](assets/2026-12-03-tavro-claude-leak-protection/installation.json)。
