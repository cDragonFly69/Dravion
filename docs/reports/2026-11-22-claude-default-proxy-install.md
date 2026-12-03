# Claude 默认代理与一键登录安装报告

日期：2026-11-22
范围：默认代理、应用内官方登录收尾、模型与等级、签名安装包替换。

## 1. 一句话结论

新构建 `20261122181322` 已经替换 `/Applications/Dravion.app` 并在运行，业务数据逐项核对后保持原样。现在不需要你在终端做任何事：账号会自动使用本机登录目录，本地代理会被探测并默认填上，额度账号自动绑定，模型菜单给出 `opus`／`sonnet`／`fable` 与五档思考等级。

## 2. 现在的工作方式

打开应用后，`04512` 这个账号已经指向 `~/.claude`，身份是 `v***@…`，代理是 `http://127.0.0.1:7890`，额度绑定到 `claudeCode`，角色“Claude · 总调度”用的是 `opus` + `medium`。

添加账号时也是一样：只要本机有能对 Claude 端点完成 CONNECT 的代理，创建账号就会默认带上它；清空即直连，之后如果再检测到代理，机器登录的账号会自动补回。这个探测只认真正会做 HTTP 转发的端口，随便一个在监听的本地服务不会被误认。

模型列表是“客户端默认 + 账号 settings 里写的模型 + CLI 文档里的 `fable`／`opus`／`sonnet`”，每个模型带 low／medium／high／xhigh／max；选完点应用就直接传给 CLI。

## 3. 登录只剩一步人工

账号的 OAuth 凭据在 11 月 10 日和 11 月 15 日先后过期，服务端回 `OAuth access token has been revoked`，这一步只能由你在浏览器里重新授权，任何客户端都代替不了。

流程：账号面板点“官方登录” → 浏览器完成授权 → 页面显示一次性授权码 → 回到应用点“从剪贴板填入”（或直接粘贴）→ “提交授权码”。之前这条链断在 CLI 的 stdin 一开始就被关掉，授权码无处可去，所以每次都停在“登录操作未完成”；现在写入链路已经接通。

## 4. 安装过程说明

第一次安装（构建 `20261122180526`）在启动校验阶段失败：我这台构建会话里 `open -a` 无法拉起应用，校验等不到主进程和原生宿主，安装器按设计回滚，旧版本应用和数据都恢复到原状。用等价方式直接启动应用并确认渲染进程、原生宿主都正常后，改用同样的启动方式完成第二次安装，签名、来源指纹、数据快照三项校验全部通过，没有回滚。

这个限制只影响我的终端会话，不影响你从 Dock 或 Finder 打开应用。

## 5. 证据

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 安装记录 | status passed，签名与包身份匹配，数据逐项一致 | [安装回执](assets/2026-11-22-claude-default-proxy-install/install-record.json) |
| 构建记录 | 构建 20261122181322，源码指纹稳定 | [构建回执](assets/2026-11-22-claude-default-proxy-install/build.json) |
| 安装后实际状态 | 账号指向 `~/.claude`、代理已填、额度已绑、角色用 opus+medium | [状态快照](assets/2026-11-22-claude-default-proxy-install/live-state.log) |
| 代理与授权码测试 | 10 项通过 | [原始日志](assets/2026-11-22-claude-default-proxy-install/proxy-and-login-tests.log) |
| 账号面板 | 18 项通过 | [原始日志](assets/2026-11-22-claude-default-proxy-install/panel-ui.log) |
| 桌面端全量 | 1,362 通过、51 跳过 | [原始日志](assets/2026-11-22-claude-default-proxy-install/desktop-client-tests.log) |
| 类型检查 | 无输出 | [日志](assets/2026-11-22-claude-default-proxy-install/typecheck.log) |
