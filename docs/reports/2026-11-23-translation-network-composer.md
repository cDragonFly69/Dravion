# 桌面翻译配置、网络连接与输入区工具栏报告

日期：2026-11-23
范围：R29／R78／R82／R88／R92／R96，统一桌面客户端 U 阶段

## 1. 一句话结论

独立翻译配置、实际网络连接控制、输入框工作目录和左右固定开关已经实现，专项、整库验证及签名包的浅深色窗口检查通过。候选包可用，尚未替换日常安装版；本轮没有调用真实翻译服务。

## 2. 做完了什么

**翻译可以直接配置 API。** 设置页可保存并选择多个 DeepSeek 官方或 OpenAI 兼容配置，名称、地址和模型独立于聊天模型连接。密钥不回显，macOS 通过原生安全存储桥保存；编辑留空保留旧密钥，改地址必须重输密钥。保存不发起模型请求，原 CC Switch 来源可保留。

翻译继续使用原发送前转换、回复译文及代码／路径保护。来源身份包含端点、模型、协议和密钥修订，活动翻译及未确认调用不能被切源绕过。数据库提交成功后，旧密钥若暂时清理失败，会显示明确的待清理状态并在下次保存时重试，不把已保存结果报成失败。

**网络页展示真正经过 Dravion 的连接。** 应用、内置浏览器、宿主和执行器分别接入本机代理入口，显示真实字节、连接状态及直连／代理／阻止路由。系统、直连、自定义 HTTP(S) 代理和域名规则均可保存，阻止规则会关闭已有匹配连接；代理失败会报错，不自动转直连。

HTTPS 使用 CONNECT 隧道，不解密正文。普通 HTTP 与 WebSocket 按 HTTP 代理配置选择上游，CONNECT 按 HTTPS 代理配置选择上游，均可使用 ALL_PROXY。连接记录保留在有界内存中，不存正文、查询参数或凭据。界面离开或隐藏时停止轮询。

**工作目录与翻译移到输入框顶部。** 顶部工具栏显示“此计算机”、当前目录和“译”，底部保留权限、模型和发送。进入指定员工会话后即可为该员工选目录；Bot、旁聊及项目会话各自复用原绑定。目录必须已经存在，符号链接按真实路径校验；任务目录只读，工作中、排队及未确认调用期间拒绝改变归属，旧失败重试仍使用原冻结目录。

**左右开关固定在同一位置。** 开合使用同一个图标和按钮，右侧开关由常驻面板挂载到窗口根层，解决聊天头部遮挡；切到文件或工作流仍保留同一个开关。实际窗口检查覆盖按钮边界、跨页点击、键盘焦点返回、草稿保持、减少动态及窄窗口。界面沿用当前主题变量，没有在本轮新增配色。

## 3. 没做完什么

日常安装版尚未替换。本轮请求是功能开发，没有执行覆盖安装或读取真实业务数据；签名候选包已经运行验证，安装后真实数据下的表现不在本轮证据范围。

真实翻译服务的账号资格、余额、速度和译文质量没有验证。本轮使用合成凭据和本机响应测试，不读取用户资料或发送真实聊天；用户配置实际 API 后，真实请求结果才能证明该服务可用。

网络页不统计整台电脑。忽略代理环境变量的程序、独立外部应用、账号专用代理及尚未接入的 Windows Portable Providers 可能旁路；四类来源是接入通道，不是进程扫描结果。这些连接需新增对应执行通道接入，无法靠开启一个设置补齐。当前 macOS 安全凭据桥的验证也不代表其他平台已具备同等能力。

## 4. 证据

### 自动化与构建

最新专项共 327 项通过，桌面类型检查通过。每个子进程组设 60 秒硬超时；下表耗时采用统一脚本的命令墙钟，单项覆盖可由相邻日志查看。

| 验证 | 结果与范围 | 永久证据 |
| --- | --- | --- |
| 翻译宿主 | 206 项，4.549 秒；协议、配置、调用与回执 | [原始日志](assets/2026-11-23-translation-network-composer/targeted-reviewed/translation-host.txt) |
| 目录宿主 | 36 项，1.455 秒；绑定、忙碌、事务、原目录重试 | [原始日志](assets/2026-11-23-translation-network-composer/targeted-reviewed/composer-host.txt) |
| 网络宿主 | 26 项，0.556 秒；本机 HTTP／TLS／WebSocket 与策略 | [原始日志](assets/2026-11-23-translation-network-composer/targeted-reviewed/network-host.txt) |
| 网络、目录、翻译界面 | 分别 5／11／43 项，0.715／0.649／0.615 秒 | [专项命令回执](assets/2026-11-23-translation-network-composer/targeted-reviewed/verification.json) |
| 桌面类型检查 | 退出 0，2.048 秒 | [原始日志](assets/2026-11-23-translation-network-composer/targeted-reviewed/desktop-typecheck.txt) |
| 整库 npm run verify | 1,757 项通过、1 项跳过，退出 0，35.141 秒 | [命令回执](assets/2026-11-23-translation-network-composer/repository-persistent-panel/verification.json)／[原始日志](assets/2026-11-23-translation-network-composer/repository-persistent-panel/repository-validation.txt) |
| 原生密钥桥 | 5 项合成存储测试通过，3.715 秒；未访问真实钥匙串 | [测试回执](assets/2026-11-23-translation-network-composer/translation-secret-test.json)／[日志](assets/2026-11-23-translation-network-composer/translation-secret-test.log) |
| 开发构建 | 类型检查及前端／宿主构建退出 0，分别 1.980／18.019 秒 | [构建回执](assets/2026-11-23-translation-network-composer/persistent-panel-build/verification.json) |
| macOS 签名包 | 构建 20261123191851，175.749 秒；4,160 个输入前后一致，严格深度签名通过 | [构建回执](assets/2026-11-23-translation-network-composer/package-final/build.json) |

候选应用位于 `platforms/desktop/release/translation-network-composer-20261123-final/mac-arm64/Dravion.app`，属于可清理的构建产物；永久证据保存在上表链接中。首次候选构建期间有四个共享输入发生变化，一致性门禁已拒绝该包，未安装；[失败摘要](assets/2026-11-23-translation-network-composer/package/rejection.json)与前后指纹保留。

较早轮次保留失败原文：目录界面测试曾依赖运行目录、并行额度改动曾触发类型错误，后续专项已通过。早期整库因新增翻译／网络设置页未更新导航清单而失败，最新整库已通过。[早期专项回执](assets/2026-11-23-translation-network-composer/targeted-final/verification.json)与[早期整库回执](assets/2026-11-23-translation-network-composer/repository-final/verification.json)不覆盖最终结论。

### 实际窗口

下面截图来自最终签名候选包的真实 Electron 窗口，业务数据隔离，真实模型与真实 DSH 调用均为零。检查包含聊天／文件／工作流跨页开关、原生浏览器切页保持、真实 loopback 网络字节、真实 PTY 输入及退出清理；它证明本机交互与接入行为，不证明外网翻译质量。完整结果见[包内窗口回执](assets/2026-11-23-translation-network-composer/smoke-packaged/result.json)及[按钮位置与工具栏测量](assets/2026-11-23-translation-network-composer/smoke-packaged/right-panel-geometry.json)。

![浅色输入区、目录与网络面板](assets/2026-11-23-translation-network-composer/smoke-packaged/network-light.png)

![深色输入区与网络面板](assets/2026-11-23-translation-network-composer/smoke-packaged/network-dark.png)

![独立翻译配置页](assets/2026-11-23-translation-network-composer/smoke-packaged/translation-settings-light.png)

网络设置的[浅色截图](assets/2026-11-23-translation-network-composer/smoke-packaged/network-settings-light.png)、[深色截图](assets/2026-11-23-translation-network-composer/smoke-packaged/network-settings-dark.png)以及[窄窗口](assets/2026-11-23-translation-network-composer/smoke-packaged/panel-small.png)一并保存。目录选择与真实执行绑定由宿主及界面分层测试证明；窗口专项验证展示、开关和设置入口，未在系统文件选择框中操作用户目录，也未通过该窗口保存真实密钥。

调试进程和本轮 PTY 已退出，隔离业务数据与临时目录已清理，见[清理回执](assets/2026-11-23-translation-network-composer/smoke-packaged/fixture-cleanup.json)。之前窗口失败的诊断保留在同一证据目录，不作为最终通过证据。

## 6. 怎么自己复核

在已安装仓库依赖的 macOS 开发环境中，从仓库根目录执行以下命令。第一条包括翻译、目录和网络专项，第二条构建桌面；两条都把命令、耗时与日志写入新的永久证据目录，不调用真实模型。

```sh
python3 scripts/verify-dsh-desktop.py --suite translation --evidence-dir docs/reports/assets/2026-11-23-translation-network-composer/recheck
python3 scripts/verify-dsh-desktop.py --suite desktop-build --evidence-dir docs/reports/assets/2026-11-23-translation-network-composer/recheck-build
```

整库复核沿用项目入口。后端验证由上述脚本设置硬超时，避免单个进程组无限等待。

```sh
python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir docs/reports/assets/2026-11-23-translation-network-composer/recheck-repository
```

候选包仍在本机时，可以从同一仓库根复跑包内窗口。脚本创建独立临时工作区并在结束时清理，不使用日常数据。

```sh
DRAVION_SMOKE_BINARY="$PWD/platforms/desktop/release/translation-network-composer-20261123-final/mac-arm64/Dravion.app/Contents/MacOS/Dravion" DRAVION_SMOKE_OUTPUT="$PWD/docs/reports/assets/2026-11-23-translation-network-composer/recheck-window" node apps/desktop-client/scripts/smoke-electron.mjs --right-panel
```

## 7. 参考

需求、架构和实现遵循同一组调用冻结与安全存储边界，来源记录区分复用源码和只读行为参考。

- [需求修订](../requirements.md#translation-network-composer-20261123)、[ADR-075](../decisions.md#adr-075)、[U 阶段完成记录](../milestones/U-universal-desktop.md#translation-network-composer-20261123)。
- [源码来源](../source-provenance.md#translation-network-composer-20261123)与 [Muyu／复用来源摘要](assets/2026-11-23-translation-network-composer/reference-summary.json)。
- 翻译配置：[宿主](../../apps/desktop-client/host/translation-configuration.ts)、[设置页](../../apps/desktop-client/renderer/translation-settings.tsx)。
- 网络：[服务](../../apps/desktop-client/electron/network-service.ts)、[策略](../../apps/desktop-client/electron/network-policy.ts)。
- 输入区：[目录宿主](../../apps/desktop-client/host/workspace-composer.ts)、[工具栏](../../apps/desktop-client/renderer/composer-workspace.tsx)、[固定开关](../../apps/desktop-client/renderer/right-panel.tsx)。

本轮未提交或推送，保留工作区内其他并行任务的改动。
