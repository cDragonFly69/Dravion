# 网络出口与 DNS／IPv6 保护

## 当前结论

严格代理保护已实现并安装，正式版本为 `20261126094201`。已在正式应用中开启并保存，沿用当前本机代理 `http://127.0.0.1:7890`；重开设置页和读取磁盘配置均确认生效。针对性测试、隔离 Chromium 验证及包内设置／网络回归通过。

保护针对 Dravion 接入的请求，减少意外直连、DNS 和 IPv6 绕过；不会改变上游代理的实际出口或 IP 信誉，也不能保证 Claude 账号不会被停用。

## 做完了什么

网络设置增加“严格代理”。开启后要求指定 IP 代理，外部目标不再使用系统 PAC、NO_PROXY 或直连列表；IPv6 目标也交给上游。上游不可用就报错，本机回环仍用于本地服务。旧配置默认保持原行为，开关保存后生效，关闭时保留原直连列表。

Chromium 的外部域名解析被明确阻止，实际目标解析交给本地路由服务；严格模式再通过 CONNECT 交给指定上游。真实测试发现仅设置 DNS 预取响应头仍会发出查询，因此最终使用解析器规则，并移除了无效的响应头方案。浏览器禁止非代理 WebRTC UDP，同时禁用 QUIC。

开启严格模式或切换其上游时，受管的旧外部连接会关闭，正在解析系统代理的旧请求也不能继续直连。传输启用 TCP 保活，不自动重放模型请求。普通非严格模式继续保留原有连接行为。

Claude 保留独立代理设置，严格模式要求开启且使用 IP 地址。Node 与原生入口在启动前检查账号、项目及文件型管理配置的代理覆盖；发现冲突明确停止，不输出配置值。代理设置只影响新启动调用，不终止已有 Claude 工作，不轮换身份、伪装地区或关闭 TLS 校验。

## 验证范围与限制

保护范围是 Dravion 窗口、内嵌浏览器、已接入宿主请求及遵守代理的执行器。豆包、WorkBuddy 等独立应用、系统浏览器、忽略代理的工具和未接入的原生请求不受此功能接管。上游代理如何解析域名、选择实际出口，以及 IP 信誉仍由上游决定；没有将“通过代理”标成“不会封号”。

浏览器外部 DNS 限制也作用于普通模式，依赖 DNS 的系统 PAC 脚本可能无法使用，需要选择明确代理。普通直连模式的 Node 路由仍会本地解析，只有严格模式才限制全部受管外部目标。没有修改系统 DNS、IPv6、代理客户端配置或防火墙。

初次官方文档读取失败，后续通过已验证的代理路径成功核对 Claude 网络说明、官方停用说明和 Electron GitHub 参数文档。官方停用说明列出使用政策、条款与不支持地区等原因，没有公开可据此计算“干净 IP”的评分机制；本轮没有构造这种评分或承诺免封。

## 证据

自动测试验证路由、持久化和错误边界；Chromium 探针使用合成域名、本机 HTTP 代理与 UDP 哨兵，直接观察真实网络事件。两者不代表公网服务长期可用或账号风险评分。

| 检查 | 证据 |
| --- | --- |
| 路由、Claude 配置与账号回归 | [83 项通过](assets/2026-11-26-network-egress-protection/targeted-final.txt) |
| 组件保存、重载与保留规则 | [26 项通过](assets/2026-11-26-network-egress-protection/renderer-tests.txt) |
| 原生 Claude 代理 | [4 项测试通过，含参数场景](assets/2026-11-26-network-egress-protection/native-final.txt) |
| Chromium 真实 DNS／UDP 行为 | [最终实现通过](assets/2026-11-26-network-egress-protection/chromium-egress-final.json)，DNS 任务 0、直接 STUN UDP 0，页面经代理成功加载 |
| DNS 预取失败定位 | [保留修复前事件类型与合成域名](assets/2026-11-26-network-egress-protection/chromium-egress-diagnostics.json) |
| 整仓验证 | [1,997 项通过，10 项跳过](assets/2026-11-26-network-egress-protection/verify.txt)，[运行回执](assets/2026-11-26-network-egress-protection/verify.json) |
| 类型与生产构建 | [类型检查](assets/2026-11-26-network-egress-protection/typecheck.txt)、[构建](assets/2026-11-26-network-egress-protection/build-final.txt)通过 |
| 真实 Claude CLI | [2.1.319 向本机代理发送 CONNECT](assets/2026-11-26-network-egress-protection/claude-cli-proxy.json)，假测试凭据，上游转发 0 次 |
| 设置实际窗口 | [复测通过](assets/2026-11-26-network-egress-protection/window-r2/result.json)，[严格模式断言](assets/2026-11-26-network-egress-protection/window-r2/claude-proxy-window.json)涵盖保存、重开、拒绝域名代理及深浅色 |
| 当前用户配置的代理 | [只读 CONNECT 200](assets/2026-11-26-network-egress-protection/configured-proxy-check.json)，未变更设置，不代表模型调用成功 |
| 当前出口的严格模式 HTTPS | [Anthropic 401、Claude 文档 200](assets/2026-11-26-network-egress-protection/live-egress.json)，TLS 校验正常，未携带真实凭据或调用模型 |
| 官方文档核对 | [来源与定向摘录](assets/2026-11-26-network-egress-protection/reference-via-proxy.json)，经当前代理读取成功 |
| 签名包与源码一致性 | [构建回执](assets/2026-11-26-network-egress-protection/package/build.json)，4,336 个输入构建前后一致，严格签名通过 |
| 包内设置与网络回归 | [设置](assets/2026-11-26-network-egress-protection/packaged-settings/result.json)、[网络](assets/2026-11-26-network-egress-protection/packaged-network/result.json)通过，均为隔离夹具，未调用真实模型 |
| 正式安装与数据保护 | [安装回执](assets/2026-11-26-network-egress-protection/installation.json)，392 条消息、176 条分工和业务数据摘要一致 |
| 正式严格模式启用 | [启用回执](assets/2026-11-26-network-egress-protection/installed-activation.json)，实际界面保存、重开及磁盘复核 |
| 交付复核与资源清理 | [最终复核](assets/2026-11-26-network-egress-protection/final-review.json)，安装包身份、源码、文档链接及隔离资源 |

首次回归因执行沙箱禁止监听本机端口而失败，[原记录](assets/2026-11-26-network-egress-protection/targeted-tests.txt)保留；经授权在沙箱外使用同一测试通过，没有放宽产品校验。

实际窗口首轮的功能断言通过，但退出超过测试规定的五秒，被隔离进程组清理；[退出记录](assets/2026-11-26-network-egress-protection/window/fixture-cleanup.json)保留，没有把该轮算作通过。复测正常退出；[清理复核](assets/2026-11-26-network-egress-protection/development-cleanup.json)确认两轮进程、端口和临时目录均已回收。

## 安装和实际生效

保护安装器将 `20261126091019` 更新为 `20261126094201`，签名及包内容与已验收候选一致。主进程与原生宿主正常运行，无调试参数；旧应用已移入废纸篓保留，候选副本清理完成。安装前后消息、分工、配置、知识和附件摘要一致，数据库检查正常，未发现运行中或状态未确认的任务。

随后通过正式应用的“设置 → 网络 → 代理设置”开启严格代理并保存；切到通用页再返回，仍显示“已保存：严格代理已开启”。磁盘版本为 revision 2、mode=proxy、strictProxy=true，普通与 Claude 代理均使用原有 `127.0.0.1:7890`。没有更换代理服务、编辑用户凭据或修改系统网络设置。

下图为签名候选包的隔离窗口验收，使用测试代理端口 7897；正式配置使用的是 7890。开关状态、已保存提示和保护范围说明均可见，深色版本见[对应截图](assets/2026-11-26-network-egress-protection/packaged-settings/strict-proxy-dark.png)。

![严格代理设置，隔离包内验收](assets/2026-11-26-network-egress-protection/packaged-settings/strict-proxy-light.png)

## 自行复核

当前已开启。可在“设置 → 网络 → 代理设置”检查严格代理的已保存状态、指定代理和 Claude 代理地址。外部独立应用需在其实际网络出口层另行配置；本轮没有对这些应用作防泄漏承诺。

开发验证使用仓库已安装的依赖，网络测试需要允许本机监听；原生测试编译后有 60 秒硬上限。Chromium 探针会清理自己的进程、端口、临时配置与原始日志。

```sh
npm test --workspace @dravion/desktop-client -- test/network-policy.test.ts test/network-monitor.test.ts test/claude-proxy.test.ts test/workspace-claude-accounts.test.ts
python3 platforms/desktop/Scripts/test.py --locked --filter ClaudeProxyTests
node apps/desktop-client/scripts/probe-network-egress.mjs /tmp/dravion-egress-result.json
npm run verify
```

## 参考

本轮细化 R18／R29／R77／R82，沿用既有网络设置与执行器权威。对应[需求](../requirements.md)、[来源登记](../source-provenance.md)和[阶段记录](../milestones/U-universal-desktop.md)。未提交、推送或切换分支，保留其他任务的已有修改。
