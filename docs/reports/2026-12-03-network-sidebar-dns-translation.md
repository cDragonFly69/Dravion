# 翻译未触发诊断、Claude 防泄漏原理与右侧网络面板修复

日期：2026-12-03。范围：聊天翻译行为说明、DNS 与 WebRTC 及 RTT 原理研究、右侧栏白块遮挡与 Muyu 风格网络面板修复。

## 1. 一句话结论

右侧栏在切回协作模式后被白块遮挡的问题已定位并修复，网络侧栏已过滤本机回环噪声并对齐 Muyu 标记图标尺寸，Claude 专用代理模式现已同步禁用 QUIC 与非代理 WebRTC UDP；聊天翻译未译出回复是因为回复本身已是中文而按规则跳过。定向检查、单元测试、双主题组件截图及 ARM64 签名打包替换 `/Applications/Tavro.app` 均已完成，新版应用已启动运行。

## 2. 做完了什么

### 聊天翻译未译出回复的原因

第一张图中用户发送的「你好」已完成发出翻译，气泡下方显示了英文译文「Hello」，网络列表也记录了 `api.deepseek.com` 的请求。因为同一会话前几轮均为中文，模型收到「Hello」后仍用中文回复了「你好，我在。」。

回复翻译服务在 `src/main/dravion-tools/translation/chat-translation-service.ts` 中默认将方向固定为英文译简体中文，并在 `src/shared/dravion-tools/chat-translation-text.ts` 用 `needsTranslation` 判断正文是否包含英文且汉字占比低于 20%。「你好，我在。」全部为中文，服务返回 `skipped`，界面按设计隐藏译文区；更早的回复因不是最新一条，未自动检测，所以仍保留手动的「翻译回复」按钮。

### DNS 泄漏、WebRTC 泄漏与 RTT／TCPing 不对等原理及防护

在代理场景下，风控识别客户端通常依赖三类网络层信号，其中前两类可在应用和代理配置层消除，第三类受物理光速和 TCP 终止位置约束。

- **DNS 泄漏**：客户端在发起 `CONNECT` 或 `SOCKS5` 前若先调用本机系统 DNS、Chromium 预取或直连 DoH 解析 `api.anthropic.com`，本地运营商 DNS 会留下记录或返回亚洲边缘节点，与海外代理出口 IP 的归属地矛盾。Tavro 开启严格代理保护后，强制上游代理为纯 IP、注入 `--host-resolver-rules` 阻断本机解析，并通过 `CONNECT <域名>:443` 把域名原样交给上游代理远端解析；同时需确保本地代理软件（如 Clash、Mihomo、sing-box）使用 `fake-ip` 或远端解析规则，不在本地查询国内 DNS。
- **WebRTC 与 QUIC 泄漏**：浏览器或 Electron 内的 WebRTC ICE 会通过非代理 UDP 直连 STUN 服务器暴露本机真实公网与局域网 IP，QUIC 也会绕过 HTTP 代理走 UDP 443。本次修改 `src/main/network/managed/network-desktop.ts`，将 `--disable-quic` 与 `setWebRTCIPHandlingPolicy('disable_non_proxied_udp')` 从仅严格模式扩展到「严格代理保护或 Claude 专用代理开启时均生效」，减少仅开 Claude 代理时的泄漏面。
- **RTT 与 TCPing 不对等及 BGP 路由**：当客户端通过 HTTP 代理或中转节点访问目标时，TCP 三次握手终止在代理落地机，服务端测得的 TCP RTT 是落地机到目标边缘的时延（例如美西机房内 2ms）；而 TLS ClientHello／Finished 与 HTTP/2 PING 由用户本机经跨境链路往返，应用层 RTT 往往超过 150ms。服务端对比同一连接上的 TCP RTT 与 TLS RTT，再结合 BGP AS 路径与非对称路由即可识别代理解包。纯应用层 HTTP 代理无法绕过物理光速，要消除这种不对等，需要将 Claude 直接运行在远端落地主机（Tavro 的 Remote Host／SSH 工作区），或使用不在中间拆包重装 TCP 的端到端三层隧道（如直连落地节点的 WireGuard／TUN）。

### 右侧栏白块遮挡与 Muyu 网络面板修复

图一的文件树和图二的网络列表右侧均被同一块纯白矩形遮挡。根因是 `CodeModeHost.tsx` 在切回协作模式时将外层容器设为 `visibility: hidden` 以保留编辑器状态，而子组件 `src/renderer/src/components/code-mode/CodeConversationPanel.tsx` 未判断 `codeModeVisible`，仍显式写入 `visibility: visible`，按 CSS 规范覆盖了祖先的隐藏状态，在右侧栏上方画出了空白底面。

- 修复 `src/renderer/src/components/code-mode/CodeConversationPanel.tsx`，在 `codeModeVisible` 为假时同步设置 `visibility: hidden`、`pointerEvents: none` 与 `inert`，彻底消除切回协作模式后的白块遮挡。
- 修复 `src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx`，在右侧栏模式下过滤 `127.0.0.1`、`::1`、`localhost` 等本机内部回环请求，避免 Tavro 自身的本地服务请求刷屏（设置页的完整诊断视图保留回环记录）。
- 调整 `src/renderer/src/components/settings/advanced/network/NetworkConnectionRow.tsx` 的标记图标为 `size-3.5`（14px），对齐本机 Muyu 的实测尺寸。

## 3. 没做完什么

**`tc:web` 与 `tc:node` 全量命令因仓库既存问题返回非零。** `tc:web` 仅报未修改文件 `NativeChatPaneHeader.fixture.tsx` 的 3 处类型错误，`tc:node` 仅报未修改文件 `updater-install-execution.ts` 与 `updater-mac-install-preflight.ts` 的 3 处类型错误；本次修改的 4 个文件本身均为 0 错误。

## 4. 证据

四份修改文件的格式与静态检查全部通过：`oxfmt` 4/4 通过，`oxlint` 0 警告 0 错误。

ARM64 签名打包与替换安装已完成并通过 `codesign --verify --deep --strict` 深度校验，临时 `dist/`、`out/` 与旧备份已清理：版本 `1.4.214-local.1796283009273.c276d0b22a8a`，ASAR SHA-256 `df42aa5abfb8ec3c7900aa350b855cd0c10bf952bc269015ad016f1fdd6b15b0`，运行 PID `51694`，详见[安装回执](assets/2026-12-03-network-sidebar-dns-translation/installation.json)。

受管网络单元测试全部通过：`src/main/network/managed/network-request-observer.test.ts`（3 项）与 `src/main/network/managed/network-protection.test.ts`（4 项），合计 7 项通过，耗时 203ms。单元测试证明代理解析、凭据清理、缓存隔离与受管连接保护不变量，不证明完整桌面窗口的运行态。

生产组件夹具 `right-sidebar/network/NetworkPanel:sidebar349` 在浅色与深色主题下各生成 1 张截图（冷启动首帧有一条既存资源 404，两张图均完整渲染），验证 349px 窄栏下 Muyu 双行结构、域名截断、路线标签与无白块遮挡。

![网络侧栏浅色组件截图](assets/2026-12-03-network-sidebar-dns-translation/right-sidebar__network__NetworkPanel--sidebar349.light.png)

![网络侧栏深色组件截图](assets/2026-12-03-network-sidebar-dns-translation/right-sidebar__network__NetworkPanel--sidebar349.dark.png)

## 6. 用户怎么自己复核

在仓库根目录且已安装 Node 24 与本仓 pnpm 12.18.0 的环境下，运行以下命令可复现本轮格式、静态检查、网络单元测试与组件截图。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
pnpm exec oxfmt --check \
  src/renderer/src/components/code-mode/CodeConversationPanel.tsx \
  src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx \
  src/renderer/src/components/settings/advanced/network/NetworkConnectionRow.tsx \
  src/main/network/managed/network-desktop.ts
pnpm exec oxlint \
  src/renderer/src/components/code-mode/CodeConversationPanel.tsx \
  src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx \
  src/renderer/src/components/settings/advanced/network/NetworkConnectionRow.tsx \
  src/main/network/managed/network-desktop.ts
pnpm test src/main/network/managed/network-request-observer.test.ts src/main/network/managed/network-protection.test.ts --maxWorkers=2
```

## 7. 参考

- 修改源码：`src/renderer/src/components/code-mode/CodeConversationPanel.tsx`、`src/renderer/src/components/settings/advanced/network/ManagedNetworkConnections.tsx`、`src/renderer/src/components/settings/advanced/network/NetworkConnectionRow.tsx`、`src/main/network/managed/network-desktop.ts`。
- 聊天翻译判断逻辑：`src/main/dravion-tools/translation/chat-translation-service.ts`、`src/shared/dravion-tools/chat-translation-text.ts`。
- 既有 Muyu 网络侧栏参考与设计：[网络侧栏还原报告](2026-12-01-network-muyu-routing.md)、[Muyu 网络设计方案](2026-11-29-network-muyu-design.md)。
