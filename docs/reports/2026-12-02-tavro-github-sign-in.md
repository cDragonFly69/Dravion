# Tavro 的 GitHub 登录与账号功能

## 当前结论

Tavro 已在本机验证桌面登录、远程主机批准和退出。正式版要用真实 GitHub 账号登录，还需 Tavro 运营方部署账号服务并注册自己的应用。安装客户端的用户无需架服务器。

## 已实现的登录与账号用途

桌面沿用 Orca 的账号入口。用户打开系统浏览器，经 Tavro 配置的 WorkOS AuthKit 使用 GitHub 确认身份，浏览器再把一次性授权码交回客户端。桌面保存 Tavro 会话，可恢复、刷新或退出登录。客户端核对签发方，旧 Orca 凭据保持隔离。[客户端认证](../../src/main/tavro-profiles/cloud-auth) · [会话存储](../../src/main/tavro-profiles/cloud-session)

在终端运行 `tavro auth login` 或在手机上为主机登录时，用户核对主机名、短码和账号，再批准或拒绝。批准后由请求登录的主机一次性领取会话。网站使用 Tavro 名称和仓内的产品图标。[短码批准页](../../cloud/apps/auth/src/browser-sign-in.mjs)

同一个账号可用于切换组织、管理成员和邀请。服务也能为手机中继、连接器和唤醒服务签发专用令牌，并向控制台和分享服务证明当前用户身份。发行版通过 Tavro 认证站打开控制台，分享入口读取 Tavro 的部署地址。GitHub 仓库操作和模型账号各自沿用原来的授权入口。[账号服务](../../cloud/apps/auth) · [公开部署清单](../../src/shared/product/tavro-cloud.json)

## 上线还缺什么

**真实 GitHub 登录。** 当前没有 Tavro 的登录域名、部署项目或产品登录 OAuth App，发行清单中的地址暂为空。运营方需要准备可对外访问的 HTTPS 地址、持久卷和 Tavro 的 WorkOS 环境，在 GitHub 注册名为 Tavro 的 OAuth App。托管登录页的品牌和 GitHub 授权提示均在运营方的账号下设置。[部署步骤](../../cloud/apps/auth/README.md)

**云功能及安装版。** 真实组织邀请邮件、Connector 主服务、线上控制台与分享均待在 Tavro 的服务地址上联调。当前认证服务提供组织成员权限，企业控制台管理的设备上报与团队策略尚未接入。安装版和原生手机的真实账号验收需要在发行清单填入地址后重新构建。[阶段验收条件](../milestones/TA-tavro-auth.md)

## 验证证据

客户端 10 个文件共 86 项用例通过。服务端 22 项用例通过，另有 1 项直接使用桌面签名代码与 Relay、Wake 的验签代码进行互通验证。控制台票据只可使用一次，退出后分享服务查询账号返回 401。账号服务也用实际启动入口在同一临时数据库上运行、关闭并重启通过。[客户端结果](assets/2026-12-02-tavro-github-sign-in/client-checks.json) · [服务端结果](assets/2026-12-02-tavro-github-sign-in/session-and-cloud-verification.md)

独立的无头 Chrome 使用本地测试账号，从桌面客户端的真实登录代码返回本机回调，再按手机尺寸完成短码批准。访问令牌和刷新令牌在退出后均返回 401。该次浏览器验证的外网请求为零。分享入口在有、无自有域名两种配置下也已验证。[浏览器记录](assets/2026-12-02-tavro-github-sign-in/browser-interop.json) · [分享入口记录](assets/2026-12-02-tavro-github-sign-in/share-entry.json)

桌面的浏览器回调结果和手机上批准前后的页面可直接查看。[桌面登录结果](assets/2026-12-02-tavro-github-sign-in/desktop-return.png) · [手机核对账号和短码](assets/2026-12-02-tavro-github-sign-in/phone-confirm.png) · [手机批准结果](assets/2026-12-02-tavro-github-sign-in/phone-approved.png)

全仓检查未通过。默认远端基线与当前分支没有共同祖先。改用本地 `main` 后，最终 54 项检查中有 22 项通过、32 项失败，包含超时的关联单测。桌面 renderer 和 CLI 的独立类型检查通过，主进程更新器有 3 条既有类型错误，手机有 7 条。[全仓检查记录](assets/2026-12-02-tavro-github-sign-in/session-and-cloud-verification.md#全仓检查) · [客户端诊断](assets/2026-12-02-tavro-github-sign-in/client-checks.json)

## 如何复核

使用 Node 24、pnpm 12.18.0 和 `timeout`，在仓库根安装根工作区及 `cloud` 工作区的锁定依赖，并允许测试监听本机回环端口。下列命令复跑本地身份、权限和客户端测试，均使用隔离账号。

```sh
export TAVRO_BACKGROUND_LAUNCH=1
evidence=docs/reports/assets/2026-12-02-tavro-github-sign-in
timeout 60 pnpm --dir cloud --filter @tavro-cloud/auth test
timeout 60 node --import tsx --test --test-timeout=55000 cloud/apps/auth/test/consumer-interop.mjs
timeout 60 pnpm exec vitest run --config "$evidence/client-tests.config.mjs" --configLoader runner
```

在安装了 Google Chrome 且允许本机监听回环端口的机器上，可从同一终端复跑以下命令。脚本用临时浏览器环境，并把截图及结果写回本报告的证据目录。

```sh
timeout 60 node --conditions=tavro-source --import tsx "$evidence/browser-interop.mjs"
timeout 60 node --conditions=tavro-source --import tsx "$evidence/share-entry.mjs"
```

## 参考

账号服务的语言、部署边界、桌面回调和代码入口见[架构图与模块说明](../architecture.md#tavro-account-architecture)。

本次实现保存在 `desktop/scheduler-visuals` 的工作区。公开 Orca 客户端沿用 MIT 来源，上游私有认证后端由 Tavro 按客户端协议实现。[登录需求](../requirements.md#tavro-owned-sign-in-20261201) · [实现与完成记录](../milestones/TA-tavro-auth.md) · [源码与依赖来源](../source-provenance.md#tavro-auth-sources-20261202)
