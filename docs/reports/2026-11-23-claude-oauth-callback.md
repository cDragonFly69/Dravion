# Claude 浏览器授权回填修复

日期：2026-11-23。范围：R06／R19／R26／R29／R82／R96，CA-AC01／02／04／09／12。

## 1. 一句话结论

修复已安装到本机并正常启动，授权码回填、登录结果校验及具体错误显示均已验证。真实账号仍需重新发起官方登录，旧浏览器成功页不能继续使用。

## 2. 做完了什么

**完成授权回填。** 复用已有的官方登录、独立账号目录和授权码入口，保留 CLI 输入通道，将当前页面的完整授权码送回同一个登录进程。授权码必须包含与当前链接一致的 state；旧登录、其他账号、重复提交和已经结束的进程均不能接收。

**显示具体失败原因。** 登录失败时保留 CLI 的退出码和明确原因，隐藏链接、邮箱、令牌与已提交授权码。CLI 退出成功后仍需检查所选目录的登录状态；目录没有报告登录时明确报错，不把浏览器页面或进程退出当作登录成功。

**让回填结果可见。** 授权码输入采用隐藏显示，提交成功、登录结束或重新开始时清空。按钮回执只确认“已发起”或“已提交”，最终结果来自账号状态，避免失败后仍提示正在登录。剪贴板错误可见，浅深色均保留完整的输入、提交和取消入口。

**完成本机更新。** 最终签名包已替换旧版并重新打开，旧应用保留在废纸篓。安装前后，聊天记录、员工与连接配置、知识及附件的指纹一致。

网页成功不能代替 CLI 完成授权、写入账号目录及最终检测；CLI 仍可能在后续步骤失败。备用链接还需要手动回填授权码。本机实测确认，关闭 stdin 后 CLI 可以继续等待自动回调，因此不能把所有失败解释成 CLI 立即退出。

## 3. 没做完什么

真实账号的新一轮授权及订阅额度尚未验收。截图对应的授权进程已经结束，旧成功页不能把登录写回该进程；本轮自动化使用隔离账号和离线 CLI。用户需要重新点击所选账号的“官方登录”，在新的官方页面完成授权；页面给出授权码时，复制完整内容回到应用提交。

## 4. 证据

验证覆盖了真正的子进程输入、账号目录、HTTP、数据库和界面刷新。CLI 为离线夹具的证据不代表真实账号已登录，也不提高 CA4 双真实账号验收等级。

| 验证 | 结果 | 可复核证据 |
| --- | --- | --- |
| 修复前回归 | 错误登录的授权码被接受，1 项失败、5 项通过 | [修复前结果](assets/2026-11-23-claude-oauth-callback/regression-before.json) |
| 账号、边界、取消与实际子进程 | 7 个文件、92 项通过，9.576 秒 | [专项结果](assets/2026-11-23-claude-oauth-callback/auth-regression.json) |
| 账号界面与清码 | 最终 22 项通过，1.090 秒 | [界面测试](assets/2026-11-23-claude-oauth-callback/ui-final.json) |
| 最终整仓复核 | 8 分片共 1,665 项通过、1 项既有跳过；边界、许可、架构与类型检查均通过 | [同一源码的复核回执](assets/2026-11-23-claude-oauth-callback/delivery/verification-reuse.json) |
| 桌面类型检查 | 退出 0，3.056 秒 | [类型检查](assets/2026-11-23-claude-oauth-callback/desktop-typecheck.json) |
| 渲染器构建 | 最终退出 0，18.118 秒 | [构建结果](assets/2026-11-23-claude-oauth-callback/renderer-final.json) |
| 签名包内授权界面 | 真实 Chrome 的 6 组操作通过，6.166 秒，零页面异常、零残留子进程 | [操作记录](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-ui/ui-smoke.json)、[运行结果](assets/2026-11-23-claude-oauth-callback/packaged-auth-ui.json)与[输入指纹](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-inputs.json) |
| macOS 完整构建 | 158.453 秒；4,116 个输入在构建前后完全一致；严格签名检查通过 | [构建回执](assets/2026-11-23-claude-oauth-callback/delivery/build.json) |
| 实际打包应用 | 聊天、模型时段保护、排队原因及重载等 10 项检查通过，23.915 秒，进程和临时数据均清理 | [打包操作](assets/2026-11-23-claude-oauth-callback/delivery/packaged-startup/result.json)与[运行结果](assets/2026-11-23-claude-oauth-callback/packaged-startup.json) |
| 本机安装 | 版本 20261123103639；主进程与原生宿主正常；数据比较全部一致；已安装包与受测包一致 | [安装回执](assets/2026-11-23-claude-oauth-callback/delivery/installation.json)与[包内修复核对](assets/2026-11-23-claude-oauth-callback/installed-proof.json) |
| 本机官方 CLI 接口 | 2.1.319；备用链接使用官方手动回调，无真实授权 | [接口实测](assets/2026-11-23-claude-oauth-callback/native-login-probe.json) |

测试进程组硬上限为 60 秒，以上测试没有超时。各项数量独立统计，不相加为新的总数；完整日志与结果文件在同一证据目录。

本次接续没有修改产品源码。最终整仓复核的 4,116 个输入，与接续时、打包前后及安装后的指纹完全一致，因此沿用已经完成的回执；[来源和分片结果](assets/2026-11-23-claude-oauth-callback/delivery/verification-reuse.json)可独立核对。签名包内行为检查也已逐项通过。

用户提供的截图局部显示原来的笼统异常和检测提示，没有授权码回填入口。归档只保留这一区域。

![用户截图中的原状态](assets/2026-11-23-claude-oauth-callback/before-login-status.png)

下面是从最终签名包提取的界面，使用隔离账号在真实 Chrome 中验证，宿主为同一冻结源码，授权 CLI 为离线夹具。输入、按钮和提示在浅深色均完整可见。

![浅色授权码入口](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-ui/manual-login-light.png)

![深色授权码入口](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-ui/manual-login-dark.png)

有效回填后的状态见[登录完成截图](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-ui/manual-login-completed.png)，官方拒绝时的具体原因见[错误截图](assets/2026-11-23-claude-oauth-callback/delivery/packaged-auth-ui/official-error-dark.png)。

## 6. 怎么自己复核

在已安装项目依赖和 Chrome 的 macOS 工作区运行以下命令，可先核对本机包，再复核账号边界和浏览器操作。浏览器脚本自动关闭本次页面、浏览器、服务和离线登录进程；复核截图写入构建目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
node docs/reports/assets/2026-11-23-claude-oauth-callback/bundle-proof.mjs \
  /Applications/Dravion.app reviewed-installed-proof
python3 docs/reports/assets/2026-11-23-claude-oauth-callback/run-check.py \
  --cwd apps/desktop-client --label auth-review -- \
  node ../../node_modules/vitest/vitest.mjs run --config vitest.config.ts \
  test/claude-login-code.test.ts test/workspace-claude-process.test.ts
(
  cd apps/desktop-client
  node ../../node_modules/vite/bin/vite.js build \
    --outDir ../../.build/claude-oauth-callback-20261123/renderer --emptyOutDir
)
DRAVION_SMOKE_OUTPUT="$PWD/.build/claude-oauth-callback-20261123/review" \
  node --import tsx docs/reports/assets/2026-11-23-claude-oauth-callback/ui-smoke.ts
```

实际账号复核在“工作空间、模型与连接”中进行。重新发起官方登录，使用本次页面的完整授权码提交；最终检查“已观察到登录”和身份，再确认当前账号对应的连接。

## 7. 参考

本轮复用仓库已有实现，没有导入新的第三方模块。8 个源码文件的增量和 SHA-256 均已归档，分支仍为 desktop/scheduler-visuals，未提交或推送。

正式入口为 `/Applications/Dravion.app`，构建号 20261123103639。旧应用位置在安装回执中；本次候选应用副本已经移除。提取的前端及其他构建中间文件留在 `.build/claude-oauth-callback-20261123/`，随构建目录清理，不作为持久证据。

- [CA 阶段完成记录](../milestones/CA-claude-accounts.md#oauth-callback-20261123)
- [本轮增量](assets/2026-11-23-claude-oauth-callback/changes.diff)与[源码指纹](assets/2026-11-23-claude-oauth-callback/source-changes.json)
- [认证宿主](../../apps/desktop-client/host/workspace-claude-accounts.ts)、[回填校验](../../apps/desktop-client/shared/login-links.ts)、[账号界面](../../apps/desktop-client/renderer/ClaudeAccountsPanel.tsx)
- [实际子进程回归](../../apps/desktop-client/test/workspace-claude-process.test.ts)与[授权码回归](../../apps/desktop-client/test/claude-login-code.test.ts)
- [既有源码来源](../source-provenance.md)与[呈现规范](../reporting.md)
