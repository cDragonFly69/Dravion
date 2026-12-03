# Tavro Cloud 登录客户端兼容修复

日期：2026-12-01<br>
范围：Tavro Cloud 桌面 OAuth 登录

## 结论

Orca 更名为 Tavro 时，生产桌面 OAuth 客户端 ID 也从 `orca-desktop` 改成了 `tavro-desktop`。本机对照显示旧 Orca 包使用 `orca-desktop`，而用户报告正是新版 Tavro 登录失败。`unauthorized_client` 与授权服务未登记新客户端 ID 的情况一致；品牌迁移没有证据表明服务器端也同步登记了新 ID。

Tavro 默认客户端 ID 已恢复为 `orca-desktop`。用户可见名称、PKCE、回调地址和开发环境显式配置方式均保持原样。

## 证据

只读检查本机安装包中的主进程代码，Orca 1.4.278 含 `orca-desktop` 且不含 `tavro-desktop`；当前修复前的 Tavro 1.4.214 安装包恰好相反。安装包对照结果保存在[JSON 回执](assets/2026-12-01-tavro-cloud-sign-in-client/installed-client-id-comparison.json)。

恢复后的生产配置通过 3 项定向测试；Oxlint 和格式检查通过。`pnpm run build:electron-vite` 使用 Node 24.22.3 / pnpm 12.18.0 成功，主进程、preload 和 renderer 均构建完成。preload 输出契约通过，renderer 启动图包含 444 chunks，构建 bundle 中的授权配置为 `orca-desktop`。[测试输出](assets/2026-12-01-tavro-cloud-sign-in-client/targeted-tests.txt) · [构建日志](assets/2026-12-01-tavro-cloud-sign-in-client/electron-vite-build.txt) · [构建回执](assets/2026-12-01-tavro-cloud-sign-in-client/electron-vite-build.result.json)

隔离增量门禁对这两个变更文件运行 28 项检查，15 项通过、13 项失败。格式、Oxlint、变更代码质量、定向单测及导入边界通过；失败诊断没有命中 OAuth 配置文件，其他失败涉及 updater 类型、迁移与运行时 ratchet、测试 runner 登记及本地化目录。真实 Git 索引哈希保持不变，临时索引已删除。[门禁日志](assets/2026-12-01-tavro-cloud-sign-in-client/scoped-gate-output.txt) · [门禁回执](assets/2026-12-01-tavro-cloud-sign-in-client/scoped-gate-result.json)

## 当前边界

浏览器 CDP 前置检查未连上 Chrome，因此没有打开授权页面、重放用户回调或尝试真实登录。源码构建已完成，但没有打签名 macOS 安装包，也没有替换 `/Applications/Tavro.app`。当前安装版仍使用错误的 `tavro-desktop`，需更新安装包后再重新登录。

本机已安装的 `/Applications/Orca.app` 可作为比较基线；如果它当前的登录会话仍有效，继续使用也不受源码修改影响。Tavro 的登录修复尚未进入该安装路径。

## 复核

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
pnpm test src/main/tavro-profiles/cloud-auth/profile-cloud-auth-config.test.ts --maxWorkers=2
pnpm run build:electron-vite
```

对应需求为 [Tavro Cloud 桌面 OAuth 客户端兼容](../requirements.md#tavro-cloud-sign-in-client-20261201)，阶段记录见 [OT 桌面完成记录](../milestones/OT-desktop.md#tavro-cloud-sign-in-client-20261201)。
