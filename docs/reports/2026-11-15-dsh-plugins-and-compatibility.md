# DSH 插件与本地兼容补齐报告

日期：2026-11-15。范围：R96／DSH0–DSH3 的本地兼容项、FT1–FT4 的本地实现与 DSH5 的 Mac 包验证。

## 1. 一句话结论

本地插件、同目录备份恢复、项目规格和阶段资料已实现，真实 DeepSeek 调用、正式 Mac 包及清理后的独立启动均已验证。这些功能沿用原 Swift 业务内核，工作区任务、调度和存储权威尚未迁出。无用代码和临时构建产物已清理，源码、当前发布包和证据保留。

## 2. 做完了什么

**官方 DSH 插件保留了原机制。** 打开“本地插件”，切到“DSH 插件”，可以查看官方目录、检查和安装自定义包、启用、停用及卸载。版本、依赖、兼容性和失败回滚由上游 DSH 管理；安装默认停用，需要构建脚本时展示具体包名。原“本机工具”仍管理 Dravion 工具许可。

所有本地 DSH 会话共用插件选择，执行数据分别隔离。配置跨重启保留；任务运行时禁止修改插件，实际 DSH 子进程也持有租约，桥接进程异常退出不会解除保护。官方 session-search 已通过实际工具调用，测试包通过真实 pnpm 安装、加载和卸载。

正式包使用上游 pnpm pack 生成的 CLI 清单。按需安装的 Claude Code、Codex 官方 bundle 已恢复与 DSH 同版本的安装目标，不再误判为缺少源码工作区；本轮验证这两个包的安装入口，没有替代其各自的登录与模型调用验收。

**旧数据有可验证的备份和回滚入口。** 离线工具使用原写锁和 SQLite backup，在隔离原生宿主中核对身份、项目、任务、消息、知识、附件与 native session 的关联。恢复中断会保留标记并阻止业务写入；新版本数据在任何初始化写入前被拒绝。恢复仅限原目录，密钥仍由本机钥匙串或既有私有配置保存。

**项目规格随实际调用固定版本。** 在 Bot 的项目详情登记项目内规格文件及需求编号；Scheduler、Bot、员工私聊和任务续聊使用同一上下文装配。排队和重试保留原版本，不把不同规格的请求合批。路径、编码、必需内容超限等问题明确报错。

**阶段资料可以回看，并逐项核对。** “生成文件”入口新增阶段资料和规格依据，保存本次 attempt 的文本、文件、来源、MIME、字节数及 hash。后续修改工作区不会覆盖旧副本；资料“已生成”与“实际交付模型”分别记录。需求默认未验证，用户选定本次真实证据并填写说明后才记为已核对，模型自报成功不能替代人工记录。

**五类旧接口接回了本地事实。** 收件箱来自原回执、交接、问题和倡议；额度来自显式绑定账户；活动状态经过会话校验；附件有容量统计、限制及明确清理。外部应用触发服务尚不可用，接口明确返回 `service.available: false`。

**长期员工和三类 Agent 保留既有契约。** 验证涵盖私人身份、定向沟通、交接、插话、重复消息、暂停恢复、预算和一次汇总。DSH 与 Pi 还用同一在线 DeepSeek 模型完成两轮文件及续聊验收；Codex 本批验证的是适配器协议，不冒充在线 Codex 模型测试。

**仓库已按用户追加要求清理。** 删除 4 份无引用的根目录外部压缩代码、36 处可再生构建目录／文件及 11 个空目录。构建产物按文件系统分配量约 10.47 GB（9.75 GiB），不等同于 APFS 实际释放的物理空间。当前发布包、源码改动、报告、运行依赖和其他 worktree 保留。

新增清理命令默认只预览，实际删除需要指定清理记录位置。它拒绝受 Git 管理的文件、路径中的符号链接、正在使用构建目录的进程及预览后被替换的目录。清理后的正式包又完成一次 DSH 五轮界面验收。

## 3. 没做完什么

**DSH 工作区业务权威迁移未完成。** 本批实施止于包内执行、插件接入及原业务链的兼容补齐。Mac 主入口仍启动 Swift 宿主，由 RelayCore 管理任务、调度、知识与自动化；新工作区业务内核、旧数据导入和写入权交接尚未实现。同目录备份恢复不能替代这项迁移，日常 Bot 的外部 CLI 连接也没有自动转换。源码及当前运行包的复核见[业务权威报告](2026-11-15-dsh-authority-status.md)。这项工作已在 R96／ADR-070 授权范围内，缺口是实现和验收，不是等待用户重新确认方案。

**官方专属插件页面尚未迁入。** 本批复用 DSH 包和运行生命周期，Dravion 的 React 窗口没有承载上游全部专属页面。包能安装不代表其全部界面可用；目录显示真实加载状态。这不需要额外授权，后续按具体插件的界面依赖适配。

**服务器、Windows／Linux 实机和 Mac 公证没有交付。** 当前批次使用本机 Mac；没有选定个人服务器及配对设备，也没有其他平台的实机环境或公证发布配置。这些仍按 DSH4／DSH5 单独验收，不影响本地代码交付。

**历史规划中的其他功能没有由本批自动完成。** 自动建项目、通用电脑控制、完整视频制作 Pack、退出应用后的独立后台宿主、跨设备同步和完整外部业务流程仍在各原阶段。十五域矩阵保留这些缺口，不以回归测试替代新功能实现。

打开 Bot 详情仍会请求未接入的 Slack 管理接口并得到 501；它不属于此前的五类接口，本批没有接入 Slack 外部服务。多人在线模型协作质量、长时间值班及全部模型组合也没有因这次两轮样例而获得稳定性结论。

本批没有迁移或替换日常用户数据，没有覆盖日常安装的 App，也没有提交、推送或部署服务器。数据切换的证据来自隔离真实宿主，不能写成已对个人数据库执行搬迁。

## 4. 证据

### 本地与在线验证

自动测试使用隔离数据，后端每个进程组均有 60 秒硬上限；构建耗时另计。以下记录可直接打开，测试方法与参数化 case 不重复累加。

| 验证 | 结果及证明范围 | 记录 |
| --- | --- | --- |
| 核心六组 | 六组通过，输出摘要合计 283 项；素材导出跳过另有记录，覆盖协作、能力、Pi、Codex、员工状态、学习 | [六组原始记录](assets/2026-11-15-dsh-plugins-and-compatibility/core-verified/verification.json) |
| 真实 DSH 桥与桌面契约 | 8 项 Node、5 项桌面集成；包含新官方目录响应检查和原生数据往返 | [集成记录](assets/2026-11-15-dsh-plugins-and-compatibility/integration-verified/verification.json) |
| 全仓验证 | `npm run verify` 退出 0；59 个文件、667 项 Vitest，另含 4 项清理脚本测试；20.302 秒 | [全仓结果](assets/2026-11-15-dsh-plugins-and-compatibility/repository-cleanup-verified/verification.json) |
| 桌面类型检查 | `npm run typecheck` 退出 0；1.668 秒 | [类型检查输出](assets/2026-11-15-dsh-plugins-and-compatibility/cleanup/desktop-typecheck.txt) |
| 路径回归 | 新文件创建前的 POSIX 路径固定用例先失败，修复后相关 27 项通过 | [修复前](assets/2026-11-15-dsh-plugins-and-compatibility/posix-path-regression-before.txt)、[修复后](assets/2026-11-15-dsh-plugins-and-compatibility/posix-path-regression-after.txt) |

真实模型使用本机已保存的 DeepSeek 凭据，调用官方目录核对 `deepseek-flash`。DSH、Pi 在同一 Mac 顺序执行相同输入与规格：读取两个整数，准确写出和及换行；第二轮仅回复上轮口令。每轮重复发送一次，同一 native session 只执行一次，文件进入阶段副本。

| 执行器 | 两轮总耗时 | 两轮排队 | 两轮首个有效输出 | 模型上报总 token |
| --- | --- | --- | --- | --- |
| DSH | 6.741 秒 | 8.84／10.11 毫秒 | 1.789／1.569 秒 | 32,774 |
| Pi | 4.926 秒 | 8.33／13.13 毫秒 | 0.977／1.020 秒 | 27,282 |

两者文件、口令和无多余口令说明的校验均通过。总 token 为未缓存输入、缓存读取、缓存写入和输出之和；不将缓存读取漏算。计时从发送到实际输出／执行结算，不含编译及模型目录查询。

这是各执行器一个两轮样例，运行时提示及缓存命中不同，不能宣称普遍提速、质量优势或固定节省比例。完整用量、输入、原始回复及源码指纹见[对照](assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-comparison.json)、[DSH](assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-dsh-posix/live-result.json)与 [Pi](assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-pi-posix/live-result.json)。

### 正式 Mac 包与界面

最终产物为 Mac arm64 的 Dravion 0.1.0，构建号 20261115154834，使用 Apple Development 签名，未公证。完整打包耗时 128.006 秒；复制到仓库外后，签名、依赖及八个关键文件再次核对通过。产物位于 `apps/desktop-client/release/mac-arm64/Dravion.app`，构建产物可重新生成，永久证据独立保存。

构建过程前后均通过 DSH 原始 21,630 个文件／链接校验。详细记录见[打包结果](assets/2026-11-15-dsh-plugins-and-compatibility/mac-package-final/result.json)、[仓库外复核](assets/2026-11-15-dsh-plugins-and-compatibility/mac-package-final/relocated-app.json)及[发布清单](assets/2026-11-15-dsh-plugins-and-compatibility/mac-package-final/macos-package.json)。

生产包七组专项全部通过：5 项插件、6 项备份、38 项适配契约、36 项原生契约、232 项桌面契约、8 项真实桥和 5 项桌面集成。它们与全仓测试有重叠，不合并成一个虚增的总数；[逐组命令和结果](assets/2026-11-15-dsh-plugins-and-compatibility/packaged-final/verification.json)保留真实二进制位置。

四组 GUI 均使用正式包、隔离数据与合成模型；DSH、pnpm、原生宿主和桌面交互是真实进程。无 renderer 未捕获异常或意外 5xx；无效包输入的 400、尚未接入的 Slack 管理 501 按实际状态保留。

| GUI 流程 | 耗时 | 验证内容 |
| --- | --- | --- |
| DSH 插件 | 31.93 秒 | 官方启停及安装目标、本地包真实安装卸载、持久化、浅深色和窄窗口 |
| 规格与阶段资料 | 10.95 秒 | 登记规格、不可变副本、逐项核对、重载及五接口 |
| 项目协作 | 14.75 秒 | 三次调用与唯一汇总、停止、设置，发送不再出现 500 |
| 本地 DSH | 15.25 秒 | 五轮发送、工具、续聊、停止、恢复和认证失败 |

完整 [GUI 结果](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/flow-verification.json)及各组响应诊断已保存。清理构建目录后的再次验收在 21.54 秒通过，见[清理后启动](assets/2026-11-15-dsh-plugins-and-compatibility/gui-after-cleanup/flow-verification.json)。每组正常退出并清理本次业务数据和浏览器缓存。

插件目录和逐项核对的最终截图如下。另有[窄窗口插件](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/dsh-plugins/dsh-plugins-narrow-dark.png)、[窄窗口阶段资料](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/work-evidence/stage-files-narrow-dark.png)和[深色项目协作](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/project-team/project-team-dark.png)。

![正式包 DSH 插件目录](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/dsh-plugins/dsh-plugins-catalog-light.png)

![绑定本次证据的逐项核对](assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/work-evidence/requirement-reviewed-light.png)

### 清理与最终检查

已删除文件的名称、大小和摘要见[无用代码记录](assets/2026-11-15-dsh-plugins-and-compatibility/cleanup/unused-code.json)，构建清理见[执行记录](assets/2026-11-15-dsh-plugins-and-compatibility/cleanup/applied.json)。必要的构建输入清单在清理前单独归档；不保留旧 App 副本作为证据。

最终源码、发布包指纹、凭据检查及临时目录／进程清理统一记录在[最终核对](assets/2026-11-15-dsh-plugins-and-compatibility/final-validation.json)。清理不会删除当前 sidecar 和依赖包，之后仍可从固定源码重新构建。

### 十五域保留范围

这张表核对本次迁移保留的能力，完整需求编号沿用[原十五域基线](assets/2026-11-14-dsh-self-hosted-product-plan/feature-inventory.json)。状态只适用于本地 Mac 及明确列出的测试，不代表每个域的所有历史计划已完成。

| 域 | 本批验证或新增 | 仍保留的边界 |
| --- | --- | --- |
| F01 会话与导航 | 发送幂等、历史、原入口、浅深色及窄窗口 | 历史消息编辑、真实听写等原缺口 |
| F02 私人 Bot | DSH／Pi 同会话续聊、私人身份与项目绑定 | 自动建项目、任意外部记忆同步 |
| F03 长期员工 | 资料、工作状态、记忆、技能及预算回归 | 全部执行器评分与 Windows 对等 |
| F04 协作交接 | 定向路由、提问、交接、限额、停止与唯一汇总 | 在线多人模型质量与长期负载 |
| F05 模型与 Agent | DSH／Pi／Codex 共用事实契约；两类在线 DeepSeek | 任意模型协议、全部外部账号 |
| F06 执行恢复 | 真实 DSH 停止、未知结果保护、重启与重复发送 | 原生 fork、外部未知执行不能自动放行 |
| F07 浏览器电脑 | 保留浏览器、读图和租约回归 | 通用电脑、Windows AI 浏览器 |
| F08 知识学习 | 知识关联恢复、学习资料、分页及部分失败 | 全量采集器、复习系统、跨设备同步 |
| F09 多模态交付 | 受管副本、25 帧分页、附件容量及清理 | Office 内嵌渲染、完整视频制作、实时语音 |
| F10 工具插件 | 官方 DSH bundle／pnpm、启停持久化、真实工具 | 官方专属页面、开放 SDK／市场、未接业务 Pack |
| F11 自动化 | 保留原工作流；Temporal 测试完成且依赖显式准备 | 独立后台宿主、日历写接口、外部触发服务 |
| F12 用量预算 | 在线用量、未知与零、缓存项、预算回归 | 所有账户健康、结算、Windows 额度 |
| F13 项目开发 | 四类入口规格快照、旧版本副本与逐项人工核对 | 自动解决冲突、全部远端 PR／CI 流程 |
| F14 部署多端 | Mac 打包及同目录备份恢复流程 | 个人服务器、跨系统数据迁移与实机、公证 |
| F15 身份权限 | 原写锁、越界／符号链接拒绝、旧 attempt 拒绝、插件互斥 | 企业 SSO、所有外部审批及账号业务 |

### 三类 Agent 契约

能力声明、模型选择和会话身份沿用同一套宿主契约。下表区分实际运行和模拟协议；“不支持”属于正确声明，不算测试遗漏后的默认成功。

| 契约 | 本地 DSH | Pi CLI | Codex CLI／App Server |
| --- | --- | --- | --- |
| 身份及模型 | 固定 DSH／Node，在线 DeepSeek | 固定 Pi 1.5.2，在线 DeepSeek | 原适配器版本及模拟协议 |
| 恢复与重复消息 | 真实进程恢复、同 native session、重复不执行 | 真实 Pi 会话与重复不执行 | 模拟原生协议／CLI 回归 |
| 取消 | `run.cancel` 等真实结束，unknown 保留 | 终止本次 CLI 进程，无执行中 steering | App Server 中断／CLI 退出；本批模拟验证 |
| 用量与文件 | 在线用量、成功回执及阶段文件 | 在线用量、原文件工具及阶段文件 | 模拟用量和成功／失败文件事件 |
| MCP | 真实 Swift 租约、撤权与官方插件工具 | 既有真实进程／本地服务契约 | 按传输能力声明；不推定任意插件可注入 |
| 执行地点 | 本机 Mac | 本机 Mac | 本机适配器；非云端实机证明 |

### 失败记录与修复依据

首次在线验收暴露 DSH `tool_call`／`tool_result` 未进入文件回执；补上后，后续复测又发现 macOS 新文件尚未创建时的 `/private/var` 别名问题。固定用例复现后改用工作目录的 POSIX realpath，继续拒绝叶子符号链接；最终两类在线验收来自同一份修复后源码。

真实插件界面发现两处响应契约遗漏：上游标题允许字符串或多语言对象，包检查的 registry 允许 null。两处均按固定上游类型修复，并新增真实目录与包检查测试。阶段资料另修复目录枚举中 `/var` 与 `/private/var` 截路径，以及叶子文件错误跳过后续枚举的问题。

最终 GUI 诊断进一步复现发送时的 500：调度已占用队列，但 attempt 和进度尚未生成，投影误读开始时间。现在所有实时进度读取共用严格的 attempt 匹配，四个启动／旧进度场景进入回归；[修复前](assets/2026-11-15-dsh-plugins-and-compatibility/projection-start-regression-before/result.json)和[修复后](assets/2026-11-15-dsh-plugins-and-compatibility/projection-start-regression-after/result.json)保留证据。

插件长路径错误曾把内部宽度从 870 像素撑到 1027 像素，现已正常换行；最终宽屏和窄屏 scrollWidth 分别等于 870、530 像素。长路径同时暴露生产部署清单残留 workspace 依赖标记，已改用真实 pnpm pack 的 CLI／SDK 包，并验证两个按需官方 bundle 的版本目标。[旧安装目标失败](assets/2026-11-15-dsh-plugins-and-compatibility/official-install-target-before/result.json)与[旧 GUI 诊断](assets/2026-11-15-dsh-plugins-and-compatibility/gui-diagnostics-before/flow-verification.json)保留。

此前全仓验证被 Temporal 测试服务器隐式下载拖到硬超时；现在固定官方 CLI 并要求显式准备，完整工作流测试仍使用真实测试服务器。旧失败、中间通过和脚本选择器／测试夹具修正记录均留在同名 assets 目录；最终结论仅引用本节指定的最新记录。

一次并行复核遇到打包暂存目录被替换，许可扫描报 ENOENT；等待打包完成后串行全仓验证通过，旧记录为 `repository-final/`。这属于验证调度问题，没有用忽略错误掩盖失败。

## 6. 怎么自己复核

本地需要 macOS、Xcode、Node、固定的 pnpm 与已安装仓库依赖。首次运行工作流测试先显式执行 `npm run test:prepare`；DSH 首次构建与 sidecar 前提见 [runtime README](../../apps/runtime-host/dsh/README.md)。证据目录每次使用新路径。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:prepare
python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir /tmp/dravion-repository-check
node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 scripts/verify-dsh-desktop.py --suite all --evidence-dir /tmp/dravion-desktop-check
```

在线模型复核会调用已配置的 DeepSeek 账户，使用本机 `DEEPSEEK_API_KEY` 引用，不需要把密钥写入命令或聊天。两条命令顺序执行，随后生成对照：

```sh
node scripts/verify-dsh-deepseek.mjs --agent dsh --evidence-dir /tmp/dravion-deepseek-dsh-check
node scripts/verify-dsh-deepseek.mjs --agent pi --evidence-dir /tmp/dravion-deepseek-pi-check
node scripts/compare-dsh-acceptance.mjs --dsh /tmp/dravion-deepseek-dsh-check --pi /tmp/dravion-deepseek-pi-check --output /tmp/dravion-deepseek-comparison.json
```

日常操作从“本地插件 > DSH 插件”查看目录，或在 Bot 项目详情登记规格后，打开“生成文件 > 规格依据”核对本次材料。备份先退出对应 Dravion 与 DSH 写入者，再调用 `python3 scripts/desktop-data.py backup --root <原数据绝对路径> --backup <目录外的新备份路径>`；恢复使用同一工具的 `restore`，只支持原数据目录，并为恢复前状态另存备份。

正式包的界面复核可复用统一入口；每次使用新的输出目录。清理命令在 macOS 使用 lsof 检查占用，先退出本仓库的开发、构建和验收进程，再实际删除。

```sh
DRAVION_SMOKE_BINARY="$PWD/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-package-ui-check \
node apps/desktop-client/scripts/verify-flows.mjs dsh-plugins work-evidence project-team local-dsh
npm run clean:build
npm run clean:build -- --apply --report /tmp/dravion-build-cleanup.json
```

构建缓存已按要求删除。重新运行 Swift 测试时先执行前面的 `build-native.mjs --debug --tests`，不直接使用 `--skip-build`；重新开发前端可执行桌面包的 `npm run build`。

## 7. 参考

需求与证据按 R96、R29、R77／78、R92／95、FT1–FT4 追溯；各阶段的完成记录提供更细的用例与命令。

- [DSH 完成记录](../milestones/DSH-local-first.md)、[FT 完成记录](../milestones/FT-reuse-features.md)
- [源码来源](../source-provenance.md)、[ADR-070](../decisions.md)、[DSH 运行入口](../../apps/runtime-host/dsh/README.md)
- [插件界面](../../apps/desktop-client/renderer/dsh-plugins.tsx)、[规格与资料命令](../../apps/desktop-client/native/Sources/DravionDesktopHost/WorkEvidence.swift)
- [备份恢复工具](../../scripts/desktop-data.py)、[规格装配](../../platforms/desktop/Sources/RelayCore/ProjectContext.swift)、[阶段存储](../../platforms/desktop/Sources/RelayCore/Workforce/StageArtifactStore.swift)
- [构建清理工具](../../scripts/clean-build-artifacts.py)、[清理保护测试](../../scripts/clean-build-artifacts.test.py)

代码保留在已有 `desktop/scheduler-visuals` 分支，本批未操作 Git index，已有改动均保留。
