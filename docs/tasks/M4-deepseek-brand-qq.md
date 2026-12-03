# 任务书：网页端换成 Dravion 品牌；QQ 登录（交给 DeepSeek）

把下面整段贴给 DeepSeek，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/brand-qq`。

---

你在 Dravion 项目的 `m4/brand-qq` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/brand-qq`（git worktree，从最新的 main 开出）。请用中文回复。

上一个任务（M6 任务中心、审批中心、用户操作面板）已经合并。合并时 Claude 修了两处，请看一下，避免以后再犯：

- `count()` 不会等待元素出现，所以先等第一行出现再计数（`workspace.spec.ts`）；
- SSE 续传必须原样回传 `id:`（`<attempt>.<seq>`），seq 从 0 开始。mock 现在和真实 API 一样严格。

你上次在 changelog 里写的“环境问题”，实际是用例的竞态。以后遇到失败，先复现、找到原因，再下结论。

## 为什么做这个

1. **品牌**：用户要求桌面端和平台端都使用 Dravion 的 logo 和主题。桌面端已经换好了（`platforms/desktop`），但网页端标题还是“通用后台管理系统”，主色是青柠绿。
2. **QQ 登录**：用户已经在 QQ 互联申请网站应用，需要平台支持用 QQ 账号登录。

## 先读这些

1. `AGENTS.md`、`platforms/admin/AGENTS.md`、`platforms/admin/DESIGN.md`
2. `assets/brand/README.md`：品牌含义、色板、字体、使用规范；SVG 和 PNG 文件也在同一目录
3. `docs/milestones/M4-interfaces.md` §2–§4：令牌格式、introspect、权限码。这些约定不能改
4. 现有登录实现：`AuthController`、`AuthService`、`TokenStore`、`CaptchaService`、`LoginAttemptGuard`、`ClientIp`，以及前端的 `Login.vue`、`src/api/auth.ts`、`src/api/refresh.ts`

## A. 网页端品牌

- **标题和图标**：
  - 页面标题改为 `Dravion`；
  - favicon 使用 `assets/brand/dravion-mark.svg`；
  - 侧栏和登录页用横版标志：浅色主题用 `dravion-logo-light.svg`，深色主题用 `dravion-logo-dark.svg`。
- **主题**：在 `styles/tokens.css` 里把主色体系换成品牌色板，浅色、深色两套主题都要改：
  - Ember `#FF8A3D`、Magenta `#E5306B`、Vision Violet `#5B2BE0`；
  - Ink `#0E1020`、Mist `#F5F3FF`、Slate `#6B6F80`；
  - 主操作色建议用 Magenta，品牌渐变只用在标志和少数强调位置；
  - 图谱用的 `--graph-*` 也同步调整。
- **对比度**：正文和按钮文字的对比度要达到 WCAG AA（4.5:1）。在 changelog 里列出主要颜色组合的对比度。
- **DESIGN.md**：同步更新色板一节。组件结构不要改，只换颜色和标识。
- **验收**：`npm run build`、`npm test`、`npm run test:e2e` 全部通过；补一个 e2e，检查标题、favicon、登录页标志。在 changelog 里附上浅色和深色主题的截图路径（截图本身不要提交）。

## B. QQ 登录（QQ 互联，OAuth 2.0）

### 流程

```text
登录页“QQ 登录”按钮
→ GET  /api/auth/oauth/qq/authorize
       生成 state（Redis，10 分钟，只能用一次），302 跳到 https://graph.qq.com/oauth2.0/authorize
→ QQ 回调 GET /api/auth/oauth/qq/callback?code=&state=
       state 用 GETDEL 校验
       → 用 code 换 access_token：oauth2.0/token，fmt=json
       → 取 openid / unionid：oauth2.0/me，unionid=1，fmt=json
       → 取昵称、头像：user/get_user_info
       → 查绑定表
→ 已绑定：生成一次性 ticket（Redis，60 秒，GETDEL），302 到前端 /login/social?ticket=...
       前端 POST /api/auth/oauth/ticket，换回和账号密码登录完全相同的 RS256 令牌和刷新令牌
→ 未绑定：302 到前端 /login/social?bind=...（一次性绑定凭据，10 分钟）
       用户用账号、密码、验证码登录后完成绑定，然后像已绑定一样登录
```

### 要求

- **配置**：`QQ_APP_ID`、`QQ_APP_KEY`、`QQ_REDIRECT_URI` 都从环境变量读取，写进 `.env.example`（不写真实值）。三项都配齐才显示 QQ 登录按钮；缺任何一项时接口返回 404，不能报 500。
- **令牌不进 URL**：令牌只能通过 POST ticket 返回，URL 里只能出现 ticket。
- **未绑定账号的处理**：
  - 默认**不自动注册新账号**，只能绑定已有账号；
  - 增加配置开关 `DRAVION_SOCIAL_SIGNUP`（默认关闭）：打开后，未绑定的 QQ 用户可以在配置指定的租户里创建个人账号（只是 `member`，不是管理员）。
- **安全**：
  - state 和 ticket 都只能用一次；重放、过期、伪造都要被拒绝；
  - 账号被停用、所属租户被停用、令牌已吊销的用户，QQ 登录同样被拒绝；
  - QQ 登录也计入 `LoginAttemptGuard` 的失败次数（按 IP）；
  - QQ 的 access_token 不落库、不写日志。
- **数据库**：`sql/V9__social_login.sql`，要求可重复执行。新建表 `sys_user_social`：
  - 字段：user_id、provider、openid、unionid、nickname、avatar、bind_time；
  - 唯一约束：(provider, openid)，以及 (user_id, provider)。
  
  V7 归 Codex，V8 是你的 workbench，所以这里用 V9。
- **个人中心**：显示是否已绑定 QQ，可以解绑。账号没有设置密码时，不能解绑最后一种登录方式。
- **审计**：绑定、解绑、QQ 登录都记操作日志。
- **测试**：
  - QQ 的接口地址可以配置（`QQ_API_BASE`，默认 `https://graph.qq.com`）；Java 测试用本地桩服务模拟 QQ 的三个接口；
  - mock-server 也模拟同样的流程，供 e2e 使用；
  - 覆盖：已绑定登录；未绑定 → 绑定 → 登录；state 重放；ticket 重放；QQ 返回错误；停用的用户；关闭注册开关时不能创建账号。

### 不做

- 桌面端登录（D2 的 OAuth 授权码 + PKCE）是另一个任务；但 ticket 换令牌的接口要写成以后能复用的样子。
- 微信登录。

## 验收

- `mvn -q test` 全部通过（包括原有的 90 项）。用一套专用的 MySQL 8.4 和 Redis 7 跑，执行 V1–V9。
  - 建议用临时容器：`mysql:8.4 --skip-log-bin`（不加这个参数，非 SUPER 用户建 trigger 会失败），再加一个 `redis:7`。
- 前端 `npm run build`、`npm test`、`npm run test:e2e` 全部通过，连续跑 3 次。
- 更新 `platforms/admin/changelog.md`、`PROJECT_MAP.md`、`scaffold-system/README.md`（写清 QQ 互联后台要填的回调地址格式和环境变量）。

## 文件归属

可以修改：

- `platforms/admin/**`
- `platforms/admin/scaffold-system/sql/V9__*`

不能修改：

- `apps/`、`packages/`、`infra/`、`tests/`、`scripts/`、`platforms/desktop/`
- `sql/V5__*`、`sql/V7__*`
- `docs/` 下除 `docs/source-provenance.md` 以外的文件。来源登记只能**在登记表的最后一行之后追加行**，不能写在文件末尾

## 禁止

- 不 push，不 rebase；分几次小提交，格式为 `feat(M4/brand): ...`、`feat(M4/qq-login): ...`。
- 不改变 `M4-interfaces.md` 约定的 JWT 格式、introspect 契约和 Dravion 权限码。
- 不提交 `QQ_APP_KEY`、私钥、`.env`、日志。
- 发现约定有问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明。
