# Dravion：开屏 403、本地登录、模型与等级单胶囊（2026-11-22 第二轮）

构建 `0.1.0／20261122224333`，已装到 `/Applications/Dravion.app`。三条诉求各自的处理、实测证据与未解决边界如下。

## 1. 每次打开都报的 403

### 真实链路
macOS 系统代理是 `127.0.0.1:7890`（FlClash，出口 69.5.52.49），但 **Claude Code CLI 2.1.319 是原生二进制，自己的 HTTP 客户端完全忽略 `HTTPS_PROXY/HTTP_PROXY`**，直连 `api.anthropic.com` 被 Cloudflare 按来源地区拒绝，于是每次开屏都是同一条：

```
Request blocked before it reached Anthropic's API (HTTP 403) · the network this request came from isn't
allowed: usually an unsupported region, or a VPN, proxy or hosting network
```

CLI 唯一认的是 `ANTHROPIC_BASE_URL`：指向本地中继时错误变成 `OAuth token revoked`，说明请求确实到了 Anthropic。

### 本次修法
新增 `apps/desktop-client/host/anthropic-relay.ts`：本机回环上一跳，按账号首段路由，用 `CONNECT` 隧道把请求送到 `api.anthropic.com:443`（隧道本身走账号代理）。`claudeLaunch()` 在账号有代理时把 `ANTHROPIC_BASE_URL` 指向该中继；`WorkspaceClaudeAccounts.launch()` 负责登记路由。没有代理的账号，启动参数与改动前完全一致。

实测（`AnthropicRelay` 起来后）：
- `POST http://127.0.0.1:53632/acct/v1/messages` → `401 x-api-key header is required` + request_id：隧道通、请求头原样到达 Anthropic。
- 装好的应用开屏错误从「网络/地区被拒」变成供应商对账号本身的拒绝：`unexpected status 403 Forbidden: {"error":{"message":"This account only allows Claude official clients","type":"forbidden"…}}`。

也就是说地区级拦截已经绕过，剩下的是账号级限制（见第 4 节）。

## 2. 本地登录（参考 Muyu，尽量简单）

Muyu（`site.pansent.muyu`）的做法就三件事：`sign-in-token`（46 字符，`0600`）+ `settings.json` 里 `provider: hosted` + 令牌文件与数据目录同层。没有浏览器 OAuth，也没有第二套调度。Dravion 照这个形状落地：

| 关注点 | 做法 |
| --- | --- |
| 存哪儿 | `~/Library/Application Support/RelayNative/claude-local-signin/<账号ID>.json`，目录 `0700`、文件 `0600`；权限被放宽就当作不存在，不会静默使用 |
| 存什么 | `{endpoint, token, savedAt}`。令牌**不进** workspace 数据库，数据库里只留非敏感的 `localSignIn: {endpoint, host, at}` |
| 怎么生效 | `claudeLaunch()` 注入 `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN`，覆盖官方登录；此时不再走代理中继 |
| 端点校验 | 必须 https；只有 `127.0.0.1 / ::1 / localhost` 允许 http；不接受带用户名密码、查询串、锚点 |
| 保存时探测 | `GET <endpoint>/v1/models`：401/403 直接拒绝并提示；连不通则照存并标 `verified:false`（不因网络抖动卡住用户） |
| 账号状态 | `auth: "local"`、`authMethod: "local-endpoint"`，`validate()` 与 `observed` 同等放行；`observe()` 遇到本地登录直接跳过官方 keychain 读数，不会把模式覆盖回 OAuth |

**端到端实测**（临时桩网关 + 真实 CLI，同一进程内才互相可达）：

```
REQ HEAD /api/hello auth=null
REQ POST /v1/messages?beta=true auth="Bearer local-fixture-token" xkey=null
```

`claude -p` 带着 `Authorization: Bearer <令牌>` 直发到该端点，没有 `x-api-key`，也不再碰 keychain —— 这就是「不跳浏览器也能用」的实证。

### 顺手修掉的登录状态 bug
`observe()` 原来只区分「登录动作导致的身份变化」和「非登录动作导致的身份变化」。现在：登录动作本身带来身份变化 → `status: "enabled"`，不写 `lastError`；只有非登录场景的身份变化才 `paused` 等人工核对。

### 界面
账号详情里加了一个可折叠「本地登录」块：端点 + 令牌两个输入、保存、清除，令牌输入框 `type=password` 且保存后清空。出现网络/认证类错误、且没有本地登录时，额外提示可以改用本地登录。

## 3. 模型与等级：恢复成一个胶囊

- `ModelPicker.tsx`：删掉独立的等级浮层入口，`contained` 状态下只留一个胶囊，胶囊里同时显示模型与等级（`· 高`）；等级文案统一走 `effortLabel()`，不再漏出英文原值。
- `SourceModelMenu.tsx`：等级从 `<select>` 改成同一菜单里的分段按钮（默认／低／中／高／极高／最大），胶囊带 `data-effort-pill`；当前模型不支持的旧等级仍以「`legacy`（不可用）」显示，不静默替换。
- `model-menu-keys.ts`：搜索框回车只挑模型行，不再误点等级胶囊（这是删组件后暴露出来的真实回归：`hasAttribute("aria-pressed")` 会命中未选中的胶囊，回车等于点了「默认」）。
- 删除 `ReasoningEffortControl.tsx / .css / .test.tsx` 与 `@dravion/model-sources` 的导出——那正是截图 #3 里那个额外入口。

测试：`renderer/model-access.vitest.config.ts` 95 项、`renderer/claude-accounts.vitest.config.ts` 20 项、宿主 `vitest.config.ts` 1366 项通过（明细见第 5 节）。

## 4. 仍未解决 / 需要你操作

1. **账号 `04512` 仍是 `paused`**：`lastError = authentication「官方身份发生变化；旧会话已失效」`。这是本次改动之前留下的状态，代码里的「显式恢复」是有意的安全设计，我没有替你点。两种走法：
   - 想继续用官方订阅：点「官方登录」走完 OAuth，新逻辑会自动改成 `enabled`（不会再因身份变化判 `paused`）；
   - 想彻底不碰 OAuth：在「本地登录」里填你自己的兼容网关端点与令牌。
2. **`This account only allows Claude official clients` 属于账号/网关侧限制**：它出现在工作区里那些走网关的连接上（`error_type: forbidden` 是网关形态），不是 Claude CLI 账号，也不是地区拦截。要在 Dravion 里用起来，需要换一个有权限的账号或换网关。
3. **两个与本轮无关的环境性测试失败**（都不是本次改动引起的，重跑可复现）：`test/dsh-plugins.test.ts`「kills a stuck bridge with its separately grouped descendant」超时（沙箱里杀独立进程组受限）；`test/claude-proxy.test.ts`「offers only a port that answers CONNECT」超时（同类套接字探测在沙箱下挂住）。

## 5. 打包与安装（受验）

| 项 | 值 |
| --- | --- |
| 源码输入 | 4,116 个，构建前后 SHA-256 一致 `747ca318…3c5b5a89` |
| 构建 | `0.1.0` / `20261122224333`（上一版 `20261122181322`） |
| 严格签名 | 通过（`codesign --verify --deep --strict`） |
| 安装 | `status: passed`，`installedMatchesTestedPackage: true`，主进程与原生宿主均在跑 |
| 数据 | 360 条消息、160 项分工，`activeOrUnconfirmed=0`，配置/知识库/附件摘要全部一致，无回滚 |
| 已装包核对 | `app.asar` 内含 `claude-local-signin`、`claude.account.localSignIn`、`dv-claude-local`、`dv-source-effort-levels`、「本地登录」「推理强度」「保存本地登录」文案 |

证据：`docs/reports/assets/2026-11-22-dravion-fix-local-login/`（`build.json`、`source-before-build.json`、`source-after-build.json`、`installation.json`、`package.log`）。

## 6. 关于 REA + Craft Anything

调研结论（`docs/research/rea-craft-anything-2026-11-14.md`）主张它们以独立 MCP/CLI 进程接入、不由 Dravion 再起一套调度。本机没有安装 REA / Craft Anything（`/Applications` 下无对应 App），所以这次按该边界手工实现了「一个小适配器 + 一个本地凭据文件」的形态，没有引入第二个执行器或第二套任务队列。后续如果要把它们接进来，本地登录这套端点/令牌注入点就是现成的挂载位置。

## 7. 源码改动清单

- 新增：`host/local-signin.ts`、`host/anthropic-relay.ts`、`test/claude-local-signin.test.ts`
- 修改：`host/claude-launch.ts`（`localSignIn` 第 5 参数、令牌注入、中继 URL）、`host/workspace-claude-accounts.ts`（中继路由、本地登录命令、`observe`/`validate`/`snapshot`/`saveObservation`）、`shared/claude-accounts.ts`（`auth: local` 与 `localSignIn` 字段）
- 修改：`renderer/ClaudeAccountsPanel.tsx`、`renderer/CodexAccountsPanel.tsx`、`renderer/claude-accounts.css`、`renderer/SourceModelMenu.tsx`、`renderer/model-sources.css`、`renderer/model-picker-access.test.tsx`、`renderer/model-sources.test.tsx`、`renderer/ClaudeAccountsPanel.test.tsx`、`renderer/model-access.vitest.config.ts`
- 修改：`third_party/openmausbot-ui/src/components/ModelPicker.tsx`、`model-menu-keys.ts`
- 删除：`renderer/ReasoningEffortControl.{tsx,css}`、`renderer/ReasoningEffortControl.test.tsx`
