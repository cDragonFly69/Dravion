# Claude 会话失效诊断与登录收尾修复报告

日期：2026-11-22
范围：Claude 订阅账号的登录凭据状态、应用内“官方登录”流程。

## 1. 一句话结论

账号不是被停用，是登录凭据过期并被吊销：access token 在 11 月 10 日就过期，refresh token 在 11 月 15 日过期，API 直接回 `OAuth access token has been revoked`。CLI 把这种死会话显示成 “account on hold”。同时发现应用里的“官方登录”永远收不了尾：登录进程的 stdin 一开始就被关掉，浏览器给的一次性授权码没有入口。

## 2. 诊断

钥匙串里的两个时间点都已经过去：access token 2026-11-10 02:39 过期，refresh token 2026-11-15 22:18 过期，现在已经是 11 月 22 日，刷新也救不回来。

用该 token 经代理请求 `/v1/messages` 得到 401 `authentication_error: OAuth access token has been revoked`，带 request_id。这解释了两件事：为什么重新“检测登录”仍然显示已登录，因为 `auth status` 只读本地凭据；为什么真实调用一律失败，因为服务端已经不认这枚 token。

`claude -p` 输出的 “Your account is on hold” 是 CLI 对这类死会话的统一提示。是否还存在独立的账号处置，要等重新登录成功之后才能确认。

## 3. 改了什么

`host/workspace-claude-accounts.ts` 在发起官方登录时保留 CLI 的 stdin，并把写入句柄记在内存里；新增 `claude.account.loginCode` 命令，把浏览器页面显示的一次性授权码写进去。登录结束、取消或失败时立即清除句柄，不接受迟到的授权码。

`renderer/ClaudeAccountsPanel.tsx` 在登录进行中、且已经拿到授权链接时，显示“授权码”输入框和“提交授权码”按钮，并说明这个码来自浏览器页面。

`test/claude-fixture.ts` 增加了一个可控的登录进程：默认立刻完成，测试里可以让它停在等待授权码的状态，用来验证写入内容和收尾顺序。

## 4. 你现在要做的

最快的办法是在终端自己收尾，不需要等新安装包：

```
export HTTPS_PROXY=http://127.0.0.1:7890 HTTP_PROXY=http://127.0.0.1:7890
claude auth login --claudeai
```

浏览器完成授权后，把页面给出的授权码粘回终端回车。登录写进 `~/.claude`，应用现在直接使用这个目录，会自动接管，不需要再做其它设置。

如果重新登录后调用仍然报账号受限，那才是真正的账号处置，需要按 `https://claude.ai/restricted` 的提示申诉。

## 5. 证据

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 凭据时间与 API 回应 | token 两枚均过期，`/v1/messages` 返回 401 revoked | [诊断记录](assets/2026-11-22-claude-login-code/session-diagnosis.log) |
| 授权码链路 | 3 项通过 | [原始日志](assets/2026-11-22-claude-login-code/login-code-tests.log) |
| 账号面板 | 17 项通过 | [原始日志](assets/2026-11-22-claude-login-code/panel-ui.log) |
| 桌面端全量 | 1,359 通过、51 跳过 | [原始日志](assets/2026-11-22-claude-login-code/desktop-client-tests.log) |
| 类型检查与边界 | 均无输出 | [类型](assets/2026-11-22-claude-login-code/typecheck.log) · [边界](assets/2026-11-22-claude-login-code/boundaries.log) |
