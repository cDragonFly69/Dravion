# U Bot 连接、消息菜单与接口验收

日期：2026-11-13。范围：R57／R82／R85／R86／R88／R90／R93 的连接、消息操作及关联平台接口。

## 1. 一句话结论

消息菜单遮挡与 Pi 供应商绑定问题已修复并安装。正式 Bot 按用户最后确认保留 DeepSeek Harness，真实新会话和续接均成功；Pi 绑定 DeepSeek 官方 API 后也完成了真实技能、脚本与文件回读。已验证的功能、隔离检查及未接入接口分别列在下面，不能据此称所有外部服务全部打通。

## 2. 做完了什么

**菜单能完整显示和操作。** 菜单脱离聊天滚动容器，在视口内定位；按钮因滚动或缩窗移出屏幕时，菜单仍限制在上下边界内。浅色、深色和窄窗口均通过命中检查。方向键、Home／End、Escape 和中文组词保持正常；关闭菜单后焦点回到原按钮，附件面板不会先抢走 Escape。实现位于 [MessageActions](../../third_party/openmausbot-ui/src/components/MessageActions.tsx) 与 [共享位置算法](../../third_party/openmausbot-ui/src/lib/picker-placement.ts)。

**回复和置顶真正落库。** Bot、私聊、任务与群聊使用原生消息身份验证引用，引用正文进入实际执行提示；跨会话和不存在的引用在派发前拒绝。置顶与取消置顶共用线程偏好保存，支持读过的旧历史页，重新加载后保留。实现位于 [桌面接口](../../apps/desktop-client/host/server.ts)、[原生发送事务](../../apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift) 和 [执行上下文](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)。

**模型与供应商保持一致。** Pi 可以固定一个已配置的 CC Switch 供应商，模型目录、地址、协议和凭据来自同一条配置，不改变 CC Switch 全局选择，也不继承 Codex 的思考档位。菜单保存与重载、实际进程收到的配置、模型白名单及密钥脱敏均有回归。实现位于 [模型来源](../../platforms/desktop/Sources/RelayCore/ModelSources.swift) 与 [供应商适配](../../platforms/desktop/Sources/RelayCore/Providers.swift)。

**领取任务不能绕过能力要求。** 检查平台接口时发现，设备直接调用领取端点可以绕过轮询过滤，另一个执行器的能力也可能被误用。轮询与领取现在共用带执行器身份的能力校验；领取不满足要求时返回 409，数据库事务回滚，租约仍待领取。实现位于 [设备接口](../../apps/api/src/device-routes.ts)。

**验证可以重复执行。** 新批量脚本复用已有桌面流程，逐组保存结果；平台集成脚本自动准备并清理隔离依赖。浏览器使用的快照 schema 从宿主移入共享目录，修复构建误引入 Node 模块的问题，未增加第二套校验。入口为 [桌面流程](../../apps/desktop-client/scripts/verify-flows.mjs)、[平台集成](../../scripts/verify-isolated-api.mjs) 和 [共享快照](../../apps/desktop-client/shared/native-snapshot.ts)。

集成测试初始化原来仍会加载项目 `.env`。现由隔离脚本显式选择进程环境，缺少必需参数直接失败；普通集成入口继续使用原环境文件。五项环境来源回归和一项筛选边界回归已纳入 `npm run verify`；空筛选、宽泛子串和越界路径会在启动 Docker 前拒绝。完整平台集成在环境来源修复后重新通过。

## 3. 没做完什么

**历史编辑没有实现。** 现有执行记录不可直接改写；菜单和快捷键现已按宿主能力禁用，接口对不同正文仍返回 501。可以引用原消息补充更正；原文不变的失败重试保留原语义。这是明确的未支持项，不能算作编辑功能通过。

**部分原版入口仍未接入。** 上游的应用事件、Webhook、实时通话、部分收件箱／套餐／附件存储管理及独立线程模型覆盖等，不等于 Dravion 自己的同名能力。未实现入口返回 501／NOT_IMPLEMENTED；本轮没有伪造空成功或接入上游服务。已有原生自动化、知识、连接、额度和调度仍通过 Dravion 接口使用。

**外部服务与目标平台有验收边界。** 默认本机模型网关的 3300 端口连接被拒绝，真实网关转发及配额结算未验；Agent Router 本轮请求超时，不能宣布其上游鉴权恢复。其他执行器主要验证本地适配与协议夹具，不能替代每个账号的在线调用。Windows 实机、真实麦克风、系统添加 Widget 和 GitHub 用户授权未在本轮执行。

以上项目不需要重新确认当前 Bot 的选择。继续验证这些外部能力需要对应服务运行、目标设备或账户授权；当前已验证的 DeepSeek Harness 与 Pi 官方 API 路径不依赖该本机网关。

## 4. 证据

### 用户截图中的五项操作

下表来自真实 Electron 窗口与宿主接口，业务数据为隔离样例。系统剪贴板在内存暂存全部格式，验收结束后恢复，未把用户剪贴板写入证据目录。

| 操作 | 验证结果 |
| --- | --- |
| 回复 | 引用显示、发送、重载与原生实际提示通过；非法引用拒绝 |
| 复制消息 | 系统剪贴板内容与原文一致 |
| 编辑消息 | 明确禁用并说明原因；接口拒绝历史改写 |
| 置顶／取消置顶 | 宿主持久化与重载通过；跨会话置顶拒绝 |
| 复制 ID | 系统剪贴板与消息显示 ID 一致 |

### 真实模型与协议

DeepSeek Harness 在隔离新会话中返回 `RELAY_NATIVE_OK`，续接返回 `RELAY_RESUME_OK`，没有向用户聊天写入测试内容。结果见 [真实连接](assets/2026-11-13-bot-protocol-message-actions/deepseek-harness-live.json)。正式 Bot 保持 `dsh`／`deepseek/deepseek-flash`／默认思考等级，不切回 Pi。

DeepSeek 官方 `/responses` 返回 HTTP 200、completed 与预期正文，TLS 校验保持开启。真实 Pi 1.5.2 进一步自主发现技能、加载正文、运行 `uppercase.sh` 并用读取工具核对 `report.txt`，得到 `ALPHA`、`BETA`；本次报告输入 3715、输出 821 tokens。见 [HTTP 探测](assets/2026-11-13-bot-protocol-message-actions/responses-probes.json) 和 [真实工具证据](assets/2026-11-13-bot-protocol-message-actions/pi-live-tools.json)。

第一次真实 Pi 工具执行已生成正确文件，但使用 shell 读取而未满足验收要求的读取工具，故记录失败；补充明确的回读要求后重跑通过，没有放宽沙箱。另有桌面 `bot-skills` 组回放旧的确定性模型回执，只用于界面验收，不与这次在线调用混用。

### 功能与接口覆盖

静态清单包含 60 条平台路由声明、6 类宿主协议记录和 17 个模块。静态存在不表示全部发过真实请求；下面列出每类实际证据和边界，完整声明见 [架构清单](../architecture/evidence/p0-source-inventory.json)。

| 范围 | 本轮证据 | 结论边界 |
| --- | --- | --- |
| Bot、私聊、群聊、任务、回复、重试、停止、分页、SSE | HTTP／Portable／原生回归与桌面流程 | 隔离请求；只有上节两条模型路径是在线调用 |
| 模型选择、供应商固定、思考等级、时段与并发 | Swift 套件与 composer-controls | 不把目录存在当作账号可用 |
| 员工、项目群协作、知识、记忆、技能 | 原生／Portable 测试与项目群、技能流程 | 能力按平台声明；不扫描用户数据做验收 |
| 浏览器、弹窗层级、终端、附件、桌面组件 | browser-overlays、mac-features、artifacts 等 | 真实窗口和 PTY；麦克风及系统 Widget 添加未验 |
| 账户自动化、连接扩展 | 目录和交互、原生能力与授权边界回归 | fixture 明确拒绝真实安装、外部授权和脚本执行 |
| 平台 API、租约、DB、OpenBao、orchestrator、S3、Docker 沙箱 | 最终隔离集成 16 文件／73 项 | 临时服务和数据；不等于已经部署全部后台服务 |
| 独立模型网关 | 默认端口只读探测 | 未运行，真实集成未验 |

源码桌面 12 组流程分别通过：基础聊天、消息操作、输入框控制、工作空间、浏览器遮挡、既有问题回归、项目群协作、技能回放、项目卡片、GitHub 连接扩展、Mac 功能与文件预览。结果逐组保存在 [流程汇总](assets/2026-11-13-bot-protocol-message-actions/flow-verification.json)，每组均记录隔离性质和退出清理。最终签名包另行通过五组关键流程，见下节安装记录。

### 自动检查

本轮结果按批次列出，不相加为一个不重复总数。后端单测每轮维持 60 秒硬上限；早期一次全量超时与一次构建锁等待不算通过，随后按套件分批验证。

| 检查 | 结果 |
| --- | --- |
| `npm run verify` | 边界、许可、架构、验收脚本、类型及 55 文件／623 项通过，测试阶段 16.19 秒 |
| 桌面宿主 Vitest | 26 文件／371 项通过 |
| 渲染层侧栏、连接、消息通知 | 分别 44、12、67 项通过 |
| 原生桌面宿主 | 最新 71 项／8 套件通过，3.600 秒 |
| RelayCore 分批 | 主套件 86 项；其余 753 项／85 套件；基准 9 项，均在 60 秒内 |
| WorkBuddy 桥、RelaySession、浏览器 | 分别 23、113、6 项通过 |
| Pi 供应商回归 | 8 项通过；先复现错误再修复 |
| 设备能力与直接领取 | 4 项通过；修复前意外 200，修复后 409 且事务未改写 |
| 集成环境来源 | 5 项通过；显式隔离模式不读取项目 `.env`，缺参和未知来源拒绝 |
| 隔离测试筛选 | 1 项通过，覆盖五种非法筛选；均在启动 Docker 前拒绝 |
| 最终平台集成 | 16 文件／73 项通过，31.92 秒，临时容器已清理 |
| 桌面类型检查与 UI／宿主构建 | 通过 |

摘要见 [test-results.txt](assets/2026-11-13-bot-protocol-message-actions/test-results.txt)、[前批次命令结果](assets/2026-11-13-bot-protocol-message-actions/checks-final.json) 与 [交付检查](assets/2026-11-13-bot-protocol-message-actions/checks-delivery.json)。原始日志留在 `/tmp/dravion-protocol-audit-20261113/`，随临时目录清理；长期证据已选入本报告目录，不包含密钥、个人数据库或原始用户聊天。

签名包验收曾稳定复现缩窗后菜单顶边为 −85px；新增上下越界用例先失败，再修复共享位置算法。另两项输入相关失败在同一包独立复测通过，原因未确认；最终包已再次全部通过。过程见 [回归记录](assets/2026-11-13-bot-protocol-message-actions/regression-history.json)，未放宽原验收断言。

### 安装与截图

当前安装为版本 0.1.0、构建 `20261113141521`，位置 `/Applications/Dravion.app`。结束前发现另一项任务安装了较新原生宿主，其前端摘要与本轮验收包完全相同；已保留该版本，复制出独立包重新验收，并核对当前安装的前端、原生宿主与验收副本一致。当前身份及严格签名检查见 [当前安装记录](assets/2026-11-13-bot-protocol-message-actions/current-installation.json)。

当前签名包的基础聊天、消息操作、模型选择、文件预览和工作空间五组全部通过，耗时分别为 18.12、13.94、10.12、15.94、9.85 秒，见 [当前包内验收](assets/2026-11-13-bot-protocol-message-actions/packaged-current-flow-verification.json)。正式主进程和原生宿主正常，Bot 仍为 DeepSeek Harness／`deepseek/deepseek-flash`／默认等级。

此前本任务安装的 `20261113141341` 同样通过五组验收，替换前确认无活跃或待确认调用，旧程序正常退出，原 `20261113115554` 包已备份。该次安装未写业务数据，历史摘要、备份位置和验收记录分别保留在 [安装记录](assets/2026-11-13-bot-protocol-message-actions/installation.json) 与 [前包验收](assets/2026-11-13-bot-protocol-message-actions/packaged-flow-verification.json)。

以下截图全部来自当前签名包的隔离副本。浅色菜单和缩小窗口后的菜单均可完整点击；[深色菜单](assets/2026-11-13-bot-protocol-message-actions/current-message-menu-dark.png)、[引用重载](assets/2026-11-13-bot-protocol-message-actions/current-message-reply-persisted.png) 与 [修复前越界](assets/2026-11-13-bot-protocol-message-actions/message-menu-before.png) 也已保存。

![浅色模式消息菜单](assets/2026-11-13-bot-protocol-message-actions/current-message-menu-light.png)

![缩小窗口后菜单仍完整显示](assets/2026-11-13-bot-protocol-message-actions/current-message-menu-narrow.png)

## 6. 怎么自己复核

在 Dravion 中打开一段聊天，点击消息的更多菜单，检查浅深色和窄窗口，依次回复、复制、置顶及复制 ID，重新打开会话检查引用与置顶。编辑菜单应明确显示不可用，而不是点击后才失败。

自动复核从仓库根目录执行，需要已安装的 Node 依赖、macOS 原生宿主，以及平台集成脚本要求的 Docker 缓存镜像。桌面组各自使用新夹具；技能回执只传给对应组。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm test -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client

node scripts/verify-isolated-api.mjs

DRAVION_SKILL_TRACE_EVIDENCE="$PWD/docs/reports/assets/2026-11-12-bot-skill-autonomy/pi-tool-loop.json" \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-flow-review \
node apps/desktop-client/scripts/verify-flows.mjs

DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-message-review \
node apps/desktop-client/scripts/smoke-electron.mjs --message-actions
```

Swift 分批使用 `python3 platforms/desktop/Scripts/test.py --locked --filter <套件>`；脚本先构建，再对测试进程组执行 60 秒限制。真实模型实测需要相应已配置账号，不能用回放结果替代。

## 7. 参考

实现延续原消息、配置、数据库事务与执行权威，没有新增调度引擎。并行任务的公开过程、附件预览、会话归属及响应速度改动均保留，不归为本轮新功能。

- [U 阶段文档](../milestones/U-universal-desktop.md)、[需求](../requirements.md)与[呈现规范](../reporting.md)。
- [来源登记](../source-provenance.md)与 [OpenMausBot 补丁说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。
- [设备领取回归](../../apps/api/test/devices.integration.test.ts)、[原生引用回归](../../apps/desktop-client/native/Tests/DesktopHostTests/AuthorityTests.swift)、[实际提示回归](../../platforms/desktop/Tests/RelayCoreTests/PersonalAssistantTests.swift)、[集成环境回归](../../scripts/integration-setup.test.mjs)。
- [模型网关探测](assets/2026-11-13-bot-protocol-message-actions/model-gateway-probe.json)。

代码保留在既有 `desktop/scheduler-visuals` 分支，未提交或推送，未清理其他任务的已有改动。本轮没有新建代理会话。
