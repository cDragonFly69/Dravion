# 本机 Claude DNS 泄漏与代理绕行排查及加固报告

日期：2026-12-03。范围：macOS 27.2.1（arm64）本机代理 FlClash 0.9.5、Chrome、Tavro、Claude 桌面端、Claude Code 及局域网 Kernex 边界。

## 1. 一句话结论

本机用户态可安全修改的保护项已全部落地并验证：FlClash 活动配置已为全部 Claude／Anthropic／Anyrouter 域名绑定代理出口 DoH，Tavro 已开启严格代理与防 DNS／WebRTC／QUIC 泄漏保护，终端登录 Shell 与 GUI 会话环境变量已固定为断线即失败的 `http://127.0.0.1:7890`，Chrome 已通过企业策略禁用非代理 WebRTC UDP 与 QUIC。系统级 TUN 接管、系统 DNS 接管、Wi-Fi IPv6 禁用及 pf 断线阻断需要 macOS 管理员授权，尚未启用；在开启 TUN 前，不绕过系统代理的应用受保护，绕过系统代理且不读环境变量的进程仍可能直连。

## 2. 做完了什么

### 实际环境基线与修改前后对照

检查确认本机唯一运行中的代理客户端为 FlClash 0.9.5（Mihomo 内核），监听混合端口 `127.0.0.1:7890` 并开启了 Wi-Fi 系统代理，但未开启 TUN，系统 `scutil --dns` 指向本地路由器与阿里 IPv6 DNS（`fe80::62a3:e3ff:fe0a:e5fa%en0`、`2400:3200::1`、`192.168.1.1`、`192.168.0.1`），`en0` 存在公网 IPv6（`2409:8a28:82:2c71:...`）。Claude Code 当前 `ANTHROPIC_BASE_URL` 指向 `https://anyrouter.top/v1`，Kernex 部署在局域网主机 `192.168.0.103:18082`，两者均保持原状未改凭据。

| 检查项 | 修改前 | 修改后 | 实际修改位置 |
| --- | --- | --- | --- |
| FlClash 活动配置 DNS 策略 | `nameserver-policy` 仅含 `claude.ai` 与 `anthropic.com`，未显式指定代理组 | 补齐 `claude.com`、`claudeusercontent.com`、`claudemcpclient.com`、`claudemcpcontent.com`、`claude.app`、`anyrouter.top`，全部显式绑定 `https://8.8.8.8/dns-query#节点列表` 与 `https://1.1.1.1/dns-query#节点列表`；保留 `proxy-server-nameserver` 与 `192.168.0.0/16` 直连 | `~/Library/Application Support/com.follow.clash/profiles/382430735190986752.yaml` |
| Tavro 严格代理保护 | `managed-network-settings.json` 不存在，未开启防泄漏开关 | 开启 `strictProxy: true`、`proxyUrl` 与 `claudeProxy` 指向 `http://127.0.0.1:7890`；下次重启 Tavro 即启用 `--disable-quic`、`--host-resolver-rules` 与 `disable_non_proxied_udp` | `~/Library/Application Support/Tavro/managed-network-settings.json` |
| Claude Code 终端代理 | `~/.zprofile` 仅在 Antigravity 注入时读 `scutil`，普通终端无代理变量，代理断开后直连 | 新增固定 `HTTP_PROXY`/`HTTPS_PROXY` 及小写变量指向 `http://127.0.0.1:7890`（不写 SOCKS），`NO_PROXY` 保留本机与局域网 `192.168.0.0/16`；不修改 `~/.claude/settings.json` 以兼容 Tavro 严格模式校验 | `~/.zprofile` |
| macOS GUI 会话代理 | `launchctl` 未设置代理变量，桌面应用依赖系统代理开关 | 通过 `launchctl setenv` 为当前登录会话写入大小写 HTTP／HTTPS 代理与 `NO_PROXY`，代理关闭时显式失败 | 当前 macOS 用户会话 `launchctl` |
| Google Chrome 防泄漏策略 | 无 `WebRtcIPHandling` 与 `QuicAllowed` 策略，存在 WebRTC UDP 与 QUIC 443 绕行风险 | 写入 `WebRtcIPHandling=disable_non_proxied_udp` 与 `QuicAllowed=false`；因 TUN 尚未启用，按规则暂保留浏览器原有 DoH 设置，且未关闭日常浏览器 | `com.google.Chrome` 用户级 defaults |

### 备份与恢复准备

修改前已保留文件权限备份至 `~/.local/backups/claude-dns-hardening-20261203/`，并生成一键恢复脚本 `~/.local/backups/claude-dns-hardening-20261203/restore.sh`（权限 `700`）。对 WebRTC 限制的副作用说明：`disable_non_proxied_udp` 会阻止浏览器通过直连 UDP 暴露真实公网或局域网 IP，但部分纯 P2P 语音／视频通话若不支持 TCP 或 TURN 中继，可能出现无法接通或延迟升高。

## 3. 没做完什么

**系统级 TUN、系统 DNS 接管、IPv6 关闭与 pf 断线阻断未启用。** 本机 `sudo -n true` 需要管理员密码，且 FlClash 开启 TUN 需要 macOS 图形化管理员授权；为不越权且不中断当前会话，未强行修改系统路由表与网络服务配置。需你在 FlClash 界面开启「虚拟网卡（TUN）」并勾选严格路由与 DNS 劫持（覆盖 `any:53` 与 `tcp://any:53`），并在 FlClash 中重载配置让修改后的 YAML 生效；若代理节点不支持 IPv6，再在系统终端执行最小范围的 Wi-Fi IPv6 禁用命令（`sudo networksetup -setv6off "Wi-Fi"`），确认系统 DNS 全部进入 TUN 后再关闭 Chrome 独立 DoH（`defaults write com.google.Chrome DnsOverHttpsMode -string "off"`）。

**`~/.zshrc` 属主为 `root` 导致无权写入。** 检查 `ls -laO ~/.zshrc` 显示属主为 `root:staff`（0 字节），普通用户无法写入，因此固定代理块写入了 `~/.zprofile`（登录 Shell 生效）；若某些终端以非登录交互 Shell 启动，可自行 `sudo chown dragonfly:staff ~/.zshrc` 后补充同一段配置。

**远程 Kernex 服务器的出口不在本机控制范围内。** Kernex 运行在局域网主机 `192.168.0.103:18082`，本机 `NO_PROXY` 与 FlClash 规则已保留对 `192.168.0.0/16` 的局域网直连，但 Kernex 服务端向上游调用 Claude 时的出口和 DNS 需在 `192.168.0.103` 主机侧独立加固。

**未执行的动态场景验证。** 因未开启系统级 TUN 且未执行需管理员权限的网卡切换／断网操作，以下场景尚未实测：系统级 IPv6 流量拦截、Wi-Fi 切换、睡眠唤醒后的 TUN 恢复、以及全网卡 `tcpdump` 抓包验证。

## 4. 证据

以下验证均在修改完成后实测，没有关闭日常浏览器，也没有启动常驻调试进程。

- 登录 Shell 环境变量：`env -i ... /bin/zsh -l -c 'env'` 确认大小写 `HTTP_PROXY`、`HTTPS_PROXY` 均为 `http://127.0.0.1:7890`，`NO_PROXY` 均为 `localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16`。
- GUI 会话与 Chrome 策略：`launchctl getenv` 返回 6 项预期代理变量；`defaults read com.google.Chrome` 返回 `WebRtcIPHandling=disable_non_proxied_udp` 与 `QuicAllowed=0`；`~/Library/Application Support/Tavro/managed-network-settings.json` 格式完整。
- 正常代理出口：`curl -x http://127.0.0.1:7890 https://api.anthropic.com` 通过本地代理完成 CONNECT 远端解析（`remote_ip=127.0.0.1`，`http_code=404`）；出口公网 IP 为 `18.176.127.152`。
- 断线阻断（Fail-Closed）：将大小写代理环境变量均指向不可达端口 `http://127.0.0.1:17899` 后请求 `https://api.anthropic.com`，0ms 立即失败（`curl: (7) Failed to connect to 127.0.0.1 port 17899`，退出码 `7`），无直连回退。
- 局域网分流保留：同样指向不可达代理 `127.0.0.1:17899` 时请求 `http://192.168.0.103:18082/`，请求直接发往 `192.168.0.103` 而未发往代理端口，证明 `NO_PROXY` 保留了局域网访问。
- TUN 未开启佐证：`dig @127.0.0.1 -p 5353 api.anthropic.com` 超时无监听，确认当前 FlClash 尚未开启 TUN 下的系统 DNS 接管。

## 6. 用户怎么自己复核与一键恢复

在 FlClash 界面重载当前配置并开启 TUN 后，可重启 Tavro、Chrome（或在 `chrome://policy` 点击重新加载）与 Claude 桌面端使全部策略生效。

一键恢复本次全部用户态修改：

```sh
~/.local/backups/claude-dns-hardening-20261203/restore.sh
```

随后在 FlClash 界面点击「重载配置」即可回到修改前状态；如后续在系统层执行过 `sudo networksetup -setv6off "Wi-Fi"` 或关闭 Chrome DoH，可分别用 `sudo networksetup -setv6automatic "Wi-Fi"` 与 `defaults delete com.google.Chrome DnsOverHttpsMode` 恢复。

## 7. 参考

- 备份目录与恢复脚本：`~/.local/backups/claude-dns-hardening-20261203/restore.sh`。
- 本机实际修改文件：`~/Library/Application Support/com.follow.clash/profiles/382430735190986752.yaml`、`~/Library/Application Support/Tavro/managed-network-settings.json`、`~/.zprofile`。
- 官方依据：Claude Code Enterprise Network Configuration（仅支持 HTTP/HTTPS 代理，不支持 SOCKS）、Mihomo DNS `respect-rules`／`proxy-server-nameserver`／`nameserver-policy` 与 TUN `strict-route`／`dns-hijack` 文档、Chrome Enterprise `WebRtcIPHandling`／`QuicAllowed`／`DnsOverHttpsMode` 策略文档。
