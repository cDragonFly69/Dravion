# Tavro 账户头像修复与真实账户复核

日期：2026-11-29。范围：R97 的 GitHub 登录头像补充要求。

## 1. 一句话结论

新版 Tavro 已安装并打开，账户页、导航和菜单现在能共用登录资料中的头像，也会在打开账户页时刷新资料。但你的真实账户仍显示首字母，GitHub 头像尚未同步成功；本轮不能按完整修复验收。

## 2. 做完了什么

原账户卡片一直画通用人物图标，没有接入头像；打开页面也只读取本地缓存。这两处客户端问题已修复：账户页和左下角共用同一头像组件，通过原认证入口更新资料、保存并通知界面。

头像更换后会更新，加载失败显示首字母，收到新地址后可以重新加载；退出登录时同步清除。身份只来自当前登录账户资料，沿用 HTTPS 地址校验。

新版为 `1.4.214-local.20261129.account-avatar`，已安装到 `/Applications/Tavro.app`。用户处理钥匙串提示后，实际可见窗口启动正常，并进入账户页。安装保留了旧包回退副本，没有强制结束旧进程或直接修改真实账户文件。

## 3. 没做完什么

**真实 GitHub 头像仍未显示。** 打开新版账户页后，真实缓存仍没有头像字段。这个结果只证明客户端当前没有可用头像，不能证明登录服务完全不返回头像，也不能证明是字段名不兼容。

只读服务诊断在隔离进程的解密阶段失败，报错为 `safeStorage.decryptString: Decryption is not available`，尚未请求登录服务。该失败只适用于本次隔离诊断；正常窗口仍显示已连接，不能据此判断正常登录失效。

尝试在正常窗口通过原有刷新接口读取脱敏状态时，电脑工具的自动权限审核超时，命令没有执行。调试界面已关闭，所有诊断进程与临时目录均清理。没有复制真实凭据、邮箱或账户截图进证据目录。

继续定位需要正常登录进程的脱敏服务响应，或登录服务维护方提供头像字段契约；服务端源码不在本仓库。暂不要求用户再次授权或退出登录。重新登录是否能补齐头像尚无证据，不能作为已验证修复步骤。

## 4. 证据

验证分为客户端逻辑、隔离应用和真实账户三部分。合成账号通过只证明已有头像资料能正确刷新、保存和显示，不代表真实 GitHub 同步成功。

| 验证              | 结果与范围                                                                                                                                                                                                                                |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 相关测试          | [6 文件、58 项通过](assets/2026-11-29-github-account-avatar/verification/targeted-tests-fixed.txt)，覆盖资料更新、退出清除、地址与身份边界、Strict Mode 重复请求                                                                          |
| 类型与 lint       | [类型检查](assets/2026-11-29-github-account-avatar/verification/typecheck.result.json)、[定向 lint](assets/2026-11-29-github-account-avatar/verification/lint-fixed.result.json)通过                                                      |
| 项目要求的 verify | [合并结果](assets/2026-11-29-github-account-avatar/regression-combined.json)：291 文件、1,571 项测试通过，类型与导入边界通过                                                                                                              |
| 隐藏源码应用      | [通过](assets/2026-11-29-github-account-avatar/app/result.json)：真实 IPC、合成认证响应、落盘、重载、深浅主题、503 保留资料、实际退出按钮                                                                                                 |
| 独立包内运行      | [通过](assets/2026-11-29-github-account-avatar/packaged/result.json)：同一合成账号流程，0 个可见测试窗口，进程和目录已清理                                                                                                                |
| 真实账户          | [刷新前](assets/2026-11-29-github-account-avatar/live-before.json)、[刷新后](assets/2026-11-29-github-account-avatar/live-after.json)均没有头像字段；[诊断失败](assets/2026-11-29-github-account-avatar/service-probe.json)发生在解密阶段 |

verify 首次在沙箱内因回环端口权限失败；主机检查又在外层 240 秒总时限结束，已完成 280 文件。仅续跑剩余 11 文件后合并统计，每批单元测试仍保留 60 秒硬超时。这不是一次连续执行返回成功，也不是覆盖所有外部真实服务的验收。

Electron 与网页资源构建完成。[包检查](assets/2026-11-29-github-account-avatar/package-result.json)确认名称、图标、arm64、签名、兼容存储身份，以及 1,342 个界面资源。ASAR SHA256 为 `7ea797ef85ccfcad100a16797f0365cc7056ab9b5f4db3d7cf4c979545473331`，与[安装回执](assets/2026-11-29-github-account-avatar/installation.json)一致。

另一会话在打包后重建了共享主进程输出，当前工作区输出不能再作为该包的逐字节基线。保留并验证了冻结包的 470 个运行文件、2,821 条静态依赖及其指纹，并完成包内运行验收；[记录](assets/2026-11-29-github-account-avatar/frozen-content.json)明确标记 `currentWorkspaceRuntimeMatches: false`。该包仅供本机使用，未公证或发布。

下图来自独立包的隐藏窗口，账户和图像都是合成测试资料，用于验证两个位置的图片加载与深色主题。

![合成测试账户的头像显示](assets/2026-11-29-github-account-avatar/packaged/account-dark.png)

浅色和菜单同样通过，可查看[浅色账户页](assets/2026-11-29-github-account-avatar/packaged/account-light.png)及[账户菜单](assets/2026-11-29-github-account-avatar/packaged/account-menu-light.png)。真实用户窗口仅观察，不存入仓库。

## 6. 怎么自己复核

当前可见 Tavro 的“设置 / 通用”应显示上述版本；进入“Tavro 账户”会触发资料刷新。只有账户卡片和左下角实际显示当前 GitHub 图像，才能判定真实头像同步通过。

复现隔离包内验收需要本机 Node 24、已安装项目依赖、已安装 Tavro，以及系统允许本机隐藏 Electron 测试。命令记录器自动使用仓库工具链，测试使用合成账号和 mock Keychain，结束会清理自己的进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-github-account-avatar/run-check.py \
  --name packaged-app-recheck --timeout 180 -- \
  node --import tsx \
  docs/reports/assets/2026-11-29-github-account-avatar/verify-app.mts \
  /Applications/Tavro.app
```

完整 verify 可通过同一记录器执行，测试仍按批次施加 60 秒上限。

```sh
python3 docs/reports/assets/2026-11-29-github-account-avatar/run-check.py \
  --name required-verify-recheck --timeout 600 -- pnpm verify
```

本轮主机诊断回执的外层退出码为 0，但内容包含明确解密错误，因此记录为失败；诊断脚本随后已改为发生错误时返回非零退出码。该诊断未重跑，不把脚本修改当成取得真实服务响应。

## 7. 参考

需求、来源和完整完成记录保留在下列入口。源码改动保留于 `desktop/scheduler-visuals`，未暂存、提交或推送，未覆盖并行改动。

- [R97 头像要求](../requirements.md#github-account-avatar-20261129)
- [OT 完成记录](../milestones/OT-desktop.md#github-account-avatar-20261129)
- [源码复用登记](../source-provenance.md#github-account-avatar-20261129)
- [本轮代码差异](assets/2026-11-29-github-account-avatar/changes.patch)及[源码指纹](assets/2026-11-29-github-account-avatar/source-snapshot.json)
- [交付复核记录](assets/2026-11-29-github-account-avatar/delivery-review.json)
