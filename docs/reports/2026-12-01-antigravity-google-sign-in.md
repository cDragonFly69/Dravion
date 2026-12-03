# Antigravity Google 登录修复

日期：2026-12-01。范围：R97 的 AI 提供商账户与 Antigravity 登录。

## 当前结论

Google 登录已补齐自动准备运行时、授权重试和账号保存，用户随后确认登录与邮箱显示正常。本次复测验证账号写入、重启恢复和切换；Antigravity 账号资格与额度是后续独立检查，不能由登录成功推断。

## 做完了什么

**点击登录即可准备运行时。** 没有安装 agy 时，主机通过现有安装器下载；已有下载则等待同一个任务。沿用官方发布清单、SHA-512 校验和可执行文件版本检查。运行时准备时间不占用 Google 授权的五分钟期限。

**进度说明对应实际阶段。** 尚未取得版本时显示“正在查找最新版本”，开始下载前显示“正在连接下载服务器”，收到数据后才显示下载量。下载连接三十秒没有响应会返回网络或代理错误，允许重试。

**授权可以恢复。** 浏览器未打开时可重新打开 Google 登录页或复制链接；错误的回调地址可重新填写，官方拒绝验证码时可重新开始。取消登录仅退出对共享下载的等待；运行时行保留独立的取消下载入口，并在界面说明两者的关系。

**新账号保存后即可使用。** 完成授权后，读取 agy 实际保存的凭据，在同一次账户库写入中保存并选中新账号。已有账号保留，可切换回来；保存失败会明确显示，不再先宣布登录成功。账号列表在授权期间暂停切换和删除。

**取消与回调校验已修复。** 取消或超时后，CLI 迟到的正常退出不再触发登录成功处理。官方回调必须匹配本次 state，拒绝重复参数、userinfo 和 fragment；标准输出与错误输出各自使用有上限的行缓冲，末行没有换行也能读取。

## 尚未完成

完整登录 Electron 界面脚本尚未完成。此前沙箱执行被本机 IPC 的 `EPERM` 拦截，两次沙箱外自动审批超过期限，未执行命令。用户后来已确认真实登录与邮箱显示正常；此确认不替代自动化界面证据。

本报告最初的验证停在授权链接，没有代用户提交 Google 授权。后续用户完成登录后，真实额度与模型验证见[Antigravity 后续报告](2026-12-01-antigravity-quota-catalog.md)，安装状态以该报告为准。

## 证据

最终针对性验证共 4 个文件、71 项测试通过，命令硬超时为 60 秒，实际运行 4.721 秒。它们验证共享安装、失败重试、取消、授权状态机、回调边界以及账号保存和恢复，不以合成回调证明真实 Google 账号已登录。

同日复测这 71 项测试全部通过，耗时 6.008 秒。[复测回执](assets/2026-12-01-antigravity-google-sign-in/verification/login-persistence-retest.result.json)。另用生产状态机及真实临时文件执行[持久化集成验证](assets/2026-12-01-antigravity-google-sign-in/login-persistence-verification.json)：首次保存、保留第二账号、重启读回、切回第一账号，以及密钥库失败不发布成功均通过；OAuth 响应为合成数据，未联网。

- [测试回执](assets/2026-12-01-antigravity-google-sign-in/verification/targeted-tests.result.json)与[完整输出](assets/2026-12-01-antigravity-google-sign-in/verification/targeted-tests.txt)。
- [官方运行时验证](assets/2026-12-01-antigravity-google-sign-in/official-runtime-verification.json)：实际下载官方 agy 1.5.21，86,567,445 字节，SHA-512 匹配，版本输出匹配；真实 CLI 发出 Google 授权链接且回调为官方地址，未提交授权码。诊断走直连，应用代理配置未改动，临时文件与 CLI 进程已清理。
- [Web 类型检查](assets/2026-12-01-antigravity-google-sign-in/verification/web-types.result.json)通过。最终源码的测试构建在 18.2 秒内通过，见[构建回执](assets/2026-12-01-antigravity-google-sign-in/verification/build-e2e.result.json)和[构建输出](assets/2026-12-01-antigravity-google-sign-in/verification/build-e2e.txt)；没有签名打包或安装。
- [增量门禁](assets/2026-12-01-antigravity-google-sign-in/scoped-gate-result.json)共 42 项，26 项通过、16 项失败，耗时 43.1 秒。本次格式、lint、增量代码质量、关联测试与导入边界通过；失败涉及仓库既有更新器类型错误、迁移路径基线、本地化和其他组件的 React Compiler 等，不能标为整体通过。[完整输出](assets/2026-12-01-antigravity-google-sign-in/scoped-gate-output.txt)保留失败信息。
- [源码差异](assets/2026-12-01-antigravity-google-sign-in/source-changes.patch)和[源码摘要](assets/2026-12-01-antigravity-google-sign-in/source-hashes.json)。使用任务开始前的文件快照比较，未修改真实 Git 索引。

下面是用户提供的修复前截图，不是修复后的运行证据。修复后的截图须等隐藏界面测试实际运行后补入。

![用户提供的原始问题截图](assets/2026-12-01-antigravity-google-sign-in/before-user-screenshot.png)

## 如何复核

以下命令在仓库根执行，使用 Node 24、pnpm 12.18.0。界面脚本使用临时 HOME、模拟下载响应、合成 OAuth 与 Electron 测试钥匙串；真实 renderer、IPC、解包校验、CLI 子进程和账户库均参与测试，结束时关闭测试进程并删除隔离配置。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
python3 docs/reports/assets/2026-12-01-antigravity-google-sign-in/run-check.py --name targeted-tests --timeout 60 -- pnpm test src/main/node-runtime/managed-runtime-installation.test.ts src/main/antigravity/native-account-store.test.ts src/main/antigravity/antigravity-chat-sign-in.test.ts src/main/antigravity/antigravity-sign-in-url.test.ts --maxWorkers=2
python3 docs/reports/assets/2026-12-01-antigravity-google-sign-in/run-check.py --name build-e2e --timeout 900 -- pnpm exec electron-vite build --mode e2e
python3 docs/reports/assets/2026-12-01-antigravity-google-sign-in/run-check.py --name ui --timeout 180 -- pnpm exec tsx docs/reports/assets/2026-12-01-antigravity-google-sign-in/verify-ui.ts
```

## 参考

本次复用仓库原有运行时安装器、官方 agy 发布清单解析器、账号库、RPC 权限检查、进程退出工具与签入状态订阅，没有另建 OAuth 服务或账号真相源。

- [需求记录](../requirements.md#antigravity-google-sign-in-20261201)。
- [阶段验收记录](../milestones/OT-desktop.md#antigravity-google-sign-in-20261201)。
- [登录状态机](../../src/main/antigravity/antigravity-chat-sign-in.ts)、[主机登录适配](../../src/main/runtime/rpc/methods/accounts/antigravity-chat-sign-in-host.ts)、[共享安装等待](../../src/main/node-runtime/managed-runtime-preparation.ts)。
- [账号持久化](../../src/main/antigravity/native-account-service.ts)、[授权界面](../../src/renderer/src/components/provider-accounts/AntigravityChatSignInFlowPanel.tsx)。

本轮修改 33 个源码文件，改动保留在现有工作区，未提交或推送，未重置仓库已有改动。真实 Git 索引 SHA-256 保持 `a4481fa8527a5433a54ad68da75f946ffefe77f57ffb30c92cc34f13ece64bc0`。
