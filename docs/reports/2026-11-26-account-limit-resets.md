# 在 Dravion 使用已有的额度重置机会

Dravion 的额度页目前提供“同步用量”。它会重新读取绑定账号的额度，界面没有兑换重置机会的操作。使用同一订阅账号时，可以先在官方入口兑换，再回 Dravion 同步读数。[额度页按钮实现](../../apps/desktop-client/renderer/AccountQuotaPage.tsx#L57)

**Codex**　打开官方桌面端设置里的 Usage & billing，选择显示可用重置的用量摘要，核对覆盖范围和到期时间，再选 Use reset。支持此功能的 Codex CLI 也可输入 `/usage`，选择 Redeem reset。Buy an instant reset 会另行收费。[OpenAI 官方说明](https://help.openai.com/en/articles/20001498-how-resets-work-in-codex)

**Claude**　在网页、桌面或手机端打开 Settings 里的 Usage，在 Limit resets 下点击 Reset for free 并确认。同一账号的 Claude Code 会共享恢复后的限额。可恢复的用量取决于该次赠送的类型。[官方用量页](https://claude.ai/settings/usage) · [Anthropic 官方说明](https://support.claude.com/en/articles/17007452-what-is-a-limit-reset)

这两个聊天上次中断时，错误来自 AgentRouter 的令牌余额。订阅账号的重置机会只作用于对应订阅，无法给该中转令牌增加余额。本次核对覆盖源码和公开说明，未访问个人权益、兑换或付款。
