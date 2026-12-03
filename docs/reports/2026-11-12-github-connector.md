# U GitHub 连接扩展报告

日期：2026-11-12
范围：R94、ADR-068，统一桌面客户端的 GitHub App、Device Flow、受控读取与 Issue／PR 提案
结论：连接器已接入真实 GitHub 账号，只读与写入审批链路通过

## 1. 一句话结论

GitHub 连接器已连接到 `@cDragonFly69`，只允许访问 `cdragonfly69/dravion`，并按仓库、员工和写能力分别授权。Bot 已真实读取 `README.md`；写入测试只生成待确认 Issue 提案，随后被拒绝，GitHub 上没有留下测试 Issue。

## 2. 做完了什么

**连接扩展已有可操作的 GitHub 卡片。** 使用者可以选择仓库、Bot／员工，并决定是否允许提出 Issue 和 PR。授权码、过期时间和 GitHub 授权入口都显示在同一面板里；写入内容会先进入“需要你确认”，不会由模型直接提交。

**真实 GitHub App 已配置。** App 名为 `Dravionbot`，App ID 为 `5727573`，公开 Client ID 为 `Iv23lijyDLtGTufb4aPe`。Device Flow、用户令牌过期和最小仓库权限已开启；Webhook 关闭，重定向 URI 为空。App 只安装到当前账号和 `cDragonFly69/Dravion` 仓库。[配置记录](assets/2026-11-12-github-connector/app-configuration.json)

**读取和写入权限分开。** Bot 通过 `github_read` 读取仓库、文本文件、代码搜索结果、Issue、PR 和文件差异；GitHub 返回的正文标为不可信数据。`github_propose_write` 只创建待确认提案，用户确认后才允许一次远端 POST。首版不能推送代码、合并或删除。

**凭据不经过前端。** Device Flow 返回的用户令牌和刷新令牌只写入钥匙串，Client Secret 不参与桌面连接。令牌刷新和连接修订绑定当前员工与会话；401、权限变化、断连或结果未知时保留明确状态，不会自动重放可能已经生效的写入。

**私钥没有参与连接。** 用户提供的 GitHub App Private Key 没有被读取、复制或用于构建；Dravion 的当前连接只需要公开 Client ID 与用户授权令牌。私钥应从 Downloads 移入受保护的密钥存储或删除，并在怀疑泄露时从 GitHub App 的 Credentials 页面轮换。

**失败路径保持可见。** 仓库未安装、权限不足、请求额度耗尽、组织批准或 SSO 问题、PR 参数错误、超时和远端结果链接异常分别显示真实原因。unknown 会引导用户去 GitHub 核对，不把本机失败当成远端未写入。

**真实数据链路已验证。** Bot 调用 `github_read` 读取真实 `README.md`，得到 blob SHA `80b737f91cf29fbc3c414bbca45ab905bd911f17` 和首行 `# Dravion`。随后调用 `github_propose_write` 生成待确认 Issue，连接扩展将提案拒绝，状态为 `rejected`，远端 Issue 搜索结果为 0。

核心实现位于 `apps/desktop-client/native/Sources/DravionDesktopHost/GitHubConnector.swift`、`GitHubAuthorization.swift`、`GitHubTools.swift` 和 `GitHubActions.swift`，界面位于 `apps/desktop-client/renderer/connected-apps.tsx`。

## 3. 没做完什么

**没有创建真实的测试 Issue 或 PR。** 写入验收只到“生成 pending 提案并拒绝”，目的是验证模型不能绕过用户确认，同时避免向仓库写入无意义记录。真实批准的 POST 由同一经过测试的确认命令执行，本次没有在远端留下操作。

**Windows 没有接入。** Windows 宿主尚未提供同一 GitHub 连接能力和实机证据，界面不能把 Mac 能力显示为 Windows 已连接。

## 4. 证据

### 测试

GitHub 原生 20 项测试通过，覆盖授权等待与 `slow_down`、未安装仓库、缺失写权限、Issue／PR 精确 payload、403／422／500、超时、外部结果链接、跨会话隔离、并发刷新、并发确认和重启恢复。[原生测试日志](assets/2026-11-12-github-connector/native-github-tests.log)

连接设置界面 2 个文件、12 项测试通过，覆盖授权提示、权限保存和写入确认。[界面测试日志](assets/2026-11-12-github-connector/connector-ui-tests.log)

```sh
cd /Users/dragonfly/codeproject/Dravion
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --package-path apps/desktop-client/native \
  --scratch-path platforms/desktop/.build --disable-automatic-resolution \
  --skip-build --filter GitHubConnectorTests

npm run test:connectors --workspace @dravion/desktop-client
```

Electron 隔离验收 6 组通过，覆盖真实原生 fixture 的员工范围、授权码面板、Issue／PR 待确认、unknown、浅深色、980px 窄窗口、Esc 关闭、无 renderer exception 和退出清理。[逐项结果](assets/2026-11-12-github-connector/result.json)

打入公开 Client ID 后，连接界面再次进入构建号 `20261112195641` 的签名包并执行 6 组验收，结果保存在 [包内逐项结果](assets/2026-11-12-github-connector/client-id-package/result.json)。该包已安装到 `/Applications/Dravion.app`，主应用与原生宿主启动正常。

真实连接、读取和提案结果见 [live-verification.json](assets/2026-11-12-github-connector/live-verification.json)。[真实工具轨迹](assets/2026-11-12-github-connector/live-tool-trace.json)包含 `github_read` 的完整工具输出和 `github_propose_write` 返回的 pending 状态。

最终安装版为构建 `20261112195641`，签名有效，旧版已备份；版本、哈希和普通启动状态见 [live-install.json](assets/2026-11-12-github-connector/live-install.json)。

### 界面

下面截图包含真实 GitHub App 安装结果和连接完成状态。创建与拒绝提案的界面图仍明确属于验证用样例。

![GitHub App 安装到当前账号和单一仓库](assets/2026-11-12-github-connector/github-app-installation.png)

![Dravion 已连接真实 GitHub 账号](assets/2026-11-12-github-connector/connected-light.png)

![测试 Issue 提案已被拒绝](assets/2026-11-12-github-connector/rejected-proposal-light.png)

包内浅色、深色和窄窗口截图位于 [GitHub 证据目录](assets/2026-11-12-github-connector/packaged/)。

报告链接、截图、JSON 和仓库可见性检查见 [validation.json](assets/2026-11-12-github-connector/validation.json)。

## 5. 怎么自己复核

打开“连接扩展”，应看到账号 `@cDragonFly69` 和仓库 `cdragonfly69/dravion`。公开 Client ID 默认位于 `apps/desktop-client/config/github-app.json`，环境变量仍可临时覆盖；Client Secret、私钥和用户令牌不进入构建配置。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run package:mac -w @dravion/desktop-client
```

打开应用中的“连接扩展”，填写 `owner/repo`，勾选可使用的 Bot／员工和写入权限，点击连接并完成 GitHub 验证码。返回应用后会显示账号与仓库范围；让 Bot 提交一条创建 Issue 或 PR 的建议，先核对完整内容，再点击确认。结果未知时去 GitHub 查看，不要重复提交。

不依赖真实账号的界面复核：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_NATIVE_HOST=/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug/DravionDesktopHost \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-github-connector-recheck \
node scripts/smoke-electron.mjs --github-connector
```

## 6. 参考

- 需求：`docs/requirements.md` 的 R94。
- 决策：`docs/decisions.md` 的 ADR-068。
- 阶段记录：`docs/milestones/U-universal-desktop.md` 的 GitHub 连接扩展完成记录。
- 配置说明：`apps/desktop-client/README.md` 的 GitHub 连接扩展。
- 呈现规范：`docs/reporting.md`。

代码和证据保留在 `desktop/scheduler-visuals` 工作区，未提交、未推送；其他未提交改动保持原样。
