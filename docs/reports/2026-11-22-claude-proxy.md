# Claude 账号代理支持报告

日期：2026-11-22
范围：Claude 订阅账号的出口网络、CLI 代理配置与界面入口。

## 1. 一句话结论

你这台机器上的代理端口是 7890，不是 7897：直连 `api.anthropic.com` 是 403 边缘拦截，经 7890 变成 401，说明网络这一关过了。应用现在支持给单个 Claude 账号配代理，只作用于该账号的 CLI 进程，登录、检测与模型调用都会走它。

## 2. 实测结果

直连得到的是 Cloudflare 的通用 403，`Request not allowed`，没有任何 API 错误类型，属于到达 API 之前的边缘拦截；经 `http://127.0.0.1:7890` 得到 401 `x-api-key header is required`，带 request_id，说明请求已经进到 Anthropic 的 API。

代理出口是 US Dallas，AS174 Cogent；直连出口是 CN Hangzhou，AS56041 中国移动。前者在支持地区内，后者不在，这正是 403 的来源。

但把网络修好之后，真实调用仍然被拒。CLI 经代理执行返回 `Your account is on hold and can't use Claude Code · https://claude.ai/restricted`，还提示上一次登录可能已经在 11 月 12 到 15 日之间失效。这是账号级处置，和出口无关。

## 3. 改了什么

`shared/claude-accounts.ts` 给账号加了 `proxy` 字段，只接受 `http://主机:端口` 或 `https://` 形式，拒绝 socks 与带路径的地址；创建、编辑、绑定里都带上它。

`host/claude-launch.ts` 在启动这个账号的 CLI 时注入 `HTTPS_PROXY` 与 `HTTP_PROXY`，其它进程和其它流量完全不受影响，应用自身的环境变量也不被改写。

`host/local-proxy.ts` 依次探测 7890、7897、1080、6152、8888、10809，找到一个在监听的就作为建议值，出现在添加账号表单里；它只是预填，不会自动启用。

`renderer/ClaudeAccountsPanel.tsx` 增加了“网络代理（可选）”输入框和账号详情里的“网络代理”一栏，清空即直连。

## 4. 边界

代理只覆盖这个账号的 Claude CLI。额度读数在原生宿主的 URLSession 里，不读这两个环境变量，因此出口被拦时额度仍会显示不可用；等网络可用后它才可能读到数。

代理不改变登录身份，也不绕过账号处置。身份变化检测、订阅来源冲突检查都保持原样。

目前填进去的是本机代理地址，若代理节点本身是机房 ASN 或落在不支持地区，403 会回来；这与账号无关，换节点即可。

## 5. 证据

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 出口探测 | 直连 403、经 7890 为 401，代理出口 US Dallas | [探测记录](assets/2026-11-22-claude-proxy/egress-probe.log) |
| 经代理的真实 CLI 调用 | 账号被停用（服务端） | [CLI 输出](assets/2026-11-22-claude-proxy/cli-through-proxy.log) |
| 代理专项测试 | 4 项通过 | [原始日志](assets/2026-11-22-claude-proxy/proxy-tests.log) |
| 账号面板 | 16 项通过 | [原始日志](assets/2026-11-22-claude-proxy/panel-ui.log) |
| 桌面端全量 | 1,356 通过、51 跳过 | [原始日志](assets/2026-11-22-claude-proxy/desktop-client-tests.log) |
| 类型检查与边界 | 均无输出 | [类型](assets/2026-11-22-claude-proxy/typecheck.log) · [边界](assets/2026-11-22-claude-proxy/boundaries.log) |
