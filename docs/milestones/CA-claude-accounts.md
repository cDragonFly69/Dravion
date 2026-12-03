# CA：Claude 账号管理与自动使用观察

<a id="simple-subscription-login-20261123"></a>

## 2026-11-23 Claude／Codex 简洁账号登录页完成记录

用户要求参考其 Muyu 截图，登录页只保留添加、登录、检查与退出，以及账号、额度、套餐、最近使用。复用原账号宿主与官方 CLI，以 SubscriptionAccountsPanel 统一两个提供方；首个 Claude 可接入本机默认登录，其余账号保持独立目录。原其他模型连接工具改为默认折叠，没有新增认证服务或业务数据源。需求追溯 R06／R19／R29／R67／R82／R88／R96，见[需求](../requirements.md#simple-subscription-login-20261123)。

显式登录成功后恢复所选账号，身份变化时不继承旧身份的错误、额度冷却或未报告的套餐。被动身份变化、运行占用、未知退出确认、授权码 state 匹配和冻结调用绑定继续校验。Codex 使用官方 rateLimits 窗口；Claude 仅显示显式绑定且来源匹配的额度。无读数与过期读数明确显示未知或待更新。

身份切换[修复前回归](../reports/assets/2026-11-23-account-login-simple/identity-regression-before.json)两项失败，分别为 Claude 继承旧 Pro 套餐、Codex 保留旧额度错误。最终[后台专项](../reports/assets/2026-11-23-account-login-simple/backend-delivery.json)两文件 42 项通过、20.953 秒；[账号界面](../reports/assets/2026-11-23-account-login-simple/ui-delivery.json)27 项通过、0.764 秒。最终[整仓 npm run verify](../reports/assets/2026-11-23-account-login-simple/repository-installed-source.json)边界、许可、架构及类型检查通过，127 个文件通过、3 个既有跳过，1,666 项测试通过、10 项既有跳过，27.399 秒。测试进程组硬上限均为 60 秒，无超时。

[最终包的浏览器验收](../reports/assets/2026-11-23-account-login-simple/packaged-browser-final/ui-smoke.json)六组检查通过、8.853 秒，覆盖两提供方直接登录、官方链接、完成与检查、添加隔离账号及取消、失败恢复、退出，以及浅深色与 900 像素宽度。HTTP、SQLite、Chrome 为真实实现；认证进程响应是注入的离线夹具，零真实模型调用。原[官方登录与翻译兼容性](../reports/assets/2026-11-23-account-login-simple/translation-compatibility.json)四组通过、7.655 秒。

[实际签名 Electron](../reports/assets/2026-11-23-account-login-simple/packaged-electron-final/result.json)完成原队列响应、时段保护、重载、异常和清理等十项检查，22.486 秒，无渲染异常。该验收不证明真实账号授权、订阅、额度或 CA4 双账号执行；用户仍自行完成官方授权。截图与操作步骤见[人可读报告](../reports/2026-11-23-account-login-simple.md)。

最终[打包](../reports/assets/2026-11-23-account-login-simple/package-final/build.json)耗时 162.492 秒，4,117 个输入前后一致；源码输入 SHA-256 为 `0d7072d7e8ae48da6c2424800136bf5b8848b76d2cb2c4f92e8ec16d5d0d59e8`。app.asar SHA-256 为 `816d27f3629461ebac47c80987bcffbd0633cb465066748cc7e0be7a0ab7d014`，原生宿主 SHA-256 为 `a94f2f925c43ee427c3eee651d9bbe87055c3fb9a68d0fe8fe2b0ff65ca9351f`，严格签名验证通过。

首次[安装](../reports/assets/2026-11-23-account-login-simple/installation.json)因配置摘要变化而自动回滚。只读观察定位到自动探测更新的 `/connections/0/probedAt`，见[诊断](../reports/assets/2026-11-23-account-login-simple/configuration-change-diagnosis.json)。安装核对仅忽略连接的这一顶层时间字段，保留实际配置、嵌套同名字段和检查结果的比较。回归 `test_automatic_probe_timestamp_does_not_change_configuration` 修复前失败；`test_connection_settings_and_probe_results_remain_protected` 验证九类真实变化仍可检测。最终[核对测试](../reports/assets/2026-11-23-account-login-simple/audit-final.json)7 项通过、0.127 秒，[安装事务](../reports/assets/2026-11-23-account-login-simple/installer-regression.json)24 项通过、0.447 秒。

构建后只调整未打入 App 的 `scripts/desktop-state-audit.py` 与其测试，以[精确摘要记录](../reports/assets/2026-11-23-account-login-simple/post-build-verification-changes.json)沿用原已验证包。当前 4,117 个源码输入摘要为 `d2e3a6ddf970395508e5219f48582cc8acd98c68cc3ac8f3bac5b814192ebc35`；[安装后核对](../reports/assets/2026-11-23-account-login-simple/installed-proof.json)验证只有这两个脚本与打包输入不同，275 个界面文件一致，包内包含新账号界面和 Codex 官方额度读取。

最终[安装回执](../reports/assets/2026-11-23-account-login-simple/installation-final.json)状态 passed，构建 20261123155512 已替换 20261123111209 并正常重开。362 条消息、161 项 assignment 及配置、知识和附件摘要全部一致，主进程与原生宿主正常，无调试参数。旧应用仍可从废纸篓恢复，候选副本已移除；本轮浏览器、端口和临时数据清理见[回执](../reports/assets/2026-11-23-account-login-simple/cleanup-verification.json)。

<a id="machine-login-sync-20261123"></a>

## 2026-11-23 官方 CLI 登录自动同步与模型错误修复

用户明确选择自行登录官方账号并要求自动同步。原 `adoptPending` 只在模型目录读取时工作，且跳过已观察到登录的账号；本轮复用 `WorkspaceClaudeAccounts.check`，在既有工作区时钟和快照入口启动后台检查，按 30 秒节流并合并并发请求。仅同步启用、空闲、指向本机默认目录的官方账号；手动暂停、独立目录、本地 API 登录和身份变更暂停规则保留。关闭时取消并等待检测进程，快照不等待慢检测。

Claude 默认来源的菜单展开和刷新现在也发送 `connection.models`，供应商目录仍由原来源读取。错误投影只在失败回执已确认时归一化宿主的“这次调用失败：”前缀，合并与终态相同的过程错误；不同认证提示保留，不更改消息原文和失败状态。用户原图对应旧的未绑定账号调用，元数据见[失败取证](../reports/assets/2026-11-23-claude-model-source/failure-metadata.json)。

修复前新增回归为后台三项失败、界面两项失败。最终后台六个文件 204 项通过，9.511 秒；界面四个文件 97 项通过，1.458 秒。整仓 `npm run verify` 为 127 个文件通过、3 个既有跳过，1,663 项通过、10 项既有跳过，27.153 秒；桌面类型检查 2.258 秒通过。测试进程组硬上限均为 60 秒，没有超时。[后台回执](../reports/assets/2026-11-23-claude-model-source/backend-delivery.json)、[界面回执](../reports/assets/2026-11-23-claude-model-source/ui-final.json)及[整仓回执](../reports/assets/2026-11-23-claude-model-source/repository-delivery.json)保留完整命令。

最终签名包的界面在真实 Chrome、HTTP 事件流、SQLite 和离线 CLI 子进程中验证外部登录、退出和再次登录，13.165 秒通过，无需手动检测或重载；时钟每次推进 31 秒。实际 Electron 签名包的聊天、时段保护、排队原因及重载等十项检查 24.300 秒通过。两组均无页面异常，测试进程与临时数据已清理，离线夹具不证明真实账号授权或模型权限。[界面回执](../reports/assets/2026-11-23-claude-model-source/final-ui/ui-smoke.json)、[输入指纹](../reports/assets/2026-11-23-claude-model-source/browser-final-inputs.json)和[打包回执](../reports/assets/2026-11-23-claude-model-source/packaged-delivery/result.json)可复核。

最终版本 20261123111209 已安装至 `/Applications/Dravion.app` 并正常重开，严格签名通过。4,116 个输入在构建前后保持一致，输入 SHA-256 为 `5f38442c6745f60479f18cef44671eaad9b012404aa51cec70cd46d5d401fe18`；app.asar SHA-256 为 `7a90ff14e2564ea71c5ea340017cee2e3d88f5dab17c7d19fb52e717f3e4e07c`。[安装回执](../reports/assets/2026-11-23-claude-model-source/installation-final.json)记录消息、配置、知识及附件全部保留，主进程和原生宿主正常，无调试参数；旧应用保留在废纸篓，候选副本已移除。

按用户选定官方来源的要求，通过现有界面恢复当前账号 04512 的新增调用；原“Claude · 总调度”仍使用该账号的 `opus`，没有修改员工配置。自动检查已将旧的登录观察更新为等待重新登录，当前由用户自行完成官方 CLI 授权。恢复后的消息、工作、知识及附件指纹一致，仅该连接的探测说明和时间变化，见[本机准备记录](../reports/assets/2026-11-23-claude-model-source/account-preparation.json)。人可读报告、截图及复核步骤见[交付报告](../reports/2026-11-23-claude-model-source.md)。

<a id="oauth-callback-20261123"></a>

## 2026-11-23 浏览器授权回填与状态校验修复

本轮修复用户截图中浏览器授权成功、应用仍未登录的流程，复用已有官方 CLI、账号目录及回填入口。完整授权码必须匹配当前官方链接的 state，只能向仍在等待的原登录进程提交一次；取消、退出或进入后续检测后拒绝写入。CLI 失败保留明确原因并脱敏，退出码 0 仍需由所选目录报告登录。界面遮蔽授权码，提交或认证状态变化后清空，剪贴板失败可见。

本机 CLI 2.1.319 的备用链接指向官方手动回调。stdin 关闭及保持开启两组均在四秒后等待回调，不能将全部失败归因于立即 EOF；两组均主动取消且没有完成真实授权。原始参数和元数据见[接口实测](../reports/assets/2026-11-23-claude-oauth-callback/native-login-probe.json)，不保存授权 URL 的 state 或 challenge 值。

[修复前回归](../reports/assets/2026-11-23-claude-oauth-callback/regression-before.json)为 1 项失败、5 项通过，失败明确为其他登录的授权码被接受。修复后[账号专项](../reports/assets/2026-11-23-claude-oauth-callback/auth-regression.json)覆盖七个文件、92 项通过，9.576 秒；[界面](../reports/assets/2026-11-23-claude-oauth-callback/ui-regression.json)22 项通过，1.915 秒。新增实际子进程用例为 `finishes a manual authorization through the same real login process and rejects another account's code` 与 `stops a manual login process before releasing its account and refuses a late authorization code`。

[整仓 npm run verify](../reports/assets/2026-11-23-claude-oauth-callback/repository-verify.json)退出 0，127 个文件通过、3 个既有跳过，1,656 项通过、10 项既有跳过，总耗时 30.402 秒。桌面类型检查及独立渲染器构建分别 3.056、18.918 秒，均退出 0；全部测试受 60 秒进程组硬上限保护，没有超时。

[Chrome 完整操作](../reports/assets/2026-11-23-claude-oauth-callback/ui-smoke.json)验证有效回填、旧 state 拒绝、CLI 原始拒绝原因、取消、清码及浅深色，7.320 秒，零页面异常、零残留进程。HTTP、SQLite 和进程输入为真实实现，CLI 是离线夹具，不证明真实账号授权、订阅、额度或 CA4 双账号验收。[源码增量](../reports/assets/2026-11-23-claude-oauth-callback/changes.diff)及[指纹](../reports/assets/2026-11-23-claude-oauth-callback/source-changes.json)保留任务修改前后的八个文件。

最终截图核对进一步将启动及提交回执改为“已发起”“已提交”，避免 CLI 失败后仍显示正在核对。最后[界面回归](../reports/assets/2026-11-23-claude-oauth-callback/ui-final.json)22 项通过、1.090 秒，[渲染构建](../reports/assets/2026-11-23-claude-oauth-callback/renderer-final.json)18.118 秒，[浏览器操作](../reports/assets/2026-11-23-claude-oauth-callback/browser-final.json)5.771 秒，均退出 0。产品源码已更新至最终指纹。

2026-11-23 接续交付未再修改产品源码。4,116 个输入与已通过的最终整仓复核完全一致，八分片合计 1,665 项通过、1 项既有跳过；边界、许可、架构及类型检查均通过。复用依据见[源码与回执核对](../reports/assets/2026-11-23-claude-oauth-callback/delivery/verification-reuse.json)。

最终[macOS 构建](../reports/assets/2026-11-23-claude-oauth-callback/delivery/build.json)耗时 158.453 秒，构建前后输入一致，严格签名通过。从签名包提取的授权界面在真实 Chrome 中完成六组操作，6.166 秒通过；[实际打包应用](../reports/assets/2026-11-23-claude-oauth-callback/delivery/packaged-startup/result.json)的聊天、时段保护、队列原因及重载等十项检查也通过，23.915 秒。执行使用隔离数据与离线夹具，不证明真实账号已授权。

已将 `/Applications/Dravion.app` 从 20261122224333 更新至 20261123103639，并正常重开。受测包与安装包的 app.asar SHA-256 均为 `e5d68fc99c8c690058f5b0b523bc889d54189c883dccc524ed95c73f9e8c980c`；[安装后核对](../reports/assets/2026-11-23-claude-oauth-callback/installed-proof.json)确认匹配校验、最终登录检测与静态回执全部存在。主进程和原生宿主正常，无调试参数。

[安装回执](../reports/assets/2026-11-23-claude-oauth-callback/delivery/installation.json)记录 360 条消息、160 项 assignment 及配置、知识、附件的安装前后指纹全部一致。旧应用保留在废纸篓，本次候选副本已删除；测试窗口、临时数据和登录子进程均已关闭。安装后的输入指纹仍为 `7bb11412cb9a3d82c9efe8d9c58d06ca5f12aba281ef0276ce7ed71ed4f60852`。

当前实现、隔离验收与本机签名安装完成，真实账号需要用户重新发起官方登录。人可读结论、截图及复核步骤见[交付报告](../reports/2026-11-23-claude-oauth-callback.md)。

## 2026-11-20 官方授权入口修复

新建独立 Claude 账号后直接执行官方 auth login --claudeai，接入已有目录后检测身份。认证 cwd 使用账号自身目录，项目配置扫描在用户主目录边界停止，独立 CLAUDE_CONFIG_DIR 的登录不再误读日常 ~/.claude 的供应商覆盖；企业 managed settings 和继承认证环境冲突继续检查。登录成功核对身份后清除已解决的认证／配置错误，保留其他调用异常。

合成宿主测试、账号 UI 回归及真实 Chromium 界面通过。界面夹具在日常 home 写入合成供应商覆盖，证明可创建独立账号、显示官方授权链接并完成身份检测；没有使用真实凭据，没有提高 CA4 双真实账号验收等级。代码、证据、安装结果和用户复核入口见[官方授权与翻译报告](../reports/2026-11-20-official-login-translation.md)。

<a id="account-image-studio-20261120"></a>

## 2026-11-20 Codex 账号扩展与原 Claude 回归

本轮细化 R19／R29／R93／R96，Codex 账号复用 CA 的独立目录、官方登录、身份版本、占用及恢复模型，Claude 管理和观察计划保持原流程。账号实际使用身份、所选连接与已登录状态分开表达；Codex 生图使用 app-server，普通聊天 exec，既有 Claude 检测仍走官方 CLI。

[Muyu 调查](../reports/assets/2026-11-20-account-image-studio/muyu-account-reference.json)记录 REA 一次容器检查、Craft 十次有界分析、十九个资源 SHA-256；不读取用户凭据，不将共享 Claude 历史误称完全隔离，也不把静态调查当成真实登录证据。

[专项结果](../reports/assets/2026-11-20-account-image-studio/targeted-final/verification.json)为九个文件、203 项通过：账号 27 项、生图 12 项、Claude／连接／HTTP 回归 159 项、UI 5 项。每组硬上限 60 秒，耗时分别 14.128、5.254、1.958、0.767 秒，桌面类型检查 2.008 秒。下载错误处理更新后，[最后界面及类型检查](../reports/assets/2026-11-20-account-image-studio/ui-final.json)再次通过。

[整仓最终结果](../reports/assets/2026-11-20-account-image-studio/repository-final/verification.json)为 121 个文件通过、1 个既有跳过，1,546 项通过、1 项跳过；边界、许可、架构与类型检查全部通过。[浏览器](../reports/assets/2026-11-20-account-image-studio/browser/checks.json)实际操作两账号表单与独立本地子进程，认证为离线夹具。真实双账号执行、配额响应与 CA 观察计划仍未验证，不能提升 CA4 的真实模型完成等级。

用户可复核入口为[本轮报告](../reports/2026-11-20-account-image-studio.md)。[安装记录](../reports/assets/2026-11-20-account-image-studio/installation.json)确认构建 `20261120204101` 已安装并重开，全部业务数据保持检查通过；真实双账号测试仍未完成。

日期：2026-11-17；最近更新：2026-11-21。状态：用户已授权实施，并明确要求遵循迁移架构。CA0–CA3 已实现并通过隔离验证；CA4 的界面与 macOS 隔离入口已验证，构建 `20261120204101` 已正式安装并重开，真实双账号验收尚未完成。11 月 20 日增加 Codex 独立账号与生图区；11 月 21 日补充 Magpie 只读调研，不改变上述验收状态。完成证据见本页增量记录。

<a id="magpie-research-20261121"></a>

## Magpie 实现调研完成记录（2026-11-21）

按用户要求实际执行 REA 6.8.0 与 Craft Anything 0.6.1，只读核对 yetone/magpie 固定提交 d84f764ac0ca7d72cdcda4f0445b38997bf5f943 的 50 个文件、4,564,341 字节。源码以 Git blob 与 SHA-256 双重校验，MIT 许可随公开研究归档保留。需求关联 R11／R19／R29／R82，不改变本阶段 CA0–CA4 的实施与验收定义。

同日 WorkBuddy 追问补核对四份同提交公开文件及 Dravion 原生宿主接线，区分订阅模型反代和已有后台任务桥，记录上游账号限制警告。见[WorkBuddy 补充](../reports/2026-11-21-magpie-implementation-research.md#workbuddy-proxy-followup)；只有静态证据，未进行账号或产品集成验收，未重跑 REA／Craft。

REA 源码导入退出 0，50 个文件完成 hash，57 个条目、73 个关系，inventory_state 为 partial；Craft 源码导入退出 0，complete 只针对选集。REA JS 分析退出 0，明确选择 5 个模块，0 解析失败，4,634 个 AST 节点，语义图 3,479 个节点、2,751 条关系和 1,292 个 unknown，partial 且未截断。Craft JS 分析退出 0，12／13 个文件、2,882 个节点和 7,649 条边，coverage 为 partial。

完整参数、耗时、stderr 和输出分别见 [REA 导入](../reports/assets/2026-11-21-magpie-implementation-research/rea-source-command.json)、[Craft 导入](../reports/assets/2026-11-21-magpie-implementation-research/craft-source-command.json)、[REA JS](../reports/assets/2026-11-21-magpie-implementation-research/rea-ui-command.json)、[Craft JS](../reports/assets/2026-11-21-magpie-implementation-research/craft-ui-command.json)。[分析摘要](../reports/assets/2026-11-21-magpie-implementation-research/analysis-summary.json)记录 10 项结论、39 处源码定位、工具局限和建议，[离线验证](../reports/assets/2026-11-21-magpie-implementation-research/validation.json)检查文件、结果与文档链接。

重点结论是当前登录、调用集合、暂停和失效分别建模，历史调用身份取当时记录；Magpie 保存备用凭据，而 Dravion 保持原官方 CLI 管理凭据、Workspace 保存元数据和冻结调用绑定的边界。界面可借鉴单行主操作与按需展开，刷新可借鉴在途请求合并和乱序保护，配色保留原 Claude 方案。

Go 分支经人工静态核对，不能称为工具完整重建调用图；未找到可核对的本机应用，未安装或启动 Magpie，未登录、调用模型或做性能实测。没有改变 Dravion 产品源码、配置、数据或安装包，因此不运行产品构建和全仓测试；CA4 真实双账号验收仍未完成。人可读结论见[调研报告](../reports/2026-11-21-magpie-implementation-research.md)，临时资料和本次预检代理的清理见[回执](../reports/assets/2026-11-21-magpie-implementation-research/cleanup-verification.json)。

同日根据用户追问补查网关监听、入口、协议转发、候补和 Claude 工具往返，沿用固定源码而未重复运行工具。补充的 17 处定位及归档哈希核对见[反代证据](../reports/assets/2026-11-21-magpie-implementation-research/proxy-followup.json)，用途和 Dravion 接入建议见[报告第 8 节](../reports/2026-11-21-magpie-implementation-research.md#reverse-proxy-followup)；这不构成已安装反代或真实账号共享的验收。

## 1. 目标与追踪

在 Dravion 本机管理用户本人两个 Claude Code Pro／Max 账号，明确登录、会话、用量与任务的归属，并提供可暂停的定时轻量任务观察计划。观察结果不得宣传为已经验证的防封效果。

完整行为、默认值、源码依据和实施顺序见[方案](../design/2026-11-17-claude-accounts-and-care.md)。复用既有 R19／R21／R22／R26／R29、R81／R82／R83／R84／R96；此处不新增已批准的全局需求或 ADR。

## 2. 阶段与退出条件

每阶段退出必须有对应测试或实机证据。当前源码仍存在多项未提交工作，实施前应重新核对实际运行入口，保留既有改动。

| 阶段 | 内容 | 退出条件 | 当前状态 |
| --- | --- | --- | --- |
| CA0 | 当前宿主、CLI 能力、账号契约、数据权威 | 新旧数据来源及迁移边界明确；版本能力有实证 | 已实现并核对 CLI 2.1.319；隔离入口通过 |
| CA1 | 档案、独立配置目录、官方登录、检测、选号 | A／B 身份与调用目录对应，冲突显式失败 | 已实现；合成 CLI 与界面通过，真实登录待 CA4 |
| CA2 | 会话、占用、取消、账号版本、用量归属 | 不串号；未知调用不重放；账号变化使旧绑定失效 | 已实现并通过隔离回归 |
| CA3 | 原工作流中的轻量观察计划 | 定时、预算、跳过、幂等、暂停及到期复核可验证 | 已实现并通过隔离回归；真实计划未启用 |
| CA4 | UI、安装与真实账号验收 | 本机两账号真实执行与续聊；声明范围附证据 | 界面／Mac 隔离入口与正式安装通过；真实双账号实测待完成 |

## 3. 验收编号

验收编号对应方案第 8 节。后续证据必须说明是合成 CLI、原生宿主、真实账号还是界面验证，不能相互替代。

| 编号 | 覆盖 |
| --- | --- |
| CA-AC01 | 登录、检测、执行与续接的配置目录一致 |
| CA-AC02 | 认证来源冲突与敏感信息不泄漏 |
| CA-AC03 | 路径别名、重复身份和未知身份处理 |
| CA-AC04 | 账号或配置变化时的 session 归属 |
| CA-AC05 | 账号并发、全局席位和项目占用 |
| CA-AC06 | occurrence 幂等、重启和未知结果 |
| CA-AC07 | 已使用、无材料、忙碌、错过时段的跳过 |
| CA-AC08 | 登录、限流、额度、网络、停用与未知错误 |
| CA-AC09 | 计划停用、账号暂停与实际取消 |
| CA-AC10 | 额度、用量和未知项的真实归属 |
| CA-AC11 | 到期只结束观察，不改变日常工作 |
| CA-AC12 | UI、实际宿主与各平台能力一致 |

## 4. 方案完成记录

2026-11-17 已完成本机源码只读核对、官方文档复核及此前社区证据整理，并产出账号、会话、轻量计划、异常恢复和分期验收方案。没有创建账号、执行登录、调用模型或启用任何定时工作。

源码证据见[文件哈希与定位](../reports/assets/2026-11-17-claude-account-plan/source-review.json)，社区记录见[原帖核对](../reports/assets/2026-11-17-claude-account-plan/community-research.md)，文档校验见[校验记录](../reports/assets/2026-11-17-claude-account-plan/document-validation.json)。

面向用户的交付说明见[方案报告](../reports/2026-11-17-claude-account-plan.md)。本轮仅校验新增文档和证据完整性，未运行产品测试，未对上述实施验收作通过声明。

## 5. 实施完成记录（2026-11-17）

用户在方案之后授权落地，并指出项目正在从 RelayCore 迁移。新账号元数据、业务占用、用量投影和计划都使用既有 Workspace 数据库；Swift 进程只作为 `--system` 系统／执行器适配。旧工作区不双写，也不由本任务自动迁移。

完整命令、退出码和结果摘录见[validation.json](../reports/assets/2026-11-17-claude-accounts-implementation/validation.json)，源码与构建哈希分别见[文件快照](../reports/assets/2026-11-17-claude-accounts-implementation/source-files.json)和[构建指纹](../reports/assets/2026-11-17-claude-accounts-implementation/build-fingerprints.json)。本轮仍没有真实登录或模型调用，合成测试不代替 CA4 双账号验收。

| 验收 | 实现及对应验证 | 证据性质 |
| --- | --- | --- |
| CA-AC01 | `keeps official auth and model calls in the selected directory, isolates A/B sessions and resumes A after restart`；真实子进程测试核对 cwd、环境、stdin 和续接 | 内存及离线 CLI |
| CA-AC02 | 认证环境逐项冲突、项目 settings、订阅来源、敏感字符串脱敏；冲突时零模型启动 | 合成边界测试 |
| CA-AC03 | 规范路径／符号链接／目录权限；同一身份多个目录共享调用、认证和未知登录占用 | 合成边界测试 |
| CA-AC04 | 配置／身份版本使旧绑定失效；替换身份后用量与当日使用不继承旧身份 | 重启与快照测试 |
| CA-AC05 | 账号级占用、Claude 全局席位、用途与项目锁；低优先级计划等待实时工作 | 账号及原 admission 回归 |
| CA-AC06 | 手动 commandID、定时 occurrence、预算先写入；未知结果重启后不重放；禁止聊天重试绕过 | 工作流／恢复测试 |
| CA-AC07 | 已使用、缺材料、重复、忙碌、错过时段；排队跳过持久展示原因 | 后端与 UI 测试 |
| CA-AC08 | 仅按明确提示分类登录失效、限流、额度、网络、停用；裸 HTTP 状态保留未知 | 参数化错误测试 |
| CA-AC09 | 暂停不再派发；活动调用等停止回执；关闭等待 auth status／version；延迟退出和 SIGKILL 进程组升级 | 离线真实进程测试 |
| CA-AC10 | 冻结身份归属；未知用量分列；取消的未启动队列不计调用；默认账号模型不混入 | 快照与模型目录契约测试 |
| CA-AC11 | 七天观察到期持久摘要、版本化暂停；普通账号和 Bot 配置保留 | 时钟／重启测试 |
| CA-AC12 | 默认关闭、账号设置、关联角色、记录与状态；浅深色渲染；Electron Workspace 入口无旧库 | UI 与 Mac fixture；真实双账号／Windows 未验收 |

最终定向命令覆盖 `workspace-claude-accounts`、`workspace-claude-care`、`workspace-claude-boundaries`、`workspace-claude-process`、`workspace-bootstrap`、`workspace-runtime`、`workspace-workflows` 七个测试文件：111 项通过，8.78 秒。UI 独立配置为 12 项通过，0.644 秒。测试文件中的完整用例名称和参数保留，可与文件 SHA-256 对照。

仓库 `npm run verify` 退出码 0：边界 2 packs、许可 53 sources、架构 60 routes／88 Zod schemas；架构脚本 4 项、集成配置 6 项、清理脚本 4 项通过；TypeScript 通过；Vitest 831 项通过、1 项跳过、17.51 秒。跳过项需要显式开启 DeepSeek 在线验收。整个后端测试进程组均受 60 秒硬限。

桌面独立类型检查和 UI／Electron 构建通过。浏览器冒烟使用真实 HTTP 宿主与合成 CLI，完成 A／B 添加、登录检测、模型投影、默认关闭、执行、预算跳过、停止及浅深色截图；模型夹具共调用 2 次。Electron 冒烟使用真实原生系统进程，确认 Workspace 权威且未生成 `state.json` 或 `workforce.sqlite`。

未完成项为真实双账号登录／续聊、正式安装替换及其他平台实机验证。CLI 2.1.319 的未登录状态与参数基线有独立证据，但不能证明已登录字段或订阅成功。本期订阅执行器关闭自定义扩展，未接入交互式写入审批与额外 MCP／技能桥；观察计划完全不开放工具。

人可读交付和截图见[实施报告](../reports/2026-11-17-claude-accounts-implementation.md)。代码留在原分支，没有提交、推送、改动真实账号或启用真实计划。

<a id="muyu-official-login-20261119"></a>

## 6. Muyu 参考下的官方登录链接实施记录（2026-11-19）

本轮细化 R06／R19／R26／R29／R78／R82／R96，复用上述账号档案、官方 CLI、独立目录和 Workspace 权威，为 Claude 账号增加可见的官方登录链接。没有重写多账号服务，也没有读取或搬运 Muyu 的登录凭据；Muyu 只提供行为参考。

本机 Claude 二进制中的 `https://claude.com/cai/oauth/authorize?code=true` 已纳入官方登录地址白名单。在线文档查询未取得可用正文，直接请求返回 403，因此本条依据是本机接口证据，没有声称完成最新在线文档核实。

CA-AC01／02／04／05／09 的目录、身份、来源冲突、占用和取消约束继续有效。登录状态不等于订阅可用或额度已核实，真实 A／B 登录与跨重启续聊仍属于 CA4 未完成项。Codex 登录属于本轮桌面执行器适配，单独记在 U／DSH，不能计作 Claude 双账号验收。

真实 Chrome 通过设置表单添加两个独立 Claude 目录，完成官方链接展示、取消、完成和状态检测操作。HTTP、Workspace、SQLite 与渲染器均为真实实现，CLI 为合成进程，没有进行真实登录；截图与操作结论见[浏览器验收记录](../reports/assets/2026-11-19-muyu-muse-integration/ui-smoke.json)及[账号窗口](../reports/assets/2026-11-19-muyu-muse-integration/claude-accounts.png)。

本批开发实现与隔离验收完成。最终账号、Codex 登录和翻译专项为 4 个 TypeScript 文件、51 项通过，7.42 秒；这是交叉范围结果，不能全部计为 CA 新增测试。桌面类型检查、UI／Electron 和原生 Debug 构建通过，全仓最终 1,152 项通过、6 项跳过；详见[最终验证](../reports/assets/2026-11-19-muyu-muse-integration/final-validation.json)。[首轮摘录](../reports/assets/2026-11-19-muyu-muse-integration/preliminary-validation.json)保留历史过程，[本轮报告](../reports/2026-11-19-muyu-muse-integration.md)列明证据性质与边界。

当前没有操作真实账号、启用观察计划、迁移日常数据或替换正式安装包。原 11 月 17 日通过记录保持历史口径，不因本轮代码增加而提高 CA4 或整个账号阶段的完成等级。
