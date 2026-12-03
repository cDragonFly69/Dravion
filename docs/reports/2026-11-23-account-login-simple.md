# Claude／Codex 简洁账号登录页交付报告

日期：2026-11-23。范围：R06／R19／R29／R67／R82／R88／R96，CA 账号管理增量。

## 1. 一句话结论

Claude 和 Codex 已改为简洁的账号登录页，并安装到本机。可以直接登录、添加账号、检查登录状态和退出；登录后显示账号、额度、套餐与最近使用时间。官方授权由你在浏览器中完成。

## 2. 做完了什么

**账号操作。** 两个提供方使用同一套账号卡片，添加账号会立即发起官方登录。首个 Claude 账号可以接入已有本机登录，后续账号使用独立目录。取消、继续授权和检查失败的反馈保留；手动授权码只在需要时展开。

**信息精简。** 已移除账号卡片中的目录、代理、认证方式、Token 计数、手工套餐和观察计划等细节，其他模型连接默认折叠。额度使用已绑定的可信来源；没有读数显示“未读取”，过期读数显示“待更新”。

**登录状态修复。** 显式登录成功后恢复所选账号，不再卡在原暂停状态。换成新身份时清除旧身份的额度冷却和错误，未报告的新套餐保持未知；被动检测到身份变化仍暂停，旧会话的身份绑定继续受保护。

## 3. 没做完什么

真实账号授权和真实模型调用未代替你执行，遵循你此前“我一会自己登录”的选择。测试使用隔离账号夹具，不能证明真实订阅、额度或模型权限。你可在“模型与连接”点击对应账号的“登录”，完成官方浏览器授权后查看状态；需要时点击“检查登录状态”。

## 4. 证据

### 测试与界面

下列回执保留命令、退出码和耗时。后台与界面测试检查身份、登录及展示边界；浏览器使用真实 HTTP 和 SQLite，认证响应为隔离夹具。

| 验证 | 结果 | 耗时 | 回执 |
| --- | --- | --- | --- |
| Claude／Codex 后台专项 | 42 项通过 | 20.953 秒 | [后台](assets/2026-11-23-account-login-simple/backend-delivery.json) |
| 账号界面 | 27 项通过 | 0.764 秒 | [界面](assets/2026-11-23-account-login-simple/ui-delivery.json) |
| 整仓边界、类型与测试 | 1,666 项通过，10 项既有跳过 | 27.399 秒 | [整仓](assets/2026-11-23-account-login-simple/repository-installed-source.json) |
| 最终签名包界面的 Chrome 操作 | 6 组通过，无页面异常 | 8.853 秒 | [操作结果](assets/2026-11-23-account-login-simple/packaged-browser-final/ui-smoke.json) |
| 实际签名 Electron 启动及聊天回归 | 10 项通过 | 22.486 秒 | [打包应用](assets/2026-11-23-account-login-simple/packaged-electron-final/result.json) |
| 既有登录和翻译兼容性 | 4 组通过 | 7.655 秒 | [兼容性](assets/2026-11-23-account-login-simple/translation-compatibility.json) |
| 安装状态核对／安装事务 | 7 项／24 项通过 | 0.127／0.447 秒 | [状态核对](assets/2026-11-23-account-login-simple/audit-final.json)、[安装事务](assets/2026-11-23-account-login-simple/installer-regression.json) |

以下截图来自最终签名包提取的界面，在真实 Chrome 中操作得到。邮箱、套餐和额度均为合成数据，证明布局和交互，不证明真实账号登录。浅色和深色窄窗口均完成检查。

![简洁账号页，浅色模式](assets/2026-11-23-account-login-simple/packaged-browser-final/accounts-light.png)

![简洁账号页，900 像素深色窗口](assets/2026-11-23-account-login-simple/packaged-browser-final/accounts-dark-narrow.png)

### 构建与安装

版本 0.1.0、构建 20261123155512 已安装到本机应用目录并正常重开，主进程和原生宿主均正常，无调试参数。[安装回执](assets/2026-11-23-account-login-simple/installation-final.json)确认 362 条消息、161 项工作记录，以及配置、知识库、附件摘要全部一致。

[构建回执](assets/2026-11-23-account-login-simple/package-final/build.json)记录 4,117 个输入在打包前后保持一致，耗时 162.492 秒。安装包的 app.asar SHA-256 为 `816d27f3629461ebac47c80987bcffbd0633cb465066748cc7e0be7a0ab7d014`；[安装后核对](assets/2026-11-23-account-login-simple/installed-proof.json)确认严格签名通过、275 个界面文件与受测产物一致。

首次安装检查将后台更新的检查时间误认为配置变化，因此[自动回滚](assets/2026-11-23-account-login-simple/installation.json)。[只读诊断](assets/2026-11-23-account-login-simple/configuration-change-diagnosis.json)定位到连接的 `probedAt`；修正只排除这一时间字段，仍保护检查结果及真实配置。[修复前失败测试](assets/2026-11-23-account-login-simple/audit-regression-before.json)和修复后回执均保留。

构建后仅改动两个不进入安装包的 Python 校验脚本，逐文件摘要保存在[构建后校验记录](assets/2026-11-23-account-login-simple/post-build-verification-changes.json)。产品包未重新改动，安装继续验证原签名与哈希。旧应用保留在废纸篓，已移除安装候选副本；测试浏览器、服务和临时数据的清理见[回执](assets/2026-11-23-account-login-simple/cleanup-verification.json)。

## 6. 怎么自己复核

本机打开 Dravion 的“模型与连接”，即可看到 Claude 和 Codex 账号卡片。完成官方登录后检查账号、套餐和额度；添加第二个账号应直接进入授权，并保留第一个账号。

自动复核需要本仓库已安装的 Node/npm 依赖、Python 3 和 Google Chrome。以下命令从仓库根执行；界面验收使用临时数据与合成认证，不会登录真实账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/desktop-state-audit.test.py
python3 scripts/install-verified-macos.test.py
python3 docs/reports/assets/2026-11-23-account-login-simple/run-check.py --cwd . --label review-repository -- npm run verify
npm run build -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT="$PWD/.build/account-login-review" node --import tsx apps/desktop-client/scripts/smoke-claude-accounts.ts
```

截图和回执已保存在报告同名的 assets 目录。临时构建、提取目录与复核输出可随构建目录清理，报告不依赖这些临时产物。

## 7. 参考

完整的完成记录与源文件入口如下，便于追溯登录规则和具体改动。

- [需求记录](../requirements.md#simple-subscription-login-20261123)、[CA 完成记录](../milestones/CA-claude-accounts.md#simple-subscription-login-20261123)、[来源登记](../source-provenance.md)。
- [共用账号界面](../../apps/desktop-client/renderer/SubscriptionAccountsPanel.tsx)、[Claude 状态管理](../../apps/desktop-client/host/workspace-claude-accounts.ts)、[Codex 状态管理](../../apps/desktop-client/host/workspace-codex-accounts.ts)。
- [本轮源码差异](assets/2026-11-23-account-login-simple/task-changes.diff)、[文件摘要](assets/2026-11-23-account-login-simple/source-changes.json)、[安装校验](../../scripts/desktop-state-audit.py)。

改动保留在原分支 `desktop/scheduler-visuals`，没有提交或推送，也没有覆盖工作区既有改动。
