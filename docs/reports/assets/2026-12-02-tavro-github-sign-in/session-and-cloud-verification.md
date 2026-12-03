# Tavro 认证服务的本地验证

2026-12-02 在仓库根目录运行。环境为 Node 24.22.3、SQLite 3.54.1、WorkOS Node SDK 12.3.0 和 jose 6.2.16。所有身份、主机密钥和签名密钥均由本地用例提供。

## 会话、令牌和组织

下列命令执行 17 项用例，17 项通过，失败、跳过及取消均为 0。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 60 node --test --test-timeout=55000 \
  cloud/apps/auth/test/session-store.test.mjs \
  cloud/apps/auth/test/cloud-tokens.test.mjs \
  cloud/apps/auth/test/workos-organizations.test.mjs
```

会话存储的 9 项用例覆盖 PKCE 参数绑定、账号隔离、短码批准、刷新轮换、重启恢复、重放撤销与退出。令牌签名的 4 项用例覆盖能力开关、受众与主机绑定、Ed25519 证明时效和换钥条件。

组织权限的 4 项用例通过真实的 WorkOS SDK 处理合成 HTTP 响应，覆盖分页、跨组织隔离、邀请、管理员和自定义角色的操作限制，以及同一进程内并发移除 owner。组织列表和邀请的作用域同时在 Tavro 服务端校验。

## 桌面、Relay 与 Wake

下列命令执行 1 项互通用例，通过 1 项，失败、跳过及取消均为 0。

```sh
timeout 60 node --import tsx --test --test-timeout=55000 \
  cloud/apps/auth/test/consumer-interop.mjs
```

用例调用桌面现有的 Ed25519 签名函数，以 Tavro 签发的令牌运行仓库中 Relay 和 Wake 的验签逻辑，并检查跨服务受众被拒绝。Connector 主服务位于私有上游，尚待在部署环境验证。线上 GitHub 授权和 WorkOS 租户成员操作也需要在配置真实应用后验收。

## 静态检查

对上述 4 个用例文件、会话测试夹具，以及会话存储、令牌签发和组织权限 3 个实现文件运行 oxfmt 和 oxlint。8 个文件格式通过，lint 以 `--deny-warnings` 退出 0。检查使用仓库配置的临时副本，只移除默认跳过 `cloud/**` 的匹配项。

## 认证服务完整复跑

最终按工作区的实际包入口运行。上面的 17 项已包含在本轮 22 项中，22 项通过，失败、取消及跳过均为 0。另行执行的桌面签名和下游验签互通用例通过 1 项。

```sh
export TAVRO_BACKGROUND_LAUNCH=1
timeout 60 pnpm --dir cloud --filter @tavro-cloud/auth test
timeout 60 node --import tsx --test --test-timeout=55000 cloud/apps/auth/test/consumer-interop.mjs
```

5 项 HTTP 用例覆盖以下行为。它们使用锁定的 WorkOS SDK 生成授权 URL、PKCE 和 HTTP 请求，用隔离的提供方响应代替外部账号。

- 桌面会话跨服务重启完成授权，授权码单次兑换，退出后访问和刷新均被拒绝。
- 远程主机收到浏览器中确认的结果，批准、拒绝、取消和重复领取均有对应结果。
- 用户取消授权或邮箱未经验证，等待中的桌面收到失败回调。
- 从邀请或书签进入的托管登录能走完账号核验，页面引导用户返回 Tavro。
- 控制台和分享使用各自的服务凭据，成功响应只包含账号资料和组织。控制台票据单次有效，退出后分享查询返回 401。

最终静态检查涵盖全部 9 个服务模块、6 个测试与夹具模块、包配置。16 个文件格式通过，15 个 JavaScript 模块在 `--deny-warnings` 下通过 lint。两项退出码均为 0。

## 正式启动入口的本机检查

以生产配置启动 `node cloud/apps/auth/src/server.mjs`，两个连续进程共用同一临时 SQLite 卷。外部应用凭据为临时测试值，HTTP 请求仅发送到本机，停在 WorkOS 的重定向响应。

两次 `/healthz` 均返回 200，桌面、主机的客户端登记均返回 200，旧客户端 ID 返回 404。`/sign-in` 返回 303，参数为 AuthKit、S256 和指定的 Tavro 回调。两个进程均响应 SIGTERM 并以 0 退出。生产域名、TLS、真实授权和邮件投递仍需线上验收。

## 全仓检查

在分支 `desktop/scheduler-visuals` 的 `c276d0b22a8afa28490083d9a300300216298abc` 上运行。默认的 `timeout 900 pnpm check:changed` 退出 1。`git merge-base origin/main HEAD` 找不到共同祖先。本地 `main` 是当前 HEAD 的祖先，使用仓库支持的 `--base=main` 参数执行相同检查。

该次比较纳入 75,940 个变动路径，选择 54 项检查。900 秒到时退出 124，此前已有 22 项通过、31 项失败，仅剩关联单元测试未返回结果。

```text
check:changed: 75940 changed file(s) since main (8e60f95732); running 54 check(s).
src/main/updater/lifecycle/updater-install-execution.ts(24,11): error TS2416
src/main/updater/mac-install/updater-mac-install-preflight.ts(30,41): error TS2339
src/main/updater/mac-install/updater-mac-install-preflight.ts(51,12): error TS2339
Error: spawnSync …/node E2BIG
Error: ENOENT: no such file or directory, open '…/apps/api/src/app.ts'
… 851.7s elapsed; running: unit tests (related) 840.0s
```

更新器类型、缺失的旧平台测试入口、命令行长度、格式、本地化与规则基线均出现在失败输出中。客户端定向结果及移动端的 7 条类型诊断另见[客户端检查记录](client-checks.json)。

控制台回退入口修正后，再次运行 `timeout 900 pnpm check:changed --base=main --timeout=1`。关联单测适用单项 60 秒时限，本次检查完整返回退出码 1。此次工作区共有 75,967 个变动路径，54 项中 22 项通过、32 项失败。

```text
check:changed: 75967 changed file(s) since main (8e60f95732); running 54 check(s).
✗ unit tests (related) (60.7s)
Timed out after 1 min; pass --timeout=<minutes> to extend.
✗ 32 of 54 check(s) failed in 73.8s
```

客户端的定向运行使用同样的回归用例，且允许真实本机 HTTP 监听。控制台地址用例在修复前实际返回 Orca 的地址，修复后该用例与其余用例共 86 项全部通过。安装版回退到发行清单中的认证站，源码版仍可显式使用本机测试控制台。[定向检查记录](client-checks.json)
