# WorkBuddy 额度与模型：CC Switch 源码核对和 Dravion 接入方案

2026-11-23。本轮完成只读调研，产品处于构建冻结期间，尚未接入或验证真实账号。CC Switch 确实能经 WorkBuddy 本地 IPC 读取当前账号积分；其“获取模型”属于自定义 API 供应商配置，不能证明官方订阅模型的可用权限。

## 结论与范围

最小可实施方案是在 Dravion 现有 WorkspaceDesktop 额度入口加入一个只读 WorkBuddy 数据源，复用 quota.refresh、额度快照、quotaAccountID 和员工详情。模型继续区分官方客户端目录、自定义 API 目录和实际执行能力；后台 App 接口没有模型切换参数这一边界不能由界面掩盖。

本轮没有读取真实账号文件、CC Switch 数据库、Keychain、token、keyblob、会话或日志，没有连接真实 WBIPC，没有启动 GUI、构建应用或发送模型请求。只读取安装包元数据、项目源码和公开上游；仅此研究文件进入共享仓库，临时分析文件不作为永久证据入口。

## CCS 身份和版本

项目历史明确将 CCS 称为 CC Switch（`docs/milestones/U-universal-desktop.md` 第 2021 行）。安装包 Info.plist 显示 `/Applications/CC Switch.app` 为 4.0.39，bundle ID 为 com.ccswitch.desktop；REA 确认它含 Mach-O 文件，未证明其二进制与公开源码逐字一致。

公开一手来源为 `farion1231/cc-switch`。GitHub API 在本次读取时返回 main 提交 `721ca8e08c5233f41e9a79cc367d581ac1ec4bcd`，提交时间 2026-11-23 13:26:27 UTC。v4.0.39 标记解析到提交 `768eec9ca94db629f086e8c01ca91e2f63bb273d`。后文主要依据固定 main 提交，不能全部声称已存在于本机安装版。

已逐字比较 v4.0.39 和本次 main 的两个关键文件。workbuddy_config.rs 的 blob 相同；quota.rs 的 main 新增企业账号分支及 unlimited 字段，而 v4.0.39 只含个人资源汇总。Dravion 应参考含企业修正的固定源码，避免企业账号被个人接口的空结果误报为零余额。

## 额度到底怎么取得

额度模块采用 WorkBuddy 主进程提供的 WBIPC，由 WorkBuddy 使用当前登录身份访问计费后端。它与 Dravion 已有 WorkBuddyGateway 的任务执行回环 HTTP 服务是两条独立接口。

发现文件为 `~/.workbuddy/wbipc/endpoint.json`，包含 endpoint 和握手 ticket。macOS/Linux 连接 Unix socket，Windows 连接命名管道。ticket 只参与本地认证，不作为远程 API token，也不应进入 IPC 投影、日志、错误文本或持久缓存。

协议版本为 1，换行分隔 JSON 帧，单帧最大 1 MiB，整个连接、握手和查询限定 20 秒。先发送 session_hello，包含随机 client_nonce 和 ticket SHA-256 的前 8 字节十六进制标识；先验证服务端 challenge 的 HMAC，再发送客户端证明，收到 ack 后才能请求 broker/GetPipe 的 wb.request 通道。

HMAC 输入逐项使用 4 字节大端长度前缀，字段为域、协议版本、端点、客户端 nonce、服务端 nonce。服务端域 wbipc-s，客户端域 wbipc-c；proof 使用 URL-safe Base64、无填充。不得只校验 ack 或在服务端证明失败后继续请求。

额度请求仅允许该通道的 http.fetch，路径为代码内固定白名单。请求 body 是 JSON 的标准 Base64；响应按 id 匹配并跳过通知帧，检查 HTTP 状态、业务 code 和字段结构。

| 账号与读数 | 路径 | 口径 |
| --- | --- | --- |
| 个人汇总 | POST /billing/meter/get-user-resource-summary | 空对象；Packages 的 CycleTotalCapacity、CycleRemainCapacity、CycleUsedCapacity 相加 |
| 企业本周期 | POST /v2/billing/meter/get-enterprise-user-usage | 空对象；limitNum/limit_num 与 credit/used_num；负限额为不限量 |
| 免费资源到期 | POST /billing/meter/get-user-resource-free-packages | 仅汇总出现对应 package code 时查询 |
| 付费资源到期 | POST /billing/meter/get-user-resource-paid-packages | 仅汇总出现对应 package code 时查询 |

资源明细按 ResourceId 去重，剩余额度优先精确容量字段；到期取资源到期和周期结束的较早时间。上游每类仅取第一页 200 个资源，超过此数时明细不完整；明细失败只保留已成功的汇总，并令 expiries 缺失。Dravion 应明确呈现明细未获取，不能让部分失败看成完整成功。

计费日期字符串按 UTC+08:00 解释。资源到期不是额度重置，两者不能共用一个含糊的 resetsAt 字段。企业不限量应显示已用和不限量，不得制造剩余比例或把总量 0 解释成耗尽。

## 凭据范围、账号一致性与缓存

CC Switch 的完整账号管理器还会保存及恢复加密登录文件和 keyblob，以支持换号。Dravion 只需要额度读取，不能照搬该管理器；特别是 quota_context 调用 status 的路径会顺带收录账号，并非整个调用栈都只有读操作。

最小读取范围是发现文件、登出标记、登录文件中的明文 account 身份，以及可选的 account-snapshot.json 中 primary.uid/nickname/editionType。读取包含其他字段的 JSON 后，仅保留白名单字段，不解密、不复制密钥包、不保存原文。昵称属于展示信息，无法读取时应明确缺失；身份无法确认时停止查询，不猜当前账号。

内部账号身份须包含 uid 或 uin、企业范围及产品类型。可用稳定哈希作为 quotaAccountID 的非秘密标识；同一用户个人与企业上下文不得共用额度缓存。发起前、响应后重新确认登录身份与登出状态，变化时丢弃结果，不写入原账号缓存。现有账号绑定仍是唯一业务关系，不新增 WorkBuddy 登录账号注册表。

上游成功缓存 TTL 为 5 分钟，手动刷新可跳过。并发请求使用一把 gate，使后到请求复用成功缓存。其他账号只显示其旧快照；未运行、未登录、请求失败分别标注原因。HTTP 401/403 与 E_NOT_CONNECTED 判为未登录；证明失败、非 2xx、非法 JSON、业务错误、断开或超时均失败。

上游在 5 分钟缓存有效期内先返回缓存，再检查是否仍在运行；这意味着缓存新鲜不等于在线。Dravion 必须分别保留 observedAt、stale 和本次不可用原因，失败时保留旧值但标旧，不补 0。上游的 count 会把缺失/非法数值变为 0；Dravion 适配应严格校验必需数值，避免格式变化被当作真实余额耗尽。

## 模型来源与能否执行

CC Switch 官方登录卡明确只绑定账号，不含接口地址、API Key 或模型，也不写 models.json。当前检查的官方账号/额度模块没有提供官方订阅模型发现或权限证明接口。

CC Switch 自定义模型表单使用用户配置的 baseURL 和 apiKey 调通用模型发现服务，然后把模型写入 `~/.workbuddy/models.json`。每个条目有 id、name、vendor、url、apiKey，另有 availableModels；模型 id 同时影响唯一标识和发给上游的模型名，不能随意加供应商前缀伪造可用模型。

Dravion 已有 Providers.buddyCatalog：优先取 `.workbuddy/cache/acc-product-config-v3-*.json` 最新修改时间文件，缺省取安装包 cli/product.json，从 agents[name=cli].models 读取目录，并排除自动路由项。ModelSources 在 WorkBuddy App 下将目录标为不可选择，只允许“应用当前模型”；Gateway.execute 的请求没有模型参数。这些是已读源码事实，未经本轮真实账号验证。

接入要产生可用功能，同时保持三种含义分明：

1. 官方本地目录继续可见，标注客户端缓存或安装包来源，不能声称账号获权，也不能在 App 连接里假装切换成功。
2. 增加 models.json 的安全元数据投影，仅输出 id/name、来源和能力字段；url/apiKey 不进 renderer 或目录缓存。结构无效、重复 id、未知 vendor 或缺少所需配置必须明确报错。
3. 能执行的自定义 API 模型应进入已有供应商目录/配置解析与 API 调用边界，服务端按明确来源解析同一条模型配置，不能只显示目录或写 models.json 就宣称可用。若仍走 WorkBuddy App，则只能在 WorkBuddy 选择后使用；若走现有 API/CLI 路径，必须使目录选择、预检及实际调用共用一份解析结果，并通过隔离 HTTP/CLI 验收证明路由和模型一致。

## 现有 Dravion 数据链

现有额度宿主已覆盖刷新、可见性、快照与员工绑定，可直接扩展。Node Workspace 是业务权威，原生桌面读取器只提供投影，不创建第二个业务调度器。

| 层 | 当前文件与职责 |
| --- | --- |
| 原生读数 | platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopUsage.swift：复用 UsageStore、原缓存和可见刷新，生成 accounts/rows |
| 原生命令 | apps/desktop-client/native/Sources/DravionDesktopHost/WorkspaceDesktop.swift：system.desktop 的 quota.refresh、quota.visible、snapshot |
| Node 汇合 | apps/desktop-client/host/workspace-desktop.ts：排队命令、验证 desktopSnapshotSchema、核对连接配置指纹、交付一个 desktop.quota |
| 绑定 | apps/desktop-client/shared/quota-account.ts：quotaAccountID 与 provider 显式对应，目前只有 Claude/Codex |
| 业务读数 | apps/desktop-client/host/workspace-quota.ts：按连接/账号 scope 接收新鲜 observation；当前只支持时间窗口 |
| 呈现 | shared/employee-quota.ts、shared/account-usage.ts；renderer/AccountQuotaPage.tsx、EmployeeAccountQuota.tsx、ProviderQuotaReading.tsx |
| 模型目录 | RelayCore/ModelSources.swift、Providers.swift，经 SystemHost 的 system.model.catalog 投影 |

APIUse 的 Provider enum 当前没有 WorkBuddy；平台规则限制该 vendor 目录改动。首选方案是在 WorkspaceDesktop 注入 Node 只读源，使用现成 node:net、node:crypto 和 node:fs，无需新增运行时依赖。它仅在原 quota.refresh 和已开启的可见刷新路径运行，用同一快照和数据库保存安全缓存，不建立自己的计时轮询、账号切换器或授权中心。

## 解冻后修改范围

下列是拟实施范围，尚未修改。功能分为读数协议、现有宿主接线、模型安全投影和有意义的回归测试；最终 GUI/安装由主任务统一进行。

| 文件 | 拟改内容 |
| --- | --- |
| apps/desktop-client/host/workbuddy-quota.ts（新增） | 可注入文件读取、socket/时钟的只读 WBIPC 客户端；严格协议、请求白名单、身份前后核对和安全错误 |
| apps/desktop-client/host/workspace-desktop.ts | 复用刷新/可见性/关闭入口，合并 WorkBuddy 安全读数；single-flight 与 5 分钟缓存；保留原生读数 |
| apps/desktop-client/shared/desktop-protocol.ts | 安全账户标识、采样时间/错误及明确积分类型；不将积分到期冒充时间窗口重置 |
| apps/desktop-client/shared/quota-account.ts | WorkBuddy 显式绑定映射；禁止按提供方名称猜账号 |
| apps/desktop-client/shared/employee-quota.ts 及账号读取组件 | 复用共享转换；积分剩余/已用/不限量/旧读数呈现；单位和零值真实 |
| platforms/desktop/Sources/RelayCore/WorkBuddyConfiguration.swift（拟新增） | models.json 只读解析与安全元数据，调用方需要时独立解析所选模型凭据；不输出原对象 |
| RelayCore/ModelSources.swift、Providers.swift | 目录、执行预检、既有 API 调用共用来源；App 当前模型限制保留 |
| docs/source-provenance.md、里程碑、交付报告 | 冻结解除并实施时登记引用代码、许可证、验证和长期证据 |

积分是否参与自动调度不是本轮隐式扩展。现有 WorkspaceQuota/RelayQuotaBoard 只有时间窗口且采用 120 秒 freshness；不能直接把 5 分钟积分缓存伪装成调度窗口。首期先完整展示与绑定真实读数，若要据此阻止/恢复任务，需明确扩展共享观测类型并测试零余额和部分到期，不另写第二套额度判断。

## 必须验证的行为

测试使用临时文件和本地 Unix socket 假服务器，所有后端单测硬上限 60 秒。下面是计划，未声称已运行这些测试；本轮实际运行的是下一节的静态分析命令。

| 范围 | 关键断言 |
| --- | --- |
| 认证 | 上游固定 HMAC 向量一致；伪造 server proof 时只发送 hello；ticket 不出帧、异常、缓存或投影 |
| 帧与时限 | 分片/多帧/通知/错误 id、空帧、非法 JSON、1 MiB 限制、断开、超时；关闭时释放自建 socket |
| HTTP 与数据 | 只读路径白名单、HTTP/业务错误、非法 Base64、缺失/负数/非有限数；不能制造 0；个人/企业/不限量 |
| 账号变化 | 请求期间换 uid、换企业、登出、ticket/endpoint 变化时丢弃结果；错误不能污染另一账号 |
| 缓存与宿主 | 5 分钟 TTL、强刷、并发合并、关闭、旧值与原因、轮询关闭；一份绑定和快照，无额外轮询 |
| 模型 | 官方/自定义分组、自动模型过滤、重复 id、来源变更、超限；元数据无地址/Key；App 禁选；API/CLI 模型透传 |
| UI | 账号页和员工详情同一读数；积分不冒充窗口；零/未知/旧值/不限量及窄窗可读；不会增加聊天消息 |

真实元数据验证在实现和隔离测试后进行：仅读取白名单身份与 discovery，在已运行 WorkBuddy 上查询一次计费元数据，并记录成功/失败、字段结构、账号一致性布尔值和数据时间，不记录原始身份、ticket、地址、请求原文或凭据。自定义目录只保存数量/来源/脱敏摘要；模型可执行性使用本地模拟服务器验证路由，额外付费模型调用不属于本轮计划。

## 本轮实际证据

已使用 REA 6.8.0 和 Craft Anything 0.6.1 CLI。公开源码共 16 个文件、276,185 字节；每份内容均重新计算 Git blob SHA-1，与 GitHub Contents API 返回值相同。以下哈希、命令和结果摘要嵌入本文件，可随仓库长期复核。

| 实际操作 | 结果与限制 |
| --- | --- |
| REA inspect-desktop-application | 退出 0，0.651 秒；9 个目录项、读取 76 字节头尾；仅证明包结构，不证明运行行为或编译对应 |
| REA import-reference-source | 退出 0，0.800 秒；16 文件哈希、0 解析失败、87 关系；inventory_state=partial，保留其覆盖限制 |
| Craft app-source-import | 退出 0，0.060 秒；16 文件完整导入；Rust 为内容指纹，非控制流分析 |
| Craft js-app-map | 退出 0，0.021 秒；所选 7 个 TS/TSX 文件、130 节点、216 边；静态图不证明真实请求执行 |

REA 安装扫描 Evidence ID 为 `ev_7d41a15ad1a20c4d8866eef0d7d84cc484f282744d9526ab8a6e4d9c734e7527`。源码导入 manifest ID 为 `hsm_26a8e1858d081ee3fa95852a3f1071d7a6327f5ce94dae34687ebd08464586c1`，内容 root SHA-256 为 `8100f25d4726e84a4aa3453b21e4558413ce706926b0059e97f7878f05a6665a`。

Craft 源码 Evidence ID 为 `ev_3f42e0feaa04a5bf9779e52a1110b6cc36a552b0c0486c30350ccd1d011943f5`；JS 图为 `ev_cffb69fe755793921052d576b75f019a6d4554aefcd9e6922f413103f638068b`。Rust 额度协议的结论来自对原文的人工静态核对，不能把 Craft 的 JS 图说成解析了 Rust。

完整 stdout 的 SHA-256：

```text
rea-installed  aae53da11626a51153bc20213af661a7724825ca675021eba4e7a4ccfe0278d0  6690 bytes
rea-source     35048b83ce4abfd0fab253d51712b0024397992f21cef2afaa6c95280d83170e  3465 bytes
craft-source   99f750afafaac78c0aec421d9c5ab56c9d39008c9c4068fdcbf775e9f251fcec  17948 bytes
craft-ui       4ef092a12daefa136bee138859231fdff4c159e05a7b46073cc67315f81099bb  105437 bytes
```

成功命令如下，SOURCE 是按固定提交下载的上述选定源码目录，PROJECT 是独立临时 .cany 目录。命令不执行目标应用；Craft 只向自己的临时项目写证据。

```sh
/opt/homebrew/bin/rea inspect-desktop-application '/Applications/CC Switch.app' --max_entries 200 --max_probe_bytes 1048576 --format json
/opt/homebrew/bin/rea import-reference-source "$SOURCE" --detail summary --outline-depth 3 --format json
/Users/dragonfly/.local/bin/craft-anything-cli --project "$PROJECT" --deep app-source-import --path "$SOURCE" --max-files 30 --max-file-bytes 1000000 --max-total-bytes 3000000
/Users/dragonfly/.local/bin/craft-anything-cli --project "$PROJECT" --deep js-app-map --input-path "$SOURCE/src" --max-files 20 --max-file-bytes 1000000 --max-total-bytes 3000000 --max-nodes 20000 --limit 20
```

检索遇到的失败已保留：web.run 搜索/打开未返回可引用内容；Python urllib 的系统 CA 校验失败；raw.githubusercontent.com 连接被重置；首次递归 tree 请求 20 秒超时。改用系统 curl 访问 GitHub API 后成功，未关闭 TLS 校验。Craft 的 source-import 帮助返回未知命令，随后依据既有成功记录使用正确的 app-source-import，未重复猜测执行。

## 固定源码索引与许可

CC Switch LICENSE 为 MIT，版权 Jason Young，2025。实际复用时保留 LICENSE 与版权并登记到 source-provenance；本轮没有将上游代码导入产品。WorkBuddy 私有安装包没有被当作可分发源码，本轮也没有复制其代码。

以下路径均相对 CC Switch 仓库，固定提交为 `721ca8e08c5233f41e9a79cc367d581ac1ec4bcd`。可用 GitHub API contents 路径加 ref 查询，或在该提交源码中按路径复核。

| 文件 | Git blob SHA-1 |
| --- | --- |
| LICENSE | d84c4f73112a9019312a332c1d04218ab1c03be7 |
| package.json | 73f43f82f80ce3751ee64ee9a1828cce13d5881e |
| src-tauri/src/services/workbuddy_account/mod.rs | c7b2baf667998e67f3178e8d5cf431cf65923f24 |
| src-tauri/src/services/workbuddy_account/quota.rs | 0a498f348ef42cf41aba338f1310c2d331bf90fe |
| src-tauri/src/services/workbuddy_account/tests.rs | c1c9c34886f8e991655418c9745ae1ee07477243 |
| src-tauri/src/commands/workbuddy_account.rs | f4284e421a72081e703850a426eb1445c223eee1 |
| src-tauri/src/workbuddy_config.rs | 2ba3a578b8a2eb751ddc7fc622e2e4df61f8cec9 |
| src/components/providers/workbuddyQuota.ts | bc8b301ca7aea2808d18623f19b3e259bbb86d27 |
| src/components/providers/useWorkBuddyOfficial.ts | a99754ac41bf7813f66861460ee7676739f25851 |
| src/components/providers/workbuddyOfficial.ts | b6a4561435018a94328b2fec04b5752c345d22ff |
| src/components/providers/WorkBuddyQuotaFooter.tsx | 7088536897aa9fe557678ec6c779cff7ce8a3610 |
| src/components/providers/forms/WorkBuddyProviderForm.tsx | 95dbf983dfefc1d40e95de43c138b3b49fb44e89 |
| src/config/workbuddyProviderPresets.ts | d5b7fbdff33fabcbc8239d773b83e9787cabfde7 |
| src/components/settings/auth/WorkBuddyAccountSection.tsx | 685d889785637b928ed599e78f359286ead4dfd8 |
| src-tauri/src/services/model_fetch.rs | d06056a035a57955cf9790e9ab3fc86eb179ec9c |
| tests/components/workbuddyQuota.test.ts | 08259b3856b6e9559ef47dfd033286dea3fd3a90 |

关键原文定位：quota.rs 1–18 行为范围说明，157–246 行为缓存/错误，294–613 行为连接/认证/请求，664 行后为解析；mod.rs 640–685 行为账号前后核对。WorkBuddyProviderForm.tsx 165 行解释官方卡边界，326 行调用通用模型发现。上游 tests.rs 673 行包含独立 HMAC 已知向量，861 行后含假 socket 集成测试；这些测试源码已阅读，本轮未运行上游测试。

此前 Magpie 研究位于 `docs/reports/2026-11-21-magpie-implementation-research.md`；它的订阅反代方向与本次 CCS WBIPC 额度读取不同，本轮没有以该报告替代 CCS 证据。
