# Antigravity 授权代理接入与登录恢复

Tavro 的 Antigravity 登录、额度查询、聊天和本地终端已复用同一套系统代理处理，修复已包含在本机安装版中。2026 年 12 月 2 日，独立版 Antigravity 2.37.0 从普通应用入口重开后，原账号自动恢复；Tavro 使用现有账号和官方 agy 1.5.22 查询额度也已成功。[独立版登录回执](assets/2026-12-02-antigravity-auth-proxy/verification/standalone-auth.json) · [Tavro 额度回执](assets/2026-12-02-antigravity-auth-proxy/verification/live-login-route.json)

## 独立版为什么反复登录失败

15:37 起，独立版后台直连 Google Cloud Code 多次超时。当时主进程缺少代理变量，本机 FlClash 代理可连接 Google。通过已有代理启动器重开后，15:55:12 首次观察到账号有效。下次点击普通图标时仍需要让新后台取得同一代理。

按用户授权，在本机 `~/.zprofile` 追加了一个配置段。Antigravity 读取登录 shell 时带有专用标记，配置段仅在这个标记存在、且没有显式代理地址时启用。地址取自 macOS 当前已启用的本地固定 HTTP 和 HTTPS 代理。普通 shell、Antigravity 和显式留空代理三种情况均已实测，配置段只出现一次。[配置副本](assets/2026-12-02-antigravity-auth-proxy/antigravity-login-shell.zsh) · [shell 验证](assets/2026-12-02-antigravity-auth-proxy/verification/profile.json)

16:28:00 正常退出旧实例后，通过 macOS LaunchServices 打开应用。新语言服务进程在 16:28:01 启动，取得系统代理，16:28:05 返回 `get_auth_status valid=true`。同一启动周期内，独立的配置请求 `fetchConfig` 有一次超时，客户端记录了切换后备服务。[普通启动记录](assets/2026-12-02-antigravity-auth-proxy/verification/standalone-launch.json) · [新进程与账号结果](assets/2026-12-02-antigravity-auth-proxy/verification/standalone-auth.json)

## Tavro 中的改动

登录和额度查询按照实际传给官方 CLI 的环境处理代理。结构化聊天、直接启动的本地终端和经守护进程启动的本地终端复用同一逻辑。用户显式设置的代理地址或空值优先。只设置 `NO_PROXY` 时仍继承系统代理地址，同时保留绕过列表。授权码交换遇到连接超时会提示检查网络或代理。[本次源码差异](assets/2026-12-02-antigravity-auth-proxy/source-changes.diff)

16:45 的主机实测确认已有可读凭据。Google OAuth 端点的代理 CONNECT 返回 200，匿名 GET 返回 404。随后，官方 `/usage` 返回可解析的额度，状态为 `ok`。本轮验证覆盖现有账号和额度查询，模型生成请求数为零。Tavro 的诊断同时记录有 24 条系统绕过规则无法精确转换为 CLI 变量，这些目标按现有策略经过代理。[主机验证脚本](assets/2026-12-02-antigravity-auth-proxy/verify-login-route.mts) · [实测结果](assets/2026-12-02-antigravity-auth-proxy/verification/live-login-route.json)

## 安装和检查结果

16:41 的安装检查确认三个主进程 JavaScript 文件与本地构建逐字节一致，对应的源码映射覆盖七个运行时源文件，16:47 的 macOS 本机深度签名校验通过。中断后再次核对时，系统安装版已更新为 `1.4.214-local.1796203900555.c276d0b22a8a`，这三个运行时文件仍与已验证构建一致，七个源码文件也未变化；当前安装包再次通过深度签名校验。Git 分支、HEAD 和真实索引均与任务基线一致。[首次安装比对](assets/2026-12-02-antigravity-auth-proxy/verification/installed-content.json) · [首次签名检查](assets/2026-12-02-antigravity-auth-proxy/verification/installed-signature.json) · [恢复后核对](assets/2026-12-02-antigravity-auth-proxy/verification/resume-audit.json)

修复前复现了两项代理回归。修复后，六个测试文件的 45 项测试全部通过，Electron 主进程构建成功。整仓增量检查看到了 85,006 个变更文件，54 项检查有 33 项失败，包括更新器类型错误、本地化目录和关联测试。关联测试达到 60 秒上限。[修复前](assets/2026-12-02-antigravity-auth-proxy/verification/regression-before.txt) · [定向测试](assets/2026-12-02-antigravity-auth-proxy/verification/targeted-tests.txt) · [构建](assets/2026-12-02-antigravity-auth-proxy/verification/build-main.txt) · [整仓检查](assets/2026-12-02-antigravity-auth-proxy/verification/check-changed.txt)

本次涉及的九个现有 TypeScript 源码与测试文件单独通过了格式和 lint 检查。[格式检查](assets/2026-12-02-antigravity-auth-proxy/verification/source-format.txt) · [lint 检查](assets/2026-12-02-antigravity-auth-proxy/verification/source-lint.txt)

真实账号验证使用的是现有凭据。本轮没有重新走完整 Google OAuth 授权，也没有人为等待凭据过期以触发刷新，因此这些成功结果不能替代一次新的授权码交换或到期刷新实测。官方 CLI 进程及其后续授权请求会继承同一启动环境；代理可用性和 Google 账号资格仍由实际服务决定。

## 本机复核

在本机保持 FlClash 的系统代理开启。正常退出 Antigravity，再点平时使用的应用图标启动。第一条命令显示最近一次账号检查的时间与结果。第二条命令从仓库根执行，使用已安装的官方 CLI 和 Node 24 读取当前账号的额度。

```sh
rg -o '[0-9]{2}:[0-9]{2}:[0-9]{2}[^ ]*.*rpc=get_auth_status valid=(true|false)' "$HOME/Library/Logs/Antigravity/language_server.log" | tail -1 | awk '{print $1, $(NF-1), $NF}'
.dravion/orca-toolchain/node_modules/.bin/node --import tsx docs/reports/assets/2026-12-02-antigravity-auth-proxy/verify-login-route.mts "$HOME/Library/Application Support/Tavro/agent-runtimes/agy/1.5.22/agy"
```

本项归属 R97 和 OT 桌面阶段。[需求记录](../requirements.md#antigravity-auth-proxy-20261202) · [阶段记录](../milestones/OT-desktop.md#antigravity-auth-proxy-20261202)
