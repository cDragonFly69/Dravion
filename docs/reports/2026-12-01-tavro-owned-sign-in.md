# Tavro 自有登录体系核查

## 当前结论

当前登录确实仍使用 Orca 的认证服务，尚未迁成 Tavro 自有账号体系。用户已确认没有现成认证服务，现按新建方案准备；客户端接口与实施范围已整理，线上实施还需明确部署环境。

## 已确认的原因

桌面默认连接 `https://login.onorca.dev`，客户端 ID 为 `orca-desktop`。此前恢复该 ID 是为了修复服务器拒绝未注册客户端的问题，没有替换服务器托管登录站。因此桌面改名后仍会出现 Orca 页面。

仓库 `cloud/apps/` 包含 relay、push 和 connector-wake 等服务，没有发现托管登录站实现。`cloud/README.md` 说明生产部署配置在上游私有仓库；这不表示当前拥有该仓库访问或部署能力。

## 尚未完成

Tavro 自有登录页、OAuth 注册及服务部署尚未实施。用户已确认目前没有域名、后端仓库或部署项目；下一步需要确认可用服务器或云账号，不能把虚构域名写进默认配置。

已补充[新建服务实施文档](../milestones/TA-tavro-auth.md)，列出桌面与手机需要的接口、安全边界、部署资源及验收顺序。接口来自实际客户端代码，未把文档当作已实现服务。

迁移需要同步授权、会话交换、刷新、资料、组织、退出及 relay/connector token 接口，更新手机端固定信任地址。新的发行者与云服务令牌验证必须匹配，不能只改名称或客户端 ID。

本轮没有修改运行时代码、替换安装包、断开现有账号或请求登录凭据；这是源码核查，未完成线上登录验收。

## 证据

直接读取的源码位置可复核原因与影响范围。本报告不把源码检查当作在线服务验证。

- [桌面认证配置](../../src/main/tavro-profiles/cloud-auth/profile-cloud-auth-config.ts)：生产服务、客户端 ID 及认证接口。
- [手机与终端授权信任](../../src/shared/tavro-account-server-sign-in.ts)：固定登录站前缀、来源匹配及授权参数。
- [云服务部署说明](../../cloud/README.md)：当前公开源码范围与私有部署边界。
- [原兼容修复](2026-12-01-tavro-cloud-sign-in-client.md)：此前仅修复 `unauthorized_client`，不是自有认证迁移。

## 如何复核

在仓库根执行以下只读命令，检查当前默认配置。

```sh
rg -n 'PRODUCTION_API_BASE_URL|PRODUCTION_CLIENT_ID' src/main/tavro-profiles/cloud-auth/profile-cloud-auth-config.ts
rg -n 'TAVRO_CLOUD_SIGN_IN_PAGE_PREFIXES' src/shared/tavro-account-server-sign-in.ts
```

## 参考

需求归属 [Tavro 自有登录体系](../requirements.md#tavro-owned-sign-in-20261201)。后续应以实际 Tavro 认证部署与完整登录验证作为交付依据。
