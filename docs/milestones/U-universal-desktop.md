# U 统一桌面客户端

2026-11-27 起，本页的桌面前端选型及实施顺序由 [OT 阶段](OT-desktop.md)接续。以下保留为既有功能与验收基线。

<a id="claude-fast-mode-20261126"></a>

## 2026-11-26 Claude Fast 模式完成记录

按 requirements 第 26 节细化 R67／R88，将模型设置左上闪电接为默认关闭、可保存的 Fast 开关。复用原模型保存队列、失败回滚、role.patch 和冻结调用；保留24px蓝色轨道、28px白色滑块、所选模型与原生思考等级。开关只改变后续请求，不进入工具权限指纹，运行中的工具租约保持有效。报告见[Claude Fast 模式](../reports/2026-11-26-claude-fast-mode.md)。

2026-11-26 核对 Anthropic 官方 Fast mode 文档，非交互调用明确传 `--settings` 的 `fastMode` true／false。TypeScript 共用规则与 Swift 原生规则均校验明确模型、CLI最低版本和环境条件；Opus5.5最低2.1.280、Opus5最低2.1.219、Opus4.8最低2.1.205且在2026-11-30停用Fast。未接入需交互授权的Fable路径，未复制供应商私有源码。计费与官方资格保持原检查，通知沿用原进度流；字段表示请求意图，不代表实际速度确认。

UI专项5文件133项通过；宿主相关9文件373项中1项预期错误文案断言修正后，Fast8项复核通过，其他365项此前通过。Swift4套件24项通过（7.971秒），CLI夹具8项回归通过；Windows源码25项通过、1项平台限定测试跳过，类型检查通过，尚无Windows实机验收。各日志与命令位于`docs/reports/assets/2026-11-26-claude-fast-mode/`下的ui／host／native／windows目录，未删除早期失败。

浏览器脚本`smoke-claude-fast-mode.ts`通过5组完整流程：HTTP保存与SQLite重载、Fast开关true／false的实际离线CLI参数、medium保持、额度通知可见、409保存失败回滚及再次保存。浅深色、900×640下按钮与滑条位于视口内；聊天背景开／关／菜单关闭均有4px横向越界，原始测量保留，不作为本轮已修复内容。真实账号调用、外网请求、页面异常均为零；[检查](../reports/assets/2026-11-26-claude-fast-mode/browser/checks.json)及[清理](../reports/assets/2026-11-26-claude-fast-mode/browser/cleanup.json)确认浏览器、宿主、runtime已关闭，CLI残留为零，临时fixture已删除。

最终以`python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 2`完成整仓回归，边界、许可、架构、清理、类型检查通过；两组1138＋935项通过、1项既有跳过，进程26.035秒／43.609秒，均低于60秒硬上限，[回执](../reports/assets/2026-11-26-claude-fast-mode/repository-final/verification.json)。此前默认并发一次子进程事件等待超时，单文件28项复核通过；沙箱内EPERM和硬超时记录另存，不视为有效通过。

原 Fast 候选 `20261126140010` 在 171.86 秒构建完成，4,380 个输入前后一致，组合 SHA-256 为 `de73ef0ee39b242e0dbd7be274492bb6367dd592fae9252c01198549feb442a3`；严格签名通过。包内前端五组 Fast 流程、真实签名窗口模型布局检查通过，证据为 `package-verified/build.json`、`packaged-browser/checks.json` 与 `packaged-window/result.json`。

用户明确授权退出并安装后，两次保护安装命令因自动权限审核超时而未执行。并行标签任务已安装 `20261126141101`；4380 个构建输入中仅两份标签文件不同，所有 Fast 源码、Electron 宿主及预加载产物一致。保留更高版本，不覆盖它。新包源码组合 SHA-256 为 `6184d193ac500ee039a16389335d31502e4748cead229cd2f879b7071bdbc57f`，与工作区全部一致；版本关系及两次审核记录见[安装结果核对](../reports/assets/2026-11-26-claude-fast-mode/installation-resolution.json)。

正式 ASAR SHA-256 为 `934319cd7571b10a15fc89243b09ce89114d002a7601745cb341b5c5b9e42acc`，原生宿主为 `6ad675e5f12fa8b1557059ba347dc99af31bab1affcfcb94dd309555617e2844`。正式包提取前端再次运行 `node --import tsx apps/desktop-client/scripts/smoke-claude-fast-mode.ts`，在 60 秒硬上限内用时 11.413 秒通过五组流程，renderer SHA-256 为 `5a431d0e65318a2c80b3228ae9a5ebd7a226140eb3d0ce6a56a1271c1388a1f5`。严格签名、测试前后包摘要、正式主进程和原生宿主检查通过且无调试参数；[回执](../reports/assets/2026-11-26-claude-fast-mode/installed-browser/bundle-verification.json)、[逐项结果](../reports/assets/2026-11-26-claude-fast-mode/installed-browser/checks.json)。普通沙箱签名曾返回 CSSMERR_TP_NOT_TRUSTED，获批的同一严格签名检查随后通过，没有绕过签名校验。

并行任务的[保护安装回执](../reports/assets/2026-11-26-conversation-tab-actions/installation.json)记录 392 条消息、176 项分工及配置、知识、附件摘要保持一致，旧版备份保留。本轮复核时 activeOrUnconfirmed=2、databaseQuickCheck=ok，保护审计拒绝空闲快照，未停止正式应用或覆盖业务数据。隔离 Fast 测试真实模型调用、外网请求、页面异常均为零；浏览器、宿主、临时数据库和合成进程已关闭或删除，过时候选及两份解包目录已清理，见[清理](../reports/assets/2026-11-26-claude-fast-mode/delivery-cleanup.json)。

源码保留在`desktop/scheduler-visuals`，未提交或推送。本轮测试未消耗真实模型额度，也未改动真实账号设置；真实速度和 Windows 实机仍未验收。

<a id="image-studio-availability-20261126"></a>

## 2026-11-26 生图区账号可见性与配置入口完成记录

本轮细化 R19／R29／R69／R82／R93／R96。主任务[脱敏只读核对](../reports/assets/2026-11-26-image-studio-availability/account-observation.json)确认，真实唯一独立 Codex 账号为 enabled／observed／Plus，零员工绑定；另一个普通 codex-cli 连接上的两名员工没有绑定该独立账号。原 snapshot 从员工反查账号，因此显示空列表。现在从独立账号 ID 清单枚举，连接与员工只补充绑定关系，套餐、登录、启停、无连接和无员工分别说明；保留 Free-only 策略，没有修改真实数据。

账号菜单增加现有员工配置页入口与准确连接名称。页面按账号、连接和员工的资格字段刷新，刷新期间不使用旧资格提交，丢弃迟到响应；草稿、张数和选择顺序保留，隐藏页不轮询。Plus 是否加入生图区等待用户决定，本记录不宣称真实账号已可生图。修复后续已随 `20261126141101` 统一安装，面向用户的说明见[交付报告](../reports/2026-11-26-image-studio-availability.md)。

宿主命令 `vitest run --config vitest.config.ts test/workspace-image-studio.test.ts` 通过 16 项；`test/workspace-image-studio.integration.test.ts` 通过 4 项，5.52 秒，覆盖 unbound subscribed account 与显式 role.patch、真实离线子进程、SQLite、授权 HTTP、未知调用恢复和额度语义。界面命令 `vitest run --config apps/desktop-client/renderer/image-studio.vitest.config.ts` 通过 4 文件／38 项，1.45 秒，覆盖未绑定账号跳转、资格变化、草稿保留、旧响应隔离、隐藏页暂停及既有菜单行为。各进程设置 60 秒硬超时。

独立 `vite build --outDir /private/tmp/dravion-image-availability-renderer` 在 16.49 秒完成，保留原分块体积提示。该临时构建随后用于 `smoke-image-studio.ts`，`DRAVION_SMOKE_OUTPUT` 指向永久证据目录。七组浏览器检查通过：未绑定 Free／Plus 可见且不可选、显式配置只改指定员工、启停即时刷新且无生成、草稿切页恢复、结构化额度轮换、实际图片读取／预览／下载、浅深色与 900×640／800×600、快捷键、停止和隐藏暂停轮询。真实登录与模型调用为零，externalRequests=[]、pageErrors=[]；finally 正常关闭浏览器／宿主／runtime 并删除 fixture。

证据根目录 `docs/reports/assets/2026-11-26-image-studio-availability/` 保存 `host-unit-tests.txt`、`host-integration-tests.txt`、`renderer-tests.txt`、`renderer-build.txt`、`browser-smoke.txt` 与 `browser/checks.json`。浏览器构建 SHA-256 为 `e162a3c72fa48fe476a2eae91220fa6b9d01428d64788287fffc1b94feeb367d`，逐文件摘要随检查回执保留；`studio-unbound-accounts.png` 和 `studio-small.png` 已目视核对。初次旧 smoke 定位错误与早期宿主测试错误不作为成功证据，最终运行退出 0。

当轮 `typecheck.txt` 仅列并行 Claude Fast 代码的未完成类型错误，无生图文件错误；后续主任务的全仓类型与 2,073 项测试通过，1 项既有跳过。源码随稳定构建 `20261126141101` 统一安装，构建与安装证据见上方 Fast 完成记录；没有重跑全部生图包内专项。未提交或推送，真实套餐资格及图片质量未验证，安装授权不改变 Free-only 策略。

<a id="settings-scroll-20261126"></a>

## 2026-11-26 设置原地展开与滚动稳定

按 R29／R53／R82／R96 修复设置点击回顶。SettingsModal 仅为显式导航建立待定位请求，等待目标折叠区展开后消费；普通折叠变化不再定位。设置内容区禁用浏览器自动滚动锚定，解决键盘重复展开时实测 45px 位移。报告见[设置滚动](../reports/2026-11-26-settings-scroll-stability.md)。

组件新增七项回归，原实现六项失败（五分类 scrollTop 420 变 0、深链接重复定位），修复后 18 文件／191 项通过，2.88 秒进程退出。`verify-dsh-desktop.py --suite desktop-build` 类型检查 2.144 秒、构建 17.783 秒通过；`--suite repository --repository-shards 2` 边界、许可、架构与类型通过，两个分片 1,134＋921 项通过、1 项既有 live 测试跳过，进程 18.590／33.209 秒，均未超时。

`smoke-electron.mjs --settings-scroll` 在隔离 Workspace 窗口通过，fixture=true、packaged=false、usedRealModel=false。六个折叠项的鼠标、Enter、Space 和偏好开关在浅色 1160×820、深色 900×620、窄窗 390×740 共 57 次交互，最大滚动偏差 0px；分类与搜索定位、原账号绑定及分工数量保持，无渲染异常，进程正常退出、fixture 已删除。

原始证据保存在 `docs/reports/assets/2026-11-26-settings-scroll-stability/`：`regression-before.txt`、`settings-ui.txt`、`build/verification.json`、`repository/verification.json`、`electron/failure-diagnostics.json`、`electron-fixed/settings-scroll.json`、`electron-fixed/result.json` 和 `electron-fixed/fixture-cleanup.json`。

签名包 `20261126125500` 在 159.683 秒构建完成，4,368 个输入前后一致，组合 SHA-256 `99ad1726ce32b53508eabf956eaa3c356afe21f85f2a355fdc36fce524ce9462`。ASAR SHA-256 `1ab0a13c5901f70e8ca2c46adb4cec92f61d974051a7471c562f08a3942a34a2`，原生宿主 `5bc0d4ba5122cd9c7258fd69d1daa6708bda1e57d04d6ebfb0a11b51e5beeca6`。严格签名通过，构建回执为 `package/build.json`。

候选包与正式安装版分别在 16.108／12.620 秒完成 `--settings-scroll`，各 57 次交互、滚动偏差 0px，packaged=true、fixture=true、usedRealModel=false，包前后摘要一致，临时窗口、端口及数据清理。对应 `packaged/` 和 `installed/` 目录保存 bundle-verification、result、settings-scroll 与 fixture-cleanup 回执。

保护安装从 `20261126122505` 更新到新构建，状态 passed／verified，主进程和原生宿主正常运行且无调试参数。392 条消息、176 条分工、配置、知识及附件摘要保持，activeOrUnconfirmed=0、databaseQuickCheck=ok；`installation.json` 保存完整核对。旧应用保留在 `/Users/dragonfly/.Trash/Dravion-settings-scroll-20261126/`，多余候选副本已删除；本轮未提交或推送。

<a id="model-catalog-tabs-20261126"></a>

## 2026-11-26 模型目录二级切换与供应商铭牌

本轮细化 R67／R88：SourceModelMenu 增加官方／当前 API 供应商目录页签，搜索限定当前供应商和当前目录，配置模型单列标注。ModelPicker 输入框入口改为上排模型与等级、下排 10px 供应商铭牌，保留原生粗滑条。复用原选择 tuple、等级校验和冻结调用语义，见[交付报告](../reports/2026-11-26-model-catalog-tabs.md)。

RelayProviderModelCatalog 保存 nativeModelIDs，RelayModelSources 投影 officialModelIDs，以保留原生目录与供应商 API 的独立交集；API 专有模型不能因被补入 reasoningModels 而成为官方目录成员。旧缓存缺少成员信息时 nativeCatalogMissing 为真，首次打开按原刷新去重流程补齐。配置指纹失效时不使用旧官方成员，凭据和端点不进入投影。

组件命令 `npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 为 5 文件、131 项通过，最终 1.880 秒退出 0。原生命令 `python3 platforms/desktop/Scripts/test.py --locked --filter ModelSourcesTests` 为 28 项通过，测试运行 2.018 秒，进程组硬超时 60 秒。桌面类型检查 2.494 秒通过；UI／宿主 JS 生产构建及 debug 原生宿主构建通过。

`npm run verify` 在 39.338 秒退出 0，149 文件通过／3 跳过，1,997 项通过／10 跳过。初次架构清单过期，使用 `npm run architecture:snapshot` 更新后复跑通过，未删除检查。证据根目录 `docs/reports/assets/2026-11-26-model-catalog-tabs/` 保留模型测试、原生测试、类型、构建、初次及最终 verify 输出与 JSON 回执。

真实隔离窗口 `smoke-window-lifecycle.mjs --codex-layout` 通过，fixture=true、usedRealModel=false。分别核对 10 个原生模型、1 个供应商 API 模型、同一模型在两目录出现，左右方向键切换不请求与不保存，选原生模型仍保存原供应商和等级。浅／深、1200×850、900×680 和 125% 缩放下供应商位于模型及等级下方，三个操作区域不重叠，无渲染异常。窗口正常退出并删除 fixture，结果位于 `window/result.json`，测量位于 `window/codex-layout-checks.json`。

签名包 `20261126105443` 在 406.810 秒完成，4,346 个输入前后一致，组合 SHA-256 `b2a0aef30fd6f1db36a04b8877efc03cc04c02a404e53d2bd2c87ab6f6fc6f2d`。ASAR `c597f10d0eec11c41662ee79cdc74e923b25058ec8c8cd28200bc81d8cd8d81b`，原生宿主 `c19405daa5f8af7745fbd7d10769e514dfa7ce287b163fe9f3fa6294f47637a3`，严格签名通过。相同包运行 `--codex-layout` 全部通过，packaged=true、fixture=true、usedRealModel=false，无渲染异常，正常关闭窗口并删除临时目录；见证据目录 `package/build.json` 与 `packaged/result.json`。

保护安装器已从 `20261126102433` 更新正式应用，状态 passed／verified。392 条消息、176 条分工、配置、知识与附件摘要一致；activeOrUnconfirmed=0、databaseQuickCheck=ok。主进程和原生宿主正常运行，旧 App 留在 `/Users/dragonfly/.Trash/Dravion-model-catalog-tabs-20261126/` 可恢复。见[安装回执](../reports/assets/2026-11-26-model-catalog-tabs/installation.json)。未提交或推送，保留已有并行改动。

<a id="summary-panel-launcher-20261126"></a>

## 2026-11-26 摘要与右栏内容选择

本轮细化 R29／R65／R82／R96，依据用户的两张 Codex 截图修订原默认文件页与加号弹菜单行为。摘要位于右上角展开按钮左侧；菜单提供更改、来源、子智能体和查看全部。首次展开进入四卡片选择页，选择后生成内容标签，加号返回同一选择页。报告见[摘要与右栏选择](../reports/2026-11-26-summary-panel-launcher.md)。

实现复用原 PanelTabs、SidebarPopoverMenu、文件预览、浏览器、SideChat 和 PTY。launcher 只改变显示，不复制宿主；网页在选择页期间 suspend，返回保留原标签；终端首次选择自动创建一次，单终端隐藏重复工具行，菜单可新建、换目录和关闭，重开标签不丢 PID，关闭最后 session 不自动重建。子智能体按 routeParentID 与当前频道投影，归档侧聊不会被默认线程重新补回。

聊天专项 `npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts` 为 48 文件、785 项通过，3.16 秒；类型检查与生产 UI／宿主 JS 构建通过。`npm run verify` 在 36.484 秒退出 0，149 文件通过、3 跳过，1,997 项通过、10 跳过，测试使用 60 秒硬超时。初次架构清单过期，执行 `npm run architecture:snapshot` 后通过，失败回执保留。证据根目录 `docs/reports/assets/2026-11-26-summary-panel-launcher/` 含 `chat-tests.json`、`typecheck.txt`、`build-ui.txt`、`verify.json`、`verify.txt` 与 `initial-verify.json`。

真实隔离窗口三组通过：`--panel-launcher` 的 `window-launcher-final`，`--content-workspace` 的 `window-files`，`--right-panel` 的 `window-panel-r3`。各自 `result.json`、`runner-phase.json`、`fixture-cleanup.json` 记录运行、源码指纹与清理；均 fixture=true、usedRealModel=false。核心选择页、内容工作区和完整右栏达到诊断阶段耗时分别为 5.008／18.682／15.947 秒。选框实际 50px、卡片 88px，浅深色和 760px 窄窗无顶栏重叠；18 次内容切换下一帧选中。

文件工作区通过真实产物搜索、重复标签去重、来源打开文件、更改轮次进入冻结差异、代码刷新、PDF、图片和 70 MiB 超限快照场景。完整右栏保留真实回环网络记录、PTY 环境、翻译失败恢复、键盘导航、跨页与草稿回归。首轮测量发生在展开动画中，后续等待实际宽度稳定；旧套件翻译和网络标题定位过期已修，原失败轮次仍保留，未作为成功证据。

签名包 `20261126102433` 在 168.021 秒完成构建，4,341 个输入前后一致，组合 SHA-256 `9abf545031d291232336de34cdffe060c7ac98288cd2290103f3c05afa04d1d1`。ASAR `a271b609b74e6d58f3bce6cef149669f01044dd8707703f32c7eb50460db2358`，原生宿主 `e3097a3df6d2504ed371ab7fce25486825a902122db8020fd7b929d4488ce80b`，严格签名通过，见[构建回执](../reports/assets/2026-11-26-summary-panel-launcher/package/build.json)。包内选择页专项已通过，[结果](../reports/assets/2026-11-26-summary-panel-launcher/packaged-launcher/result.json)为 packaged=true、fixture=true、usedRealModel=false。

包内文件工作区与完整右栏依次在 24.486／20.416 秒通过，见[回归回执](../reports/assets/2026-11-26-summary-panel-launcher/release-gates.json)。三组实际包内测试均无渲染异常或未预期服务错误，均未调用真实模型；[清理复核](../reports/assets/2026-11-26-summary-panel-launcher/package-cleanup-review.json)确认隔离端口、目录回收。

保护安装器已从 `20261126094201` 更新到 `20261126102433`，状态 passed／verified；392 条消息、176 条分工、配置、知识与附件摘要全部一致，activeOrUnconfirmed=0、databaseQuickCheck=ok，主进程与原生宿主正常且无调试参数。旧应用移入废纸篓可恢复，候选副本删除，见[安装回执](../reports/assets/2026-11-26-summary-panel-launcher/installation.json)。本轮未修改模型等级、账号、DNS／IPv6 保护、调度或业务数据，未提交、推送或新增工作树。

正式安装包 [installed/result.json](../reports/assets/2026-11-26-summary-panel-launcher/installed/result.json) 再次通过完整选择页专项；严格代理仍为 revision=2、strictProxy=true、mode=proxy，出口与此前 7890 配置相同。[最终核对](../reports/assets/2026-11-26-summary-panel-launcher/final-review.json)检查安装签名、ASAR、4,341 个源码输入、报告链接与全部隔离窗口、终端和调试端口清理。

<a id="network-egress-protection-20261126"></a>

## 2026-11-26 网络出口与 DNS／IPv6 保护

本轮细化 R18／R29／R77／R82。严格代理统一要求指定 IP 上游，外部目标忽略 PAC、NO_PROXY 和直连规则，故障停止；开启或切换严格出口时关闭受管旧外部连接，取消中的 PAC 请求不得恢复直连。Chromium 阻止外部 DNS、禁用 QUIC 与非代理 WebRTC UDP；Node 与 Swift Claude 启动路径拒绝 settings.env 网络覆盖，保留认证、TLS 和已运行调用。实现与范围见[交付报告](../reports/2026-11-26-network-egress-protection.md)。

针对性四文件 83 项、组件三文件 26 项通过；Swift ClaudeProxyTests 四项通过，含参数场景，测试进程 60 秒硬超时。类型检查、生产构建和 `npm run verify` 通过，整仓 149 文件通过／3 跳过，1,997 项通过／10 跳过，40.809 秒。证据根目录为 `docs/reports/assets/2026-11-26-network-egress-protection/`，包含 `targeted-final.txt`、`renderer-tests.txt`、`native-final.txt`、`verify.json` 和 `verify.txt`。

真实 Electron 45.1.0／Chromium 156.0.8078.49 使用合成域名和本机代理，DNS 任务 0、直连 STUN UDP 0，页面经代理成功，QUIC 关闭；[探针](../reports/assets/2026-11-26-network-egress-protection/chromium-egress-final.json)未请求公网或模型，临时资源已清理。仅响应头方案曾出现 27 个 DNS 事件，诊断保留且最终方案已替换。真实 Claude CLI 2.1.319 向本机哨兵发送 `CONNECT api.anthropic.com:443`，测试使用假凭据、上游转发 0 次，见[CLI 回执](../reports/assets/2026-11-26-network-egress-protection/claude-cli-proxy.json)。

当前已有 7890 代理 TCP 与 CONNECT 200；通过实际 NetworkService 的严格路由，Anthropic 无凭据请求返回 401（748ms），官方文档返回 200（990ms），TLS 正常，无模型调用。官方网络、停用说明及 Electron 解析参数已经同一代理读取核对；未构造 IP 信誉分数或免封承诺。相关证据为 `configured-proxy-check.json`、`live-egress.json`、`reference-via-proxy.json`。

签名包 `20261126094201` 构建 405.681 秒，4,336 个输入一致，组合摘要 `263eddb64e59a1dbcb75db69b902815f3a5e4663d8e348d6615027e3f876c967`；ASAR `0d25ca3878c44cf7baf75806ffe687eaa131f40633818381de432ff05341c235`，原生宿主 `0814620a81da896619b3739f66ac82ce7786df79698d5170f0b391ff49b25298`。包内设置 17.619 秒、网络 16.997 秒通过，packaged=true、fixture=true、usedRealModel=false；严格模式保存、重开、域名代理拒绝、深浅色通过，见[包内回执](../reports/assets/2026-11-26-network-egress-protection/release-gates.json)。

保护安装器从 `20261126091019` 更新，状态 passed／verified，392 条消息、176 条分工与业务数据摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok，主进程与原生宿主正常且无调试参数。旧应用移入废纸篓，候选副本删除。随后通过正式 UI 开启严格代理，普通及 Claude 均沿用 `127.0.0.1:7890`；切换页面后仍显示已保存，磁盘 revision=2、strictProxy=true、mode=proxy。见[安装](../reports/assets/2026-11-26-network-egress-protection/installation.json)、[启用](../reports/assets/2026-11-26-network-egress-protection/installed-activation.json)及[最终复核](../reports/assets/2026-11-26-network-egress-protection/final-review.json)。未修改系统 DNS、IPv6、外部代理程序或凭据，未提交或推送。

<a id="bot-scoped-tabs-20261126"></a>

## 2026-11-26 顶部会话按 Bot 隔离

本轮按用户修订细化 R18／R28／R66／R96。原顶部将所有 Bot／群聊的已打开标签一起呈现；现在在 `ConversationTabsWorkspace` 中按当前 owner kind 与 owner ID 投影条目，渲染、键盘、关闭邻项及最后一个标签保护共用该集合。保存记录和原线程状态不变，不新增选择状态；旧混合记录兼容，各 Bot 的标签、选中会话与草稿切回时恢复。

修复前新增三项回归失败，修复后标签／历史／恢复 29 项通过（0.822 秒）；全量聊天界面 47 文件、780 项通过（4.859 秒）。共享群聊接口变化造成原消息反馈 mock 缺少声明，补齐测试隔离接口后通过。最终类型检查 4.865 秒、构建 20.181 秒。首次类型检查因并行代理代码修改中的未定义符号失败，保留原记录。证据见[专项](../reports/assets/2026-11-26-bot-scoped-tabs/unit/result.json)、[回归](../reports/assets/2026-11-26-bot-scoped-tabs/ui-regression-complete/result.json)和[构建](../reports/assets/2026-11-26-bot-scoped-tabs/build-final/verification.json)。

[实际窗口](../reports/assets/2026-11-26-bot-scoped-tabs/window-final/result.json)验证 Claude／Codex 各自两条会话、跨 Bot 草稿恢复、配置保持、运行中创建、回复归属、私人 Bot／群隔离、重载、历史恢复与键盘导航。浅深色及 1280／980／760px 检查通过，活动标签自动滚入视野且页面无横向溢出。初次重载测试仍按全局标签数量断言，现已按原私人助手启动入口选择 Bot 后验证恢复，未改启动行为。

整库前两次分别在 Codex 子进程启动、OpenCode 取消即时检查失败；未修改这些用例。现有分组入口以 4 worker 执行全部检查：边界、许可、架构、清理、类型通过，第一组 1,091 项通过／1 项跳过（19.720 秒），第二组 915 项通过（33.917 秒），每进程组 60 秒硬上限。见[整库复验](../reports/assets/2026-11-26-bot-scoped-tabs/repository-bounded/verification.json)。网络代码稳定后再次类型检查 3.587 秒通过；[最终分组复验](../reports/assets/2026-11-26-bot-scoped-tabs/repository-final/verification.json)仍为 2,006 项通过／1 项跳过，两组分别 21.889 秒和 44.643 秒。

正式安装版 `20261126102433` 已包含本次修复，复用共享任务已验证的签名包，没有重复替换。4,341 个输入构建前后一致，源码摘要 `9abf545031d291232336de34cdffe060c7ac98288cd2290103f3c05afa04d1d1`；ASAR `a271b609b74e6d58f3bce6cef149669f01044dd8707703f32c7eb50460db2358`，原生宿主 `e3097a3df6d2504ed371ab7fce25486825a902122db8020fd7b929d4488ce80b`。[共享构建](../reports/assets/2026-11-26-summary-panel-launcher/package/build.json)与[安装回执](../reports/assets/2026-11-26-summary-panel-launcher/installation.json)通过，业务数据摘要保持，旧应用备份保留。

该正式版本的[会话专项](../reports/assets/2026-11-26-bot-scoped-tabs/installed-final/result.json)在 27.808 秒通过，[包身份记录](../reports/assets/2026-11-26-bot-scoped-tabs/installed-final/bundle-verification.json)确认测试前后安装内容不变。两次单独打包分别被源码变化和共享原生构建记录变化拦截，均未安装；失败日志保留，首轮候选已清理。首次正式包验收期间发生并行安装，另行最终版本验收，无需从旧记录推断包身份。源码、签名、安装与调试清理见[交付复核](../reports/assets/2026-11-26-bot-scoped-tabs/delivery-review.json)，代码、截图及复核步骤见[交付报告](../reports/2026-11-26-bot-scoped-tabs.md)。

<a id="network-live-usage-20261126"></a>

## 2026-11-26 额度读取状态与网络实时用量

本轮对应 R29／R77／R78／R82／R96。账号刷新与客户端历史扫描分开；历史读取限时 30 秒、账号来源限时 20 秒，旧读数、迟到回执及重试遵守同一请求身份。网络工具增加当前会话 Token 二级导航，沿用原账本展示供应商、API 来源／类型、模型和四项 Token；回执未知保持未知，最终覆盖部分结果。

网络栏独立记忆宽度，默认 360px。Muyu 2.0.5 的行间距、字体和浅深色参数已测量，官方 Geist 1.8.2 与参考字体摘要相同。续验已通过 CUA 操作实际 Muyu 窗口，修正折叠行高为 39px、次行 11px／16px、字距 0.16px 与详情 4px／12px 间隔；增加独立 24px 标记按钮，关闭重开重置展开。参考截图去除用户内容，组件参数和交互已核对，不宣称整窗零像素差异。

最终专项 234 项通过，桌面类型检查和构建通过；整库复验 1,995 项通过、1 项跳过。隔离 Electron 验证真实回环代理／直连、合成动态 Token、当前会话、窄栏、浅深色、键盘、隐藏暂停与清理。首次 DSH 夹具空 PID、代理夹具及深色样式失败记录保留。代码、永久截图与详细边界见[交付报告](../reports/2026-11-26-network-live-usage.md)。

前轮签名候选 `20261126024745` 构建及包内专项通过，4,335 个输入摘要为 `4bfe1cc8c701afdc9f89d23ff00f141bb1c9d95139dedc11719716ff0100379a`。安装前另一任务已更新正式包为 `20261126024559`，保护检查中止重复替换；核对两包源码完全相同后复用正式包，[安装版专项](../reports/assets/2026-11-26-network-live-usage/installed/result.json)通过。共享安装回执为 passed／verified，业务数据摘要保持，严格签名与清理见[前轮交付复核](../reports/assets/2026-11-26-network-live-usage/shared-package-review.json)。

实际窗口续验宿主 149 项、网络界面 25 项、账号界面 49 项通过；最终类型检查 2.106 秒、构建 19.225 秒，整库复验 36.681 秒通过（1,995 项通过、1 项跳过）。修正后的[窗口专项](../reports/assets/2026-11-26-network-live-usage/gui-window/result.json)覆盖实测布局、标记键盘交互、展开重置、实时更新及进程清理；本次安装状态以[报告](../reports/2026-11-26-network-live-usage.md)为准。

续验签名包 `20261126091019` 已正式安装，[包内](../reports/assets/2026-11-26-network-live-usage/gui-packaged/result.json)与[安装版](../reports/assets/2026-11-26-network-live-usage/gui-installed/result.json)专项通过。构建 162.116 秒、4,335 输入一致，源码摘要 `5712cafdfc5562f3178d1e2666807cee146c8bb8cdaf15bf67315de7e0cc04a7`；ASAR `b43a45a88f65e69ab8dda9fe4f6523527632c07650c2944f710e18a8b211b512`，原生宿主 `2e3e3cc0003df6d6ede2046c40a6aa039c813936f265b5667cdc9f5600b1fdf6`，严格签名通过。

[安装回执](../reports/assets/2026-11-26-network-live-usage/gui-installation.json)为 passed／verified，392 条消息、176 项分工及配置、知识、附件摘要保持，旧版备份保留，额外候选移除。参考私有资源和原始截图已删除，永久证据只保留脱敏裁切。源码、安装身份、报告链接及所有本次调试资源的清理见[最终复核](../reports/assets/2026-11-26-network-live-usage/gui-delivery-review.json)。

<a id="sidebar-tabs-20261126"></a>

## 2026-11-26 侧栏统一标签与二级工具栏

本轮对应 R29／R65／R82／R96。原右侧栏仅持有一个 tab 字段，文件预览另外维护 entries／active；现将工具与文件集中到同一打开列表和 activeID，文件内容从该列表投影。重复打开去重，关闭后台项不改当前选择，关闭当前项切换相邻项，最后一项关闭时收起；切换和收起保留已打开内容，当前会话变化同步移除旧文件与轨迹，拒绝旧会话回调。

顶部复用原 PreviewTabs 结构，迁为 PanelTabs：32px 标签、8px 圆角、中性选中背景、悬停／选中显示关闭按钮与紧邻的加号；二级工具栏保留在下方。侧聊去掉重复标题与内部关闭按钮，关闭统一走标签入口。终端仅在焦点不属于顶部标签栏时自动聚焦，修复真实窗口键盘切换被 xterm 抢走的问题。

本机 REA 6.8.0 inspect-artifact 与 Craft Anything 0.6.1 js_app_map 完成静态核对；CUA 拒绝操作 com.openai.codex，研究仅证明截图及静态状态模型，没有把静态结果当作全部运行时行为。私有实现仅保留本机临时目录，共享证据为[摘要](../reports/assets/2026-11-26-sidebar-tabs/reference/study.json)与顶部裁切。

最终专项 14 项测试通过（0.347 秒）；相关界面套件 45 文件、699 项通过（2.680 秒）。桌面类型检查 1.933 秒、完整 UI／宿主构建 16.626 秒；整仓验证通过 1,968 项、跳过 1 项（30.352 秒）。首次整仓检查因新增源码导致架构清单过期，按规则生成新清单后重跑通过。[专项](../reports/assets/2026-11-26-sidebar-tabs/final-unit.log)、[界面](../reports/assets/2026-11-26-sidebar-tabs/ui-regression.log)、[构建](../reports/assets/2026-11-26-sidebar-tabs/build/verification.json)与[整仓](../reports/assets/2026-11-26-sidebar-tabs/repository-current/verification.json)保留原始输出。

真实 Electron 窗口验证标签去重、后台关闭、相邻切换、Home／End／方向键／Delete、真实 PTY 状态保留与浏览器挂起恢复。18 次快速切换下一帧完成，最终窗口最长 7.1 毫秒；360px 侧栏标签可见宽度 271px、内容 389px，选中项和“＋”均可见。浅深色、减少动态效果、900px／760px 窗口、无异常和清理均通过。[窗口回执](../reports/assets/2026-11-26-sidebar-tabs/window-panel-final/result.json)与[几何测量](../reports/assets/2026-11-26-sidebar-tabs/window-panel-final/right-panel-geometry.json)记录细节。

文件验收覆盖真实 Markdown／PDF、源码模式与筛选、当前文件及冻结差异、70 MiB 项目快照不完整时的读取，以及切换会话清理隐藏标签。侧聊验收覆盖两侧独立草稿、切换／收起后保留、队列移转、续发、重载和群聊，合成执行器共 5 次调用，无在线推理。[文件](../reports/assets/2026-11-26-sidebar-tabs/window-files-fixed/result.json)、[侧聊](../reports/assets/2026-11-26-sidebar-tabs/side-chat-current/checks.json)及各自 cleanup 记录证明隔离进程和数据已清理。

最终候选复用统一签名包 `20261126005352`，4,309 个输入的组合 SHA-256 为 `3cb012703b3da899d3c3be7a80624dab2760504707aaf90363c17da7c2e94b95`，构建前后与本轮当前输入一致。严格签名通过，包内[侧栏](../reports/assets/2026-11-26-sidebar-tabs/packaged-panel/result.json)与[文件](../reports/assets/2026-11-26-sidebar-tabs/packaged-files/result.json)专项均通过，[复用记录](../reports/assets/2026-11-26-sidebar-tabs/shared-package-review.json)关联构建和来源清单。首个候选因构建期间三个输入发生并行修改而被拒绝，未安装；[拒绝记录](../reports/assets/2026-11-26-sidebar-tabs/package/rejected.json)保留失败原因。

统一安装器将 `20261126001339` 更新为 `20261126005352`，passed／verified，390 条消息、175 条分工及配置／知识／附件摘要均保持，activeOrUnconfirmed=0、databaseQuickCheck=ok。正式应用与宿主正常运行，无调试参数；旧版保留，额外候选副本已移除。[安装回执](../reports/assets/2026-11-26-conversation-tabs/installation.json)、本轮[安装版侧栏专项](../reports/assets/2026-11-26-sidebar-tabs/installed-panel/result.json)和[交付复核](../reports/assets/2026-11-26-sidebar-tabs/delivery-review.json)提供可追溯记录。

早期失败证据保留：`dev-panel` 发现终端焦点问题后修复；`dev-panel-fixed` 验收把收起后的 1px 边界误判为未收起，并受开发热更新影响，改为固定编译产物；`window-files` 沿用旧“全部 tablist 消失”断言，修订为等待隐藏文件标签真正清理；`side-chat-final` 依赖旧头像自动弹设置行为，已按并行任务的新入口修订。交付说明见[报告](../reports/2026-11-26-sidebar-tabs.md)，最终安装状态以报告及安装回执为准。

<a id="sent-translation-20261125"></a>

## 2026-11-25 发送译文在气泡下方显示

本轮细化 R29／R82／R96，按用户目标图将已发送译文移到原文气泡后、消息操作行前。私聊 ChatView 和群聊 GroupView 共用 SentTranslation，12px 灰色文字、12px 翻译图标、4px 气泡间距，右边缘一致；去掉 details 折叠行。长译文保留换行及连续字符折行，原文复制、悬停操作、翻译开关与发送业务保持。见[报告](../reports/2026-11-25-sent-translation.md)。

已有翻译界面测试 55 项通过（1.360 秒）、类型检查通过（2.172 秒）、构建通过（18.406 秒）。整仓 verify 34.383 秒，1,958 项通过、10 项跳过。[界面](../reports/assets/2026-11-25-sent-translation/translation-tests.json)、[类型](../reports/assets/2026-11-25-sent-translation/typecheck.json)、[构建](../reports/assets/2026-11-25-sent-translation/build.json)、[整仓](../reports/assets/2026-11-25-sent-translation/repository.json)均保留原始输出。

开发版窗口最终验收 20.727 秒通过，[回执](../reports/assets/2026-11-25-sent-translation/window-stable/result.json)及[几何测量](../reports/assets/2026-11-25-sent-translation/window-stable/translation-geometry.json)记录七种状态。短原文气泡 60×45px；译文高 18px，气泡下方间距 4px；850px 窄窗下长译文正文与气泡右边缘均为 x=821。实际悬停、复制到系统剪贴板并恢复原内容、刷新历史与群聊均通过，未调用在线模型。

早期验收失败保留为证据：隔离预览按设计拒绝外部翻译服务；测试改用临时工作区持久化译文样例。随后修正验收脚本的悬停时机、快照刷新和窗口尺寸固定，未更改这些业务规则。失败记录分别位于 [window](../reports/assets/2026-11-25-sent-translation/window.json)、[window-fixture](../reports/assets/2026-11-25-sent-translation/window-fixture.json)、[window-hover](../reports/assets/2026-11-25-sent-translation/window-hover.json)、[window-bounds](../reports/assets/2026-11-25-sent-translation/window-bounds.json)，每轮隔离进程和目录均已清理。

2026-11-26 签名包版本 `0.1.0 / 20261126001339`，构建 339.281 秒，严格签名通过。4,301 个输入在构建前后保持一致，组合摘要 `3e777465d069494662898a74464528ef21562fba327b6d7abb62981dba54a5d8`。ASAR 摘要 `9c5bab349a274de7583cd1d6d431475fcf98d7e8994bc80e21ab415b3e117f0b`，原生宿主 `1158737388168fe0e6f3bde2bff7ebe0ce01202e2e8b275efb98dccaf50bd39d`。[构建记录](../reports/assets/2026-11-25-sent-translation/package/build.json)与前后输入清单保留。

签名包窗口 25.724 秒、正式安装版窗口 21.885 秒通过；[包内](../reports/assets/2026-11-25-sent-translation/packaged/result.json)和[安装版](../reports/assets/2026-11-25-sent-translation/installed/result.json)均运行同一组验收。安装器将 `20261125234557` 替换为 `20261126001339`，status=passed、phase=verified；390 消息、175 分工及配置／知识／附件摘要一致，activeOrUnconfirmed=0，databaseQuickCheck=ok。正式应用和宿主正常运行且无调试参数，旧版移入独立废纸篓目录，额外构建副本已移除。[安装回执](../reports/assets/2026-11-25-sent-translation/installation.json)保留完整证据。

[交付复核](../reports/assets/2026-11-25-sent-translation/delivery-review.json)检查安装身份、源码、签名、报告链接与本轮所有隔离进程／端口／目录。已有改动保留，未提交或推送。

<a id="claude-image-input-20261126"></a>

## 2026-11-26 Claude 图片发送与附件信息完成记录

本轮对应 R29／R82／R96。修复前通用能力与原生调用均只接受 Codex 图片参数，Claude 执行器只把 prompt 作为纯文本 stdin。现已为原生 Claude CLI 和订阅账号执行器接入 stream-json 用户消息，图片内容以 base64 输入；沿用已冻结的路径、大小和 SHA-256 校验，不增加员工可访问目录。界面显示 PNG／PDF 与文件大小同一行，预览和移除逻辑保留。

发送宿主的首轮 81 项测试、原生协议的 3 项测试（10 个参数用例）、附件边界的 1 项测试（Claude／Codex 两个参数用例）、类型检查与构建均通过，证据位于 `docs/reports/assets/2026-11-26-claude-image-input/unit/` 和 `build/`。本机官方 Claude CLI 2.1.319 经过真实原生宿主，向隔离回环接口发送两轮图片；新建与续接均返回终态，接口收到的图片字节与输入摘要一致，变化后的图片被拒绝且未触发第三次 API 请求。见[协议回执](../reports/assets/2026-11-26-claude-image-input/protocol-verified/native-cli.json)。

最后一轮专项验证通过宿主 370 项、模型菜单 127 项、输入工作区 12 项测试，整仓验证通过 1,968 项、跳过 1 项，见[专项](../reports/assets/2026-11-26-claude-image-input/chat-regression/verification.json)与[整仓](../reports/assets/2026-11-26-claude-image-input/repository/verification.json)。开发窗口 19 项检查通过，其中本轮附件 5 项验证 PNG／PDF 元信息同一行、浅深色和窄窗布局、预览与移除、纯图片单次提交和历史图片；[回执](../reports/assets/2026-11-26-claude-image-input/ui-final/result.json)与[元信息矩形](../reports/assets/2026-11-26-claude-image-input/ui-final/attachments-checks.json)固定结果，隔离进程与数据已清理。

最终复用同工作区翻译任务的签名包 `20261126001339`，4,301 个输入与本轮已验收源码完全一致，摘要 `3e777465d069494662898a74464528ef21562fba327b6d7abb62981dba54a5d8`。安装版 ASAR 为 `9c5bab349a274de7583cd1d6d431475fcf98d7e8994bc80e21ab415b3e117f0b`，原生宿主为 `1158737388168fe0e6f3bde2bff7ebe0ce01202e2e8b275efb98dccaf50bd39d`。安装记录 passed／verified，原数据摘要全部一致；[独立复核](../reports/assets/2026-11-26-claude-image-input/installation-review.json)确认严格签名和当前源码。

正式安装版 `/Applications/Dravion.app` 的 19 项窗口检查通过，图片元信息同一行且无额外标签边框，浅深色、窄窗口、预览／移除、纯图片单次提交及刷新历史通过；[窗口回执](../reports/assets/2026-11-26-claude-image-input/installed-ui/result.json)记录 packaged=true、fixture=true。正式原生宿主对本机官方 Claude CLI 的两轮回环请求再次核对图片字节和续接身份，变更后的附件被拒绝，见[安装版协议回执](../reports/assets/2026-11-26-claude-image-input/installed-protocol/native-cli.json)。[最终交付记录](../reports/assets/2026-11-26-claude-image-input/delivery.json)包含清理和数据保留结果，用户入口为[报告](../reports/2026-11-26-claude-image-input.md)。

<a id="deepseek-effort-20261125"></a>

## 2026-11-25 DeepSeek 思考等级修复记录

本轮细化 R67／R82／R88／R96。DeepSeek 官方 Anthropic 精确接口和已确认模型使用官方原生 low／high／max；当前配置绑定的供应商目录元数据优先，旧缓存缺字段使用已核对能力表，明确空数组不补值。供应商显示名、第三方代理或未知别名均不推断。原保存、新建和续接调用不变，medium／xhigh 不列作独立档位。

原模型接口解析只保留 ID 和名称，现在保留并校验 effort.supported_levels，同时保护凭据反射边界。空等级列表提供具体状态说明，隐藏无效滑条；未知和失败可刷新，不静默修改旧等级。浅深色及安装验收状态见[报告](../reports/2026-11-25-deepseek-effort.md)。

自动证据为界面 127 项、宿主与投影 164 项、原生 40 项通过；实际 Claude CLI 2.1.319 对本机模拟 API 分别发送 low／high／max，三个请求无参数映射。整仓 1,955 项通过、10 项跳过，38.819 秒；前端构建 22.712 秒。当前 Release 宿主实际窗口 23.168 秒通过，实际供应商元数据请求 0.178 秒返回两个模型，全局选择保持。完整命令、原始日志、失败与清理保留在 `docs/reports/assets/2026-11-25-deepseek-effort/`。

签名包 0.1.0／20261125234557 构建 139.065 秒，4,297 输入一致，组合摘要 `83e15e595ecc8539457fe642cce623c71023f8105fe78e7e0a834dde519060d9`。ASAR `50390d247da17cd67c8c42115603ce38120507500de4a8be3364d824d6e95cbd`，原生宿主 `fa44bcc399561abd0a4208e8033b6663561ba8d5d1dba9a4e6137f0f1450540a`；严格签名、包内窗口 30.124 秒通过。原安装器把 20261125231004 更新为本轮版本，390 消息／175 分工、配置、知识、附件摘要保持，activeOrUnconfirmed=0，数据库正常；旧版在独立废纸篓目录，额外构建副本已清理。没有提交或推送。

实际安装版最终完整窗口 22.841 秒通过，首轮鼠标拖动未提交的失败证据保留；同样代码重验通过，未绕过交互。最终审计核对安装身份、严格签名、当前输入、报告链接和所有夹具的进程／端口／临时目录，见 `docs/reports/assets/2026-11-25-deepseek-effort/delivery-review.json`。

<a id="composer-text-overlap-20261125"></a>

## 2026-11-25 输入框文字重影修复记录

本轮细化 R29／R82／R96。安装版输入“你好”可稳定复现两层文字：Claude 聊天规则给原生 textarea 设置了非透明颜色，同时外层 4px／8px 内边距使高亮镜像位置偏移。删除颜色覆盖，将内边距交给原输入与镜像同步逻辑，使用原颜色变量维持文字、光标和选区；不改 MentionTextarea、思考等级条或模型逻辑。

[复现测量](../reports/assets/2026-11-25-composer-text-overlap/before/composer-text-dark-wide.json)记录原点差 8px／4px。修复后浅深色、中英文、Shift+Enter、多行滚动、@ 菜单高亮、CDP 输入法组合与提交、强制对比模式以及 Codex 输入均通过，输入层保持透明，镜像与输入原点、尺寸、字体和滚动值一致。原生窗口缩放 125%／150% 仍一致，[13 项窗口检查](../reports/assets/2026-11-25-composer-text-overlap/window-zoom-2/result.json)通过，隔离进程正常退出并删除工作区。

桌面类型检查 2.133 秒、构建 17.994 秒通过，[回执](../reports/assets/2026-11-25-composer-text-overlap/build/verification.json)。聊天渲染 45 文件、695 项测试通过，耗时 7.655 秒，[回执](../reports/assets/2026-11-25-composer-text-overlap/renderer-tests.json)。整仓首次 33.454 秒完成，1,963 项通过、1 项跳过、1 项失败：并行模型选择改动增加 effortNote，而原完整对象断言尚未同步，[原始记录](../reports/assets/2026-11-25-composer-text-overlap/repository/verification.json)。单测和窗口均保持 60 秒硬超时。

并行任务同步了模型测试后，整仓复验 44.879 秒通过，[回执](../reports/assets/2026-11-25-composer-text-overlap/repository-final/verification.json)。模型控件 127 项回归也通过，[回执](../reports/assets/2026-11-25-composer-text-overlap/model-regression.json)。首份候选包因构建期间五个模型相关源码文件变化而拒绝安装，[拒绝记录](../reports/assets/2026-11-25-composer-text-overlap/package/rejected.json)。

最终复用并行模型等级任务的稳定包 `0.1.0 / 20261125234557`，构建耗时 139.065 秒，4,297 个输入构建前后保持一致，组合 SHA-256 `83e15e595ecc8539457fe642cce623c71023f8105fe78e7e0a834dde519060d9`。本轮五个修复与验证文件均与包的源码摘要一致，[构建](../reports/assets/2026-11-25-composer-text-overlap/shared-build.json)和[输入核验](../reports/assets/2026-11-25-composer-text-overlap/shared-package-inputs.json)保留。

已安装到正式路径，ASAR `50390d247da17cd67c8c42115603ce38120507500de4a8be3364d824d6e95cbd`，原生宿主 `fa44bcc399561abd0a4208e8033b6663561ba8d5d1dba9a4e6137f0f1450540a`。本轮独立严格签名及摘要核对通过，安装前后 390 条消息、175 项分工、配置、知识与附件一致，数据库检查 ok，[安装记录](../reports/assets/2026-11-25-composer-text-overlap/shared-installation.json)。

对正式安装路径重跑 [13 项窗口验收](../reports/assets/2026-11-25-composer-text-overlap/installed/result.json)全部通过，浅深截图已查看；九份测试清理记录对应进程均已退出、隔离目录均已删除，[最终核验](../reports/assets/2026-11-25-composer-text-overlap/delivery.json)。整仓复验为 1,964 项通过、1 项跳过。全部 UI 操作均在隔离工作区，没有在线推理或真实聊天测试写入，未提交或推送。可读入口为[报告](../reports/2026-11-25-composer-text-overlap.md)。

<a id="model-picker-motion-20261125"></a>

## 2026-11-25 模型选择响应与动画修复记录

本轮细化 R29／R67／R82／R88／R96。模型目录刷新原先禁用全部选择，重开还会重复读取实例；现在已有目录即时可用，自动读取按连接／供应商在菜单实例内限频 30 秒，手动重试保留。宿主仍验证实际选择，原生等级兼容、权限确认、忙碌时后续生效、保存失败恢复和 CCS 全局配置边界保持。

保留用户确认的粗蓝色思考状态条，弹层入场 140 毫秒，卡片／列表高度与透明度过渡 160 毫秒；反向切换读取正在显示的高度及透明度，减少动态效果时关闭。初验的固定 flex 导致高度不变化，现已修复，正反各 18 个不同高度；取消只处理明确的 Animation AbortError，其他异常仍显现。

定向 5 文件、125 项通过，[回执](../reports/assets/2026-11-25-model-picker-motion/tests-final.json)；类型 2.018 秒、构建 18.396 秒通过，[构建](../reports/assets/2026-11-25-model-picker-motion/build-motion/verification.json)；整仓 37.016 秒通过，[验证](../reports/assets/2026-11-25-model-picker-motion/repository/verification.json)。测试命令保持 60 秒硬超时，修复前 3 项明确失败及动画中途失败记录保留。

实际 Electron 单入口窗口、慢目录请求期间保存、503 后继续选择、DSH 重载、浅深色、窄窗、原等级条和草稿／附件均通过。首响应 5.5／6.0／6.4 毫秒，帧间隔 P95 为 9.0～9.2 毫秒，没有 50 毫秒以上长任务；[采样](../reports/assets/2026-11-25-model-picker-motion/window-motion/model-menu-motion.json)、[结果](../reports/assets/2026-11-25-model-picker-motion/window-motion/result.json)、[清理](../reports/assets/2026-11-25-model-picker-motion/window-motion/fixture-cleanup.json)可查。元数据使用隔离接口，无在线模型推理。

签名包与文件预览任务合并验证：两个构建开始时 4,295 个输入、摘要 `2734384ebe75fcd55720fee2fb2b7e1126b497c647f6704326fc1020bb5ee876` 一致，本轮停止重复构建并复用其稳定包。`0.1.0 / 20261125231004` 构建 139.964 秒、严格签名通过；包内控件 9 组检查通过，点击反馈 4.5／3.8／4.6 毫秒，P95 帧间隔 7.4～7.7 毫秒，正反各 21 个高度中间值，无 50 毫秒以上长任务。[包内结果](../reports/assets/2026-11-25-model-picker-motion/packaged/result.json)、[采样](../reports/assets/2026-11-25-model-picker-motion/packaged/model-menu-motion.json)保留。

预览任务已安装，本轮独立确认正式应用匹配验收包：ASAR `b80cc64185b73f46d0c8592ffcc017feab264524bb71c471b9336bea48f5e918`，原生宿主 `6fd5eec38097b89cf230c8d2997be5731f87541beafd8ee8dac1a0c7ae7b8d8a`；390 条消息、175 项分工及配置／知识／附件摘要保持。安装 passed／verified，本轮测试副本和窗口已清理，[交付](../reports/assets/2026-11-25-model-picker-motion/delivery.json)。额外旧三列 `--model-picker` 套件因入口选择器过时超时，未计入通过；当前单入口验收和定向测试均通过。完整状态见[报告](../reports/2026-11-25-model-picker-motion.md)。

<a id="code-file-preview-20261125"></a>

## 2026-11-25 点击文件直接看代码

本轮细化 R29／R65／R82／R96。具体文件点击默认打开当前源码，复用 ArtifactSourceCode 的行号、高亮与复制，顶部提供刷新及“变更”切换；历史差异继续由原 turn.changes 快照权威读取。新增 changed-file 路由严格绑定所选会话与消息，复用真实编辑回执、冻结工作目录、共享路径策略及 serveArtifact 的大小、重定向和只读检查；无 diff 或快照不完整时可读当前文件，不把当前内容称为历史版本。

工作资料默认是紧凑搜索文件列表，阶段、规格和执行计划收进“资料记录”，原计划控制和规格验收业务保留，图片居中预览不变。具体实现、截图与失败记录见[交付报告](../reports/2026-11-25-code-file-preview.md)。

定向界面 30 项、宿主及投影 275 项通过；类型检查通过，最终构建 18.981 秒，整仓验证 29.653 秒、1,955 项通过及 10 项跳过。开发构建完整文件窗口 23.714 秒、冻结差异专项 19.215 秒通过。真实 70 MiB 夹具触发 SNAPSHOT_INCOMPLETE，实际编辑回执无 diff 的 options.ts 仍直接显示源码；跨会话清理、刷新当前文件、冻结历史与浅深色均通过。

回执分别为[界面测试](../reports/assets/2026-11-25-code-file-preview/renderer-tests.json)、[宿主测试](../reports/assets/2026-11-25-code-file-preview/host-tests-fixed.json)、[类型检查](../reports/assets/2026-11-25-code-file-preview/typecheck-final.json)、[构建](../reports/assets/2026-11-25-code-file-preview/build-final.json)、[整仓](../reports/assets/2026-11-25-code-file-preview/repository-final.json)、[文件窗口](../reports/assets/2026-11-25-code-file-preview/window-final/result.json)与[冻结差异](../reports/assets/2026-11-25-code-file-preview/turn-changes/result.json)。全部是隔离数据，没有调用在线模型。共享构建在一次长任务验收期间改变了前端输入，验证器按失败保留回执，签名包单独重验。

最终签名包 `0.1.0 / 20261125231004` 构建 139.964 秒，4,295 输入稳定，组合摘要 `2734384ebe75fcd55720fee2fb2b7e1126b497c647f6704326fc1020bb5ee876`。ASAR `b80cc64185b73f46d0c8592ffcc017feab264524bb71c471b9336bea48f5e918`，原生宿主 `6fd5eec38097b89cf230c8d2997be5731f87541beafd8ee8dac1a0c7ae7b8d8a`，严格签名通过，[记录](../reports/assets/2026-11-25-code-file-preview/package/build.json)。上一轮包在构建期间发生 4 个模型菜单相关输入变化，按规则拒绝交付，[失败记录](../reports/assets/2026-11-25-code-file-preview/package-drift/rejected-build.json)保留。

最终包内文件窗口 29.791 秒、长任务 21.446 秒、阶段与规格 15.465 秒通过；[文件](../reports/assets/2026-11-25-code-file-preview/packaged/result.json)、[长任务](../reports/assets/2026-11-25-code-file-preview/packaged-long-task/result.json)、[资料](../reports/assets/2026-11-25-code-file-preview/packaged-work-evidence/result.json)。实际安装版完整窗口再验 23.724 秒通过，[回执](../reports/assets/2026-11-25-code-file-preview/installed/result.json)。

原安装器已把 `20261125223705` 替换为 `20261125231004`，状态 passed／verified。安装前后 390 消息、175 分工、配置、知识与附件摘要均一致，数据库检查正常，activeOrUnconfirmed=0；主应用和宿主运行且无调试参数。[安装回执](../reports/assets/2026-11-25-code-file-preview/installation.json)保留，旧版移入独立废纸篓目录，没有清空废纸篓。被拒绝包的额外副本已清理；[独立交付复核](../reports/assets/2026-11-25-code-file-preview/delivery-review.json)检查安装身份、当前源码、签名、截图链接与所有隔离进程／端口／目录。保留已有改动，未提交或推送。

<a id="graphite-icon-preview-20261125"></a>

## 2026-11-25 黑灰渐变图标预览阶段记录

本轮细化 R29／R82，按用户先预览再替换的要求完成两版候选、24／32／48／64 像素对照和启动器位置合成图。两版均为 1024×1024 RGBA、四角透明，保留 Dravion D 的轮廓关系；预览已查看，独立渲染浏览器已关闭。

当前安装应用与仓库 ICNS 摘要一致，但用户截图仍为旧标，尚未确定是启动器缓存还是旧应用条目。正式资源未替换，等待用户选定设计后继续安装验证与显示修复；[报告](../reports/2026-11-25-graphite-icon-preview.md)及[验证记录](../reports/assets/2026-11-25-graphite-icon-preview/validation.json)保留证据。

<a id="content-workspace-20261125"></a>

## 2026-11-25 文档右侧工作区完成记录

本轮细化 R29／R65／R82／R96。用户明确确认图片保持居中，文档按 Codex／Muyu 参考图展开到右栏。新增按会话隔离的文件标签状态，复用原分栏、菜单和授权预览，默认以 340px 来源区展示紧凑卡片；文档宽度默认 740px、可拖动，顶部标签 34px、工具条 48px、目录 220px，窄窗口自适应。图片沿用原对话框；历史阶段副本独立，旧文件回执消失后移除标签，最后一个关闭后回到来源。

Markdown 正文／源码切换不重读文件，切换浏览器保留文档状态；文本和 PDF 仍通过精确消息权限读取，关闭时取消请求与回收 Blob。macOS `/var` 与 `/private/var` 的别名只用于已授权回执之间的显示匹配，实际读取保留原路径。来源卡支持完整来源列表，变更工作区保留快照、复制和撤销入口。未加入运行依赖、执行引擎或第二套业务存储。

定向 Vitest 8 文件、69 项通过，1.440 秒；桌面类型检查 2.222 秒、构建 18.265 秒通过。整仓 `npm run verify` 最终 1,952 项通过、10 项跳过，148 文件通过、3 文件跳过，31.315 秒。最初因架构清单过期失败，按原生成脚本更新后通过，没有绕过检查。[专项](../reports/assets/2026-11-25-content-workspace/workspace-tests-final.json)、[类型](../reports/assets/2026-11-25-content-workspace/desktop-typecheck-final.json)、[构建](../reports/assets/2026-11-25-content-workspace/desktop-build-final.json)、[整仓](../reports/assets/2026-11-25-content-workspace/repository-verified.json)均保留完整命令及 60 秒上限。

真实窗口 `content-workspace` 18.175 秒、`right-panel` 17.611 秒、`markdown-layout` 13.122 秒、`long-task` 20.448 秒、`artifacts` 20.551 秒通过，覆盖标签、源码、目录、重复打开、鼠标与键盘分栏、浏览器租约、真实 PTY、翻译即时反馈、浅深色、窄窗、草稿、历史版本和长任务资料。测试使用隔离数据，文件、差异和本地测试实际执行，未调用在线模型。失败脚本与后续成功回执均保留。

`turn-changes` 最终 17.436 秒通过，覆盖真实快照、系统剪贴板复制及恢复、删除重命名、中文空格路径、同名文件历史冻结、群聊与重载。窄聊天卡片现在允许按钮换行，原固定 64px 高度断言改为标题保持单行和内容可见；原差异行高、行号及增删色仍逐项验证。[回执](../reports/assets/2026-11-25-content-workspace/turn-changes-responsive/result.json)保留。

实现、截图与限制见[报告](../reports/2026-11-25-content-workspace.md)。视觉按用户截图实现，未把工具禁止的 Codex 操控或 Muyu 空会话当作已完成的全交互实测。

签名包 `0.1.0 / 20261125223705` 构建 137.977 秒，4,290 个输入稳定，组合摘要 `93cee9e91f72d7a13bc1b16cfa2432dbfe24ad3d676fedd783757cc5aa142f69`；ASAR `7cc7a94f48e0ec34bba00ea662c7859d22c6546c79103dc739e358e11dfc4e5c`，原生宿主 `e4af9ff5b6b9cb6aad7b34bcf24e097621a5917f991919de445285e5204a076c`。严格签名通过，包内文档窗口 25.069 秒、原侧栏窗口 17.929 秒通过，见[构建](../reports/assets/2026-11-25-content-workspace/package/build.json)、[文档](../reports/assets/2026-11-25-content-workspace/packaged/result.json)、[侧栏](../reports/assets/2026-11-25-content-workspace/packaged-right-panel/result.json)。

原安装器已把 `20261125212540` 更新为 `20261125223705`，状态 `passed / verified`，应用和原生宿主已打开，无调试参数。安装前后 390 条消息、175 条分工、配置、知识库及附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；旧应用移入本轮专用废纸篓目录，未清空废纸篓，额外构建副本已移除。见[安装记录](../reports/assets/2026-11-25-content-workspace/installation.json)。

安装版文档窗口再次执行 19.260 秒通过，[实际安装版](../reports/assets/2026-11-25-content-workspace/installed/result.json)使用独立数据而不接入私人会话。最终脚本逐项核对安装身份、严格签名、全部构建输入、报告链接及各轮进程／端口／临时目录清理，见[交付复核](../reports/assets/2026-11-25-content-workspace/delivery-review.json)。没有提交、推送或删除其他任务产物。

<a id="composer-motion-20261125"></a>

## 2026-11-25 发送与翻译切换交互修复记录

本轮细化 R29／R78／R82／R96。工作区快照仅把调度器明确记录的 work:blocked 投影为等待原因，准备执行期间不再填充“等待执行名额”。ChatView 与 GroupView 使用发送标识维持同一气泡 DOM。ComposerTranslation 立即切换视觉目标、串行保存最后意图，实际发送在保存和快照确认后继续；失败、编辑和会话切换不会误发。上游三文件摘要已更新，没有新增运行依赖。详见[报告](../reports/2026-11-25-composer-motion.md)。

旧安装包隔离基线：回车与点击发送分别出现 13 帧、8 帧队列条，气泡均重新挂载；翻译保存人为延迟 500 毫秒时，首次滑块移动为 542.4／545.8 毫秒。修复后首次开发窗口：队列条均为 0 帧，气泡不重新挂载，滑块响应 37.5／24.9 毫秒，输入框高度不变；上述四次采样均未记录到 50 毫秒以上长任务。记录见[基线](../reports/assets/2026-11-25-composer-motion/baseline/composer-motion.json)和[修复测量](../reports/assets/2026-11-25-composer-motion/window/composer-motion.json)。这是隔离交互数据，不代表在线模型推理速度。

`verify-dsh-desktop.py --suite translation` 最终 7 组通过：宿主 235 项、输入环境宿主 36 项、网络宿主 28 项、网络界面 18 项、输入环境界面 12 项、翻译界面 55 项、类型检查；见[记录](../reports/assets/2026-11-25-composer-motion/translation-delivery/verification.json)。会话专项宿主 335 项、界面 678 项与类型检查通过，见[会话](../reports/assets/2026-11-25-composer-motion/conversations-final/verification.json)。构建 19.744 秒通过；整仓 verify 最终 1,961 项通过、1 项跳过、34.840 秒，进程组硬上限均为 60 秒，见[构建](../reports/assets/2026-11-25-composer-motion/build/verification.json)与[整仓](../reports/assets/2026-11-25-composer-motion/repository-final/verification.json)。

真实窗口回归涵盖延迟保存、快速反向点击、保存失败恢复、模型时段阻塞、重载与继续原请求；独立队列脚本覆盖总助手和员工运行中通过回车／按钮新增消息，六次合成调用均按顺序各执行一次。结果见[窗口](../reports/assets/2026-11-25-composer-motion/window-final/result.json)和[排队](../reports/assets/2026-11-25-composer-motion/queue/queue-checks.json)。两个脚本均关闭浏览器和隔离宿主、删除临时数据。

第一次打包被工作区其他预览改动引用的缺失文件 preview-workspace.css 阻塞；没有安装失败包或覆盖现有应用。构建日志和前后来源记录保留在[首次打包](../reports/assets/2026-11-25-composer-motion/package/package.log)。文件补齐后的[合并构建](../reports/assets/2026-11-25-composer-motion/build-integrated/verification.json)通过，但第二次打包因预览源码在构建期间变化被指纹核验拒绝交付，[前后记录](../reports/assets/2026-11-25-composer-motion/package-final/source-after-build.json)保留。用户明确要求等待预览任务完成后再交付，最终状态在下面补记。

最终复用预览任务生成并安装的签名包 `0.1.0 / 20261125223705`，4,290 项构建输入稳定。源码摘要 `93cee9e91f72d7a13bc1b16cfa2432dbfe24ad3d676fedd783757cc5aa142f69`；ASAR `7cc7a94f48e0ec34bba00ea662c7859d22c6546c79103dc739e358e11dfc4e5c`，原生宿主 `e4af9ff5b6b9cb6aad7b34bcf24e097621a5917f991919de445285e5204a076c`。本轮 14 个实现与验证文件逐项匹配构建输入，安装后严格签名及二进制摘要复核通过，见[交付](../reports/assets/2026-11-25-composer-motion/delivery.json)与[构建](../reports/assets/2026-11-25-content-workspace/package/build.json)。

直接对 `/Applications/Dravion.app` 运行最新 `--composer-motion`：14 项全部通过，回车／按钮首气泡 22.2／20.1 毫秒、排队条均 0 帧、气泡均不重挂载；翻译开启／关闭首次运动 38.7／30.7 毫秒，每次均有 22 个中间帧，输入框高度不变。帧间隔 P95 为 8.7～8.9 毫秒，无 50 毫秒以上长任务。浅色 1200px、深色 900px、1200px×125% 均通过输入框命中检查并查看截图；减少动态效果、保存失败回退、真实模型时段阻塞／重载／放行通过。见[安装包窗口](../reports/assets/2026-11-25-composer-motion/window-packaged/result.json)与[测量](../reports/assets/2026-11-25-composer-motion/window-packaged/composer-motion.json)，测试进程组和 fixture 已清理。

预览合并后补验宿主 335 项、界面 689 项及类型检查通过，见[合并回归](../reports/assets/2026-11-25-composer-motion/conversations-integrated/verification.json)。同一签名包的侧栏与翻译样式验收由预览任务完成，见[侧栏结果](../reports/assets/2026-11-25-content-workspace/packaged-right-panel/result.json)。安装由预览任务完成，本轮未再次安装；[回执](../reports/assets/2026-11-25-content-workspace/installation.json)为 passed／verified，390 条消息、175 项分工和配置、知识、附件摘要一致，数据库检查 ok。

<a id="activity-toolbar-20261125"></a>

## 2026-11-25 活动面板工具栏重叠修复完成记录

本轮细化 R29／R65／R82。用户标注的重叠由 ActivityPanel 关闭按钮与固定定位的全局会话侧栏按钮同时占据右上角造成，旧安装包隔离窗口已复现并产生明确失败断言。App 与 DravionExtension 现在共用 chat-panel-selection.activityVisible，活动面板打开时收起会话侧栏、移除全局入口；活动关闭后恢复入口，切入侧边聊天时关闭活动。见[报告](../reports/2026-11-25-activity-toolbar.md)与[修复前结果](../reports/assets/2026-11-25-activity-toolbar/window-before-reproduced/result.json)。

标题行采用正常 flex 布局，标题与按钮组分开，刷新和关闭均为 32×32 CSS 像素、相隔 4 像素，默认背景透明、无边框；保留悬停及键盘焦点反馈。没有调整模型、执行状态、活动数据源或业务数据。原始来源与许可保持，App、ActivityPanel 的上游摘要和自有 shared selection 摘要均已登记。

`node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/inspector.vitest.config.ts`：5 文件、51 项通过，3.474 秒；桌面类型检查 2.391 秒通过。`python3 scripts/verify-dsh-desktop.py --suite desktop-build`：类型 2.857 秒、构建 24.395 秒通过。整仓最终 `npm run verify`：150 文件通过、1 文件跳过，1,959 项通过、1 项跳过，33.004 秒。各进程组硬超时 60 秒，完整命令与结果见报告证据表。

首次整仓与构建并行时，两个已有账户测试的 expect.poll 超时；未修改业务实现或增加阈值。两个文件独立 37 项通过、21.638 秒，随后无并行构建时整仓通过。首次定向复验工作目录不符，以及窗口验收对初始侧栏状态、760px 宽度的错误假设均保留失败记录；按照真实状态和宿主 900px 最小宽度修正脚本，未放宽产品限制。

最终签名包 `0.1.0 / 20261125212540` 用时 165.897 秒，4,281 个输入稳定，组合摘要 `bafc5229f2b6b828168661a5da7beb40f3f80251e295c1eab7b6f7ad1a558049`。ASAR 为 `b8410d6ca934a7f36dd283a656693a3dfb32fe71dc9c232ae49c6ae648e2e436`，原生宿主为 `d8c86ac82ee66a2855d821e691bc7d46d71d8b7f9b60376a84aecc9201312ea7`。首次构建因另一任务修改 smoke-claude-chat.mjs 被输入检查拒绝，未安装；第二次构建保持一致，见[构建](../reports/assets/2026-11-25-activity-toolbar/package-2/build.json)与[拒绝记录](../reports/assets/2026-11-25-activity-toolbar/package/rejection.json)。

实际签名包浅深色各验 1200px、900px 和原生 125% 缩放六组，放大时有效内容宽 720 CSS 像素。两个按钮中心点命中正确、点击区完整、间距 4 像素，无横向溢出；原活动接口刷新返回 200，鼠标和 Tab、Enter 关闭成功，草稿与后续侧栏操作保持。数据与执行器均为隔离夹具，无在线模型调用，真实窗口和测试进程已清理。见[窗口结果](../reports/assets/2026-11-25-activity-toolbar/window-packaged/result.json)、[测量](../reports/assets/2026-11-25-activity-toolbar/window-packaged/activity-panel-checks.json)及报告中的截图。

新版已安装到 `/Applications/Dravion.app` 并启动，[安装记录](../reports/assets/2026-11-25-activity-toolbar/installation.json)为 `passed / verified`，安装版匹配已验收包，无调试参数。388 条消息、174 项分工及配置、知识、附件摘要一致，activeOrUnconfirmed=0、数据库检查 ok。旧版备份保存在本轮废纸篓目录，未清空废纸篓；额外候选副本由安装器清理，保留既有工作区改动，未提交或推送。

<a id="message-focus-outline-20261125"></a>

## 2026-11-25 消息定位描边收紧完成记录

本轮细化 R29／R82／R96，修复导航把 2px 高亮加在整行容器而产生大白框的问题。滚动继续沿用原行锚点，描边改加到 data-chat-bubble，使用 1px／25% 中性色 outline，保留气泡原圆角和阴影；搜索、引用及群聊使用相同入口，1800 毫秒与 effect 清理保持。用户报告见[消息定位描边收紧](../reports/2026-11-25-message-focus-outline.md)。

`npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts focus-message message-position message-navigation` 5 文件、55 项通过，1.468 秒，新增连续跳转清理与计时消失回归；[回执](../reports/assets/2026-11-25-message-focus-outline/focus-tests.json)。桌面类型检查 2.365 秒、构建 25.918 秒通过，整仓验证 148 文件通过、3 文件跳过，1,950 项通过、10 项跳过，32.855 秒；[类型](../reports/assets/2026-11-25-message-focus-outline/desktop-typecheck.json)、[构建](../reports/assets/2026-11-25-message-focus-outline/desktop-build.json)、[整仓](../reports/assets/2026-11-25-message-focus-outline/repository-verify-permitted.json)均保留原命令，硬超时 60 秒。

现有导航脚本 24.834 秒完成，127 次隔离回复，浅深色、800px 窄窗口、历史页、键盘、书签、群聊及等待回复全部通过。深色气泡 175.796875×36px，对应整行 704×64px，描边只在气泡，rowOutline=none、rowShadow=none；[测量](../reports/assets/2026-11-25-message-focus-outline/navigation/focus-dark-1280.json)、[结果](../reports/assets/2026-11-25-message-focus-outline/navigation/checks.json)、[清理](../reports/assets/2026-11-25-message-focus-outline/navigation/cleanup.json)。

真实 Electron Claude 窗口 12.583 秒通过，1440px 浅深色及 850px 窄窗验证 1px／25% 描边、18px 原圆角，附着于 489.09375×45px 气泡而非 726×73px 行。截图及原始测量位于[窗口证据](../reports/assets/2026-11-25-message-focus-outline/window-verified/result.json)，[退出清理](../reports/assets/2026-11-25-message-focus-outline/window-verified/fixture-cleanup.json)确认临时目录删除。没有在线模型调用。

首轮整仓被沙箱拒绝 `ps`，允许进程读取后通过；首轮窗口将已有 `rounded-2xl` 类误判为新增样式，改为核验计算圆角后通过。原失败日志保留，未改产品绕过检查。vendor 原始来源摘要未改，更新 focus-message.ts 与 styles.css 的当前补丁摘要；DOM 测试是仓内新增文件，不列入原始上游文件清单。

签名候选 20261125212418 在 163.947 秒完成，4,281 项输入稳定，源码指纹 `bafc5229f2b6b828168661a5da7beb40f3f80251e295c1eab7b6f7ad1a558049`，前端 ASAR `b8410d6ca934a7f36dd283a656693a3dfb32fe71dc9c232ae49c6ae648e2e436`；[构建回执](../reports/assets/2026-11-25-message-focus-outline/package/build.json)。候选聊天 12.464 秒、工作区 17.732 秒、输入区 17.522 秒通过；首次聊天点击主题弹层超时，原脚本原包重跑通过，日志保留。

并行活动工具栏任务已安装较新 20261125212540，源码指纹和前端 ASAR 与本轮相同，故保留新版；原生宿主 SHA-256 为 `d8c86ac82ee66a2855d821e691bc7d46d71d8b7f9b60376a84aecc9201312ea7`，对精确安装包重验聊天 12.100 秒、长任务 20.517 秒通过。候选长任务首轮曾在短窗输入区溢出断言失败，未修改脚本或产品，当前安装包复跑通过；[原失败](../reports/assets/2026-11-25-message-focus-outline/long-task.log)、[安装版聊天](../reports/assets/2026-11-25-message-focus-outline/installed/result.json)、[安装版长任务](../reports/assets/2026-11-25-message-focus-outline/installed-long-task/result.json)均保留。

安装回执确认原应用正常退出，新应用正常运行且无调试参数，388 条消息、174 项分工、配置和知识文件摘要不变，activeOrUnconfirmed=0，见[回执副本](../reports/assets/2026-11-25-message-focus-outline/installation.json)。所有本轮调试进程、端口和隔离数据经再次核查已清理，重复候选副本删除，见[最终复核](../reports/assets/2026-11-25-message-focus-outline/delivery-review.json)与[构建清理](../reports/assets/2026-11-25-message-focus-outline/build-cleanup.json)。未提交或推送。

<a id="command-failures-20261125"></a>

## 2026-11-25 运行命令失败调查与修复完成记录

本轮细化 R18／R29／R33／R78／R82／R96。截图一轮 22 次工具操作中 20 次完成、2 次失败，原因是 Vitest ESM 配置引用 `__dirname` 与临时 Python 脚本把数组当对象；后续一轮 29 次中 24 次完成、5 次失败，涉及中断、错误路径及 Taro 远程配置校验在沙箱内原生崩溃后不返回。调查只读真实回执，保留脱敏计数，未改写历史失败。见[人可读报告](../reports/2026-11-25-command-failures.md)与[调查摘要](../reports/assets/2026-11-25-command-failures/investigation-summary.json)。

客户端沿用原执行投影，在失败行摘录异常和退出码，详情保留原命令及输出；显式中断不再被非零退出码覆盖，显式错误仍优先。使用统计发送警告独立呈现，不隐藏模型请求错误。上游 UI 的字段与状态展示改动已登记补丁清单，没有另建执行器或状态来源。

截图所涉 `pipinew1/pipinew` 修复 Vitest ESM 路径，并新增 `build:weapp:local`、`build:h5:local`，显式使用 Taro 自带本地规范校验实际配置，失败立即阻止构建。官方禁网沙箱对照复现了远程校验的 NULL panic；本地入口保留校验，不放宽沙箱，也不宣称修复了上游二进制。六文件改动与现有业务修改保持记录见[项目验证](../reports/assets/2026-11-25-command-failures/project-validation/validation-summary.md)。

定向宿主 193 项、界面 7 项、Swift 原生 30 项通过；聊天 UI 675 项、消息附件接口 120 项、类型检查与桌面构建通过。`npm run verify` 在 42.462 秒退出 0，1,959 项通过、1 项跳过。项目两种 Vitest 加载方式各 32 项通过，微信与 H5 完整构建在官方禁网沙箱分别用时 56.964 秒、27.356 秒；缺字段及非法校验模式均明确失败。各项测试范围有交叠，不相加宣称独立总数；命令与原文见报告链接。

最终签名包 `0.1.0 / 20261125205955` 的 4,280 个构建输入前后一致，源码摘要 `fefc6e2ede43f5ac22a08af47c0f39c58dace1b81896ba4dc5b5e2622648d0de`；ASAR 为 `7ce95b0fcd293d405112461b1a660eebad3a795c30fab90bb06f5dc31dc51c48`，原生宿主为 `36f325642cb1bcb9c43e7964fbff99b9bf4cd65f60c96b163356f5e58e91e59a`。构建后只修改包外验收脚本的单条操作定位和截图，安装器按明确摘要接受该差异，未绕过源码检查。

签名包真实窗口两轮通过，最终 21.048 秒；覆盖浅深色、窄窗、失败摘要、原始详情、中断、成功失败并存与历史重载。使用合成回执及真实缺文件命令，没有在线模型调用。隔离进程与目录已清理，见[最终窗口](../reports/assets/2026-11-25-command-failures/window-final/result.json)和[清理回执](../reports/assets/2026-11-25-command-failures/window-final/fixture-cleanup.json)。首次构建的输入变更拒绝、首次验收脚本定位错误及项目初次类型检查失败均保留，未改写为通过。

`/Applications/Dravion.app` 已替换并启动，[安装记录](../reports/assets/2026-11-25-command-failures/installation.json)为 `passed / verified`，安装版匹配已验收包，无调试参数。388 条消息、174 项分工及配置、知识、附件摘要全部保持，`activeOrUnconfirmed=0`、数据库检查 `ok`。旧版移入本轮废纸篓备份目录，候选多余副本已清理；保留原有工作区改动，未提交或推送。

<a id="translation-toggle-20261125"></a>

## 2026-11-25 翻译开关文案与动画完成记录

本轮细化 R29／R78／R82／R96。用户要求翻译开关不要出现保存提示、只显示开关状态并让动画更顺滑。`ComposerTranslation` 不再用保存中间态替换文案，继续使用宿主确认状态与失败提示；等待保存时不闪灰。滑块采用 240 毫秒缓出，轨道和滑块颜色采用 180 毫秒过渡，减少动态效果时取消过渡。见[报告](../reports/2026-11-25-translation-toggle.md)与[本轮差异](../reports/assets/2026-11-25-translation-toggle/changes.patch)。

`npx vitest run --config apps/desktop-client/renderer/translation.vitest.config.ts`：3 文件、49 项通过，1.467 秒；桌面类型检查 2.362 秒，前端与宿主构建 18.533 秒。`npm run verify`：147 文件通过、3 文件跳过，1,937 项通过、10 项跳过，32.829 秒。命令均有 60 秒硬超时，回执分别为[专项](../reports/assets/2026-11-25-translation-toggle/translation-tests.json)、[类型](../reports/assets/2026-11-25-translation-toggle/desktop-typecheck.json)、[构建](../reports/assets/2026-11-25-translation-toggle/desktop-build.json)、[整仓](../reports/assets/2026-11-25-translation-toggle/repository-verify.json)，完整输出在各自同名 `.log`。

真实 Electron 隔离窗口 `--right-panel` 最终 17.645 秒通过，覆盖浅深色、760px 窄窗口、键盘、保存失败、减少动态效果与刷新后关闭状态。700 毫秒采样 85 帧，28 帧位置位于 0 至 10px 之间，文案仅“翻译已开／翻译已关”；[窗口结果](../reports/assets/2026-11-25-translation-toggle/window-final/result.json)、[逐帧测量](../reports/assets/2026-11-25-translation-toggle/window-final/right-panel-geometry.json)及[清理](../reports/assets/2026-11-25-translation-toggle/window-final/fixture-cleanup.json)保留。没有在线模型调用。

前两轮未通过均保留原始失败：第一次旧脚本仍按“网络”标题定位，当前页面使用“网络代理”，改为稳定的“网络设置”区域；第二次断言时长必须为零，实际全局规则强制 0.01 毫秒，本轮 CSS 的过渡属性已是 `none`，改为核验实际过渡属性。产品不为测试增加旁路或 fallback。

首次打包因构建前后 10 个共享源码文件不同而被安全检查拒绝，未安装；[拒绝记录](../reports/assets/2026-11-25-translation-toggle/package/rejection.json)保留。最新源码复核发现 `Message.tool` 缺少对既有 `WireTool.interrupted` 的类型引用，本轮补齐该引用，更新上游补丁摘要，并运行 `npm run architecture:snapshot` 刷新新增模块清单。重新类型检查 2.180 秒通过；整仓最终 148 文件通过、3 文件跳过，1,950 项通过、10 项跳过，31.547 秒，见[类型](../reports/assets/2026-11-25-translation-toggle/desktop-typecheck-ready.json)、[整仓](../reports/assets/2026-11-25-translation-toggle/repository-verify-ready.json)。

第二次打包同样因并行原生源码更新被拒绝；最后一次候选 20261125205845 在 415.012 秒构建并签名通过，4,280 个输入稳定，指纹 `fefc6e2ede43f5ac22a08af47c0f39c58dace1b81896ba4dc5b5e2622648d0de`。最终类型检查 2.375 秒，整仓 1,950 项通过、10 项跳过，34.348 秒；回执为[类型](../reports/assets/2026-11-25-translation-toggle/desktop-typecheck-delivery.json)、[整仓](../reports/assets/2026-11-25-translation-toggle/repository-verify-delivery.json)。

签名候选窗口 25.081 秒通过。安装时并行任务已安装 20261125205955，源码指纹与前端 ASAR SHA-256 `7ce95b0fcd293d405112461b1a660eebad3a795c30fab90bb06f5dc31dc51c48` 完全相同；保留较新应用，当前安装包精确原生宿主再次验收 17.765 秒通过。安装回执确认 388 条消息、174 项分工及配置、知识、文件摘要保持一致，activeOrUnconfirmed=0，见[来源](../reports/assets/2026-11-25-translation-toggle/installation-resolution.json)、[安装回执](../reports/assets/2026-11-25-translation-toggle/installation.json)、[当前窗口](../reports/assets/2026-11-25-translation-toggle/installed/result.json)。

构建后仅另一任务的 `smoke-execution-notices.mjs` 测试脚本发生变化，语法检查通过且不进入应用包，[精确摘要](../reports/assets/2026-11-25-translation-toggle/post-build-test-only.json)保留。当前安装包的 700 毫秒采样仍有 85 帧、28 个中间位置帧，文案只有开关状态。调试进程、端口、临时目录与本轮重复构建产物均已清理，见[最终复核](../reports/assets/2026-11-25-translation-toggle/delivery-review.json)与[构建清理](../reports/assets/2026-11-25-translation-toggle/build-cleanup.json)。

<a id="claude-muyu-chat-20261125"></a>

## 2026-11-25 Claude 聊天按 Muyu 样式还原完成记录

本轮细化 R29／R77／R82／R96。Bot、员工私聊及复用 ChatView 的侧聊按实际 claude-cli 执行器切换呈现：15px／23px 正文、736px 内容列、18px 气泡与输入框、96px 普通输入框、工具与公开思考折叠、细边框表格、30px 代码语言栏、12px／16px 代码。Codex 与多员工群聊保持各自的既有呈现；私有思考过滤、模型和权限数据保持。用户可读说明见[报告](../reports/2026-11-25-claude-muyu-chat.md)。

Muyu 2.0.5 ASAR SHA-256 为 `44b14c078da931b8bf46fe4c9d609759892812d0f5edb176a55cb25009465bb4`。REA 6.8.0 静态检查完成，Craft 0.6.1 映射 1 文件、3,261 函数、3,319 节点、5,559 边；手动 ASAR 提取另行核对资源完整性，没有把私有实现加入产品。见[工具与来源记录](../reports/assets/2026-11-25-claude-muyu-chat/reference-analysis.json)。

参考 CSS 在合成 DOM 上测量，实际 Muyu 只观察了未登录的空窗口。当前安装包与参考的浅深色共 68 项选定参数一致，[逐项记录](../reports/assets/2026-11-25-claude-muyu-chat/metric-comparison.json)保留预期与实际值；这不构成整窗逐像素证据。公开思考与工具失败是合成事件，文件读取实际执行本机 cat，没有在线模型调用。

### 自动验证原文

`npm run verify` 在 38.150 秒退出 0：147 文件通过、3 文件跳过；1,937 项通过、10 项跳过。边界、许可、架构、清理与类型检查通过，见[整仓日志](../reports/assets/2026-11-25-claude-muyu-chat/repository-verify.log)及[回执](../reports/assets/2026-11-25-claude-muyu-chat/repository-verify.json)。测试进程组硬超时 60 秒。

`npm run test:notices -w @dravion/desktop-client` 在 5.093 秒通过 41 文件／674 项；桌面类型检查 5.025 秒通过；发送动画专项 1 文件／6 项在 1.904 秒通过。新增回归验证执行器上下文不污染普通 Markdown、安全转义，以及发送定位只存在于动画关键帧。见[渲染](../reports/assets/2026-11-25-claude-muyu-chat/renderer-tests.json)、[类型](../reports/assets/2026-11-25-claude-muyu-chat/desktop-typecheck.json)、[动画](../reports/assets/2026-11-25-claude-muyu-chat/animation-tests.json)。

首轮窗口测试发现空供应商编号触发快照校验，修正了隔离样例；加强窄窗断言后发现不可见发送图层保留旧位置，改用瞬时关键帧修复产品根因。最终开发窗口 13.467 秒通过。签名候选包三组验收通过：Claude 20.200 秒、composer-controls 14.195 秒、markdown-layout 13.643 秒，见[Claude](../reports/assets/2026-11-25-claude-muyu-chat/packaged-claude.json)、[输入控件](../reports/assets/2026-11-25-claude-muyu-chat/packaged-composer.json)、[Markdown](../reports/assets/2026-11-25-claude-muyu-chat/packaged-markdown.json)。

### 构建与当前安装版本

候选包 20261125202158 在 168.833 秒完成签名构建，4,278 个输入摘要前后一致：`e47d77f3343ca030568b63c91cfe556b88860598b0c8691ae9399719daccc041`。第一次输出目录未被忽略，951 个生成文件进入源码清单，检查拒绝放行；现有输入没有变化，移动失败产物至既有忽略目录后重新打包成功。[最终构建回执](../reports/assets/2026-11-25-claude-muyu-chat/package/build.json)保留参数、源码和产物摘要。

安装保护检测到并行任务已安装 20261125202240，因此没有替换。该版本源码指纹及 ASAR 与已验候选包一致，ASAR SHA-256 为 `67b05e27a816d5446bc35d85df2392c6902bec27d405de8cab6177bc51c58938`。保留较新版本，对其精确原生宿主补跑 Claude 验收，13.606 秒通过；当前原生宿主 SHA-256 为 `922ff01143cb57635647f65bf941d0ed493155ab296f6d6fb008bcd0a8a86232`，不把独立构建的签名二进制称为字节相同。

原安装回执来自 sidebar-loading 同日交付，确认 388 条消息、174 项分工以及配置、知识、附件摘要均保持，activeOrUnconfirmed 为 0。见[来源说明](../reports/assets/2026-11-25-claude-muyu-chat/installation-resolution.json)、[回执副本](../reports/assets/2026-11-25-claude-muyu-chat/installation.json)、[当前安装包验收](../reports/assets/2026-11-25-claude-muyu-chat/installed-claude.json)。当前安装包的[浅色](../reports/assets/2026-11-25-claude-muyu-chat/installed-claude/claude-light-wide.png)、[深色完整会话](../reports/assets/2026-11-25-claude-muyu-chat/installed-claude/claude-dark-transcript.png)、[窄窗](../reports/assets/2026-11-25-claude-muyu-chat/installed-claude/claude-dark-narrow.png)已目视核对。

本轮测试窗口、独立浏览器和临时数据已清理；原始 Muyu 提取资源已移除，仅保留测量值、摘要与合成图。[交付复核](../reports/assets/2026-11-25-claude-muyu-chat/delivery-review.json)核对签名、产物、源码、清理和文档链接。上游补丁清单和来源登记已更新，没有新分支、提交或推送。

<a id="sidebar-loading-20261125"></a>

## 2026-11-25 员工侧栏字母标记与加载圈优化

本轮细化 R29／R53／R82。按用户截图删除简单模式员工行尾的客户端首字母，移除只供该位置使用的 BotEngineMark；模型悬停详情继续使用原组件。EmployeeActivity 仍读取同一快照，只将运行圈由 14px 调到 18px、线宽 2.75，并采用主题主文字色。没有增加底色、改变行高或执行状态；停止、减少动态和失焦暂停沿用原逻辑。[交付报告](../reports/2026-11-25-sidebar-loading.md)提供实际截图和复核步骤。

侧栏回归共 6 文件／103 项通过，聊天 UI 共 41 文件／674 项、文件接口 2 文件／120 项及桌面类型检查通过。`npm run verify` 在 34.328 秒通过，149 文件／1,946 项通过、1 文件／1 项既有跳过。每组进程硬上限 60 秒，见[侧栏回执](../reports/assets/2026-11-25-sidebar-loading/sidebar-tests-final.json)、[聊天回归](../reports/assets/2026-11-25-sidebar-loading/regression/verification.json)及[整仓验证](../reports/assets/2026-11-25-sidebar-loading/repository/verification.json)。原上游静态渲染测试首次缺少 Dravion 快照隔离，补测试桩后通过，失败日志保留。

最终签名包的 employee-conversations 组在 33.488 秒通过，覆盖真实夹具调用、旋转采样、停止移除、浅深色、窄窗、菜单、置顶、归档、筛选及重载。加载圈实测 18px／2.75，浅色 RGB 32／32／32、深色 RGB 238／238／238，透明背景、不遮挡文字；详见[包内结果](../reports/assets/2026-11-25-sidebar-loading/packaged-final/result.json)与[几何记录](../reports/assets/2026-11-25-sidebar-loading/packaged-final/conversations.json)。没有真实模型调用或页面异常，诊断保留两次原未实现 Slack 管理入口的 501。

首轮打包拒绝的原因是并行任务的 release 后缀目录产生 950 份应用产物，被 rg 文件枚举视为源码。补 `.gitignore` 的同类生成目录规则后，原始 4,278 项输入完全一致；原[失败清单核对](../reports/assets/2026-11-25-sidebar-loading/package/input-change-review.json)保留，未改写原清单，随后重新运行完整打包器并通过。

最终构建为 `0.1.0 / 20261125202240`，170.082 秒，4,278 项构建输入前后一致，组合 SHA-256 为 `e47d77f3343ca030568b63c91cfe556b88860598b0c8691ae9399719daccc041`。ASAR 为 `67b05e27a816d5446bc35d85df2392c6902bec27d405de8cab6177bc51c58938`，原生宿主为 `922ff01143cb57635647f65bf941d0ed493155ab296f6d6fb008bcd0a8a86232`，严格签名通过，见[构建回执](../reports/assets/2026-11-25-sidebar-loading/package-stable/build.json)。

[安装回执](../reports/assets/2026-11-25-sidebar-loading/installation.json)为 passed／verified，正式主进程和原生宿主运行，无调试参数。388 条消息、174 项分工及配置、知识、附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；旧版保留废纸篓，两个候选副本均已按归属清理。[清理核对](../reports/assets/2026-11-25-sidebar-loading/cleanup-verification.json)确认两组验收的进程、隔离目录及调试端口全部回收。保留原分支已有工作，未提交或推送。

<a id="network-usage-20261125"></a>

<a id="usage-provider-models-20261126"></a>

## 2026-11-26 用量统计供应商与模型完成记录

按用户截图细化 R29／R77／R82／R96。修复 providerName 缺失时把 providerID 直接作为名称的问题；复用原生只读目录，只按历史客户端、连接和供应商 ID 三者一致解析名称。调用时名称优先，目录解析有明确来源标记，缺失／冲突保留未知，不读取当前选中项倒推历史，也不写回旧账本。新调用在进入执行器前保存名称快照，异步查询期间停止不会启动执行器。

供应商汇总增加关联调用模型及次数，实际报告优先于请求模型，请求模型有标识。点击模型同时筛选供应商及模型，默认最多显示三个模型、可展开；每组最多返回 200 个，完整模型数量与总计保留。ID 只在悬停详情出现，名称和模型可换行，表格延续原明暗主题。

专项宿主 147 项与 UI 20 项通过，分别 5.178／0.646 秒，见[专项回执](../reports/assets/2026-11-26-usage-provider-models/targeted-verified/verification.json)。该轮类型检查遇到共享群聊改动的缺失导出；后续类型检查通过，构建又因同步中的 useGroupMembers 导出未完成而失败，见[原始构建回执](../reports/assets/2026-11-26-usage-provider-models/build-final/verification.json)。没有覆盖其他任务源文件。

整仓 verify 后续在 33.204 秒通过，见[整仓回执](../reports/assets/2026-11-26-usage-provider-models/repository-fixed/verification.json)。此前 workspace-admission 重复声明导致的失败保留于[首次整仓记录](../reports/assets/2026-11-26-usage-provider-models/repository/verification.json)，相关声明已由共享改动修复。

开发 Electron 窗口 8.565 秒通过，验证实际系统目录、三类供应商与四种模型、组合筛选、明暗主题、分页与重载，没有真实模型请求或页面异常，且完成进程／临时数据清理。见[窗口回执](../reports/assets/2026-11-26-usage-provider-models/development-fixed/result.json)、[接口数据](../reports/assets/2026-11-26-usage-provider-models/development-fixed/request-usage.json)和[清理记录](../reports/assets/2026-11-26-usage-provider-models/development-fixed/fixture-cleanup.json)。正式安装状态以[人可读报告](../reports/2026-11-26-usage-provider-models.md)为准。

最终专项[全部通过](../reports/assets/2026-11-26-usage-provider-models/targeted-stable/verification.json)：147 项宿主测试 5.455 秒，20 项 UI 测试 0.669 秒，类型检查 2.203 秒。补充窄窗的开发窗口 8.790 秒通过，900px／390px 布局没有页面横向溢出。后续整仓 verify 为 1,980 项通过、1 项跳过，34.411 秒完成，见[回执](../reports/assets/2026-11-26-usage-provider-models/repository-final/verification.json)。

首个签名候选四组验收通过：用量 13.845 秒、工作区 16.834 秒、输入区 22.596 秒、长任务 19.962 秒。输入区验收增加等待异步 DSH 目录名称的步骤，原名称断言保留。首包构建后共享源码变化，第二包构建中再次变化，均未安装；[首包变更观察](../reports/assets/2026-11-26-usage-provider-models/post-build-observed-changes.json)与[第二包拒绝记录](../reports/assets/2026-11-26-usage-provider-models/package-final/rejected.json)保留，没有放宽源码一致性门禁。

连续 120 秒静默后第三次构建仍遇到群聊启动相关文件改写，候选被[拒绝](../reports/assets/2026-11-26-usage-provider-models/package-stable/rejected.json)。最终交付状态为代码、功能证据和报告完成，正式安装被共享源码持续变动阻断；未替换 `/Applications/Dravion.app`，其构建号／ASAR 仍与开始时一致。见[最终核验](../reports/assets/2026-11-26-usage-provider-models/final-verification.json)和[八组隔离实例清理](../reports/assets/2026-11-26-usage-provider-models/cleanup-verification.json)。待群聊任务结束后才能重建并安装，不将本轮通过结果推定为后续源码已经验证。

## 2026-11-25 网络代理用量统计完成记录

本轮细化 R29／R77／R82／R96。网络设置新增“代理设置／用量统计”二级导航，保留代理草稿；用量页支持本机日期范围、客户端、供应商及模型筛选，分页明细与供应商／模型汇总钻入。界面保持黑白轻量表格，支持浅深色、390px／736px 窄窗和键盘切换。[报告](../reports/2026-11-25-network-usage.md)提供实际截图与复核入口。

`request.usage` 走现有认证命令的只读分支，复用 `workspaceUsageCalls` 去重账本，不触发全快照刷新。调用启动前将身份保存到既有 `work:call-session`，后续补充真实模型回报；历史调用仅按当时绑定和事件恢复，不能从当前供应商配置补写。官方 Codex／Claude 需要对应账号证据，Claude 本地端点或身份版本不匹配保持未知；同名供应商补充客户端标签。未知、真实零、部分和失败分别保留，分页越界夹取最后一页。

GitHub 复用 CC Switch 固定提交 `99f4bae58531e72667cfd1ea9dd466933050cfac` 的六个时间／缓存命中率函数，RequestLogTable blob 为 `1d4725490f69287db1c07d63c615deab38eef64f`。仅抽取符号并收窄输入类型，行为未改，见[原函数一致性](../reports/assets/2026-11-25-network-usage/source-verification.json)和[来源清单](../../third_party/cc-switch-usage/source-manifest.json)。MIT 许可随包保留，没有引入额外账本、Tauri、HTTPS 解密或计价引擎。只统计受管调用，单次调用可能包含多次模型请求；费用、首字延迟与缺失历史不编造。

### 自动验证与窗口证据

`verify-dsh-desktop.py --suite request-usage` 的最终[回执](../reports/assets/2026-11-25-network-usage/targeted-final/verification.json)为宿主 5 文件／139 项、UI 2 文件／18 项全部通过，耗时分别 8.002／0.715 秒，类型检查 2.152 秒。`desktop-build` 的类型检查 2.051 秒、构建 18.473 秒通过，见[构建验证](../reports/assets/2026-11-25-network-usage/build-final/verification.json)。最新并行界面代码的[补充回归](../reports/assets/2026-11-25-network-usage/chat-regression-stable/verification.json)为 673 项聊天 UI、120 项文件接口及类型检查通过。

最终顺序执行 `npm run verify` 在 33.916 秒通过，149 文件／1,945 项通过、1 文件／1 项跳过；边界、许可、架构、类型检查通过，进程组硬上限 60 秒。见[整仓回执](../reports/assets/2026-11-25-network-usage/repository-stable/verification.json)和[完整日志](../reports/assets/2026-11-25-network-usage/repository-stable/repository-validation.txt)。之前一次触发已有 OpenCode 夹具的临时 JSON 读取竞态，另一次许可扫描碰上打包临时目录替换；失败证据保留于报告对应目录，独立复核与最终整仓通过，没有改该测试或放宽断言。

签名包四组 Electron 验收[全部通过](../reports/assets/2026-11-25-network-usage/package-gates.json)：用量统计 16.085 秒、workspace-authority 17.169 秒、composer-controls 15.206 秒、long-task 20.856 秒。用量夹具共 33 条去重调用、近 7 天 32 条，分页 25＋7，涵盖供应商、模型、客户端、自定义日期、失败、未知与真实零、刷新持久化、代理草稿和键盘导航。全部为隔离数据，没有真实付费模型调用。

用量组[结果](../reports/assets/2026-11-25-network-usage/packaged-request-usage/result.json)、[接口与几何数据](../reports/assets/2026-11-25-network-usage/packaged-request-usage/request-usage.json)及[诊断](../reports/assets/2026-11-25-network-usage/packaged-request-usage/renderer-diagnostics.json)确认没有页面、控制台和 HTTP 异常。[浅色](../reports/assets/2026-11-25-network-usage/packaged-request-usage/request-usage-light.png)、[深色](../reports/assets/2026-11-25-network-usage/packaged-request-usage/request-usage-dark.png)和[供应商汇总](../reports/assets/2026-11-25-network-usage/packaged-request-usage/request-usage-providers.png)已目视核对。

### 签名包与安装

正式版本为 `0.1.0 / 20261125195937`，构建 132.640 秒，4,277 项输入前后一致，组合 SHA-256 为 `7e56d9d02899884631a65e6f86a5b39fb4bb31f6ce00eaa0cf7367b9fc80a4a4`。ASAR 为 `bceebaa4adfba4e58d367bfe736736a8eb8980e8db6296e3ff7f36dab96a715f`，原生宿主为 `3461ef9df6ed03af7fb84a57fb14b4687865516668c9dfd2a30f2d08a2bafe82`，严格签名通过，见[构建回执](../reports/assets/2026-11-25-network-usage/package-stable/build.json)。前两次候选因其他任务修改聊天源码被一致性检查拒绝，均未安装，未改写原清单。

[安装回执](../reports/assets/2026-11-25-network-usage/installation.json)为 passed／verified，正式主程序和原生宿主运行，无调试参数。安装前后 388 条消息、174 项分工以及配置、知识、附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；旧包保留于废纸篓，候选副本清理完成。[清理记录](../reports/assets/2026-11-25-network-usage/cleanup-verification.json)确认六组隔离窗口和调试端口全部退出。

安装在 12:04:32 UTC 完成，另一个聊天任务从 12:05:10 UTC 起继续修改六个界面／验收文件，随后也修改共享 `smoke-electron.mjs`。[原始交付复核](../reports/assets/2026-11-25-network-usage/delivery-review.json)只有 sourceInputsUnchanged=false，其余全部通过；原回执保留，不将本轮已安装包宣称为包含后续工作区改动。各文件的原摘要、现摘要、修改时间保存在[后续改动记录](../reports/assets/2026-11-25-network-usage/post-install-source-changes.json)，[发布范围核对](../reports/assets/2026-11-25-network-usage/delivery-resolution.json)确认本轮用量产品源码、已验收包和安装包匹配，另记共享脚本的后续修改。保留已有工作区改动，未提交或推送。

<a id="chat-routine-status-20261125"></a>

## 2026-11-25 去掉聊天中的模型诊断与分析占位提示

本轮细化 R29／R78／R82／R96。用户圈出 Claude SDK 的 `[claude-code:unrecognized_model]` 诊断与“正在分析请求…”占位状态；共享 `publicProgressParts` 只对完整匹配的 status 记录返回空投影，实时消息与历史重载共用。原始 progress 保留，正文、commentary、reasoning、错误、重连及包含额外内容的诊断不被过滤。[报告](../reports/2026-11-25-chat-routine-status.md)给出截图与复核入口。

定向 `execution-notices.test.ts`／`projection.test.ts` 共 2 文件、177 项通过；`npm run test:notices -w @dravion/desktop-client` 41 文件、672 项通过、4.871 秒；桌面类型检查 4.751 秒通过，UI／host 构建 18.759 秒、原生构建 25.287 秒通过。`npm run verify` 在 34.119 秒通过，146 文件通过、3 跳过，1,928 项通过、10 跳过，测试进程组硬超时 60 秒。首次架构清单检查过期，原生成器更新 desktop-renderer 166 为 167；见[验证摘要](../reports/assets/2026-11-25-chat-routine-status/validation-summary.json)及[清单差异](../reports/assets/2026-11-25-chat-routine-status/inventory-refresh.diff)。

复用原 `ExecutionNoticeFixture`，添加两条真实 status 事件，原烟测检查源记录存在而 DOM 与公开投影无对应行。旧脚本的 28px／旧灰色期望改为现有 20px／#606060，背景由 CSS 变量字符串改为实际 computed color，保留原对比度阈值；签名包初始跟随系统深色，验证改为先从设置明确选浅色。以上只修改验收，不改产品外观。[本轮差异](../reports/assets/2026-11-25-chat-routine-status/fix.diff)完整保存。

签名候选 `20261125191234` 的 legacy 和 workspace 两组窗口通过，包含运行中私聊、私聊及群聊重载、真实 cat 工具输出、连接失败、浅深色和 850px 窄窗。两次全量构建校验只因另一个任务改动未打包的 `smoke-markdown-layout.mjs` 而失败；第二候选经明确范围复核，其余 4,263 项前后稳定，严格签名通过。原始清单未改写，见[范围复核](../reports/assets/2026-11-25-chat-routine-status/package-final/input-scope-review.json)。

安装器发现并行 Markdown 任务已经安装更新的 `20261125191416`，在暂存前退出。核对更新版原始 4,264 项清单与本轮构建后清单完全相同，其自身构建前后稳定；ASAR SHA-256 都为 `364a9a4d14fcdb0d39709733c99cb3f9a3d2e6940aedffa29554aedfff4660f5`，故保留更新版。唯一构建后变化是本轮测试脚本增加显式浅色选择，不进入安装包。[安装核对](../reports/assets/2026-11-25-chat-routine-status/installation-resolution.json)与[测试差异](../reports/assets/2026-11-25-chat-routine-status/post-build-verification-update.json)记录边界。

直接用 `/Applications/Dravion.app/Contents/MacOS/Dravion` 在隔离工作区重跑本轮套件，`packaged=true`、`authority=workspace`、`result=passed`、无在线模型调用。三类场景都保留原始两条记录、界面可见条数为 0；[结果](../reports/assets/2026-11-25-chat-routine-status/installed-workspace/result.json)、[详细断言](../reports/assets/2026-11-25-chat-routine-status/installed-workspace/execution-checks.json)与浅深色截图保留。正式数据 388 条消息、174 项分工及配置、知识、附件摘要一致。所有本次隔离窗口和端口已回收，见[交付复核](../reports/assets/2026-11-25-chat-routine-status/delivery-review.json)及[清理记录](../reports/assets/2026-11-25-chat-routine-status/cleanup-verification.json)。保留已有改动，未提交或推送。

<a id="message-markdown-20261125"></a>

## 2026-11-25 中文加粗与消息文件链接排版

本轮细化 R29／R82，修复用户截图中的双星号外露和文件卡片撑高正文。ChatMarkdown 在标准化与最终渲染两处接入原样导入的 DSH 中文加粗扩展；文本／PDF 入口使用随正文换行的透明链接，图片缩略图沿用原样式。原始消息、文件授权与内容安全策略保持原管线。[报告](../reports/2026-11-25-message-markdown.md)提供截图和复核入口。

自动验证已通过：[672 项 UI 回归](../reports/assets/2026-11-25-message-markdown/validation-2/markdown-ui.txt)、[120 项文件接口](../reports/assets/2026-11-25-message-markdown/validation-2/message-file-host.txt)、[类型检查](../reports/assets/2026-11-25-message-markdown/validation-2/desktop-typecheck.txt)、[构建](../reports/assets/2026-11-25-message-markdown/build-1/desktop-build.txt)、[整仓 1,937 通过／1 跳过](../reports/assets/2026-11-25-message-markdown/repository/repository-validation.txt)。本轮新加 13 项 UI 测试；整仓计数包含当前工作区已有改动。

隔离 Electron 窗口的[几何与交互证据](../reports/assets/2026-11-25-message-markdown/window-9/markdown-checks.json)确认浅色 1440px、深色 760px 下均为 24px 行高；标签与相邻正文的上下边界一致，边框为 0、背景透明，正文 scrollWidth 等于 clientWidth。文本／PDF 预览、图片解码、刷新历史和 Esc 焦点返回通过，[诊断](../reports/assets/2026-11-25-message-markdown/window-9/renderer-diagnostics.json)无错误。失败轮次也保留隔离进程清理回执。

正式构建为 `20261125191416`，ASAR 摘要 `364a9a4d14fcdb0d39709733c99cb3f9a3d2e6940aedffa29554aedfff4660f5`，原生宿主摘要 `bebf903c42d212a5e22ba36124af3c628aa9f45e00170cc327e691d04ff38124`。4,264 份构建输入前后一致，组合摘要 `37ca362f2e4a364f655f2a70928e3857d748c2495d2b3ca41803af95d8efc112`；[构建回执](../reports/assets/2026-11-25-message-markdown/package/build.json)确认严格签名校验通过，DSH 的 MIT 许可随包保留。

包内四组验收[全部通过](../reports/assets/2026-11-25-message-markdown/package-gates.json)：`markdown-layout` 17.765 秒、`workspace-authority` 16.734 秒、`composer-controls` 13.894 秒、`long-task` 19.697 秒，每组上限 60 秒。消息排版组[诊断](../reports/assets/2026-11-25-message-markdown/packaged-markdown-layout/renderer-diagnostics.json)无页面、控制台与接口错误；输入控件组沿用其既有受控能力失败用例，不据此宣称所有接口零错误。

[安装回执](../reports/assets/2026-11-25-message-markdown/installation.json)确认已替换 `/Applications/Dravion.app` 并正常启动，安装前后 388 条消息、174 项分工和配置、知识、文件摘要全部一致，活动或未确认任务为 0；旧包移至废纸篓保留，未清空废纸篓。安装文件与测试包一致，候选副本已清理。[独立交付检查](../reports/assets/2026-11-25-message-markdown/delivery-review.json)与[隔离清理复核](../reports/assets/2026-11-25-message-markdown/cleanup-verification.json)记录最终状态。

正式窗口最后的目视核验因 Mac 锁屏被阻止，[观察记录](../reports/assets/2026-11-25-message-markdown/installed-observation.json)明确记为未完成；需要用户解锁后才可继续这一步。包内窗口截图和交互测试已取得，不以旧图代替本轮证据。

安装后 11:19:06 UTC，`apps/desktop-client/scripts/smoke-execution-notices.mjs` 从构建摘要 `039b1595a74d2da2ae4886e71f7ea4c01491b18c43259804369cee9904bafb19` 变为 `652cb0aef1eabdfc11810d2ced112a72bdc3934085b75e46370457785e0bae94`。这份其他功能的测试脚本不是本轮修改，未包含在 ASAR 的 285 个目录项中；原[失败复核](../reports/assets/2026-11-25-message-markdown/delivery-review-initial.json)和[差异记录](../reports/assets/2026-11-25-message-markdown/post-build-test-change.json)保留。最终复核固定检查该文件及前后摘要，只将它归为安装后的测试改动，不允许其他源码差异。

<a id="composer-environment-20261125"></a>

## 2026-11-25 输入框设备、工作区与书签入口完成记录

本轮细化 R29／R82／R96。设备和工作文件夹移到 Composer 外部下方，24px 高、5px 间距、透明无边框；设备菜单直接复用 SidebarPopoverMenu 的 portal、向上定位、键盘和焦点恢复。工作目录继续使用原系统目录选择器、revision 校验及会话保存。书签为空时隐藏筛选入口，取消最后书签恢复全部刻度与键盘焦点，保留草稿；删除不可达的旧空书签提示。用户可从[交付报告](../reports/2026-11-25-composer-environment.md)查看截图与复核步骤。

### 实现与自动验证

Composer 只移动工作环境挂载，翻译仍在输入框内，模型单入口及原思考等级滑条保持。设备只声明实际本机和原电脑与文件入口；视觉参考 Muyu 截图，不导入其私有代码、设备或账号信息。OpenMausBot 原始 Apache-2.0 来源与摘要保留，Composer 当前摘要经 record-vendor-patches.py 更新。

`verify-dsh-desktop.py --suite composer-environment` 通过：目录宿主 3 文件／36 项，1.671 秒；输入区 1 文件／12 项，0.721 秒；会话界面 40 文件／659 项，2.879 秒；类型检查 2.427 秒。覆盖保存失败、取消、切换、冻结目录、迟到回执及书签显隐焦点，见[专项回执](../reports/assets/2026-11-25-composer-environment/targeted/verification.json)。

`--suite message-navigation` 在 24.565 秒通过原浏览器完整流程，127 次回复均为隔离 agent，12 组检查覆盖刷新持久化、最后书签取消、焦点、草稿、历史加载、群聊独立及浅深色／窄窗；[结果](../reports/assets/2026-11-25-composer-environment/navigation/browser/checks.json)与[清理](../reports/assets/2026-11-25-composer-environment/navigation/browser/cleanup.json)。桌面构建 19.438 秒通过，构建前类型检查 2.575 秒通过，见[构建验证](../reports/assets/2026-11-25-composer-environment/development-build/verification.json)。

最终整仓 `npm run verify` 在 36.821 秒通过，148 文件／1,928 项通过、1 文件／1 项跳过；边界、许可、架构与类型检查通过。见[回执](../reports/assets/2026-11-25-composer-environment/final-repository/verification.json)和[日志](../reports/assets/2026-11-25-composer-environment/final-repository/repository-validation.txt)，测试进程组硬上限 60 秒。

开发窗口最终 15.631 秒通过。旧脚本曾把历史入口计为重复侧栏、将装饰背板外延计为控件溢出、要求已移除的翻译外框，另遇重名保存提示和共享构建产物变化；六次失败及原因保留在[失败索引](../reports/assets/2026-11-25-composer-environment/development-attempts.json)。最终改为测量实际控件、工具栏和视口范围，默认无框但保留键盘焦点轮廓；[稳定产物回执](../reports/assets/2026-11-25-composer-environment/development-window-stable/result.json)。

### 签名包、窗口与安装

构建 `0.1.0 / 20261125184050` 在 158.043 秒完成，严格签名通过。4,259 个输入前后一致，组合 SHA-256 为 `7b053010b6fcd8cf3110007122802c2eb72d5ca1283433d52e928847c7837d98`；ASAR 为 `fa8faf2ede3909307890d17ce5e377756d7bf7db6185e820038f93cac12ea47b`，原生宿主为 `d1cd339c5bedfb6548bd505a8ecd0efbf27641562131e6580cbd93def45ced38`。见[构建回执](../reports/assets/2026-11-25-composer-environment/package/build.json)。

同一签名包四组 Electron 验收通过：right-panel 22.312 秒、workspace-authority 17.368 秒、composer-controls 14.296 秒、long-task 20.718 秒。均为 packaged／fixture、无真实模型调用，包含目录与设备布局、浅深色／760px 窄窗、Escape 焦点、翻译开关及保存拒绝、模型／等级保存、工作区及长任务恢复，见[验收汇总](../reports/assets/2026-11-25-composer-environment/package-gates.json)及[工作环境测量](../reports/assets/2026-11-25-composer-environment/packaged-environment/right-panel-geometry.json)。

首次安装检测到正式版本被并行背景修复任务从 20261125181031 更新到 20261125183735，在暂存前退出。核实其完整源码输入与本轮完全一致、前端归档一致、已安装版本和原生宿主摘要均匹配其安装回执后，生成独立安装基线记录并重试原安装器；没有修改原构建记录或放宽保护。见[并行更新核对](../reports/assets/2026-11-25-composer-environment/concurrent-installation-review.json)。

最终正式版本更新为 20261125184050，status=passed／phase=verified，主程序和原生宿主正常运行，无调试参数。安装前后 388 条消息、174 项分工、配置、知识及附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；[安装回执](../reports/assets/2026-11-25-composer-environment/installation.json)。旧版保留于 `.Trash/Dravion-replaced-20261125-composer-environment/`，候选副本由原安装器清理。

正式窗口 CUA 实际观察到工作环境入口、当前本机和目录，点击设备菜单后显示本地 Mac 与电脑与文件，Escape 关闭并归还焦点；空书签筛选按钮不存在。只操作菜单，没有改动真实业务数据或保存真实聊天截图，见[正式窗口观察](../reports/assets/2026-11-25-composer-environment/installed-observation.json)。[独立交付复核](../reports/assets/2026-11-25-composer-environment/delivery-review.json)同时核对源码、签名、进程、文档链接及[调试清理](../reports/assets/2026-11-25-composer-environment/cleanup-verification.json)。保留原有未提交工作，未提交或推送。

<a id="composer-background-20261125"></a>

## 2026-11-25 输入区背景黑框修复

本轮修复 R29／R53／R82 的深色输入区矩形色差。用户截图中聊天背景 RGB 为 24/24/24，背板为 30/30/30；根因为 `execution-timeline.css` 直接覆盖聊天背景，背板仍继承全局 `--color-app`。改为聊天区域局部定义 `--color-app: #181818`，共享背板与滚动边缘的背景来源。产品仅改一个 CSS 声明，[报告](../reports/2026-11-25-composer-background.md)提供截图与复核入口。

`npm run verify` 31.002 秒退出 0：146 文件通过、3 跳过，1,919 项通过、10 跳过；进程组硬超时 60 秒。桌面类型检查及 UI/host 构建通过。[验证摘要](../reports/assets/2026-11-25-composer-background/validation-summary.json)记录命令、计数及首次环境限制。旧 chat-bottom 验收的滚动选择器已失效，本轮复用其启动与清理器，使用专项颜色、尺寸与可点击性测量，不扩改旧套件。

签名包 `0.1.0 / 20261125183735` 构建 143.593 秒、严格签名通过，4,259 输入前后一致，组合 SHA-256 为 `7b053010b6fcd8cf3110007122802c2eb72d5ca1283433d52e928847c7837d98`。ASAR SHA-256 为 `fa8faf2ede3909307890d17ce5e377756d7bf7db6185e820038f93cac12ea47b`。浅深色、1280/900px、多行草稿在 legacy 与 workspace 两种包内 fixture 下通过；旧颜色在同一窗口复现差异后撤销。[构建回执](../reports/assets/2026-11-25-composer-background/package/build.json)、[包内结果](../reports/assets/2026-11-25-composer-background/workspace-final/result.json)与[颜色原始值](../reports/assets/2026-11-25-composer-background/workspace-final/background-metrics.json)保留证据。

既有可回滚脚本已将本机从 `20261125181031` 更新到 `20261125183735`，安装状态 passed/verified。388 条消息、174 项分工、配置、知识与附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；正式主程序与原生宿主运行，无调试参数，额外候选副本清理完成。[安装回执](../reports/assets/2026-11-25-composer-background/installation.json)与[调试清理核对](../reports/assets/2026-11-25-composer-background/cleanup-verification.json)可复核。未调用真实在线模型。

<a id="conversation-management-20261125"></a>

## 2026-11-25 历史会话菜单与筛选完成记录

本轮细化 R29／R65／R66／R82／R96。历史会话行原来只有左键切换，没有接入上游菜单；现增加右键、Shift+F10／ContextMenu 和无框更多按钮，支持重命名、置顶／取消置顶、复制 ID／名称、归档／恢复。范围、名称／ID 搜索、本地日期及活动时间排序可以组合，筛选仅属于当前页面状态。[交付报告](../reports/2026-11-25-conversation-management.md)提供用户复核步骤。

### 实现与回归

`ConversationActions` 复用原 menu-recipe、pickerPlacement、usePopoverDismiss 与 copyText；菜单使用 portal、边界定位和键盘焦点恢复。重命名输入保留原生文本右键。名称、置顶及归档经认证任务 PATCH 和 `thread:<id>` UI 偏好保存，宿主单写者事务复用 requireConversationIdle 拒绝有工作时归档；不删除消息、不迁移频道归属、不另建状态权威。

最终 `verify-dsh-desktop.py --suite workspace-conversations` 通过：宿主 5 文件／331 项，4.832 秒；界面 40 文件／658 项，2.867 秒；类型检查 2.227 秒。[专项回执](../reports/assets/2026-11-25-conversation-management/final-targeted/verification.json)保留命令和日志，包含认证 HTTP、SQLite、完整重启、归档恢复、错误归属、非法名称、运行／排队拒绝、保存失败保持旧数据以及 Bot 与员工共享菜单。

`npm run verify` 在 33.695 秒通过，148 文件／1,928 项通过、1 文件／1 项跳过；边界、许可、类型及架构检查通过。源码快照已更新，[整仓回执](../reports/assets/2026-11-25-conversation-management/repository/verification.json)与[完整日志](../reports/assets/2026-11-25-conversation-management/repository/repository-validation.txt)保留原文。所有后端验证进程组硬超时 60 秒。

开发构建通过，开发 Electron 会话门禁 23.927 秒通过。最后复核补充重命名输入框右键与总助手复制 ID 两项测试，最终生产包在此修复后构建并重新验收。未调用真实在线模型；样例测试结束恢复原剪贴板。

### 签名包与交付

`package-verified-macos.py` 在 127.834 秒生成 `0.1.0 / 20261125181031`，严格签名通过，4,259 个构建输入前后一致。组合 SHA-256 为 `f8d323a886d9026b6b808484f4ae68d18a2fb9f697283db6c6a8330bfc7cf184`，ASAR 为 `31c997428d0ed3b744ca107f4b7410cecf00ad059a0212f8f7fb2a8c1ff77622`，原生宿主为 `1860b53aaa8ca429fc9eb638e888969ec2fdb219a53068e1dbcca80699d6d4c3`；[构建回执](../reports/assets/2026-11-25-conversation-management/package/build.json)。

四组包内 Electron 门禁通过：employee-conversations 30.701 秒、workspace-authority 16.737 秒、composer-controls 13.816 秒、long-task 19.888 秒；[汇总回执](../reports/assets/2026-11-25-conversation-management/package-gates.json)。会话套件保留原有消息归属、草稿、Bot 与侧栏加载动画断言，新增浅深色／窄窗菜单、复制实际 ID、重命名、置顶、归档恢复、日期边界和排序；[会话结果](../reports/assets/2026-11-25-conversation-management/packaged-conversations/result.json)及[几何断言](../reports/assets/2026-11-25-conversation-management/packaged-conversations/conversation-management.json)。全部使用隔离样例，没有真实模型调用。

`install-verified-macos.py` 将正式客户端从 `20261125173906` 更新到上述版本，status=passed／phase=verified。安装前后 386 条消息、173 项分工、配置、知识与附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；主程序与原生宿主运行，无调试参数。旧版移至 `.Trash/Dravion-replaced-20261125-conversation-management/`，候选额外副本移除；[安装回执](../reports/assets/2026-11-25-conversation-management/installation.json)。

正式窗口 CUA 只读查看被 Mac 锁屏阻挡，需要用户手动解锁；没有修改真实会话或保存真实聊天截图。[窗口限制](../reports/assets/2026-11-25-conversation-management/installed-observation.json)单独记录。复用本轮 `verify-delivery.py` 独立核对进程、端口、fixture 目录、安装摘要和报告链接，见[清理核对](../reports/assets/2026-11-25-conversation-management/cleanup-verification.json)及[交付复核](../reports/assets/2026-11-25-conversation-management/delivery-review.json)。

<a id="translation-models-20261125"></a>

## 2026-11-25 翻译独立供应商与模型完成记录

本轮细化 R29／R67／R78／R82／R96。翻译复用 CC Switch 已配置 API 来源，提供供应商与模型选择、读取模型目录及手填 ID，单独保存在工作区翻译配置；模型切换不启用翻译，也不修改聊天配置或 CC Switch 全局选择。旧 DeepSeek 来源保持兼容。[交付报告](../reports/2026-11-25-translation-models.md)提供包内浅深色截图及复核步骤。

### 实现与验证

原生 `TranslationSources.swift` 复用供应商目录和模型发现，安全投影不包含密钥；具体调用配置只通过系统桥到宿主。翻译适配增加 Responses、Anthropic Messages，复用原 Chat Completions SSE。新 `translation-stream.ts` 集中校验正文流、完成终态、拒答、工具及截断，协议、模型、端点和凭据修订共同隔离缓存；没有重试或新增执行引擎。

`verify-dsh-desktop.py --suite translation` 最终 366 项通过：translation-host 232 项／10.276 秒、composer-host 36 项／2.391 秒、network-host 28 项／0.600 秒、network-ui 9 项／0.611 秒、composer-ui 12 项／0.615 秒、translation-ui 49 项／0.660 秒；类型检查 2.121 秒通过。[专项回执](../reports/assets/2026-11-25-translation-models/verified/verification.json)保留完整命令与各组原始日志路径，后端进程组硬超时 60 秒。

原生 TranslationSecretTests 5 项通过，命令耗时 6.298 秒；DeepSeekTranslationTests 4 项（含 5 组地址拒绝参数）通过，命令耗时 53.117 秒；[原生回执](../reports/assets/2026-11-25-translation-models/native/tests.json)。最终 `npm run verify` 用时 35.498 秒，146 文件／1,917 项通过、3 文件／10 项跳过；[整仓回执](../reports/assets/2026-11-25-translation-models/repository-final.json)与[日志](../reports/assets/2026-11-25-translation-models/repository-final.log)。

失败路径原文保留：已关闭流不再触发 cancel，改验读取锁释放并保留挂起取消用例；窗口轮询处理空选择；隔离预览只读来源校验与推理禁令分开；协议脚本补空 agents 注入。最终开发窗口及完整重启协议均通过，没有使用真实在线模型。

### 签名包与安装

`package-verified-macos.py` 在 394.780 秒完成 `0.1.0 / 20261125173906`，严格签名通过，4,256 个输入构建前后一致，组合 SHA-256 为 `c243fafe09e0e15856c52cb127a77e912615c55b7d35be95e2330f81776ab092`。ASAR 为 `42d33708f8ceaadd44f396d47b6cb015660cdad0a851fb8bf813f67a3ce3a9b1`，原生宿主为 `861b8cbba76221f6688c5f2ed2ebf60fce7c5036a1d82b40c9414fa527448137`；[构建回执](../reports/assets/2026-11-25-translation-models/package/build.json)。

四组包内 Electron 门禁通过：settings-consolidation 17.806 秒、workspace-authority 17.054 秒、composer-controls 13.523 秒、long-task 19.801 秒。第五组协议验收 0.714 秒，使用包内 Swift 宿主与当前已验 TypeScript 宿主源码（不是 ASAR 宿主），本机合成 API 收到指定模型、正确认证且无工具／历史的两次请求，完整重启后选择保留。见[五组门禁](../reports/assets/2026-11-25-translation-models/package-gates.json)、[窗口回执](../reports/assets/2026-11-25-translation-models/packaged-settings/result.json)及[协议回执](../reports/assets/2026-11-25-translation-models/packaged-protocol/result.json)。

`install-verified-macos.py` 将正式客户端从 `20261125165231` 更新到上述版本，status=passed／phase=verified。安装前后 386 条消息、173 项分工、配置、知识和附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；主程序与原生宿主已运行且没有调试参数。旧版移至 `.Trash/Dravion-replaced-20261125-translation-models/`，候选副本移除；[安装回执](../reports/assets/2026-11-25-translation-models/installation.json)保留完整核对。

正式窗口的 CUA 只读检查被 Mac 锁屏阻挡，工具提示需要用户解锁；没有更改真实翻译配置或保存真实聊天截图。本轮保留全部既有改动，没有提交或推送。

清理与交付检查复用本轮参数化脚本 `docs/reports/assets/2026-11-25-translation-models/verify-delivery.py`，逐项核对各轮 fixture PID、调试端口、临时目录和本机协议端口；[独立清理核对](../reports/assets/2026-11-25-translation-models/cleanup-verification.json)、[交付复核](../reports/assets/2026-11-25-translation-models/delivery-review.json)与[正式窗口限制](../reports/assets/2026-11-25-translation-models/installed-observation.json)保留结果。脚本只读应用及业务数据，写入交付回执。

<a id="quota-sync-persistence-20261125"></a>

## 2026-11-25 自动同步开关持久化完成记录

本轮细化 R53／R65／R82／R89。开关原来只保存于当前 origin 的 localStorage，客户端随机端口使重启后的页面读不到旧选择。现复用 `ui.set` 和工作区 SQLite 偏好，以宿主快照为唯一状态来源，开启、关闭均持久化；保存期间禁止重复提交，保存失败明确显示错误，额度读取失败不关闭开关。[修复报告](../reports/2026-11-25-quota-sync-persistence.md)含样例截图与复核步骤。

仅在工作区没有此项偏好时迁入当前 origin 可读的旧开启状态，已有关闭选择优先。30 秒轮询、离页／隐藏暂停和请求不重叠规则保持，未改真实账号设置。

### 验证与证据

界面账号回归 48 项通过、0.982 秒，宿主额度回归 5 项通过、1.087 秒，类型检查 2.127 秒通过。旧实现的回归失败与首轮端口权限失败均保留；升级权限后宿主通过。`npm run verify` 用时 35.241 秒，145 文件／1,898 项通过，3 文件／10 项跳过；更新架构源码清单后检查通过。[专项回执](../reports/assets/2026-11-25-quota-sync-persistence/targeted.json)、[宿主复测](../reports/assets/2026-11-25-quota-sync-persistence/workspace-quota-unrestricted.log)及[整仓日志](../reports/assets/2026-11-25-quota-sync-persistence/repository-verify.log)保留原文。

临时工作区使用真实 SQLite 与认证 HTTP，在 56373、56377、56383 三个端口间完成两次重启，分别恢复 true 和 false；[重启证据](../reports/assets/2026-11-25-quota-sync-persistence/http-restart.json)。签名包内账号验收覆盖离页返回、清除旧浏览器偏好后重载、主动关闭后重载，浅深色及窄窗原断言通过；全部使用隔离样例，无真实模型调用。

最终四组包内门禁通过：账号 13.336 秒、工作区 17.425 秒、输入控件 17.809 秒、长任务 20.641 秒；[门禁回执](../reports/assets/2026-11-25-quota-sync-persistence/final-package-gates.json)。验收脚本早期暴露认证请求与原生鼠标悬停时序问题，最终以页面内认证请求及实际键盘焦点修复，保留 tooltip 可见性与 60 毫秒延迟断言。原始失败证据未覆盖。

### 构建、安装与清理

`package-verified-macos.py` 用时 147.059 秒生成 `0.1.0 / 20261125165231`，严格签名通过，4,250 输入构建前后一致，组合 SHA-256 为 `beb6b3ff2070268e275e2e43b9d4215703521f74256594fcc0b4b50bd83e9f35`。ASAR 为 `96370a504f9b847d46107c877907f0b60a6f8261eed2559d924709196b2d677f`，原生宿主为 `b341634732f88dd0bf5f168fde55cabb71869a5b015f2b8fcbab73b555a17e7c`；[构建回执](../reports/assets/2026-11-25-quota-sync-persistence/package/build.json)。

构建后的最后修订仅涉及外部账号验收脚本的键盘焦点，生产源码和应用包未变；[差异记录](../reports/assets/2026-11-25-quota-sync-persistence/post-build-test-change.json)核对唯一文件新旧摘要，并由安装器已有 `--accepted-post-build-changes` 参数接受。四组最终门禁均使用该签名包。

安装器将正式客户端从 `20261125163033` 更新到上述版本，status=passed／phase=verified。安装前后 386 条消息、173 项分工、配置、知识及附件摘要一致，activeOrUnconfirmed=0，databaseQuickCheck=ok；主程序和原生宿主运行，无调试参数。旧版保存在 `.Trash/Dravion-replaced-20261125-quota-sync/`，候选额外副本已移除；[安装回执](../reports/assets/2026-11-25-quota-sync-persistence/installation.json)。

正式窗口已通过 CUA 只读观察正常运行，没有切换真实自动同步开关，也没有留存真实聊天截图。八组隔离窗口与重启检查服务均已清理；[独立清理核对](../reports/assets/2026-11-25-quota-sync-persistence/cleanup-verification.json)和[交付复核](../reports/assets/2026-11-25-quota-sync-persistence/delivery-review.json)可追溯。本轮保留既有改动，没有提交或推送。

<a id="translation-toggle-20261125"></a>

## 2026-11-25 翻译按钮去框完成记录

本轮细化 R29／R82／R96。用户要求去掉输入工具栏翻译按钮的外框线；`renderer/translation.css` 将外层 border 改为 0，开启态不再添加常驻底色，保留小开关轮廓、hover 和 focus-visible。与上一正式包比较，4,250 个发行输入仅此 CSS 不同；[报告](../reports/2026-11-25-translation-toggle.md)包含浅深色截图。

### 验证与证据

现有翻译／设置／草稿三文件 47 项通过，命令耗时 1.268 秒；桌面类型检查 2.161 秒通过。[专项回执](../reports/assets/2026-11-25-translation-toggle/verification.json)保留命令。`npm run verify` 用时 35.205 秒退出 0，145 文件通过、3 文件跳过，1,897 项通过、10 项跳过；[整仓日志](../reports/assets/2026-11-25-translation-toggle/repository-verify.log)。

签名包既有发布门禁 composer-controls 27.885 秒、workspace-authority 17.851 秒、long-task 20.810 秒均通过，[命令回执](../reports/assets/2026-11-25-translation-toggle/package-gates.json)。输入门禁附加截图采样；首轮读数未等 CSS transition 稳定，再以同一签名包等待 animation.finished 后完成浅深色、开关、rest／hover／keyboard 共 12 组采样。最终全部 border=0px、boxShadow=none，rest 背景透明，hover 命中且有反馈，键盘 focus-visible=true、outlineStyle=solid；[样式记录](../reports/assets/2026-11-25-translation-toggle/appearance/translation-appearance.json)。原始首轮记录保留，无真实模型调用。

### 构建与安装

`package-verified-macos.py` 用时 151.310 秒生成 `0.1.0 / 20261125163033`，严格签名通过，4,250 输入构建前后一致，组合 SHA-256 为 `1330ee4e2743b2187d057dceccf3971b84a3afea80e8e4cbfe9b8be45bac5626`。ASAR 为 `3cf2a32eb6a958ec3f03fb4dfeb642357edc5ca81cbc1c6152b2cfa594088523`，原生宿主为 `ceebf09576187f144f428d29f8d4866bc779cc8d11930d9bd0df1b261bc2421e`；[构建回执](../reports/assets/2026-11-25-translation-toggle/package/build.json)。

`install-verified-macos.py` 从 `20261125160913` 更新到上述版本，status=passed／phase=verified。安装前后386条消息、173项分工、配置、知识及附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；正式主进程与原生宿主运行，无调试参数。旧版移至 `.Trash/Dravion-replaced-20261125-translation-toggle/`，未清空废纸篓；候选副本已移除。[安装回执](../reports/assets/2026-11-25-translation-toggle/installation.json)保留完整核对。

安装后通过 CUA 只读检查正式窗口，翻译关闭时没有矩形外框；真实聊天截图不复制到报告。各隔离窗口 result.json 记录进程退出、fixture 清理和执行文件指纹一致。本轮没有修改真实翻译设置，没有提交或推送。

<a id="desktop-responsiveness-20261125"></a>

## 2026-11-25 客户端响应与右侧透明导航完成记录

本轮细化 R29／R82／R96，用户要求改善点击卡顿，并将消息导航移到右侧、去掉底色框。代码、性能证据、签名包和正式安装已完成；[交付报告](../reports/2026-11-25-desktop-responsiveness.md)提供结果与截图。保留既有思考等级粗蓝滑条、空闲单状态、行尾运行转圈和单账号逻辑。

### 根因与实现

真实事件库最初约 452 MB，每份快照 66 次 aggregateEvents，反复解析累计 native-progress。WorkspaceDatabase.aggregateEvents 增加兼容的游标与分页参数；workspace-event-projection 按32条读取，最多缓存128个attempt，数据库外部提交与事务回滚使缓存失效，本地追加由eventCursor检测。读取途中失败丢弃半成品，返回值独立克隆；SQLite及原写入权威保持。

workspace-execution-projection 将进度、文件变更和图片归并为单次增量处理；checkpoint、undo、终态由当前记录装饰，重试不混入旧attempt。快照一次读取并分组分工与消息，runtime只读取一次desktop.snapshot，server复用JSON并跳过不变快照的广播，但失败恢复仍通知界面。

复用上游消息窗口，初次／切换／回底挂载40条，历史扩展与搜索为120条，保留当前问题及原历史。消息导航位于右侧6px，轨道与控件透明，正文右留白44px。预览以右边缘锚定，避免首次测量前覆盖刻度导致pointerup落到预览、click落BODY；没有用延时或弱化断言隐藏问题。四份上游文件和新增DOM测试摘要登记在patch-manifest，原许可保留。

### 性能口径

相同370条快照消息的[只读对照](../reports/assets/2026-11-25-desktop-responsiveness/performance-comparison.json)：优化前快照3550.350／3017.883／3111.580ms，优化后1509.837／48.083／46.212ms；重复读取中位降低98.46%。最终用户活动后371条消息复测1963.872／48.235／45.173ms。此口径不含原生IPC或浏览器；同引用diff快捷路径不作为端到端指标。

浏览器夹具为3000知识、39频道、494消息、160条约64KB进度历史，120ms追加新进度。两组已使用新host，只比较120与40初始窗口：普通切换中位89.9至57.0ms，持续输出89.8至55.4ms。最终包内前端普通／持续输出中位57.0／55.9ms，最大110.1／75.5ms，观察到2次50ms长任务；12次只读命令0刷新，pageErrors与外部请求均空。数据为本机样本，无真实模型调用，不声称所有卡顿消失。

### 验证原文

宿主6文件162项通过、4.48s，覆盖70事件跨页、共享图片、文件累计、caller mutation、retry、rollback、外部提交、checkpoint undo、settled、reopen及第二页失败后重试不重复；[日志](../reports/assets/2026-11-25-desktop-responsiveness/host-tests.log)。数据库13项通过、0.406s，[日志](../reports/assets/2026-11-25-desktop-responsiveness/database-tests.log)。本地端口受沙箱限制的首跑失败，升级权限后通过，已有MaxListenersExceededWarning保留。

`npm run verify` 38.585s退出0，145文件1897项通过、3文件10项跳过；[完整日志](../reports/assets/2026-11-25-desktop-responsiveness/repository-verify.log)。最终预览锚定修复之后，40文件650项前端回归4.731s通过，桌面类型2.216s通过；[命令回执](../reports/assets/2026-11-25-desktop-responsiveness/frontend-verification.json)。许可与架构检查再次通过，不将此前整仓结果冒充最后前端改动后的重跑。

最终导航浏览器12组通过，127次隔离回复，验证浅深色、800px窄窗、4次窗口内外跳转、前插保持、书签持久化与删除、键盘和群聊；[开发结果](../reports/assets/2026-11-25-desktop-responsiveness/navigation-right-anchor/checks.json)。失败路径依次暴露旧scroller选择器和预览点击遮挡，保留[诊断汇总](../reports/assets/2026-11-25-desktop-responsiveness/navigation-debug-summary.json)，不修改历史失败证据。

### 包、安装与清理

最终 `0.1.0 / 20261125160913` 在141.706s打包完成，严格签名通过；4250输入前后SHA-256为 `4610a3b549e6274317aeedf08e48248e03e24fe5d537eaeeb3b5b155c7b0245c`。ASAR为 `0ea2c6ac133b0a8ecd2f3cb47990544bf5d2b5009fd66caa67ec5951bc02e13a`，原生宿主为 `13607f7dccdadb178daf6ad12671215da60f0c3df60f62e2fa57e158a05f44a2`；[构建回执](../reports/assets/2026-11-25-desktop-responsiveness/package/build.json)。

四组真实包内Electron／Swift验收均通过：workspace-authority 27.643s、composer-controls 15.294s、long-task 21.694s、employee-conversations 20.844s；[汇总](../reports/assets/2026-11-25-desktop-responsiveness/package-gates.json)。另用包内提取前端配合同源host运行导航14.445s和性能5.525s，均通过；[结果](../reports/assets/2026-11-25-desktop-responsiveness/packaged-renderer-gates.json)。没有把后两项称为原生IPC性能测量，各浏览器和临时工作区均清理。

等待真实任务自然结束后安装，`install-verified-macos.py` 把20261125145927替换为20261125160913，回执status=passed／phase=verified。安装前后386条消息、173条分工、配置、知识和附件摘要一致，activeOrUnconfirmed=0、数据库quick_check=ok；应用与宿主已运行且无调试参数。[安装回执](../reports/assets/2026-11-25-desktop-responsiveness/installation.json)。正式窗口已只读核对右侧透明导航与空闲文本，没有发送聊天。

旧应用保存在 `.Trash/Dravion-replaced-20261125-responsiveness/`，未清空废纸篓；候选应用副本已由安装器删除。本轮保留既有未提交工作，不提交或推送。

[独立安装复核](../reports/assets/2026-11-25-desktop-responsiveness/installation-verification.json)的12项检查通过，确认安装摘要、签名、源码、数据和正常进程；四组Electron临时目录及调试端口已退出，浏览器清理回执有效，包内前端临时解压目录已删除。首次汇总脚本误用不同套件的清理字段而KeyError，按导航browserClosed和性能browserDisconnected分别读取后通过，未将字段错误当应用故障或绕过检查。

<a id="sidebar-activity-20261125"></a>

## 2026-11-25 侧栏空闲状态与执行动画完成记录

本轮细化 R29／R53／R82／R89。空闲副标题只显示“空闲”，不再拼接历史结果和消息摘要；实际运行时在对应行末尾显示 Lucide Loader2，保留头像工作光环。状态来自已有 employeeActivity，待确认、排队、暂停、停用和断线不伪装成执行；同时有其他运行工作时仍显示加载。原思考等级状态条未改。完整呈现见[报告](../reports/2026-11-25-sidebar-activity.md)。

### 自动化与源码

`npm run test:sidebar -w @dravion/desktop-client` 为 5 文件、92 项通过，命令耗时 1.973 秒；新增 `employee sidebar activity` 的三个用例覆盖结束／失败／取消清理、运行归属、等待／排队／未确认、断线、暂停与停用。`npm run test -w @dravion/desktop-client -- test/employee-activity.test.ts` 为 6 项通过、0.504 秒；桌面类型检查 2.125 秒通过。

`npm run verify` 最终 33.534 秒通过，边界、许可、架构、清理、类型及测试全部通过；144 文件、1,892 项测试通过，3 文件／10 项跳过。首次新增测试后架构清单过期，运行原 `npm run architecture:snapshot` 刷新；下一次既有插件进程用例 PID 读数为 0，单独复核 2 项通过、完整重跑通过，未改插件实现。[失败日志](../reports/assets/2026-11-25-sidebar-activity/repository-verify-plugin-startup.log)、[最终日志](../reports/assets/2026-11-25-sidebar-activity/repository-verify.log)与各命令回执保留，不把第一次失败算通过。

上游只为 Sidebar.tsx 状态行补充 flex-1。`scripts/record-vendor-patches.py` 更新当前摘要，保留原导入摘要与许可；[源码审查](../reports/assets/2026-11-25-sidebar-activity/source-review.json)记录文件和边界，未新增依赖或调度状态。

### 签名包与窗口

`scripts/package-verified-macos.py` 用 152.933 秒生成 `0.1.0 / 20261125145927`，4,247 个输入前后一致，组合 SHA-256 为 `648f9d5426878284ed973100ab8a6a72c93fd047848ec4a34a1cac6d827893b7`。ASAR 为 `251b977b1660992f270496e0ac7d039c8d3b03cc52369b2a8cfe0126d7543a55`；原生宿主为 `267a128515d609a2a0556421cdf0694c8c9f32ac7e209f4c1445a41f6578d7f1`，严格签名通过。[构建回执](../reports/assets/2026-11-25-sidebar-activity/package/build.json)及输入清单保留。

签名包 `--employee-conversations` 通过正确行转圈、原头像光环、浅深色旋转矩阵变化、状态文字与图标无重叠、减少动态关闭、窗口失焦事件暂停及停止后恢复空闲。旧会话切换、草稿、重载与窄窗原断言也通过。[窗口回执](../reports/assets/2026-11-25-sidebar-activity/sidebar-window/result.json)与[几何记录](../reports/assets/2026-11-25-sidebar-activity/sidebar-window/conversations.json)明确 `fixture=true, packaged=true, usedRealModel=false`。

同一候选的工作区门禁 17.670 秒、输入控件门禁 15.315 秒、长任务门禁 20.602 秒通过，沿用 `DRAVION_WORKSPACE_FIXTURE=1` 及原 `smoke-electron.mjs`。四次隔离窗口的进程、调试端口和数据目录均已清理，见[独立清理核对](../reports/assets/2026-11-25-sidebar-activity/cleanup-verification.json)。

### 正式安装

`scripts/install-verified-macos.py` 将 `/Applications/Dravion.app` 从 `20261125143555` 更新为 `20261125145927`，结果 `status=passed, phase=verified`，签名、源码和包身份一致。旧应用正常退出，382 条消息、171 项分工及配置、知识库、附件摘要前后一致，activeOrUnconfirmed=0、databaseQuickCheck=ok。新主程序和原生宿主正常运行，不带调试参数；[安装回执](../reports/assets/2026-11-25-sidebar-activity/installation.json)保留。

正式窗口通过原生辅助功能树与屏幕截图观察：8 个员工副标题全部为“空闲”，没有历史结果和消息摘要，未发送真实模型请求。[观察记录](../reports/assets/2026-11-25-sidebar-activity/installed-observation.json)与隔离截图分开标记。旧版位于 `.Trash/Dravion-replaced-sidebar-20261125-1505/`，候选额外副本由安装器移除，未清空废纸篓；保留全部既有改动，未提交或推送。

<a id="effort-account-restore-20261125"></a>

## 2026-11-25 原思考状态条恢复与正式安装完成记录

按用户最新要求撤销同日细轨道候选，恢复 24px 蓝色胶囊、28px 白色滑块及居中的等级、模型与供应商，保留单入口和原保存逻辑。本机脱敏核对确认只有一个订阅账户，默认登录与独立目录身份一致；以前已验收的聊天和额度补丁未安装，旧正式构建为 20261125093509。完整交付见[恢复与安装报告](../reports/2026-11-25-effort-account-restore.md)。

模型专项 122 项、额度界面 44 项、文件预览／变更／工具摘要 66 项通过；类型检查通过。整仓 `npm run verify` 在 34.369 秒完成，144 文件通过、3 文件跳过，1,892 项通过、10 项既有跳过。回执为[模型](../reports/assets/2026-11-25-effort-account-restore/model-tests.json)、[额度](../reports/assets/2026-11-25-effort-account-restore/quota-tests.json)、[聊天](../reports/assets/2026-11-25-effort-account-restore/chat-tests.json)、[整仓](../reports/assets/2026-11-25-effort-account-restore/repository-verify.json)。各集合有重叠，不累计。

macOS arm64 候选构建 20261125143555，149.613 秒完成，4,246 项输入前后一致、严格深度签名通过。ASAR SHA-256 为 `da2bd02fbb51b5b473a9cdfe42f259a93e3ba8c48235db9a6ae4fa80229e651e`，原生宿主为 `2ef84dade03c305050cc1f60d5cf4e891919084110d2a3b097bb6f8d8a6bd0ad`。[构建回执](../reports/assets/2026-11-25-effort-account-restore/package/build.json)

同一包的输入区 22.119 秒、额度 14.189 秒、文件变更 19.439 秒、工作区 18.042 秒、长任务 21.015 秒、输出时间线 11.608 秒，六组隔离窗口均通过。分别包含 8／21／10／13／7／6 项功能与环境检查，测试进程和临时目录均回收。窗口使用受控夹具，没有发送真实模型请求。[综合原始回执](../reports/assets/2026-11-25-effort-account-restore/packaged-window-summary.json)

首次安装预检发现质量检查员工的一项运行中调用（assignment 与 effect 各一条），正常结束后预检通过。原安装器完成替换、重启与核验，`status=passed, phase=verified`；382 条消息、171 项分工记录及消息、配置、知识和附件摘要保持一致。应用与原生宿主正常运行，没有调试参数；旧应用保留为废纸篓中的可恢复备份。[安装记录](../reports/assets/2026-11-25-effort-account-restore/installation.json)

正常启动的正式应用经 CUA 辅助功能与截图目视核验，粗蓝色滑条、白色圆形滑块和居中的设置显示正确；真实 Codex 额度浮层只有一个脱敏邮箱与 Plus 套餐，无第二条 Codex 监控项，五小时过期读数仍有明确说明。历史消息工具摘要含操作数／失败数，23 文件变更卡可见，左侧刻度没有覆盖正文。[真实身份核对](../reports/assets/2026-11-25-effort-account-restore/account-identity-check.json) · [实际窗口观察](../reports/assets/2026-11-25-effort-account-restore/installed-ui-observation.json) · [安装独立复核](../reports/assets/2026-11-25-effort-account-restore/installed-proof.json)

本轮产品变化仅为恢复界面与验收脚本对应选择器，既有账号、调用和聊天修复继续复用。要求写入需求与桌面规则，细轨道历史报告标记撤销。共享工作区既有改动保留，未提交推送。

<a id="effort-bar-refinement-20261125"></a>

## 2026-11-25 思考状态条优化完成记录

按用户新截图细化 R67／R82／R88，在原 260px 单入口模型卡片中整理信息层次：标题与原生等级并排，恢复默认独立；滑条采用 4px 轨道、6px 刻度、20px 实心滑块与 32px 操作区域，两端显示默认及模型实际最高档。模型和供应商在下方分行呈现，保留今日确认的蓝色及原目录、选择和保存路径，见[交付报告](../reports/2026-11-25-effort-bar-refinement.md)。

`ComposerEffortSlider` 的滑块和刻度定位复用同一个 CSS 尺寸变量，禁用态同时淡化轨道与滑块。未支持等级仍原样提示，拖动取消不写入、松手提交，忙碌时后续调用生效。`seedSources` 增加可选的等级参数，其他调用方继续使用原夹具；本轮覆盖六档加默认和单档来源，没有新增在线模型调用。

`npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 为 5 文件、122 项通过，1.11 秒。桌面类型检查 2.284 秒、UI／host 构建 19.097 秒均退出 0。`npm run verify` 正常权限重跑为 144 文件通过、3 文件跳过，1,892 项通过、10 项既有跳过，总用时 31.231 秒；首轮清理测试因沙箱拒绝 `ps` 失败，未修改断言。回执分别为[专项](../reports/assets/2026-11-25-effort-bar-refinement/model-controls-tests.json)、[类型](../reports/assets/2026-11-25-effort-bar-refinement/typecheck.json)、[构建](../reports/assets/2026-11-25-effort-bar-refinement/build.json)、[整仓通过](../reports/assets/2026-11-25-effort-bar-refinement/repository-verify-unrestricted.json)与[首次限制](../reports/assets/2026-11-25-effort-bar-refinement/repository-verify.json)。

开发构建的 `smoke-electron.mjs --composer-controls` 为 5 组交互、无渲染异常、退出清理和输入指纹稳定共 8 项检查通过；覆盖浅深色、多档位、拖动、键盘、恢复默认、供应商不兼容、重载、900px 窄窗、多行草稿与附件。进程 16656 正常退出，端口 58889 关闭，临时数据删除，见[结果](../reports/assets/2026-11-25-effort-bar-refinement/window/result.json)、[几何](../reports/assets/2026-11-25-effort-bar-refinement/window/composer-controls-checks.json)与[清理](../reports/assets/2026-11-25-effort-bar-refinement/window/fixture-cleanup.json)。截图复核后收紧焦点框并增加 2px 刻度文字间距，最终截图以包内验收为准。

macOS arm64 候选构建 20261125142031，374.499 秒完成，4,246 项输入前后一致，严格深度签名通过；ASAR SHA-256 为 `09a2e8bcb3ab2db889aa67be7de747e6ba7793a71d1010f39c3d846ee0c924e2`，见[构建回执](../reports/assets/2026-11-25-effort-bar-refinement/package/build.json)。首轮包内拖动超时且浮层关闭，无渲染或接口错误；验收脚本增加控件稳定等待和两端命中检查，同一包最终 8 项通过，见[原失败](../reports/assets/2026-11-25-effort-bar-refinement/packaged-window/failure-diagnostics.json)、[命中坐标](../reports/assets/2026-11-25-effort-bar-refinement/packaged-verified/drag-geometry.json)及[通过回执](../reports/assets/2026-11-25-effort-bar-refinement/packaged-verified/result.json)。未放宽原保存断言。

最终测试进程 40636 正常退出、端口 61509 关闭，业务与临时数据删除；[浅色](../reports/assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-light-popover.png)、[深色](../reports/assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-dark-popover.png)及[键盘焦点](../reports/assets/2026-11-25-effort-bar-refinement/packaged-verified/model-settings-keyboard-dark-popover.png)均来自签名包。打包后仅验收脚本变更，产品源码及 ASAR 未变；正式安装保持 20261125093509，本轮交付候选包、未替换运行中的应用，见[最终核验](../reports/assets/2026-11-25-effort-bar-refinement/delivery-verification.json)。共享工作区既有改动保留，未提交或推送。

<a id="desktop-session-followup-20261125"></a>

## 2026-11-25 聊天交互与 Codex 额度续作完成记录

合入工程师和私人助手留下的两份补丁，完成逐轮用量浮卡、尾部运行提示、文件变更卡、实时上下文和同账号额度合并。保留原任务归属、旧会话与配置，外部 Codex 历史标题已按任务改名。需求和原会话中断原因见[续作报告](../reports/2026-11-25-desktop-session-followup.md)。

`npm run verify` 1,892 项通过、10 项跳过，35 项 Codex 原生测试通过。macOS arm64 构建 `20261125134218` 的 4,246 项输入在打包前后对应一致，严格深度签名通过。同一候选包的工作区／输入框／长任务／额度／文件变更／历史会话六组隔离验收通过，签名包单独交付，正式安装仍为 `20261125093509`。实际账号与供应商未参与窗口验收。[构建回执](../reports/assets/desktop-release-20261125-133616/build.json) · [综合验收](../reports/assets/2026-11-25-desktop-session-followup/delivery-verification.json)

<a id="model-settings-single-entry-20261125"></a>

## 2026-11-25 单入口模型设置完成记录

按用户三张新截图修订 R29／R67／R72／R82／R88／R96，将输入框模型、等级、供应商合并为一个按钮。首次打开 260px 紧凑卡片，原生等级滑条常驻；模型与客户端／连接／供应商列表在同一浮层内切换，兼容选择保存后回卡片。输入框没有独立的等级和供应商按钮，上下文仍为原只读圆环。说明见[交付报告](../reports/2026-11-25-model-settings-single-entry.md)。

SourceModelMenu 复用原候选、sourceSelectionIssue、sourceModelChoice 与 onApply，跨来源仍明确保留不兼容等级，由用户选择支持档位或默认后才保存。拖动实时预览、松手提交，键盘直接调节，取消不写入；默认不伪装成某个固定档位。原 ModelPicker 保存、权限确认、员工默认及忙碌时后续调用生效路径保持，没有新增执行器、数据源或 CCS 写入口。

专项 `npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 为 5 文件、122 项通过，2.419 秒；类型检查 2.495 秒，UI／host 构建 19.425 秒。覆盖单入口与同浮层、provider 相同模型 ID 的等级隔离、跨连接身份、手动 ID、目录刷新禁写、拖动取消／默认恢复及忙碌状态。集合有重叠，不累加为独立总数；见[测试](../reports/assets/2026-11-25-model-settings-single-entry/refined-model-tests.json)、[类型](../reports/assets/2026-11-25-model-settings-single-entry/refined-typecheck.json)和[构建](../reports/assets/2026-11-25-model-settings-single-entry/refined-build.json)。

开发构建 `smoke-electron.mjs --composer-controls` 5 组功能、页面异常、清理与输入指纹检查通过，包含真实鼠标松手提交、键盘、重载、供应商不兼容、Pi 默认档、原 CCS 全局选择、浅深色、900px、草稿和附件；均为隔离工作区和元数据夹具，无在线模型或 DSH 执行。见[窗口回执](../reports/assets/2026-11-25-model-settings-single-entry/window-verified/result.json)与[清理](../reports/assets/2026-11-25-model-settings-single-entry/window-verified/fixture-cleanup.json)。

最终开发参考窗口 `smoke-window-lifecycle.mjs --codex-layout` 5 组功能和无异常检查通过，原生模型夹具含十个 GPT 名称，供应商接口和 CCS 只配置其中一个。实际选择未配置的原生模型后保持原 provider，旧缓存仅首次补齐，完整缓存重开不重复读取；浅深色、900px 窄窗及 125% 缩放均通过。进程组 20330 正常退出，临时数据删除；见[原生目录窗口](../reports/assets/2026-11-25-model-settings-single-entry/codex-reference-verified/result.json)、[原始指标](../reports/assets/2026-11-25-model-settings-single-entry/codex-reference-verified/codex-layout-checks.json)、[卡片](../reports/assets/2026-11-25-model-settings-single-entry/codex-reference-verified/settings-card-light.png)及[模型列表](../reports/assets/2026-11-25-model-settings-single-entry/codex-reference-verified/models-list-dark.png)。

原三图字节和 SHA-256 已归档，先检索本机与 GitHub 候选后继续复用既有 OpenMausBot 0.1.151 和 Dravion 滑条，不新增依赖。ModelPicker 当前补丁与原始来源摘要核验通过，见[参考清单](../reports/assets/2026-11-25-model-settings-single-entry/reference/references.json)、[补丁核验](../reports/assets/2026-11-25-model-settings-single-entry/vendor-registration.json)和源码来源登记。初期文字断言、动画中尺寸和旧单次 Esc 脚本失败回执保留，没有放宽实际保存或权限断言。

最终 `npm run verify` 退出 0，144 文件通过、3 文件跳过，1,878 项通过、10 项既有条件跳过，35.488 秒，进程组硬上限 60 秒；架构库存为 60 路由、88 个 Zod schema，见[整仓回执](../reports/assets/2026-11-25-model-settings-single-entry/repository-verify.json)。

签名候选包 0.1.0／20261125093509 构建通过，142.507 秒，4,241 个输入前后一致，组合 SHA-256 为 `a3f9525e3f7c202ce46c37c520f9bf9218cd527dc2eaad631bf71fcccd974190`，严格深度签名通过。ASAR 为 `865b0f32fc6149aefc736b3f8842b9d699d1557e68f9c8a5fb4cfdffcacda924`，原生宿主为 `cd893aad219d3c6bb4637864cdd186fe728e3a39003cec20299ed3adaa621074`。相较前一正式包，运行与验收输入仅十个文件变化，见[构建](../reports/assets/2026-11-25-model-settings-single-entry/release/build.json)和[差异摘要](../reports/assets/2026-11-25-model-settings-single-entry/change-summary.json)。

包内工作区、单入口控件与长任务发布检查为 13／8／7 项通过；新控件另验证七个客户端无需横向滚动。包内 `--codex-layout` 5 组功能与无异常检查通过，进程组 43456 正常退出、临时数据删除，无在线模型调用。最终卡片、原生模型清单和供应商截图由实际候选包截取，见[发布检查](../reports/assets/2026-11-25-model-settings-single-entry/release/provenance.json)、[包内参考窗口](../reports/assets/2026-11-25-model-settings-single-entry/packaged-reference/result.json)和[报告中的截图](../reports/2026-11-25-model-settings-single-entry.md#4-证据)。

正式 `/Applications/Dravion.app` 已替换为构建 20261125093509 并重新打开。安装前后 370 条消息、165 项分工、配置、知识记录／文件及附件／产物摘要均相同；数据库 quick_check 为 ok、activeOrUnconfirmed 为 0。主程序与原生宿主正常，无调试参数。旧构建 20261125082326 保留在废纸篓，额外候选副本移除，安装器未写业务数据。安装后用参数化只读审计复用原签名／状态／源码工具再核对，见[安装回执](../reports/assets/2026-11-25-model-settings-single-entry/release/installation.json)、[审计程序](../reports/assets/2026-11-25-model-settings-single-entry/audit-delivery.py)和[核验结果](../reports/assets/2026-11-25-model-settings-single-entry/installed-proof.json)。保留共享工作区既有改动，未提交或推送。

<a id="codex-output-timeline-20261125"></a>

## 2026-11-25 Codex 信息输出时间线完成记录

细化 R18／R29／R33／R78／R82／R96，按用户截图调整正文、工具摘要、图片和状态行。助手正文为无外层气泡的 14px／24px 阅读列；相邻成功工具按真实类型归纳，图片回执独立分组，默认显示 106×80px 缩略图。原始 Markdown、工具输入输出、裁剪详情、消息定位与放大预览继续复用。说明见[交付报告](../reports/2026-11-25-codex-output-timeline.md)。

原生步骤日期只保留到秒，原界面按毫秒判断是否属于当前轮，导致同一秒开始的真实运行步骤偶尔被标成未确认。宿主投影现在明确传递 active attempt 的 running 状态，共享消息类型、原 liveness 与时间线读取同一标记；历史／未确认标记为 false，终态与完成轮仍排除。旧客户端未提供字段时沿用其原时间判断，没有新增运行状态存储。

专项 `npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts` 为 39 文件、625 项通过，3.122 秒；宿主 `npx vitest run apps/desktop-client/test/projection.test.ts` 为 150 项通过，0.641 秒。类型检查 1.796 秒、UI／host 构建 16.647 秒、原生夹具构建 24.211 秒通过。集合存在重叠，不累加为独立测试总数。完整命令与输出保存在[本轮证据目录](../reports/assets/2026-11-25-codex-output-timeline/)。

最终 `npm run verify` 为 144 文件通过、3 文件跳过，1,878 项通过、10 项既有条件跳过，27.021 秒；进程组硬超时 60 秒。沙箱首次禁止清理测试读取 ps，允许本机进程检查后按原断言通过。源码库存为 60 路由、88 个 Zod schema；十一个上游文件的原始与当前摘要核验通过，原始来源保持，见[整仓回执](../reports/assets/2026-11-25-codex-output-timeline/repository-final-confirmed.json)和[上游登记](../reports/assets/2026-11-25-codex-output-timeline/vendor-registration.json)。

开发构建的实际 Electron 窗口输出验收为 5 组功能和无异常检查通过，浅深色阅读列 704px，缩略图 106×80px，900px 窄窗无横向溢出；图片字节 SHA-256 与消息回执一致，原路径变化和重载仍保持历史像素。原读图回归另外验证旧记录缺图提示与原放大窗口。均为隔离工作区，无在线模型调用，进程正常退出、临时数据删除，见[输出窗口](../reports/assets/2026-11-25-codex-output-timeline/window-positioned/result.json)、[几何与字节证据](../reports/assets/2026-11-25-codex-output-timeline/window-positioned/output-checks.json)和[原读图回归](../reports/assets/2026-11-25-codex-output-timeline/tool-images-regression/result.json)。

截图中的正文和重连由明确的显示夹具回放，沿用参考图的旧测试文案，不作为本轮线上模型或新增测试回执。文件修改／回读、图片保存和有界安全命令在临时目录实际执行。初验失败与脚本诊断保留；完整交付状态、最终安装包截图与安装回执由报告关联。

签名候选包 0.1.0／20261125082326 构建通过，127.910 秒，4,241 个输入前后一致，组合 SHA-256 为 `0f7fd9e62db159829cc4a642e00e7c51b8b177e2e202800ad8ef2eac6f72d6c3`，严格深度签名通过。ASAR 为 `c463a37d5de109e91dd0c12907304480b407c5ac3286cdf8ced961520b9567be`，原生宿主为 `b5f129731a09c3bf83ec66b1fdc61acd2441f75741a533f858eea102cdefd0f2`，见[构建回执](../reports/assets/2026-11-25-codex-output-timeline/release/build.json)。

包内 `smoke-window-lifecycle.mjs --codex-output` 为 5 组功能与无异常检查通过，覆盖运行命令、106×80 缩略图、SHA-256、原路径变化、键盘／原详情／放大、浅深色、900px 窄窗、平铺终答与重载。进程组 60931 正常退出、临时目录删除。既有工作区、输入控件与长任务发布检查分别含 13／10／7 项通过，均为包内隔离数据且无在线模型，见[包内输出回执](../reports/assets/2026-11-25-codex-output-timeline/packaged-window/result.json)、[实际几何](../reports/assets/2026-11-25-codex-output-timeline/packaged-window/output-checks.json)和[发布检查来源](../reports/assets/2026-11-25-codex-output-timeline/release/provenance.json)。

正式 `/Applications/Dravion.app` 已替换为构建 20261125082326 并重新打开。安装前后 workspace 权威、370 条消息、165 项分工、配置、知识记录／文件、附件与产物摘要全部一致，数据库 quick_check 为 ok、activeOrUnconfirmed 为 0。主程序与原生宿主正常运行，无调试／夹具参数；旧构建 20261124231145 保留在废纸篓，候选副本移除，安装器未写业务数据。见[安装回执](../reports/assets/2026-11-25-codex-output-timeline/release/installation.json)及[独立核验](../reports/assets/2026-11-25-codex-output-timeline/installed-proof.json)。保留工作区已有改动，未提交或推送。

<a id="provider-quota-approved-20261123"></a>

## 2026-11-23 额度卡确认稿完成记录

细化 R53／R65／R82／R89。按用户确认稿将浮卡设为 320px、额度行 27px、细条 4px；重置时间简写但保留完整可访问值，10% 以下有效余额使用局部警告色。提供方选择与打开锚点分离，切换时维持坐标，关闭清理定位；底部接原统一设置。没有新增请求、抓取或轮询。

专项命令 `node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/account-quota.vitest.config.ts` 为 43 项通过、0.870 秒。桌面 typecheck 用时 2.131 秒，UI／host build 用时 21.483 秒。根 `npm run verify` 为 1,795 项通过、10 项跳过、29.098 秒，所有进程组硬上限 60 秒。首次架构库存过期失败保留，刷新后通过。回执见[报告证据](../reports/2026-11-23-provider-quota-approved.md#证据)。

最终 `smoke-electron.mjs --provider-quota` 完成 20 项真实窗口检查，合成数据、legacy 权威、非安装包、无真实模型。标准浮卡 320 × 275.5px，切换前后 x=54、y=676.5；浅深色警告色分别 rgb(165,96,19)／rgb(213,163,101)。源码、脚本、可执行指纹在验收期间一致。进程 30290 正常退出，端口 58976 关闭，隔离数据删除，见[最终窗口结果](../reports/assets/2026-11-23-provider-quota-approved/smoke-verified/result.json)及[清理](../reports/assets/2026-11-23-provider-quota-approved/smoke-verified/fixture-cleanup.json)。

附加的 macOS 原生菜单按键验证两次未切换选项，失败记录保留。Playwright 上游 issue 28860 确认原生 select 菜单的自动化限制，最终使用 selectOption 验证双向切换，独立验证 Tab／Shift+Tab／Esc 焦点路径；不宣称原生菜单方向键已经实机通过。代码与脚本冻结交统一打包，新增需求不并入这一批。完整说明见[交付报告](../reports/2026-11-23-provider-quota-approved.md)。

<a id="claude-proxy-toggle-20261123"></a>

## 2026-11-23 Claude 默认代理开关完成记录

本轮细化 R18／R29／R82，按用户要求实际使用 REA 与 CraftAnything 分析本机 Muyu。设置的网络页新增默认开启的 Claude 代理开关、实际地址和明确保存状态；首次探测优先 7897，再选择其他可用本机代理，保存过的地址与关闭状态保持。详情见[代理开关报告](../reports/2026-11-23-claude-proxy-toggle.md)。

订阅与 Swift 原生启动路径共用 network-settings.json；最终统一应用或清除代理变量，移除旧账号覆盖、模型目录自动补回和额外 Anthropic API 转发器。原生每次启动重新读取配置，覆盖检测、普通执行及独立文本调用。旧独立入口缺设置文件时保留环境，损坏文件明确失败，不增加配置真相源或静默直连。

代理专项 36 项、界面 9 项、原生 4 项／12 场景通过；类型检查、桌面构建和隔离 Electron 设置窗口 15 项通过。冻结后整库 1795 项通过、10 项既有跳过，26.513 秒。真实 CLI 隔离探针确认读取 HTTP(S)_PROXY，无凭据请求直连 403、经 7890 返回 401；未调用真实账号生成内容，不据此承诺账号权限已恢复。命令和结果在[证据目录](../reports/assets/2026-11-23-claude-proxy-toggle/)。

统一版本 `20261123234952` 已于 2026-11-24 00:05（Asia/Shanghai）安装并重开。4200 个构建输入前后一致、严格签名通过，包内设置 15 项、额度 20 项、队列 9 组和导航 11 组通过，测试进程及临时数据清理完成。队列首轮测试时钟竞态保留失败证据，补充脚本只在证据目录调整时钟推进顺序并加强真实停止断言，候选及冻结源码未改。

正式配置默认开启并发现 `http://127.0.0.1:7890`；362 条消息、161 项分工与配置／知识／附件摘要均与安装前一致。正式程序与已验候选完全相同，无调试参数；旧版本保留在废纸篓，候选副本已清理，源码冻结解除。见[安装回执](../reports/assets/2026-11-23-claude-proxy-toggle/installation.json)、[安装后核验](../reports/assets/2026-11-23-claude-proxy-toggle/installed-proof.json)及[交付状态](../reports/assets/2026-11-23-claude-proxy-toggle/delivery-status.json)。未提交或推送。

<a id="queue-actions-20261123"></a>

## 2026-11-23 队列操作与侧边独立聊天完成记录

本轮细化 R29／R78／R80／R82／R96。待发项提供编辑、删除、在侧边聊天中打开和关闭排队；用户确认关闭后忙碌期间内容留输入框，已有队列继续，开关持久化。编辑仅在取消回执确认后恢复材料；停止成功立即解除等待，下一条仍服从时段准入。人可读说明见[队列报告](../reports/2026-11-23-queue-actions.md)。

侧聊复用原 RightPanel 和 ChatView／GroupView、单 SSE reducer 与显式 threadId 缓存。移转由宿主数据库 command 实现持久幂等，同步事务创建目标、冻结原 payload、取消源排队并写审计，失败整体回滚；复用原调度器，没有新执行循环。保留目标负责人、项目规格、只读授权、群成员和附件／引用／翻译。回执丢失可重放同一结果，已确认成功但本地清理失败仍打开侧聊并明确提示。

项目没有 selected 记录时先按既有 projectSnapshot 固定实际主线程；侧聊的负责人和工作目录不被主线程覆盖。双聊天快捷键、DOM定位容器及预览ID各自隔离。浏览器复验发现 BotSettingsDialog 的关闭按钮被固定侧栏按钮遮挡，DravionExtension 复用面板抑制逻辑解决，并通过真实点击退出。

宿主 5 文件 218 项及核心 19 项通过，含新增 15 项移转用例；线程缓存子集 297 项通过。最终聊天为 36 文件 578 项通过，6.016 秒；最终类型检查 2.270 秒、独立 UI 构建 17.648 秒通过。整库 npm run verify 33.674 秒退出 0，135 文件通过、3 文件跳过，1795 项通过、10 项既有条件跳过。集合有重叠，不累加。整库检查先于最后的详情互斥小修，小修后重跑类型、构建、聊天及窗口检查；相同侧聊重新打开的一行依赖修正另经最终类型、构建和队列窗口复验。

最终真实 Chrome 队列 9 组 7.513 秒、消息导航 11 组 21.851 秒通过。队列窗口实际验证失败取消／移转、网络成功后回执丢失、刷新恢复、本地清理失败仍打开及重开、关闭排队及异步翻译保护、两侧草稿、独立执行一次、SSE回复、群队列清空、停止后仍等待时段、搜索和退出、深浅主题及 800px。页面异常及外网请求为零，没有真实模型调用；浏览器、server、Runtime 和临时目录已清理。原始结果见 [browser-ready-final](../reports/assets/2026-11-23-queue-actions/browser-ready-final/checks.json)、[navigation-verified](../reports/assets/2026-11-23-queue-actions/navigation-verified/checks.json)及同目录 cleanup.json。

宿主专项后共享 runtime 合入两行代理参数调整，内存撤销精确命中原专项 hash，其余七文件一致；保留原测试指纹并独立记录[合并差异](../reports/assets/2026-11-23-claude-proxy-toggle/runtime-integration.json)。最终浏览器直接运行合并后的宿主，未回退或覆盖其他任务源码。

初期脚本主题、动画测量和时段计时竞争的失败回执保留；原产品关闭按钮遮挡已修，未降低断言或强制点击。17项上游登记由原source-manifest核验，范围外登记未变，见[登记证据](../reports/assets/2026-11-23-queue-actions/store/vendor-registration.json)。最终源码与构建输出摘要、差异及审查见[证据目录](../reports/assets/2026-11-23-queue-actions/)，统一交付状态见[handoff.json](../reports/assets/2026-11-23-queue-actions/handoff.json)。本任务未独立打包安装、提交或推送。

2026-11-24 统一安装完成，正式 `/Applications/Dravion.app` 构建 `20261123234952` 与已验候选哈希一致，原有 362 条消息、161 项分工及配置、知识、附件摘要保持。包内队列 9 组、导航 11 组通过且已清理；停止用例的补充副本仅在真实取消回调后推进时钟，确认一次 HTTP 停止、一次取消、下一条仍 queued/idle。原失败和全部原断言保留，产品及冻结脚本未因此修改。见[安装回执](../reports/assets/2026-11-23-claude-proxy-toggle/installation.json)、[停止证明](../reports/assets/2026-11-23-claude-proxy-toggle/packaged-queue-final/manual-stop-proof.json)及[交付复核](../reports/assets/2026-11-23-queue-actions/installed-review.json)。

<a id="provider-quota-compact-20261123"></a>

## 2026-11-23 额度悬浮卡精简完成记录

按 R53／R65／R82／R89 的用户细化，参考已引入 Dragon API QuotaStack，把账号额度悬浮卡改为账号身份一行、每窗口一行周期／细条／剩余比例／简短重置时间。标准双账号三个窗口的实际高度由 502.17px 降至 256.5px，每行 23px，条高 5px。全部账号与窗口保留，原额度详情页保持完整，说明见[精简报告](../reports/2026-11-23-provider-quota-compact.md)。

继续复用 providerQuotaAccounts、EmployeeQuotaReading 与 useQuotaExpiry；条和数字统一为剩余量。过期保留上次值但无有效 meter，余额不换算比例，未知／未绑定／失败保持明确状态。没有新增请求、轮询、绑定或配置状态。改动仅三个产品文件和两份已有验收文件，架构库存已同步。

上一批冻结时在隔离副本实现；构建 `20261123220807` 安装并解除冻结后核对改前摘要，使用 apply_patch 合入。合入后额度与账号组件 36 项、类型检查、UI／host 构建、架构检查均通过；实际 Electron 窗口 18 项覆盖浅深色、窄窗、长名称、过期、滚动、键盘和设置深链，见[结果](../reports/assets/2026-11-23-provider-quota-compact/smoke/result.json)。无真实模型请求，无额外业务写入，全部测试进程及临时数据已清理。

早期缺少隔离构建配置和原生资源，以及并行窗口切换超时的失败记录保留；完整配置、串行原断言复验通过。当前源码可进入下一批统一打包，详见[冻结输入与交接](../reports/assets/2026-11-23-provider-quota-compact/handoff.json)。本轮没有自行打包、安装、提交或推送；当前正式安装包不包含这次精简。

<a id="model-brand-colors-20261123"></a>

## 2026-11-23 模型菜单品牌图标恢复原色完成记录

本轮细化 R29／R82。用户明确无彩图标发生在“选择模型的时候”，仅删除 model-sources.css 对品牌 SVG／path 的 currentColor 覆盖和图片 grayscale(1)，保留 object-fit。Claude 恢复 #d97757，DeepSeek 恢复 #5786fe，WorkBuddy／豆包使用原彩素材；Codex 保留随主题变化的黑白标志，菜单背景和选中态沿用黑白主题。说明见[交付报告](../reports/2026-11-23-model-brand-colors.md)。

统一打包者在尚未构建时明确开放此两处删除的窗口。该文件原 SHA-256 为 ab5fd5e35515c87e988b830f130b7572a41a68057acb929179a5d1b0ef1ff22d，新值为 68706e0864964b1eaff7c4fce44d1cb8b0cfb348613bf194f8155e53b1232657，与[预审补丁](../reports/assets/2026-11-23-model-brand-colors/proposed.patch)完全一致。未修改 SourceModelMenu、ModelPicker、额度图标、主导航或其他生产文件，不涉及上游源码补丁。

既有 model-access 专项 5 文件 109 项通过，2.007 秒；桌面类型检查通过，2.660 秒；UI 输出到独立 .build/model-brand-colors/renderer，18.251 秒构建通过；根 npm run verify 通过，26.193 秒，134 文件通过、3 文件跳过，1772 项通过、10 项既有跳过。每项使用已有 run-check.py 的 60 秒进程组硬超时，原始回执为 [targeted.json](../reports/assets/2026-11-23-model-brand-colors/targeted.json)、[typecheck.json](../reports/assets/2026-11-23-model-brand-colors/typecheck.json)、[build.json](../reports/assets/2026-11-23-model-brand-colors/build.json)与[verify.json](../reports/assets/2026-11-23-model-brand-colors/verify.json)。

最终 Chrome 检查运行实际独立构建，preview:false，共 6 组通过，3.418 秒。浅深色分别验证五品牌的实际 fill／filter、图片加载、黑白菜单背景、鼠标和方向键切换、Home、Esc 关闭与焦点恢复、760×640 无溢出。未调用真实模型，外网请求及页面错误均为零，浏览器、宿主和临时目录已清理；见[浏览器结果及截图](../reports/assets/2026-11-23-model-brand-colors/browser/checks.json)、[清理记录](../reports/assets/2026-11-23-model-brand-colors/browser/cleanup.json)。前期 CSSOM 预览和脚本诊断分别保留，不替代最终构建验证。

源码现已冻结，状态 ready_for_unified_packaging。[交接记录](../reports/assets/2026-11-23-model-brand-colors/handoff.json)已通知统一打包及模型菜单聊天，纳入当前统一包；本聊天未独立打包安装、提交或推送，保留共享工作区的其他改动。

<a id="settings-consolidation-implementation-20261123"></a>

## 2026-11-23 工作空间与统一设置实施记录

按用户确认的设计实施 R29／R65／R67／R82／R89／R96。独立工作空间外壳移除，配置融入原 SettingsModal 的七分类；头像菜单保留三个动作。员工管理和知识库复用原组件进入主内容区，保留原聊天选择、返回入口及草稿。应用连接和本地插件复用 embedded 模式，旧入口集中进入设置，不改变原账号、安装、权限或执行权威。

宿主 projectConfig 显式给出 settingsCapabilities，配置帧传递同一字段。电脑库存、服务端手机配对和自定义域名未接入时不挂载；未声明的原上游配置保持兼容，尚未读取配置时不提前请求。设置深链保留右栏参考内容，原生聊天和新项目导航关闭设置后进入目标；帮助只保留版本、快捷键和明确的上游许可。详情见[实施报告](../reports/2026-11-23-settings-consolidation-implementation.md)。

已有 run-check.py 保持 60 秒进程组硬超时：设置专项 9 文件 101 项通过（1.999 秒），侧栏 2 文件 55 项（1.895 秒），连接组件 4 文件 24 项（0.864 秒），宿主投影 148 项（1.065 秒）。集合重叠，不累加宣称独立总数。最终类型检查及 UI／host 构建通过。原始命令与结果在 [settings-final](../reports/assets/2026-11-23-settings-consolidation-implementation/settings-final.json)、[sidebar](../reports/assets/2026-11-23-settings-consolidation-implementation/sidebar.json)、[connectors](../reports/assets/2026-11-23-settings-consolidation-implementation/connectors.json)、[settings-host](../reports/assets/2026-11-23-settings-consolidation-implementation/settings-host.json) 和 [build-frozen](../reports/assets/2026-11-23-settings-consolidation-implementation/build-frozen/verification.json)。

整库 repository suite 四片为 698、281、368、434 项，共 1,781 项通过，1 项既有跳过；边界、许可、架构库存、架构测试、初始化／清理脚本与类型检查通过，见 [repository-final](../reports/assets/2026-11-23-settings-consolidation-implementation/repository-final/verification.json)。首次架构清单过期的 failed 回执保留；最终两处设置深链改动后再执行类型检查、构建、设置窗口及 [architecture-frozen](../reports/assets/2026-11-23-settings-consolidation-implementation/architecture-frozen.json)，没有无依据重跑已通过整库测试。

实际 Electron 设置窗口使用隔离 Workspace 和 Swift 宿主，15 项检查覆盖菜单、分类、八个旧深链、参考文档保留、草稿、实际网络保存与拒绝、绑定不变、浅深色、736px／390px、焦点及清理，见 [smoke-ready](../reports/assets/2026-11-23-settings-consolidation-implementation/smoke-ready/)。同批额度悬浮 15 项、右栏／翻译 12 项兼容检查也通过，分别在 [provider-quota-smoke](../reports/assets/2026-11-23-settings-consolidation-implementation/provider-quota-smoke/) 与 [right-panel-smoke-2](../reports/assets/2026-11-23-settings-consolidation-implementation/right-panel-smoke-2/)。额度和右栏验收先于最后深链小修，未称为最终包验证；没有请求真实模型或修改正式用户数据。

公共 account-navigation 支持统一设置打开和 closeWorkspacePage，11 个同批消费脚本适配并通过语法检查；历史 workspace 专用旧外壳专项未全部迁移，不计作通过。产品与脚本输入冻结清单在 [frozen-inputs.json](../reports/assets/2026-11-23-settings-consolidation-implementation/frozen-inputs.json)，当前交付以 [handoff.json](../reports/assets/2026-11-23-settings-consolidation-implementation/handoff.json) 为准。未独立打包、安装、提交或推送，保留共享分支和并行改动。

<a id="native-chat-status-20261123"></a>

## 2026-11-23 原生聊天状态完成记录

本轮细化 R29／R67／R82／R96。已知的“Codex 已开始本次调用”只在 status 类型精确匹配时不生成显示行；实时与历史共用 publicProgressParts。确认取消且正文为已知宿主占位时，projectMessage 复用 STOPPED_TURN_NAME，保留消息身份、回合、完成时间及文件变更。unknown／unconfirmed／仅 interrupted 和非占位正文不转换，不改历史存储。

确认失败及超时统一复用 failedTurnTool，不再限于 system 作者；错误详情去除已知宿主包装后完整保存在 tool.output，短摘要单独保存。FailedTurnRow 读取 output，复用 ErrorRow 的标题／详情折叠和重试，避免 tool.name 的 600 字限制截断已有输出。服务繁忙显示“服务繁忙，请稍后重试。”，相同过程提示与终态合并，重连计数、真实工具及模型正文保留。完整说明见[报告](../reports/2026-11-23-native-chat-status.md)。

使用既有 run-check.py 执行 60 秒进程组硬超时。投影及通知两文件 163 项通过，0.833 秒；最终聊天专项 33 文件 524 项通过，3.889 秒。桌面类型检查 2.384 秒、UI／host 构建 21.157 秒通过；[投影回执](../reports/assets/2026-11-23-native-chat-status/projection-complete.json)、[聊天回执](../reports/assets/2026-11-23-native-chat-status/chat-verified.json)、[构建回执](../reports/assets/2026-11-23-native-chat-status/build-verified/verification.json)保留命令、耗时与结果。构建后本轮仅调整测试集合、smoke 定位和文档，没有再改产品源码。

根验证通过既有 verify-dsh-desktop.py 的 repository suite 分四组运行，分别 697、281、368、434 项通过，共 1780 项及 1 项既有跳过。边界、许可、脚本测试和类型检查通过；该轮总体 failed 的唯一检查为架构清单过期。随后按既有生成器刷新清单，check:architecture 独立复验通过，60 个路由、88 个 schema。保留[原整库回执](../reports/assets/2026-11-23-native-chat-status/repository/verification.json)和[架构复验](../reports/assets/2026-11-23-native-chat-status/architecture-final.json)，不改写历史结果。

真实 Electron 窗口使用隔离 Workspace、Swift 系统宿主及 synthetic-native 执行器，完成 13 类检查。四次执行结果为 completed、completed、cancelled、failed；验证取消只出现一个停止行、重载后仍一致、底层原文不变、employee 失败走原生错误及重试入口，保留原发送、技能、文件、配置删除和工作流检查。无页面、控制台或 HTTP 异常；pid 68773 正常退出，端口 61895 对应会话及临时业务数据清理完成。窗口结果、输入指纹、两张状态截图和清理回执保存在 [smoke-final](../reports/assets/2026-11-23-native-chat-status/smoke-final/)。

证据边界：未请求真实模型，未验证在线繁忙响应或正式安装包；完整长错误详情由组件测试覆盖，未在 GUI 展开。窗口验收对应 runner-inputs.json 记录的构建，之后并行任务重建了共享 dist，不能将其称为当前最新产物验收。初次错误包装期望、类型问题、旧侧栏按钮定位和临时扩大上游测试失败均保留。扩大测试 49 项失败涉及未适配的完整页面夹具、EventSource 和未加载德语包；本轮撤回该临时扩展，最终集合保留适用的原生失败组件及既有桌面基线，不删除上游测试或以 skip 冒充通过。

源码、证据及报告已留存，状态为 ready_for_unified_packaging，见[交接文件](../reports/assets/2026-11-23-native-chat-status/handoff.json)。本轮不单独打包安装；保持 desktop/scheduler-visuals 分支及并行改动，未提交或推送。

<a id="translation-toggle-state-20261123"></a>

## 2026-11-23 翻译开关状态可辨认完成记录

本轮细化 R29／R78／R82／R96。输入区翻译入口从单字色差改为“翻译已开／翻译已关”与小开关位置、开启底色；保存中可见，失败说明操作未确认，状态继续以桌面快照为准。保留双向翻译、草稿、原文保护、取消及未确认调用机制，未新增 API 或配置真相源。报告见[翻译状态优化](../reports/2026-11-23-translation-toggle-state.md)。

47 项界面、设置与草稿测试通过，类型检查和桌面构建通过，真实 Electron 隔离窗口 12 项检查通过，覆盖浅深色、760px、保存中／失败、键盘及原右栏流程。测试数据、窗口、调试端口和 PTY 已清理，命令、结果与截图见[证据目录](../reports/assets/2026-11-23-translation-toggle-state/)。首次全量检查遇到并行导航的中间源码状态，补齐后复验通过；错误措辞和可访问名称的评审问题已修正。

统一版本 `20261123220807` 已于 2026-11-23 22:33（Asia/Shanghai）安装并重开，4,186 个构建输入前后一致，严格签名、主进程及原生宿主通过，无调试参数。最终整库 1,772 项通过／10 项既有跳过，包内六套 Electron 共 90 项及导航 11 组／品牌色 6 组浏览器检查通过且全部清理。首次插件进程用例读取空PID文件失败，单独及整库复跑通过，未改代码或断言。

362 条消息、161 项分工及配置／知识／附件摘要与安装前一致；ASAR `9d227c454bcbc8244c1bdc7782ddd43e5338bfc1e0e33b37f4e7c45025fbbc7a`，native host `76e238b7c88118a2ca3681f62c939e08e5e696d5cdbbfd11eb1fdd11f83d90da`。旧版本 `20261123200757` 留在废纸篓，额外候选副本清理；无构建后源码排除。回执见[安装记录](../reports/assets/2026-11-23-translation-toggle-state/installation.json)、[交付状态](../reports/assets/2026-11-23-translation-toggle-state/delivery-status.json)及[正式包证据](../reports/assets/2026-11-23-translation-toggle-state/package/)。本轮冻结已解除，新的额度布局及队列交互另批；未提交或推送。

<a id="settings-consolidation-design-20261123"></a>

## 2026-11-23 工作空间与设置整合设计记录

本轮关联 R29／R65／R67／R82／R89／R96，按用户要求完成信息架构和取舍设计，尚未实施产品迁移。建议撤掉独立工作空间弹窗及账号菜单中的功能目录，配置归入原设置容器的七个分类，工作型页面保留主界面入口。头像菜单保留身份、账号与用量、设置、帮助与关于；既有额度悬浮、员工和项目、会话工作目录与翻译保留。详见[设计报告](../reports/2026-11-23-settings-consolidation.md)。

当前源码核对确认简单设置模式固定开启，常驻五分类，隐藏项与团队权限分别保留能力条件；云账号、托管“安装”、手机设备与桌面组件不能按名称混为一项。迁移设计要求复用已有状态和读写命令，旧入口深链到同一容器，不删除 DravionExtension 的其他职责，也不将跨账号客户端用量当成所选账号额度。

运行 `node docs/reports/assets/2026-11-23-settings-consolidation/verify-design.mjs`，32 项离线设计检查通过。包括七分类、三菜单深链、两项额度快捷入口、五个工作入口、返回聊天、状态恢复、Escape／焦点、外部关闭、浅深色四档宽度及无脚本错误／网络请求。隔离 Chrome 已关闭；[原始回执](../reports/assets/2026-11-23-settings-consolidation/verification.json)、检查脚本、设计源文件和四张截图保存在同目录。证据仅证明设计稿行为与布局，不代表真实应用迁移、API 或安装验收。本轮未改产品源码、构建、打包、安装、提交或推送。

<a id="provider-quota-hover-20261123"></a>

## 2026-11-23 侧栏 Codex／Claude 额度悬浮完成记录

本轮细化 R53／R65／R82／R89。用户截图指定圆形账号头像上方的两个位置新增 Codex／Claude 图标，悬停查看类似 Muyu 的账号额度。`ProviderQuotaRail` 共享 `useDesktopSnapshot`，复用 OpenMausBot 品牌图标、子菜单定位及弹层关闭；只增加只读投影，无额度轮询和认证请求。`providerQuotaAccounts` 按独立账号、显式绑定和未占用监控账号分别输出；多绑定明确歧义，不按提供方猜测或相加。

`AccountQuotaReading` 从原账号页提取，两个调用方共用窗口、剩余与重置语义；`useQuotaExpiry` 只按最近到期时间本地重算。焦点保持仅关联当前图标或卡片，鼠标移入卡片后可滚动；80ms 打开、150ms 移开宽限，Escape 关闭并恢复触发按钮。640px 短窗口收紧间距但保留 42px 交互尺寸。

针对性 UI 32 项、共享投影 49 项通过，桌面类型检查和构建通过。命令、耗时和整库结果在[验证回执](../reports/assets/2026-11-23-provider-quota-hover/verification.json)。实际 Electron 隔离窗口 15 项检查通过，涵盖双主题、900×640、侧栏收起、10 个账号滚动、失效和无绑定、键盘、无额外业务写入、渲染异常和清理。原侧栏细线与知识库导航另有 5 项回归通过。证据使用合成账号，不证明真实服务商读数。

前三次窗口验收修正严格协议夹具及窗口活动心跳断言，失败未吞掉，详见[历史记录](../reports/assets/2026-11-23-provider-quota-hover/verification-history.json)。统一包 `20261123200757` 已通过签名、源码及包内检查并安装，消息、配置、知识与附件核对保留，见[安装回执](../reports/assets/2026-11-23-provider-quota-hover/installation.json)。额度、侧栏、模型、运行详情与导航的包内证据及范围见[侧栏额度悬浮报告](../reports/2026-11-23-provider-quota-hover.md)；源码冻结已释放，所有改动保持原分支，未提交或推送。

<a id="inspector-exit-20261123"></a>

## 2026-11-23 运行详情退出交互完成记录

本轮细化 R53／R65／R82。用户截图显示 Inspector 关闭小叉与常驻右栏固定开关在同一区域重叠。主界面与 DravionExtension 复用 chatPanelSelection，按原 inspectorOpen、实际 bot、group、chiefStep 和 remoteClient 派生详情可见状态，保留原失效选择回退。打开时收起常驻 RightPanel、隐藏固定入口并禁止其抢焦点；Inspector 使用可见“返回聊天”按钮和 Esc，关闭后聚焦原聊天输入框且不滚动。未新增面板状态权威，报告见[运行详情退出修复](../reports/2026-11-23-inspector-exit.md)。

`npx vitest run --config apps/desktop-client/renderer/inspector.vitest.config.ts` 最终五文件、49 项通过，耗时 2.96 秒。测试包含原 live-panels 的实时批处理／切换，Inspector 按钮与 Esc、草稿和选区、原 store 仅 inspectorOpen 变化，共享 Hook 的浮层／输入法／父归属、RightPanel suppressed 的按钮／Esc／焦点，以及六项可见性边界。既有葡语用例改为等待语言包加载。`npm run typecheck -w @dravion/desktop-client` 与 `npm run build -w @dravion/desktop-client` 通过，输出保存在[报告证据目录](../reports/assets/2026-11-23-inspector-exit/)。

`python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4 --evidence-dir /tmp/dravion-inspector-repository` 全链通过。四组分别 690、280、368、434 项，共 1,772 项通过、1 项既有跳过；每个进程组硬超时 60 秒，边界、许可、架构库存、架构测试、集成准备测试、清理测试和类型检查均通过。[回执](../reports/assets/2026-11-23-inspector-exit/repository/verification.json)和同目录文本保留各命令及耗时。

`DRAVION_WORKSPACE_FIXTURE=1 DRAVION_NATIVE_HOST=platforms/desktop/.build/out/Products/Release/DravionDesktopHost node apps/desktop-client/scripts/smoke-electron.mjs --inspector` 使用绝对宿主路径执行，最终 Electron 开发构建通过 9 项结果，Workspace 权威、隔离数据、无真实模型调用。浅深色三标签、640×820 窄窗、关闭按钮中心点击命中、菜单 Esc 优先、草稿与输入焦点及进程清理均通过。[窗口结果](../reports/assets/2026-11-23-inspector-exit/verified-final/result.json)、[几何](../reports/assets/2026-11-23-inspector-exit/verified-final/inspector-checks.json)及同目录九张截图可复核。整仓验证早于最后的前端可见性提取，最终改动以 49 项专项、类型检查、构建、架构库存检查与本轮窗口重验覆盖。

事件读取接口已有 501 未接入问题保留，Events／Raw 仅验证真实错误状态可退出，不声明数据功能完整。旧右栏综合检查在并行输入框修改的一像素装饰测量失败；由输入框任务处理，原始失败保留。本轮首次专项在检查完成后因错误正文读取挂起触发 60 秒硬超时，诊断加入两秒上限并明确记录 bodyReadError 后完整重跑通过，失败临时目录也已清理。没有把失败改写为通过。

用户指定统一打包安装后，本轮不独立生成候选或安装。状态为 `ready_for_unified_packaging`，[交接文件](../reports/assets/2026-11-23-inspector-exit/handoff.json)提供本轮输入摘要和包内复验命令；当前正式版是否包含修复由统一交付确认。源码、证据和报告已保存，没有提交或推送。[最终复核](../reports/assets/2026-11-23-inspector-exit/final-review.json)记录清理与来源摘要。

<a id="composer-integrated-surface-20261123"></a>

## 2026-11-23 输入框整体优化完成记录

本轮细化 R29／R82／R96。用户反馈输入框顶部灰条与正文割裂，现将唯一 ComposerWorkspaceToolbar 移入原文字输入容器，删除独立背景、圆角和重叠缩进；桌面沿用同一个外壳，手机保留原加号与输入胶囊。业务状态、目录绑定、翻译、权限和发送流程均沿用现有实现，报告见[输入框整体优化](../reports/2026-11-23-composer-integrated-surface.md)。

运行 `python3 scripts/verify-dsh-desktop.py --suite translation`，六组测试分别为 206、36、26、5、11、43 项，共 327 项通过；类型检查通过。`--suite desktop-build` 类型检查及构建通过。整库使用 `--suite repository --repository-shards 4`，四组分别 690、280、368、434 项，共 1,772 项通过、1 项既有跳过，边界、许可、架构库存及类型检查通过；每个测试进程组硬上限 60 秒。完整命令、时间和输出见[专项](../reports/assets/2026-11-23-composer-integrated-surface/targeted/verification.json)、[构建](../reports/assets/2026-11-23-composer-integrated-surface/build/verification.json)和[整库](../reports/assets/2026-11-23-composer-integrated-surface/repository-verified/verification.json)。

实际 Electron 的 `smoke-electron.mjs --right-panel` 在开发产物及签名候选中各通过 11 项，Workspace 权威、隔离数据、真实 Swift 宿主、无真实模型调用。桌面高度 134px、工具栏 28px、正文间距 8px，工具栏无独立背景／边框／圆角；浅深色、900×640、760×640、草稿、翻译键盘操作与固定侧栏按钮均通过。回执及截图见[开发版](../reports/assets/2026-11-23-composer-integrated-surface/smoke-development-final/result.json)、[候选包](../reports/assets/2026-11-23-composer-integrated-surface/smoke-packaged/result.json)及[几何](../reports/assets/2026-11-23-composer-integrated-surface/smoke-packaged/right-panel-geometry.json)。

首次两轮窄窗检查测量了外层装饰伪元素的 1px 边缘，并读取到媒体查询切换过程中的中间尺寸；改为等待手机输入容器完成布局，测量真实文字容器后通过。早期整库架构库存受并行新增文件影响过期，更新库存后整链通过。失败原始目录 `smoke-development`、`smoke-development-2`、`repository` 与 `repository-final` 保留，未覆盖。

两次候选完整输入保护因并行任务更新测试及 smoke 脚本拒绝，不能声明完整源码指纹通过。候选 0.1.0／20261123194743 的应用源码在构建中未变，严格签名通过，277 个包内构建文件与本机构建逐一一致，ASAR SHA-256 为 `96f5df0fc9f4e75ca35466817d8dc61e62237fe2eb3bf444d0c97ecf257e4b95`。见[差异](../reports/assets/2026-11-23-composer-integrated-surface/package-final/rejection.json)、[身份](../reports/assets/2026-11-23-composer-integrated-surface/package-final/candidate-validation.json)和[包内比对](../reports/assets/2026-11-23-composer-integrated-surface/package-final/archive-dist-comparison.json)。

用户要求由统一任务纳入打包安装后，本轮停止独立打包及安装，保留已完成源码和证据，[接续状态](../reports/assets/2026-11-23-composer-integrated-surface/handoff.json)标记 ready_for_unified_packaging。所有本轮测试窗口、端口、PTY 与临时数据已清理，见[最终清理](../reports/assets/2026-11-23-composer-integrated-surface/final-cleanup.json)。没有提交、推送或替换日常安装版。

<a id="account-quota-monochrome-20261123"></a>

## 2026-11-23 账号额度、底部账号入口与黑白主题完成记录

本轮细化 R53／R65／R82／R89，按用户要求合并模型连接与额度用量，最左列底部使用唯一圆形账号入口，并将主题收敛为黑白两套。新要求覆盖 11 月 20 日暖纸／陶土配色与底部账号文字行；完整说明见[交付报告](../reports/2026-11-23-account-quota-monochrome.md)。

### 实现与验证范围

AccountQuotaPage 顶部按当前员工／Bot 连接显示账号，下方读取同一身份的官方额度窗口和 Dravion 已报告 Token。现有客户端账本缺少 accountID，明确作为跨账号汇总；未知、过期、认证异常或冲突读数不显示有效进度。管理页复用 ConnectionsPage，保留登录、连接与监控配置。

useQuotaSync 使用 30 秒串行计时器，默认关闭，可见性暂停并清理；以完整 connection:/quota: 选择键隔离异步错误。Codex refreshUsage 只读取 account/read 与 account/rateLimits/read，不改认证与套餐观测，不启动 login status；失败保留旧用量并标记过期，校验账号身份与忙碌状态。

quota.visible 可选 polling 布尔值，原生省略时保持旧行为；页面传 polling:false 保留 Token 可见性与手动读取，避免重复额度计时器。Electron desktop IPC 经当前 Runtime，再到 WorkspaceDesktop 的 system.desktop 投影。实际窗口发现的裸命令绕过已修复，SystemHost 业务拒绝边界保留。

SidebarProfileMenu 复用原键盘、身份和菜单，仅 portal 到 MuseActivityRail 底部。导航提示延迟 60 毫秒、过渡 90 毫秒，选中块移动 180 毫秒，减少动态效果时关闭。skins 保留两种可选主题，旧彩色 ID 按明暗迁移；灰阶交互令牌集中定义在 interaction-palette.css。

### 测试证据

前端账号额度 13 项（0.548 秒）、账号管理 27 项（0.795 秒）、主题 26 项（0.591 秒）、员工额度 10 项（1.01 秒）通过，桌面 tsc 与 UI／host 构建通过。命令及退出状态见[验证摘要](../reports/assets/2026-11-23-account-quota-monochrome/validation-summary.json)。后端 Codex 用量、账号回归与桌面协议 53 项通过，墙钟 16.191 秒，见[原始结论摘要](../reports/assets/2026-11-23-account-quota-monochrome/accounts-backend-tests.json)。

原生 DesktopSpendTests 共 7 项通过（0.506 秒）：embeddedFixtureFiltersAndPaginatesWithoutOpeningLegacyWindows、visibleSpendRemainsReadableWithoutStartingQuotaPolling、bothNativeEntriesAcceptOnlyBooleanPollingAndKnownVisibilityParameters、sessionWindowUnknownPricesAndReadLimitsSurviveProjection、disabledOrClosedMonitorCannotPublishLateReads、readFailuresAreVisibleAndAClosedMonitorDoesNotRestart、missingTokenBreakdownStaysMissingAndChartPayloadIsBounded。

执行命令为 `swift test --package-path native --scratch-path ../../platforms/desktop/.build --disable-automatic-resolution --skip-build --filter DesktopSpendTests`。另执行 desktop-command／desktop-protocol 18 项（0.676 秒）及真实系统宿主往返 1 项（0.831 秒）；原输出在本聊天工具回执，未伪造原始日志文件。后端测试均由 60 秒进程组硬超时包装。

整仓使用 `python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4 --evidence-dir /tmp/dravion-account-quota-repository-final` 执行完整 verify 链，最终 1,757 项通过、1 项既有跳过；四片为 685、270、368、434 项通过。边界、许可、库存、脚本测试、类型检查全部通过；[永久回执](../reports/assets/2026-11-23-account-quota-monochrome/repository-verification.json)保留命令与摘要，长日志留在临时目录。

### 打包与实际窗口

macOS 候选 0.1.0／20261123191629，构建前后 4,160 个输入一致，SHA-256 为 d771f65c6885ed374dca58f025b1241204f0b48ef18f37c7cc92145efa0bb1fa。ASAR 为 c2c5d9e61c4842d6f83db6bb05fd77eaf50a20edbd027b046b9eb163bb8adbe5，原生宿主为 5629140d6b5bb9d0d6a5955b87601551ba0f98c91a8dd18a5623965bf67754ef，严格签名通过，耗时 218.952 秒；见[包回执](../reports/assets/2026-11-23-account-quota-monochrome/package-final/build.json)。

候选包本身以 Workspace 权威运行账号额度专项 10 项、主题专项 18 项，均 packaged=true、fixture=true、usedRealModel=false，见[账号窗口](../reports/assets/2026-11-23-account-quota-monochrome/packaged/result.json)与[主题窗口](../reports/assets/2026-11-23-account-quota-monochrome/packaged-appearance/result.json)。浅深色、900×640、灰阶 AA 对比度、菜单、60 毫秒提示与减少动态效果通过；账号切换不串数据，自动同步不再被系统协议拒绝。截图已逐张目视核对，两个包内窗口正常退出并清理隔离数据。

首次打包因另一会话更新原生构建记录而失败，最终重新打包通过。旧侧栏脚本在与本轮账号功能无关的员工工具栏状态定位器处超时，未计作通过，其[失败回执](../reports/assets/2026-11-23-account-quota-monochrome/sidebar/result.json)保留；超时进程已退出，样例数据已删除。本轮未调用真实模型或服务商账号，未在 Windows 实机验证，未安装或重启正式应用，未提交或推送。

<a id="translation-network-composer-20261123"></a>

## 2026-11-23 翻译 API、网络连接与输入区目录完成记录

本轮实施 R29／R78／R82／R88／R92／R96，采纳 ADR-075。独立翻译配置支持 DeepSeek 官方和 OpenAI 兼容流式接口，Workspace 只保存非敏感资料和凭据引用，macOS 原生桥按严格参数与完整 UUID 校验访问安全存储。端点改变要求重输密钥；替换后的旧凭据有持久清理记录，已提交配置遇清理失败显示 cleanupPending，下次保存继续清理。来源切换沿用活动翻译和未知调用保护，保存不调用模型。

网络使用四个动态回环监听入口区分应用、浏览器、宿主和执行器，支持 HTTP、HTTPS CONNECT、WebSocket、系统／直连／HTTP(S) 代理及域名规则。socket 字节决定上下行记录，最多 500 条历史与 400 条活动连接，只保存内存元数据；阻止规则关闭已有连接，路由失败明确报错。宿主 fetch 复用 Undici ProxyAgent，原生及 Workspace Claude／Codex 子进程注入环境，账号专用代理仍优先。

最终审查补充真实 IP 校验，127.public.example.test 不按回环绕过；HTTP 与 WebSocket 使用 HTTP_PROXY，CONNECT 使用 HTTPS_PROXY，可分别回退至 ALL_PROXY，系统代理选择同样按显式协议；IPv6 上游 hostname 去掉 URL 括号。SOCKS、CIDR NO_PROXY、外部应用、忽略代理环境变量的进程及 Windows Portable Providers 属于明确未支持或未采集边界，四类来源不是 PID 扫描。

ComposerWorkspace 在原项目、员工 profile、私人助手和频道关联上读写目录，校验 revision、员工身份、已有绝对路径及空闲状态，并将项目注册、绑定和审计原子提交。任务目录只读，workflow 不开放修改，旧失败重试保留原冻结路径。顶部唯一“译”与目录入口共用工具栏，底部权限／模型／发送沿用原逻辑。左右开关固定于应用视口并挂载根层，解决头部堆叠遮挡；样式沿用当前主题变量。

### 专项与整库验证

最终专项合计 327 项通过，类型检查通过。统一脚本的各进程组硬超时 60 秒，命令、墙钟耗时、退出状态和代码指纹见[最终专项回执](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/verification.json)。完整用例名称位于对应原始日志。

| 命令标签 | 项数／状态 | 命令墙钟 | 原始日志 |
| --- | --- | --- | --- |
| translation-host | 206 项通过 | 4.549 秒 | [translation-host.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/translation-host.txt) |
| composer-host | 36 项通过 | 1.455 秒 | [composer-host.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/composer-host.txt) |
| network-host | 26 项通过 | 0.556 秒 | [network-host.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/network-host.txt) |
| network-ui | 5 项通过 | 0.715 秒 | [network-ui.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/network-ui.txt) |
| composer-ui | 11 项通过 | 0.649 秒 | [composer-ui.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/composer-ui.txt) |
| translation-ui | 43 项通过 | 0.615 秒 | [translation-ui.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/translation-ui.txt) |
| desktop-typecheck | 退出 0 | 2.048 秒 | [desktop-typecheck.txt](../reports/assets/2026-11-23-translation-network-composer/targeted-reviewed/desktop-typecheck.txt) |

`npm run verify` 最终退出 0／35.141 秒，135 文件通过、1 文件跳过，1,757 项通过、1 项跳过，见[整库命令回执](../reports/assets/2026-11-23-translation-network-composer/repository-persistent-panel/verification.json)及[完整输出](../reports/assets/2026-11-23-translation-network-composer/repository-persistent-panel/repository-validation.txt)。前一轮因 WORKSPACE_PAGE_IDS 仍缺翻译／网络而失败，原始 1,746 通过／1 失败／1 跳过记录保留在[旧回执](../reports/assets/2026-11-23-translation-network-composer/repository-final/verification.json)，不覆盖最终结果。

Swift TranslationSecretTests 5 项通过，3.715 秒，60 秒硬超时；采用合成 RelaySecretStorage，未读写真实钥匙串，见[测试回执](../reports/assets/2026-11-23-translation-network-composer/translation-secret-test.json)与[原始日志](../reports/assets/2026-11-23-translation-network-composer/translation-secret-test.log)。原生调试测试构建 8.08 秒通过，见[构建日志](../reports/assets/2026-11-23-translation-network-composer/translation-secret-build.log)。桌面开发类型检查／构建分别 2.322／19.168 秒退出 0，见[开发构建](../reports/assets/2026-11-23-translation-network-composer/development-build/verification.json)。

早期目录专项独立运行 4 文件／47 项通过，包含额外 conversation 回归；合并专项以 3 文件／36 项计数，不能两者相加，见[目录独立回执](../reports/assets/2026-11-23-translation-network-composer/composer-verification.json)。早期 UI 测试 cwd 路径和并行额度类型问题的失败回执保留，修复后的最终专项已全部通过。

### Electron 窗口、证据与安装边界

最终侧栏结构把唯一开关从 ChatView／RoomHeader 提升到始终挂载的 RightPanel，并 portal 到文档根层；切换文件或工作流不再卸载按钮。跨页实际点击专项通过，见[补充窗口结果](../reports/assets/2026-11-23-translation-network-composer/smoke-persistent-panel/result.json)。本轮最后的桌面类型检查／构建分别 1.980／18.019 秒退出 0，见[构建回执](../reports/assets/2026-11-23-translation-network-composer/persistent-panel-build/verification.json)。

实际 Electron 的 right-panel 专项全部通过：顶部目录与唯一翻译入口、底部权限、左右固定按钮、实际开合点击、图标及边界不变、键盘与焦点返回、草稿保持、浅深色、减少动态及 900×640 窗口均已检查。内置浏览器切页保持、真实 loopback 字节以及真实 PTY 输入和进程清理一并验证；运行前后执行器／运行器指纹一致，见[窗口结果](../reports/assets/2026-11-23-translation-network-composer/smoke-portal/result.json)及[几何测量](../reports/assets/2026-11-23-translation-network-composer/smoke-portal/right-panel-geometry.json)。

该轮使用未打包 Electron、隔离业务数据，未调用真实模型或真实 DSH；所有本轮调试进程、PTY 和临时业务目录已退出／删除，见[清理回执](../reports/assets/2026-11-23-translation-network-composer/smoke-portal/fixture-cleanup.json)。截图和人可读解释见[交付报告](../reports/2026-11-23-translation-network-composer.md)。窗口验证后完成的密钥清理及网络协议边界修复由上述最终专项覆盖。

最终签名候选包 `0.1.0／20261123191851` 构建通过，175.749 秒，4,160 个输入前后一致，组合 SHA-256 `d771f65c6885ed374dca58f025b1241204f0b48ef18f37c7cc92145efa0bb1fa`；严格深度签名通过。ASAR 摘要为 `c2c5d9e61c4842d6f83db6bb05fd77eaf50a20edbd027b046b9eb163bb8adbe5`，原生宿主为 `eeab913ecd5dec6d22c618b52e5d7c3a444de9aad5052fea9d3c939ad9a75563`。命令和回执见[最终构建](../reports/assets/2026-11-23-translation-network-composer/package-final/build.json)，候选输出在 `platforms/desktop/release/translation-network-composer-20261123-final/mac-arm64/Dravion.app`。

该包的窗口专项通过，`packaged=true`，包含浅深色、文件／工作流跨页开关、网络真实字节、PTY 与草稿保持；见[最终包内窗口](../reports/assets/2026-11-23-translation-network-composer/smoke-packaged/result.json)、[几何测量](../reports/assets/2026-11-23-translation-network-composer/smoke-packaged/right-panel-geometry.json)和[清理回执](../reports/assets/2026-11-23-translation-network-composer/smoke-packaged/fixture-cleanup.json)。截图已由主任务查看。本轮窗口未调用真实翻译，也未在系统选择框操作用户目录；实际目录执行绑定由分层自动化证明。第一次包因四个共享输入在构建期间变化被门禁拒绝，见[拒绝记录](../reports/assets/2026-11-23-translation-network-composer/package/rejection.json)。

未替换日常安装版，未读写真实凭据或用户业务数据库，真实翻译 API 的资格、余额、速度与质量未验证。Muyu 只读行为及复用库的来源摘要归档到[reference-summary.json](../reports/assets/2026-11-23-translation-network-composer/reference-summary.json)，未提交或推送本轮工作区。

<a id="composer-model-controls-20261123"></a>

## 2026-11-23 侧栏分隔、模型思考滑条与上下文圆环

本轮完成 R29／R67／R72／R82／R96 的界面与数据改动，合并记录此前侧栏任务。图标栏右侧采用主题细线，顶部重复知识库入口移除，竖栏入口及收起后的键盘访问保留。输入区增加紧凑等级入口与蓝紫滑条，复用原模型目录、弹层定位和配置保存；支持默认恢复、键盘调节及 Escape 焦点恢复，只展示所选来源声明的等级，活动调用继续保留冻结值。

上下文沿原调用链传递：RelayAgentResult／DesktopSystemOutcome.Usage 增加可选窗口容量，CodexConnector 从最新 tokenUsage.last 计算上下文用量并校验 modelContextWindow；缺失容量保留未知。Workspace 持久化投影用冻结调用绑定覆盖执行器身份，线程投影只接受最新回复且模型、连接、供应商与当前选择完全匹配。WireTask.context 独立于累计账本，圆环不使用员工上限推算容量，切换来源时隐藏旧读数。

定向命令 `npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 为 105 项通过／1.926 秒；`npm run test:sidebar -w @dravion/desktop-client` 为 64 项通过／2.117 秒；桌面类型检查退出 0／2.238 秒，均按命令墙钟计时。原始命令与结论见[定向检查](../reports/assets/2026-11-23-composer-model-controls/checks.json)。上下文投影 140 项、冻结身份持久化专项 1 项通过；RelayCodexTests 27 项／16.722 秒通过，后端测试硬超时 60 秒；原生调试宿主构建 37.81 秒通过，见[分层验证摘要](../reports/assets/2026-11-23-composer-model-controls/context-validation.json)。摘要未保留的时长明确为空，没有重跑填数。

开发构建历史证据包含[侧栏窗口](../reports/assets/2026-11-23-sidebar-divider/navigation-passed/result.json)4 项功能及无异常检查、[模型窗口专项](../reports/assets/2026-11-23-composer-model-controls/ui-final/result.json)23 项通过。正式签名包另经[模型控件 23 项](../reports/assets/2026-11-23-composer-model-controls/packaged-model/result.json)和[侧栏 5 项](../reports/assets/2026-11-23-composer-model-controls/packaged-sidebar/result.json)检查通过，覆盖滑条、原目录、六档加默认、显式应用、分页与供应商新增模型、CCS 全局选择不变，以及浅深色、窄窗口和侧栏收起。两组正式截图来自同一受控包的隔离副本，真实模型调用为零。

上下文截图是明确的 renderer 快照注入：正常 `/api/bots` fetch 返回后给私人助手任务注入 56,000／258,000，与累计 990,000 区分，浅深色均显示 22% 已用／78% 剩余；实际切换所选模型后，故意保留的旧读数被界面身份校验隐藏。[上下文窗口回执](../reports/assets/2026-11-23-composer-model-controls/packaged-model/composer-context-checks.json)标记 endToEnd=false；原生解析、投影及持久化分别由上述测试证明，真实模型端到端及 Windows 实机尚未验收。全部调试进程已退出，临时业务数据与夹具目录已清理，见[最终清理](../reports/assets/2026-11-23-composer-model-controls/packaged-model/fixture-cleanup.json)。

当前整库结论复用同仓共享任务的 `npm run verify`：退出 0／35.141 秒，135 个文件通过、1 个跳过，1,757 项测试通过、1 项跳过，硬超时 60 秒。复用前核对的 297 份记录指纹全部一致，见[共享验证回执](../reports/assets/2026-11-23-composer-model-controls/repository-shared.json)；本任务未重跑，不将共享执行记为独立新增验收。

历史[整库测试](../reports/assets/2026-11-23-composer-model-controls/repository-final.json)退出 1／28.565 秒，1,739 项通过、1 项失败、10 项跳过，失败为 Codex 账号一秒轮询仍为 running；该文件[独立复核](../reports/assets/2026-11-23-composer-model-controls/account-recheck.json)28 项通过／17.167 秒。之后一轮[清单检查](../reports/assets/2026-11-23-composer-model-controls/repository-delivery.json)因架构清单过期在 2.135 秒退出，testsStarted=false。这些回执保留历史事实，当前整库状态以上述共享通过结果为准。

前期窗口失败包括旧宿主、选择器／语言断言、设置遮挡、窄视口和路由认证；最终使用原账号菜单与正常 fetch 响应后的注入通过。六份失败 JSON 已精简为错误类型、摘要和源码位置，原诊断仅保留在本地构建目录。三轮候选包分别因聊天／右侧栏 4 文件、翻译 5 文件、桌面命令／活动栏 5 文件在构建期间变化被拒绝，均未安装；[构建摘要](../reports/assets/2026-11-23-composer-model-controls/build-attempts.json)记录前后指纹及路径。

正式版本 0.1.0／20261123191629 已安装并正常重开，复用账号额度任务的受控包，4,160 个源码输入在构建前后一致，严格签名通过。隔离验证副本与安装包的应用归档及原生宿主摘要均匹配，见[构建回执](../reports/assets/2026-11-23-composer-model-controls/delivery/build.json)和[复用核对](../reports/assets/2026-11-23-composer-model-controls/delivery/shared-build-reuse.json)。[安装回执](../reports/assets/2026-11-23-composer-model-controls/delivery/installation.json)确认主进程和原生宿主正常、无调试参数，安装前后 362 条消息、161 项分工及配置、知识、附件摘要全部一致。

[最终核对](../reports/assets/2026-11-23-composer-model-controls/delivery/final-check.json)通过，受测与已安装包身份一致，源码输入仍无变化，调试进程、夹具和额外验证副本已清理，证据没有日志、数据库或环境凭据文件。三份被拒绝的包已移入本轮专属废纸篓且未清空，源码指纹保留，见[清理记录](../reports/assets/2026-11-23-composer-model-controls/delivery/rejected-package-cleanup.json)。可读报告、同包截图及复核命令见[交付报告](../reports/2026-11-23-composer-model-controls.md)。

<a id="message-navigation-alignment-20261123"></a>

## 2026-11-23 消息预览条定位一致性修复

继续细化 R29／R82／R96。复现确认虚拟窗口尚未提交时已滚动并消费 focus、等待回复节点被 lastElementChild 误选、旧平滑滚动在窗口替换后继续推进，以及键盘先测量后滚动造成预览锚点过期。共享 message-position 统一正文归属与阅读线，viewport 通过 focusNonce 等窗口提交；导航 start 定位固定 instant，默认搜索居中保持。快速点击取消旧跳转、静止鼠标抑制重开、预览 Enter 归还刻度焦点。

附加回归确认顶部 glass padding 增长不触发 content-box 观察，导致等待回复距底部 59px；bottom-follow 改为观察 border-box。历史页前插按旧首条消息 ID 重基有限窗口，避免当前阅读消息被挤出窗口。十二份共享源码与测试已登记原始及当前摘要，没有新增业务状态或外部依赖。

最终聊天 34 文件 543 项通过／3.497 秒，桌面类型检查 3.589 秒、独立 UI 构建 19.498 秒通过，均有 60 秒进程组硬超时。npm run verify 通过，134 文件 1,771 项通过、3 文件 10 项跳过；首次清单过期失败记录保留，更新架构清单后通过。所有原始命令和耗时见[交付证据](../reports/assets/2026-11-23-message-navigation-alignment/)。

最终隔离 Chrome 11 组交互通过：跨窗口三次目标顶部均为75px阅读线，尾部跳转到真实底部；加载历史前后目标均为75px；四种键盘预览坐标与预期一致，Enter定位后能继续导航；等待回复距离底部由59px变0，高亮ID与提问一致。另覆盖浅深色、800×640窄窗、200条页外书签、持久化、草稿和群聊切换。零真实模型调用、零页面异常、零外网请求，浏览器／宿主／临时工作区清理完成。

本轮使用 `.build/message-navigation-alignment/renderer` 独立构建，未独立打包安装，等待统一包纳入模型三列与翻译状态任务。17份相关文件指纹及交接状态保存在[handoff](../reports/assets/2026-11-23-message-navigation-alignment/handoff.json)，用户可读结论和截图见[报告](../reports/2026-11-23-message-navigation-alignment.md)。没有提交或推送。

<a id="message-navigation-refinement-20261123"></a>

## 2026-11-23 消息预览书签与自适应刻度修订

按用户补充截图，预览书签固定右上角常显，点击区 28 × 28 像素。刻度以清洗后的整轮可见文本长度计算常态 6–14 像素，悬停与聚焦增加 6 像素，卡片自然宽度 160–320 像素并按实际边界限制位置。修复列表滚动触发静止鼠标悬停而覆盖键盘选中的问题，源码集中在原导航组件与样式。

组件 16 项、完整聊天 24 文件 423 项通过。最终根 npm run verify 用时 26.58 秒，134 文件 1,763 项通过，3 文件 10 项跳过，各测试进程组硬超时 60 秒。类型检查 2.778 秒、独立 UI 构建 18.898 秒通过。浏览器 8 组检查用时 14.739 秒，真实模型调用零，短／中／长刻度约 6.14／9.19／14 像素、短长卡片 160／320 像素。浅深色 1280 × 840 与 800 × 640 均验证按钮命中，键盘 Enter／Space 操作核对实际消息 ID，隔离资源已清理。

用户已授权统一安装，本轮协调消息发送成功。统一包 0.1.0／20261123200757 于 2026-11-23 20:17（Asia/Shanghai）安装并重开，4,175 份输入在构建前后一致，严格签名通过。导航两份生产源码摘要与包输入一致，ASAR 为 `ded591633e27b684790433506c5dcba67660e288207b626658433f5a6aed34a8`。包内页面 8 组检查 13.059 秒通过，正式安装版再次独立核对通过。362 条消息、161 项分工及配置／知识／附件摘要全部保留，数据库检查为 ok，主进程和原生宿主正常。报告、命令回执、失败记录、截图及安装回执见[修订报告](../reports/2026-11-23-message-navigation-refinement.md)。

<a id="message-navigation-20261123"></a>

## 2026-11-23 聊天刻度导航与会话书签

本轮细化 R29／R82／R96，依据用户提供的左侧刻度导航截图加入每轮用户提问刻度、当前阅读高亮、悬停预览、原消息定位和会话书签。Bot、员工与群聊使用同一个组件，复用 OpenMausBot 的消息父链、历史分页、虚拟列表和 focusMessage，书签保存到原 thread UI 偏好。每会话 200 项，旧偏好无字段时按空列表读取。

当前组件回归 12 项通过，覆盖预览、键盘、分页重复游标、取消请求与会话切换。取消筛选中的书签会恢复相邻刻度或筛选按钮焦点。首轮浏览器 6 组检查通过，125 轮私聊与一轮群聊均由隔离执行器产生，验证初始 200 条历史之外的书签定位、刷新恢复、取消、草稿保持、浅深色与 800 × 640 窗口。浏览器、宿主和临时工作区已清理，真实模型调用为零。原始命令、耗时、输出与截图见[报告及证据](../reports/2026-11-23-message-navigation.md)。

后端 3 文件 144 项、4.347 秒通过，覆盖隔离工作区重启、历史分页校验、非法列表、跨会话消息及并发置顶保存。聊天状态全套 24 文件 419 项、3.266 秒通过，修复切换旧会话时缺失书签字段而继承前一会话的问题。桌面类型检查 2.308 秒、UI 与宿主构建 18.986 秒通过，最终浏览器 6 组操作 11.599 秒通过。对应 JSON 和日志在报告同名资产目录，均记录命令与实际退出码。

根 npm run verify 最终 28.972 秒通过，132 测试文件通过、3 跳过，1,740 项通过、10 跳过，后端进程组硬超时 60 秒。首次架构清单过期、随后沙箱拒绝 ps 和群聊切换回归失败均保留。用户已授权统一安装，跨聊天发送因审批策略 never 被拒，主任务通过只读状态复用账号页任务生成、模型控件任务安装的同一签名包。

正式版本 0.1.0／20261123191629 已于 2026-11-23 19:22（Asia/Shanghai）安装并重开，4,160 输入前后一致，严格签名通过。ASAR `c2c5d9e61c4842d6f83db6bb05fd77eaf50a20edbd027b046b9eb163bb8adbe5`，图标 `80b0e4c3af2983f47f3a82b2beb90b3aa96bb3f53c19e39f5127c4e537b25166`。导航专项对 17 份生产文件和资源逐一验证包内来源，正式包页面 6 组检查 10.109 秒通过。362 条消息、161 项分工及配置／知识／附件摘要一致，数据库 quick_check=ok，主进程及原生宿主正常且无调试参数。[构建与安装](../reports/assets/2026-11-23-message-navigation/delivery/installation.json)、[独立包核对](../reports/assets/2026-11-23-message-navigation/installed-proof.json)、[包内导航操作](../reports/assets/2026-11-23-message-navigation/packaged-browser/checks.json)与[清理](../reports/assets/2026-11-23-message-navigation/packaged-browser/cleanup.json)已保存。

<a id="manual-chat-response-20261122"></a>

## 2026-11-23 手动聊天队列响应与模型目录续接完成

完成 R29／R78／R82／R96、ADR-074。原故障由员工工作日排班阻挡手动发送，同时队列没有显示宿主已有的等待原因造成。用户发起的聊天、派发及任务对话共用来源判定，在原执行准入中只跳过员工排班；模型时段、身份、权限、并发和未知调用保护继续生效。后台工作继续按排班执行，原记忆、学习与项目上下文保留。队列沿用宿主等待原因，保留编辑、删除及停止后继续。

本地代理补充连接提前关闭的完成处理；原生 SystemHost 将模型目录、刷新、连接探测及脱敏配置的读取边界集中为 connectionConfiguration，仅解码连接配置，避免 Workspace 时段记录与旧业务状态解码冲突。未新增状态真相源或静默替代。

原定向测试为运行时 27 项／4.473 秒、内核 14 项／1.071 秒、队列 UI 20 项／1.165 秒，记忆学习翻译 95 项／6.244 秒，聊天前端 403 项／3.574 秒。原生工作区配置边界 10 项／34.175 秒、代理关闭 7 项／0.858 秒通过；命令和输出见 [交付报告](../reports/2026-11-22-queue-response.md)及其专项回执，各进程组硬超时 60 秒。

用户点击 DeepSeek 原工作“立即工作”后确认“已点击，收到回复”。只读检查同一原工作为 settled／idle／ended／succeeded，一条用户消息、一条有内容的员工回复，未取消或重发；仅保存标识摘要和计数，见 [原消息完成](../reports/assets/2026-11-22-queue-response/original-queued-work-completed.json)。

正式应用 0.1.0／20261123111209 已安装，严格深度签名通过，ASAR 为 `7a90ff14e2564ea71c5ea340017cee2e3d88f5dab17c7d19fb52e717f3e4e07c`，原生宿主为 `26bd4e4fee01255ddd84aa0cb2df2b8b06768d45c452b184d7d59a74542e96b5`。共同安装前后 360 条消息、160 项分工及配置、知识、附件摘要一致，主程序和原生宿主启动通过，见 [共同安装](../reports/assets/2026-11-22-queue-response/delivery/installation-shared.json)和 [本轮身份复核](../reports/assets/2026-11-22-queue-response/delivery/installed-package.json)。

同一受测签名构建的队列窗口 10 项已通过，24.300 秒，无真实模型调用；保留原记录而未重复运行，见 [归档依据](../reports/assets/2026-11-22-queue-response/delivery/queue-evidence-reuse.json)。原排班外连续发送、模型时段限制、浅深色等待原因、重载及同一请求继续均通过。实际原消息的回复证据与合成窗口测试分开保存。

本轮修正过时的独立等级控件验收，改测统一菜单的等级按钮和显式应用。当前安装版完成 18 项窗口检查，16.718 秒：原生六档和默认等级、键盘暂存、应用与重载、25 个模型分页、接口新增模型、带 Workspace 时段记录刷新、连接切换、浅深色与 760×640／900×640 窗口均通过，CCS 全局选择未变，无真实推理。列表按大窗口四行、小窗口两行的可用空间验证，仍检查末项滚动、选中项完整可见、应用按钮可点及无溢出。最初错误文案和旧几何阈值的失败证据保留，见 [最终窗口结果](../reports/assets/2026-11-22-queue-response/delivery/model-picker/result.json)与 [几何测量](../reports/assets/2026-11-22-queue-response/delivery/model-picker/model-picker-geometry.json)。

最终 `npm run verify` 全链通过，127 个测试文件通过、3 个跳过，1,663 项测试通过、10 项跳过，34.472 秒，进程组硬超时 60 秒，见 [最终回执](../reports/assets/2026-11-22-queue-response/delivery/repository-final.json)。安装构建的 4,116 个输入中，本次只更改不入包的 smoke-model-picker.mjs，其余 4,115 个不变，没有再次重装。所有本轮隔离应用正常退出、夹具和调试端口关闭，见 [源码保留](../reports/assets/2026-11-22-queue-response/delivery/source-preservation.json)、[续接差异](../reports/assets/2026-11-22-queue-response/delivery/continuation-changes.diff)和 [清理](../reports/assets/2026-11-22-queue-response/delivery/cleanup-final.json)。

<a id="deepseek-streaming-translation-20261122"></a>

## 2026-11-22 DeepSeek 流式翻译与本地模型撤销

本轮按用户选择撤销本地 Qwen／MLX 推理，删除专用权重与 venv 共 2,708,356,404 字节，只归档原代码和许可。独立语言转换改为所选官方 DeepSeek API，固定 deepseek-flash、显式关闭思考、正文到达即经原 SSE 更新，完整 stop／DONE 与保护标记验证后才发送；不建员工任务，不改原聊天模型或 CCS 当前供应商。工作区只保存来源引用，原生端只读所选官方记录，密钥不进入前端或证据。实现对应 R29／R78／R82／R96、ADR-072，见[完整报告](../reports/2026-11-22-deepseek-streaming-translation.md)。

`smoke-deepseek-translation.ts` 直接运行新原生配置读取边界与实际 HTTP 提供方；三段原文与上次本地测试一致，27／67／674 字符首段为 0.384148／0.353180／0.254502 秒，完整结果为 0.567607／0.524977／0.865629 秒，19／12／126 个文本更新。三次远程翻译、零本地推理，竞态术语和保护标记通过；API 正常计费，不将样本等同于 Muyu 或所有网络环境。[原始结果](../reports/assets/2026-11-22-deepseek-streaming-translation/live-api/results.json)保留。

`--suite translation` 最终 175 项宿主测试、38 项 UI／草稿通过，3.813／0.710 秒，桌面类型检查 2.065 秒通过，各进程组 60 秒硬上限。源码同目录单独脚本类型检查通过，原生 DeepSeekTranslationTests 与 CCSwitchConfigurationTests 六项通过，错误端点参数测试含五例。[专项](../reports/assets/2026-11-22-deepseek-streaming-translation/translation-final/verification.json)、[脚本类型](../reports/assets/2026-11-22-deepseek-streaming-translation/script-typecheck-complete.json)及[原生完整输出](../reports/assets/2026-11-22-deepseek-streaming-translation/native-translation-tests.txt)可复核。

`--suite repository --repository-shards 4` 完整 verify 链通过，639／225／381／373 项，合计 1,618 项及一项既有跳过；12.930／4.806／20.933／9.802 秒，仍为每进程组 60 秒硬上限，边界、许可、架构、集成设置、清理与类型全部通过。[整库回执](../reports/assets/2026-11-22-deepseek-streaming-translation/repository/verification.json)保留。

实际浏览器以两个真实 DeepSeek API 请求、一条合成聊天回复验收往返、原文、重复 Enter、缓存、失败保留及浅深色／900px 窗口，7.148 秒、页面异常零，本地推理零；账号登录仍用夹具。首轮等待合成服务固定译文而失败，按同一真实请求的实际译文修正验收等待后通过，未重写失败记录。首次表驱动参数与脚本独立类型入口失败也保留，不能解释为产品或账号自动重试。[完整往返](../reports/assets/2026-11-22-deepseek-streaming-translation/ui-live-final/ui-smoke.json)与[首轮回执](../reports/assets/2026-11-22-deepseek-streaming-translation/ui-live/run.json)均在仓库内。

受控构建 0.1.0／20261122003925 用时 368.276 秒，4,107 个输入前后一致，组合 SHA-256 `b14817ca9bec21721b5c3658ab2d0af93c20ed095a30ac0712a901465dd08b22`，严格深度签名通过；ASAR `e548ddab0359c6dd56de8771bce3f96a16463ec48460a6a9a7ca283e5267b4f5`，原生宿主 `2c67d27e8b2bd6155d31138c8f75bd5f02485e6cf10c323a5f4c526f90e4f0a1`。[包内检查](../reports/assets/2026-11-22-deepseek-streaming-translation/package-resource-check.json)确认 275 个前端产物匹配受测版本，独立非思考 DeepSeek 入口及许可存在，本地资源不存在。签名候选九项 GUI 验证通过、16.725 秒，无模型调用，PTYS／浏览器与夹具退出。

确认工作区空闲后正常退出旧 App，以原数据 DAO 和写入租约仅保存所选服务引用，记录键为 desktop:object／["translation-service","current"]，密钥不入库。安装器随后覆盖并重新打开受测构建；338 条消息、149 项分工，原配置／知识／附件摘要一致，databaseQuickCheck=ok、activeOrUnconfirmed=0，主进程及系统宿主正常、无调试参数。[来源变更](../reports/assets/2026-11-22-deepseek-streaming-translation/source-configuration.json)、[安装](../reports/assets/2026-11-22-deepseek-streaming-translation/installation.json)和[安装后核对](../reports/assets/2026-11-22-deepseek-streaming-translation/installed-check.json)均通过。当前模型目录及包内本地 worker 不存在，未更改 CCS 当前供应商、删除旧消息或重放历史调用。

<a id="local-translation-performance-20261121"></a>

## 2026-11-21 本地翻译速度与内存核查

本轮完成用户对慢速翻译、本地部署和内存变化的追问，关联 R29／R78／R82／R96。新增可重复执行的开发诊断脚本，直接运行安装版 worker，并复用其 main、原提示和 MLX 官方计量做分阶段及同进程保留模型对照；正式 worker、账号、开关和应用包未改。人可读说明见[实测报告](../reports/2026-11-21-local-translation-performance.md)。

`node --import tsx apps/desktop-client/scripts/profile-local-translation.ts --evidence-dir docs/reports/assets/2026-11-21-local-translation-performance/measurement-1` 完成十次真实离线翻译，七次完整译文对照一致。27 字中文、67 字英文、674 字英文回复安装版分别为 2.517746／1.323888／2.381251 秒，首段为 2.314972／1.151691／1.278045 秒；已保留模型的请求分别为 0.230752／0.186722／1.236637 秒，首段为 0.086189／0.087266／0.194180 秒。见[原始样例与指标](../reports/assets/2026-11-21-local-translation-performance/measurement-1/results.json)，各进程 50 秒上限，未刷新系统文件缓存，不作为全场景或 Muyu 的性能承诺。

分阶段新进程测量：运行库导入 0.683140／0.687355／0.662561 秒，模型加载 0.379362／0.354316／0.382528 秒；生成 19／13／131 token，约 132.462／141.458／128.555 token／秒。安装版 100ms RSS 采样峰值 2,320,039,936／2,621,390,848／2,630,959,104 字节；诊断 getrusage RSS 峰值 2,642,198,528／2,662,498,304／2,648,948,736 字节，MLX 峰值 2,527,231,504／2,650,865,276／2,809,856,052 字节。这些口径分别保存，不相加；保留模型对照空闲 active 为 2,264,693,768 字节，最终进程退出。

本机 M4 Max、物理内存 38,654,705,664 字节即 36 GiB；权重 2,263,022,417 字节，SHA-256 `2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f`。安装版与源码 worker SHA-256 均为 `930022808eade804d4d9daa6a9438f831bcbb0e104459a0ee3c40b0870aaa6d3`；安装主入口 SHA-256 `d017d2169ba4f55b4b7be9a70b44cb819e0c9cf8c1437d0efc367f36c7627228`，路径核对通过，见[身份回执](../reports/assets/2026-11-21-local-translation-performance/measurement-1/metadata.json)。推理前后安装 worker 数量为零，未改用户数据；只读翻译数量／状态／长度摘要单独保存，不含正文。

`--suite translation` 通过 159 项宿主和 38 项 UI／草稿测试，3.916／0.674 秒，桌面类型检查 1.992 秒通过，各进程组 60 秒硬上限。诊断脚本单独严格类型检查、Python ast.parse 和缺模型失败通过；首个类型命令要求 --ignoreConfig 的失败原文保留。[专项回执](../reports/assets/2026-11-21-local-translation-performance/translation-regression/verification.json)与[诊断检查](../reports/assets/2026-11-21-local-translation-performance/harness-checks-2.json)可复核。

首次整库 npm run verify 用时 26.031 秒，1,601 项通过、1 项跳过，一项既有 DSH 插件进程回收用例失败。该文件以 maxWorkers=1 单独复核，两项通过、15.629 秒；首次遗留的测试 PID 21830 通过出生时间 2026-11-21 23:10:30 和精确 fixture 脚本核实后清理，未动其他进程。首轮失败、定向复核及清理均保留，不记为插件竞态已修复。

`--suite repository --repository-shards 4` 随后完整重跑 verify 链通过，四片 639／223／367／373 项通过，合计 1,602 项及 1 项既有跳过；14.314／4.709／21.288／9.993 秒，各进程组 60 秒上限。边界、许可、架构、架构审计、集成设置、清理与类型检查全部通过，见[最终整库回执](../reports/assets/2026-11-21-local-translation-performance/repository-sharded/verification.json)。最终诊断脚本单独类型与语法复验通过，真实 Python 探针识别、含空格路径和非 Python 命令排除通过，探针退出、未加载模型。

<a id="muyu-translation-platform-study-20261121"></a>

## 2026-11-21 Muyu 翻译后端与订阅机制复核

用户讨论独立翻译管理平台后，要求再次实际使用 REA 与 Craft Anything 检查 Muyu。本轮对同一 Muyu 2.0.1 执行一次 REA、八次 Craft，17 项静态证据匹配通过，确认生产翻译固定使用自有服务端、Muyu 账号令牌与 Pro 错误处理；directTranslation=false，类型中保留的其他 provider 字段不构成已启用直连的证据。

服务端模型、免费额度轮换、自部署和成本均未取得证据。本轮只形成调查报告，不改变已安装的本地翻译或产品方案；工具、来源摘要与清理证据见[报告](../reports/2026-11-21-muyu-translation-platform-study.md)。

<a id="local-translation-service-20261121"></a>

## 2026-11-21 Muyu 风格翻译改为独立本地模型

本轮细化 R29／R78／R82／R96，按用户最终选择安装不依赖云端账号的本地模型，并替换此前借用聊天员工或 HTTP 提供方的翻译执行。保留 14px“译”字入口，点击即启用；中文发送前译成英文，同轮英文回复自动显示中文，原文可切回。无配置表单、大进度浮层或翻译员工任务，失败保留草稿，译文完成且保护标记校验通过后才发送。完整人可读说明见[交付报告](../reports/2026-11-21-muyu-translation-service.md)。

独立服务使用 `mlx-community/Qwen3-4B-Instruct-2507-4bit`，固定 revision `50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b`，上游 Apache-2.0。`scripts/install-local-translation.py` 固定模型全部文件摘要和 Python 依赖，公开下载无需账号；模型和运行环境位于本机 Application Support。MLX LM 的 `load`／`stream_generate` 运行在串行、按请求退出的 Python worker 中，不开 HTTP 端口，不继承账号密钥或代理；离线环境和网络 audit hook 禁止推理连接网络。本轮只验收当前 Apple silicon／macOS 27.2.1，所固定 MLX wheel 要求 macOS 26+，没有声明 Windows 或 Intel 已支持。

`host/local-translation.ts` 通过 JSONL 接受 partial／done／error；只有完整 done 且子进程退出 0 才成功，取消先终止、必要时强制终止并等待退出。`workspace-translation.ts` 统一 pending／active／cache、180 秒超时、流式 SSE、旧未知调用恢复及完整译文持久化；`renderer/translation-store.ts` 共享订阅。删除旧 HTTP 翻译实现及原生凭据翻译配置，生产路径没有云端 fallback。Electron 从固定安装目录读取模型，包内携带 worker、锁定依赖与许可证。

用户指定的 REA 6.8.0 一次、Craft Anything 0.6.1 七次均实际运行，核对 Muyu 2.0.1 的独立 translations 请求、SSE 与缓存行为。其客户端不能证明后台具体模型提供方，本轮未使用 Muyu 接口、账号、令牌或私有代码；[行为记录](../reports/assets/2026-11-21-muyu-translation-service/reference-behavior.md)与[工具回执](../reports/assets/2026-11-21-muyu-translation-service/analysis-runs.json)保留，36 个临时私有文件共 49,026,524 字节已删除。

`python3 scripts/verify-dsh-desktop.py --suite translation` 最终宿主 159 项通过、3.835 秒，UI／草稿 38 项通过、0.661 秒，桌面类型检查通过、2.603 秒。覆盖真实合成子进程退出、非零退出、缺 done、无效事件、取消后 PID 消失、串行、等待取消、缺模型、不可执行解释器与不传凭据。[专项回执](../reports/assets/2026-11-21-muyu-translation-service/targeted-local-final/verification.json)记录实际命令，各进程组 60 秒硬上限。

`--suite translation-local` 用真实模型完成四段样例，整组 14.084 秒，首次 8.686 秒，其余 1.914／1.629／1.604 秒；技术术语 race condition 译为“竞争条件”，否定要求、路径、代码块、链接和 Markdown 列表保持。[样例原文与译文](../reports/assets/2026-11-21-muyu-translation-service/local-model-1/model/results.json)保留实际 partial 与终态，不将小样本当作普遍质量或速度承诺。Argos 在术语样例表现不足，因此未采用。

`--suite repository --repository-shards 4` 完整 verify 链通过，1,602 项通过、1 项既有跳过，四片分别 13.432／5.082／23.007／10.936 秒。边界、许可、架构、架构审计、集成设置、清理及类型全部通过，各进程组 60 秒上限，见[整库回执](../reports/assets/2026-11-21-muyu-translation-service/repository-local/verification.json)。

受控构建 20261121210536 用时 387.037 秒，4,110 个源码输入前后一致，组合 SHA-256 为 `9d0b50f5857cc83773d088836f192579d75bd168a9dc19ec9d34c173a1929335`，严格深度签名通过。ASAR 为 `3344df3112342551257a1fc719450d6305e495685eee85d9cc4e614439401d24`，原生宿主为 `0b64225c47ccc199667e06b75dc9324dfef4b3cad1d9514b715a294aaa42c877`，见[构建回执](../reports/assets/2026-11-21-muyu-translation-service/package-local/build.json)。六个包内翻译文件逐字节匹配源码，275 个 renderer 文件匹配受测构建。

`smoke-electron.mjs --right-panel` 以签名候选完成九组检查，包括文字入口、四种浅深色／启停状态、键盘、减少动态、900×640 窗口、进程退出和夹具清理。另通过 `DRAVION_SMOKE_RENDERER`、`DRAVION_SMOKE_TRANSLATION_WORKER` 与 `DRAVION_SMOKE_LOCAL_TRANSLATION_DIR` 指向包内资源和已安装模型，运行 `smoke-official-login-translation.ts`，两次真实本地推理、一条合成聊天回复、零远程模型调用；两次 Enter 仅发送一次，重载不增加调用，失败保留草稿。[窗口回执](../reports/assets/2026-11-21-muyu-translation-service/packaged-electron/result.json)及[包内往返回执](../reports/assets/2026-11-21-muyu-translation-service/ui-packaged-local/ui-smoke.json)均通过，无页面异常；账号登录与聊天服务仍为隔离夹具。

首次安装在任何应用替换前被数据检查阻止，原因是一条排队 assignment 及对应 pending effect，数据库完整性为 ok。用户在本轮选择保留任务、等其结束再安装，本轮未取消任务，详见[等待记录](../reports/assets/2026-11-21-muyu-translation-service/installation-waiting.json)。之后另一条模型菜单聊天使用 `translation.cancel` 结束旧版翻译并保留原文，再于北京时间 2026-11-21 21:23 安装同一个已验收构建，本轮仅独立复核，没有重复安装。

正式应用 20261121210536 已重开，严格深度签名通过，归档、原生宿主和六个翻译资源文件均与受测候选一致，4,110 个当前构建输入仍无变化。安装前后 336 条消息、148 条分工及配置／知识库／附件摘要一致，活跃或未知调用为零，数据库检查 ok，正式进程无调试参数，见[共同安装回执](../reports/assets/2026-11-21-muyu-translation-service/installation-shared.json)和[独立核对](../reports/assets/2026-11-21-muyu-translation-service/installed-local-verification.json)。旧翻译原文保留见[取消回执](../reports/assets/2026-11-21-codex-model-effort-fix/translation-cancellation.json)；没有把取消请求计为完成翻译。

未采用的 Argos 环境、部分权重、探针及下载日志已删除，保留 Qwen 权重摘要 `2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f`，文件大小 2,263,022,417 字节。模型与环境清理后合计 2,708,356,404 字节，约 2.71 GB；[模型清理](../reports/assets/2026-11-21-muyu-translation-service/local-model-cleanup.json)和[临时构建清理](../reports/assets/2026-11-21-muyu-translation-service/local-build-cleanup.json)保留证据。当前分支及其他改动保持，未提交、未推送。

<a id="translation-text-toggle-20261121"></a>

## 2026-11-21 翻译入口缩为文字

按用户补充要求细化 R29／R82／R96，将权限右侧的翻译气泡换为 14px“译”字，24×24px 透明点击区，移除气泡尖角、背景与边框。开启时使用现有陶土文字色；悬停无底色，保留可访问名称、开关状态、Tab 焦点与空格切换。

修改自有 `renderer/translation.tsx`、`translation.css`，在既有 `scripts/smoke-right-panel.mjs` 中补充实际字体、背景、边框、阴影、四种主题／开关状态和键盘读数，无新增依赖。相对上一安装版本只变更这三份构建输入，见[源差异](../reports/assets/2026-11-21-translation-text-toggle/source-change-review.json)。

`python3 scripts/verify-dsh-desktop.py --suite translation` 验证 155 项宿主、36 项界面／草稿通过，桌面类型通过。[专项回执](../reports/assets/2026-11-21-translation-text-toggle/targeted/verification.json)记录宿主3.916秒、界面0.765秒、类型2.09秒。`--suite repository --repository-shards 4` 等价执行完整 verify 链，1,584项通过、1项既有跳过，各进程组60秒硬上限，见[整库回执](../reports/assets/2026-11-21-translation-text-toggle/repository/verification.json)。

开发构建真实 Electron 九组检查通过，无页面异常、真实模型调用为零，见[窗口回执](../reports/assets/2026-11-21-translation-text-toggle/development-ui-final/result.json)。首轮焦点断言在切换保存后执行而失败，已改为先通过真实Tab定位检查再切换；失败和清理记录保留在 `development-ui`。最终读数确认翻译与权限相距4px、垂直偏移2px，字号14px、透明背景、0px边框和无阴影，浅深色及900×640窗口通过。

构建 `20261121192826` 的4,094份输入前后一致，组合SHA-256为 `fc8f392c116e3379130ccd01eac20e2f2523ec1f0be7346abe2889d7e2cdd07b`，严格签名通过，用时152.012秒。见[打包回执](../reports/assets/2026-11-21-translation-text-toggle/package/build.json)与[人可读报告](../reports/2026-11-21-translation-text-toggle.md)。

最终包内真实Electron九组通过，见[回执](../reports/assets/2026-11-21-translation-text-toggle/packaged-ui-final/result.json)。首轮界面断言通过但退出超过5秒而被终止，同包同脚本复验正常退出，未放宽超时或改源码；[失败与清理记录](../reports/assets/2026-11-21-translation-text-toggle/packaged-ui/failure.json)保留，不声称该次退出问题已修复。

已安装并重开正式应用。ASAR SHA-256为 `43d906bc0661c57d7378c2738054501b635cbcebcc13966af5932565918d847c`，原生宿主为 `b94ef2a5aebfd28c68748e5bcc629f419cbe22aac23f280c728fc5f7266b2154`；320条消息、139项分工及配置、知识库、附件摘要一致，未确认任务为零，数据库检查正常，正式进程无调试参数，见[安装回执](../reports/assets/2026-11-21-translation-text-toggle/installation.json)。候选副本已移除，旧应用仅移入废纸篓，本次测试进程与端口核对见[交付清理](../reports/assets/2026-11-21-translation-text-toggle/delivery-cleanup.json)。

<a id="one-click-translation-20261121"></a>

## 2026-11-21 点击即用的中英双向翻译

本轮细化 R29／R78／R82／R96，按用户要求删除翻译员工、账号、语言配置及预览采用步骤。默认关闭，点击输入框下方翻译气泡直接启用，中文输入自动译成英文发送，同轮模型要求英文回复，回复完成后自动显示中文；保留原文切换、失败草稿、刷新缓存及关闭重开恢复。

`WorkspaceTranslation` 通过原消息收件人和原回复作者选用当前连接，继续使用现有队列、120 秒上限、模型时段与账号保护。旧设置只迁移 enabled，旧专用翻译员工留下的已保存译文可向原会话发送。无工具执行支持独立 Claude／Codex 账号、本地 DSH、macOS 本机 Claude 和 Codex CLI／App Server；本机连接不要求重新登录。共享 Codex Desktop 服务及其他执行器未放开。

本机路径复用 RelayProviders 的供应商、模型、思考等级、进程取消和事件终态。临时工作目录不载入项目上下文，不续接业务会话，关闭内置工作工具、MCP、插件、技能、子 Agent 及提问工具。真实 Codex 的全局 AGENTS.md 仍随原登录配置加载，不能将此路径描述成完全不载入全局指令。

`python3 scripts/verify-dsh-desktop.py --suite translation` 最终 155 项宿主及 36 项界面／草稿通过，类型检查通过，见[专项回执](../reports/assets/2026-11-21-one-click-translation/final-regression/verification.json)。`platforms/desktop/Scripts/test.py --filter 'CodexCLITests|ReasoningEffortTests|ClaudeUsageTests|ProcessIsolationTests|ModelSourcesTests' --locked` 共 47 个参数化测试通过、15.537 秒，见[日志](../reports/assets/2026-11-21-one-click-translation/native/final-tests.log)。各测试进程组均有 60 秒硬限制。

`--suite translation-native` 使用真实原生宿主和已安装 Codex，但账号目录、API 及回复全部为本机隔离夹具。最终只发送一次合成请求，tools 为空，原模型不变，自定义 MCP 未启动、项目与员工指令未注入；真实模型调用为零，见[协议回执](../reports/assets/2026-11-21-one-click-translation/native-wire-final/protocol/native-cli.json)。此前夹具缺字段、旧宿主复验和提问工具未关闭的失败保留，详见报告。

整库 verify 检查链四片合计 1,584 项通过、1 项既有跳过，边界、许可、架构、集成设置、清理与类型检查通过，见[整库证据](../reports/assets/2026-11-21-one-click-translation/repository-final/verification.json)。[报告](../reports/2026-11-21-one-click-translation.md)承载可读说明及浅深色截图，未提交或推送代码。

最终构建 `20261121191010` 的 4,094 个输入前后一致并通过严格签名，[打包记录](../reports/assets/2026-11-21-one-click-translation/package-native/build.json)给出全部摘要。包内前端四组、实际 Electron 八组，以及包内原生宿主加真实 Codex 的本机合成协议验收均通过。已安装并重开 `/Applications/Dravion.app`，320 条消息、139 项分工、配置、知识库和附件摘要全部保留，无调试参数，见[安装回执](../reports/assets/2026-11-21-one-click-translation/installation-final.json)。ASAR 为 `2180fcd3a143670f3be62722507e2a8fa4d42638819410c44f689219bca8abe8`，原生宿主为 `5019ce12fc9db16db6d853a1bf92eb9368417ee6e135222fc67729a5f608196b`。

<a id="right-panel-translation-20261121"></a>

## 2026-11-21 Muyu 风格会话侧栏与翻译入口完成记录

本轮细化 R29／R82／R96：收起时右上角只保留一个入口，展开后在顶部切换工作资料、浏览器、终端、会话、网络及当前上下文页面。`right-panel-state.ts` 统一可见与选中状态，`right-panel.tsx` 复用原宽度拖动，使用 240ms `cubic-bezier(.2,0,0,1)` 宽度过渡，固定内部宽度并在收起完成后卸载内容。侧栏位于设置窗口之下，`panel-keyboard.ts` 集中 Esc 处理并把上层窗口优先权保留下来，关闭返回入口焦点。

`BrowserPage` 切页调用 `suspend`，保留原标签、表单与页面，隐藏时撤销操作租约，只读任务继续沿用有界遮挡等待；会话变化和卸载仍销毁旧 scope。真实 PTY 终端由侧栏承载，切页保留 PID、环境变量和输出。上游 ChatView／GroupView 删除旧终端挂点，Composer 把翻译气泡放到权限控件右侧，沿用原草稿和发送流程；翻译语义随同日免配置修改一起验收。

网络采集器通过 Electron 会话监听自身窗口和内嵌浏览器，仅保留目标、端口、协议、方法、状态与时间，最多500条内存记录。网络页读取后等待1500ms再刷新，离页停止轮询；不保存完整 URL、query、headers、正文或凭据。路由及收发量明确未采集，不声称观察外部模型执行器或系统其他进程。真实窗口暴露的 `net::OK` 完成回调误判已修复，并加入回归。

开发构建的[真实窗口验收](../reports/assets/2026-11-21-right-panel-translation/desktop-overlay-fixed/result.json)通过浏览器与终端保留、设置层级、键盘、草稿、浅深色、减少动态效果及900×640窗口；[几何记录](../reports/assets/2026-11-21-right-panel-translation/desktop-overlay-fixed/right-panel-geometry.json)确认翻译与权限同高、间隔4px，展开400px，收起中382.9375px时内容仍存在。该轮旧翻译配置弹窗检查仅保留为历史证据，最终包已按无需配置的交互重新验收。

[浏览器真实 Electron 专项](../reports/assets/2026-11-21-right-panel-translation/browser-final.json)27组通过；[预览键盘回归](../reports/assets/2026-11-21-right-panel-translation/panel-keyboard.json)28项通过。此前同一 verify 检查链分两片完成1,574项、1项既有跳过，记录于[本轮早期整库回执](../reports/assets/2026-11-21-right-panel-translation/repository-delivery/verification.json)。最终共同检查链分四片完成1,584项、1项既有跳过，边界／许可／架构／类型均通过，各进程组硬上限60秒，见[最终整库回执](../reports/assets/2026-11-21-one-click-translation/repository-final/verification.json)。155项宿主及36项界面／草稿专项通过，包含旧草稿、本机连接及关闭重开译文，复用[共同最终专项](../reports/assets/2026-11-21-one-click-translation/final-regression/verification.json)。

随后[免配置入口与侧栏组合验收](../reports/assets/2026-11-21-right-panel-translation/desktop-one-click/result.json)8组通过，首次点击直接开启、再次点击关闭，不出现设置弹窗；浏览器与真实 PTY、动画、键盘、草稿、主题及窄窗仍通过。测试主进程和终端正常退出，调试端口58614关闭、夹具数据删除，见[清理回执](../reports/assets/2026-11-21-right-panel-translation/desktop-one-click/fixture-cleanup.json)。最终包翻译完整中英往返、重复Enter防重、重载及开关缓存、失败保留复用[包内前端与合成模型回执](../reports/assets/2026-11-21-one-click-translation/final-packaged-ui/ui-smoke.json)；真实本机Codex客户端使用包内宿主连接合成接口，模型保持且未提供工具，见[协议回执](../reports/assets/2026-11-21-one-click-translation/final-packaged-native/protocol/native-cli.json)。

共同构建 `20261121183125` 的[包内侧栏验收](../reports/assets/2026-11-21-right-panel-translation/packaged-sidebar/result.json)8组通过，构建4,093个输入前后一致，严格签名通过。组合SHA-256为 `6cb5750f84739335c58713c6ea3252d796c323aa75e522a6a50b2e0327dec1dd`，ASAR为 `75fbc8c9a16957cef3dddc0051622f3665f1f0038377057dbb6c946f78138313`，原生宿主为 `adfa4c6c5addf77d472aca80f8a00df101d0c781c62595bb6ccb2b765b0681ae`。此包已安装重开，320条消息、139项分工及配置／知识库／附件摘要保持一致，见[共同安装回执](../reports/assets/2026-11-21-one-click-translation/installation.json)。截图和回执已按摘要复制进本轮目录，[来源记录](../reports/assets/2026-11-21-right-panel-translation/shared-sidebar-evidence.json)保留；后续翻译开关恢复与本机Codex适配尚未计入此包。

本轮五组开发／签名包侧栏夹具均已退出，调试端口关闭、临时目录删除；[清理复核](../reports/assets/2026-11-21-right-panel-translation/cleanup-review.json)记录逐项证据。代码和现有修改保持在原分支，未提交或推送。

最终交付使用构建 `20261121191010`，包含侧栏、免配置翻译、本机连接和关闭重开修正。全部4,094个输入在构建前后及交付复核一致，组合SHA-256为 `f931fe2757af169f517214f982599eae6fe6a0ba1daf077b584ba65ccdfc1e3a`，ASAR为 `2180fcd3a143670f3be62722507e2a8fa4d42638819410c44f689219bca8abe8`，原生宿主为 `5019ce12fc9db16db6d853a1bf92eb9368417ee6e135222fc67729a5f608196b`，严格签名通过。通过[复用核对脚本](../reports/assets/2026-11-21-right-panel-translation/verify-shared-delivery.py)验证已安装包、27份既有侧栏及接线源码、完整源指纹和共同测试截图，回执为[shared-delivery.json](../reports/assets/2026-11-21-right-panel-translation/shared-delivery.json)，没有重复安装或重复共同验收。

最终[包内侧栏8组检查](../reports/assets/2026-11-21-right-panel-translation/packaged-final/result.json)通过，几何确认权限与翻译同高、间距4px，过渡0.24s、收起到355.71875px时内容仍存在，窄窗侧栏位于x=500、宽400、高640。共同安装于北京时间2026-11-21 19:13:56开始并完成核对，320条消息、139项分工及配置／知识库／附件摘要全部保持，正式主程序和宿主运行且无调试参数；[安装回执](../reports/assets/2026-11-21-one-click-translation/installation-final.json)记录数据库检查正常及候选副本已移除。最终夹具PID43761、PTY44071均退出，端口54184关闭、临时目录删除，见[清理回执](../reports/assets/2026-11-21-right-panel-translation/packaged-final/fixture-cleanup.json)。

实际运行 REA 6.8.0 一次、Craft Anything 0.6.1 六次，核对 Muyu 2.0.1 的14个资源摘要；[调查记录](../reports/assets/2026-11-21-right-panel-translation/reference-analysis.json)保留版本、命令、静态范围与清理，私有源码未导入。首个候选因设置层级问题[拒绝安装](../reports/assets/2026-11-21-right-panel-translation/package/rejection.json)；第二个候选因构建期间共享翻译源码变化[拒绝安装](../reports/assets/2026-11-21-right-panel-translation/package-final/rejection.json)，两份候选 App 均已准确删除。本轮报告见[会话侧栏与双向翻译入口](../reports/2026-11-21-right-panel-translation.md)。

<a id="employee-status-account-20261121"></a>

## 2026-11-21 员工状态取消弹窗与账号界面验收

本轮完成 R29／R53／R82 的增量要求：`EmployeeActivity.tsx` 将侧栏和顶部状态改为普通 span，删除工作与额度弹窗、局部打开状态及会话跳转依赖；`employee-workbench.css` 移除专用工作列表、悬停／聚焦和按钮边框。侧栏点击由原员工行选择处理，状态投影与独立账号额度不变。续作同时完成 11 月 20 日 Claude 风格账号与默认浅深色验收，并补齐七个上游文件摘要，见[报告](../reports/2026-11-21-employee-status-and-account.md)。

针对性命令为 `vitest run --config vitest.config.ts test/employee-activity.test.ts`、`vitest run --config renderer/claude-accounts.vitest.config.ts`、`vitest run --config renderer/sidebar-workspace.vitest.config.ts` 和桌面 `npm run typecheck`，在 `apps/desktop-client` 执行。状态 6 项、账号 12 项、侧栏 58 项通过，耗时分别 0.502、0.882、1.630 秒，类型检查 2.014 秒通过，各进程 60 秒上限；[原始命令与结果](../reports/assets/2026-11-21-employee-status-and-account/targeted-verification.json)完整保存。

`python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir docs/reports/assets/2026-11-21-employee-status-and-account/repository-final` 实际运行 `npm run verify`，24.012 秒通过，122 个测试文件通过、1 个跳过，1,571 项通过、1 项跳过。首次因源码清单过期失败，执行原 `npm run architecture:snapshot` 后复验通过；[整仓回执](../reports/assets/2026-11-21-employee-status-and-account/repository-final/verification.json)与失败回执均保留。

最终签名包经 `smoke-window-lifecycle.mjs --sidebar-account` 的九项检查与 `smoke-electron.mjs --appearance` 的十八项检查。前者增加已结束分工的只读合成投影，验证点击状态进入聊天且无弹窗，并覆盖账号页面、草稿、键盘、长名称与窄窗口；后者覆盖十三套主题、AA 文字对比度、陶土发送按钮、悬停／按下／禁用／焦点、系统主题与持久化。无真实模型调用、无前端异常，见[账号状态结果](../reports/assets/2026-11-21-employee-status-and-account/gui-packaged/result.json)、[主题结果](../reports/assets/2026-11-21-employee-status-and-account/appearance-packaged/result.json)。

共享工作区的右侧栏／翻译在并行修改，因此复用既有签名包修订程序，将本轮已经构建验证的 275 个 renderer 产物冻结后更新现有包。284 个指定构建输入前后一致，比较 384 个归档路径，209 个变化路径全部属于 renderer；其他归档文件与原生宿主保持。此为前端更新，不能表述为当前全工作区源码构建。基础构建号 `20261121161859` 保留，renderer 修订 `2026-11-21T09:34:38.570Z`，ASAR `6caf9742cd202c79351dd07b37305230cd735a10c1e22236fb64065401a271cd`，原生宿主 `80c51a8e1a8cf37b32f09806fb4912af7eb9580a38bb9213cbb4f6dfc486c441`；[构建回执](../reports/assets/2026-11-21-employee-status-and-account/package/build.json)记录完整输入口径和严格签名。

`install-verified-macos.py` 安装并重开受测包，320 条消息、139 项分工及消息／配置／知识库／附件摘要全部保持，数据库检查正常；正式主进程与宿主存在，无调试参数，候选副本移除，旧版留在废纸篓。最终身份、进程和本轮临时目录清理见[复核](../reports/assets/2026-11-21-employee-status-and-account/final-verification.json)，完整事务见[安装回执](../reports/assets/2026-11-21-employee-status-and-account/installation.json)。保留原分支和已有改动，未提交或推送；Windows／Linux 实机与真实账号质量未列为已验证。

<a id="workspace-backdrop-dismiss-20261121"></a>

## 2026-11-21 工作空间弹窗遮罩关闭完成记录

本项完成 R29／R82 的工作空间弹窗关闭交互。`DravionExtension.tsx` 仅增加 `closedby="any"`，复用原取消事件、page 状态和 dialog 生命周期。内部点击及从内部拖至外侧不关闭，X、Esc 与外侧遮罩均可返回原界面，详见[交付报告](../reports/2026-11-21-workspace-backdrop-dismiss.md)。

桌面 `npm run typecheck -w @dravion/desktop-client` 通过；`python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir docs/reports/assets/2026-11-21-workspace-backdrop-dismiss/repository` 实际执行 `npm run verify`，26.997 秒退出 0，边界、许可、架构与类型检查通过，122 个文件通过、1 个文件跳过，1,571 项通过、1 项既有跳过，未触发 60 秒硬上限。见[类型回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/typecheck.json)和[整仓回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/repository/verification.json)。

构建 0.1.0／`20261121161859` 完整打包用时 139.432 秒，全部 4,083 个输入构建前后一致。与上一交付输入相比，仅 DravionExtension.tsx 改变。组合 SHA-256 为 `e78ad49b8d273a7b0b94f02a1c5404e970882dd5fa4fe07bb790ba781bd5aee6`，ASAR 为 `85b54a6411744ea5b523f9ae95e6876f3c101ad01e13f1dae88a399babd09578`，原生宿主为 `80c51a8e1a8cf37b32f09806fb4912af7eb9580a38bb9213cbb4f6dfc486c441`，严格深度签名通过。见[构建回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/package/build.json)及[单处源码差异](../reports/assets/2026-11-21-workspace-backdrop-dismiss/source-changes.diff)。

CUA 对同一签名 App 的隔离 Workspace 执行真实操作：内部空白点击保持打开，从 `(440,145)` 拖至 `(50,145)` 保持打开，X 与 Esc 关闭，深色选择保持打开，最后点击遮罩 `(50,480)` 返回主界面。草稿“遮罩关闭后保留这段草稿”仍在，焦点回到账号管理入口。检查结果、完整 AX 回读与浅深色截图保存在[永久证据目录](../reports/assets/2026-11-21-workspace-backdrop-dismiss/)，结论见[界面回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/ui-verification.json)。没有发送消息或调用真实模型。

守卫安装器将受测包安装到 `/Applications/Dravion.app`，替换构建 `20261120230532` 并重开。320 条消息、139 条分工记录、配置、知识库及附件摘要前后一致，activeOrUnconfirmed=0、databaseQuickCheck=ok；主应用和原生宿主运行，无调试参数。旧 App 留在废纸篓，候选副本已移除，见[安装回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/installation.json)。

隔离主进程及四个子进程均正常退出，临时工作区已删除，没有启动调试端口；清理见[夹具清理回执](../reports/assets/2026-11-21-workspace-backdrop-dismiss/fixture-cleanup.json)。本轮 macOS 实机验收完成，Windows／Linux 未实机验证。原分支和已有改动保留，未提交或推送。

<a id="image-studio-composer-20261120"></a>
<a id="image-studio-completion-20261121"></a>

## 2026-11-21 生图区底部输入框续作完成记录

本项完成 R29／R69／R82／R93／R96 的底部输入框细化，沿用 11 月 20 日已有实现。上方展示作品和进度，下方固定描述、账号及张数工具栏；新请求使用 aspect=auto，旧任务画幅复用时显式写入描述。完整呈现见[续作报告](../reports/2026-11-21-image-studio-completion.md)。

`python3 scripts/verify-dsh-desktop.py --suite image-studio --evidence-dir docs/reports/assets/2026-11-21-image-studio-completion/tests` 通过账号 29 项、生图 16 项、账号与服务端回归 159 项、界面及菜单 35 项，合计 239 项，桌面类型检查通过。各组耗时 14.388、4.899、1.968、1.675、2.022 秒，均未触发 60 秒硬上限，见[专项原始回执](../reports/assets/2026-11-21-image-studio-completion/tests/verification.json)。

`--suite repository` 实际执行 `npm run verify`，26.242 秒退出 0，边界、许可、架构、脚本检查和类型检查通过；Vitest 为 122 个文件通过、1 个文件跳过，1,571 项通过、1 项既有跳过。命令、结果及日志见[整仓回执](../reports/assets/2026-11-21-image-studio-completion/repository/verification.json)。

复用共享构建 0.1.0／`20261120230532`，全部 4,083 个输入构建后、验收前与验收后完全一致；本次产品源码没有变化。组合 SHA-256 为 `bf769b7cd996ea645acf24f056f4d073ce760673eeeac7de8e274ea42f3b9d57`，ASAR 为 `3416956f4fc12faea1a9eb58e397a18bade170973d0461879c116e2c4af775bd`，原生宿主为 `b95d663186d67abf61bb4bd4f19e4f99e65e06d73cbfd86ae70ba1ca06b130ac`。严格深度签名通过，见[复用核对](../reports/assets/2026-11-21-image-studio-completion/package-reuse.json)和[构建回执](../reports/assets/2026-11-21-image-studio-completion/build.json)。

`node docs/reports/assets/2026-11-20-image-studio-composer/verify-packaged-composer.mjs <candidate> docs/reports/assets/2026-11-21-image-studio-completion/packaged-final` 的五组检查通过：主内容区无模态承载、切页保留描述、无固定画幅控件、浅深主题及原生小窗口可操作。900×640 窗口 100% 时发送按钮顶 557、底 591；125% 时 CSS 视口为 720×512，按钮顶 425.2、底 459.2，长输入及账号菜单没有越界，Escape 返回菜单触发器焦点。渲染异常为零，包摘要不变，见[最终包回执与截图](../reports/assets/2026-11-21-image-studio-completion/packaged-final/result.json)。

完整验证命令及参数保存在[验证命令](../reports/assets/2026-11-21-image-studio-completion/verification-commands.json)。交付时再次核对全部 4,083 个当前输入，仍与安装包构建一致；报告链接及源码差异检查通过，见[最终交付核对](../reports/assets/2026-11-21-image-studio-completion/final-review.json)。

首次深色截图取在主题过渡期间，原始结果保留在 packaged 目录。本次仅调整验收脚本，等待有限动画及菜单动画结束后重拍；不以此修改产品主题或生成逻辑。两轮均使用真实 Electron、隔离 Workspace，真实模型调用为零；实际免费额度、账号资格、图片质量及 Windows／Linux 实机未在本轮验收。

守卫安装器已将同一受测包安装到 `/Applications/Dravion.app` 并重开，替换构建 `20261120221452`。安装前后 320 条消息、139 条分工记录、配置、知识库及附件摘要完全一致，activeOrUnconfirmed=0、databaseQuickCheck=ok。主进程和原生宿主各一份，无调试参数，见[安装回执](../reports/assets/2026-11-21-image-studio-completion/installation.json)与[独立安装复核](../reports/assets/2026-11-21-image-studio-completion/installed-verification.json)。

本轮两组夹具均退出 0、临时工作区已删除，57778／57779／58699／58700 四个调试端口均无监听。原任务未采用的构建 `20261120225846` 目录和已安装候选副本已删除，旧正式 App 留在废纸篓，未清空废纸篓或移除共享构建缓存。清理、输入一致性及副本摘要见[清理回执](../reports/assets/2026-11-21-image-studio-completion/cleanup.json)。原分支与已有改动保留，未提交或推送。

## 2026-11-20 官方授权与自动双向翻译完成记录

2026-11-21 归档核查补记：最终签名构建 `20261120230532` 的[包内授权与翻译检查](../reports/assets/2026-11-20-official-login-translation/packaged-ui/ui-smoke.json)通过，随后由生图区续作完成[同一包安装](../reports/assets/2026-11-21-image-studio-completion/installation.json)。当前安装包的 Electron 主程序仍与其逐字节一致，275 个 renderer 文件匹配状态／账号续作冻结清单，严格签名与三次安装数据保持回执均通过。证据见[归档核查](../reports/assets/2026-11-21-three-thread-audit/verification.json)，本次未重跑模型或产品测试；CA4 真实账号验收与 DSH 未完成阶段不提高完成等级。

本轮细化 R06／R19／R29／R78／R82／R96，修复 Codex 独立账号创建时误扫日常 HOME 配置的问题；认证使用账号自身目录，执行仍校验实际项目范围内的配置。Codex 新建账号直接进入官方浏览器授权，设备码单独可选；Claude 新建账号沿用官方 auth login --claudeai，接入已有目录只检测身份。认证链接仅驻留内存，取消、超时、未知进程与身份 revision 保护保持。

输入框常显中英翻译入口。开启并选择员工后，发送操作先翻译再提交，保留原文与同一 translationID；回复可自动翻译和切换原文。重复发送、切换会话、编辑草稿和翻译失败不会误发；纯代码、附件标记和已是目标语言的内容跳过模型调用。支持原 Claude、DSH 及已具备无工具模式的独立 Codex 执行器，没有增加队列或认证权威。

72 项账号与翻译宿主测试、31 项翻译／草稿 UI 测试、12 项账号 UI 测试通过，桌面类型检查和构建通过。整仓最终 1,562 项通过、10 项条件跳过；界面验收通过新建即授权、取消、设备码、自动双向翻译、失败保留、浅深色和窄窗口。真实官方账号授权与模型质量未替代为合成测试结论，正式安装状态及构建指纹见[交付报告](../reports/2026-11-20-official-login-translation.md)。

<a id="sidebar-account-20261120"></a>

## 2026-11-20 侧栏账号入口归并完成记录

本轮细化 R29／R82／R96，将模型账号、额度、外观及原横杠菜单功能收进侧栏“账号管理”。独立连接卡、版本按钮、横杠与重复用量入口已移除；展开、折叠和手机布局复用 SidebarProfileMenu，原账号、帮助、更新及设置动作继续可达。完整使用说明见[交付报告](../reports/2026-11-20-sidebar-account.md)。

DravionSidebarFooter 注入原页面动作，workspace-pages 集中页面名称和图标，删除无引用的 DravionNavigation。复用上游菜单的定位、子菜单、键盘与焦点行为，原模型连接与额度宿主保持；兼容并行生图区主页面改动，菜单进入对应主页面。28 个文件的[工作区差异](../reports/assets/2026-11-20-sidebar-account/source-changes.diff)与[摘要](../reports/assets/2026-11-20-sidebar-account/source-changes.json)记录本轮基线；其中包含并行生图区路由和暖色验收，报告明确其归属。

[侧栏专项](../reports/assets/2026-11-20-sidebar-account/sidebar-tests.json)58 项通过、1.886 秒；[桌面类型检查](../reports/assets/2026-11-20-sidebar-account/desktop-types-final.json)通过、1.797 秒；[UI 与宿主构建](../reports/assets/2026-11-20-sidebar-account/build-preview.json)通过、16.381 秒。[npm run verify](../reports/assets/2026-11-20-sidebar-account/verify.json)在 29.679 秒内退出 0，120 个文件通过、3 个条件跳过，1,554 项测试通过、10 项跳过。测试有 60 秒硬上限；四份上游补丁摘要和 git diff --check 通过。

[开发版](../reports/assets/2026-11-20-sidebar-account/preview/result.json)与[最终安装包](../reports/assets/2026-11-20-sidebar-account/installed/result.json)均通过 6 组检查：单一入口和无重复、八个原功能页面、账号面板及插件／应用／生图区可达、草稿保留、键盘与焦点、浅深主题及 900×640／折叠侧栏，无 renderer exception。全部为 Workspace 隔离夹具，没有真实账号或模型调用，不代替跨平台实机检查。

首次完整打包因并行原生构建记录变化而中止，日志保留；核对双方 4,081 个输入相同后复用[共享构建](../reports/assets/2026-11-20-claude-interaction-colors/package/build.json)0.1.0／20261120221452，前后摘要稳定，严格签名通过。ASAR SHA-256 为 `ab8fd9ac6d178acc7d28c53fd7d88f7f1ba7a1084f3443f6d344c3281c4e6749`，原生宿主为 `be0fe1505590fc3c00c5cd022a9457cb9403ca36834c52834bed7182b21799a5`；关联见[复用记录](../reports/assets/2026-11-20-sidebar-account/package-reuse.json)。

首次包内验收曾在子菜单动画期间点击超时，[失败](../reports/assets/2026-11-20-sidebar-account/packaged/result.json)原样保留；未改产品的[诊断](../reports/assets/2026-11-20-sidebar-account/packaged-diagnostic/result.json)与[指针检查](../reports/assets/2026-11-20-sidebar-account/pointer-check/result.json)均通过。共用验收 helper 增加等待实际动画完成，再验证最终安装包通过；构建后仅这一验收脚本改变，产品输入保持，见[精确摘要](../reports/assets/2026-11-20-sidebar-account/post-build-verification-change.json)。

共享任务已用[守卫安装器](../reports/assets/2026-11-20-claude-interaction-colors/installation.json)安装并重开，本轮未重复安装；实际 App 签名与受测包身份、日常主进程和原生宿主均复核通过，业务指纹保持且无调试参数。所有本轮夹具、进程、端口、临时诊断与额外副本已清理，见[安装后复核](../reports/assets/2026-11-20-sidebar-account/installed-verification.json)和[清理回执](../reports/assets/2026-11-20-sidebar-account/cleanup.json)。未提交或推送，保留分支与已有改动。

<a id="image-studio-workspace-20261120"></a>

## 2026-11-20 生图区主页面完成记录

本轮细化 R29／R69／R82／R93／R96，按用户要求移除生图区的二级弹窗承载，通过 OpenMausBot 原 `activeView` 进入主内容区。左侧设置、右侧作品共用现有主题与宿主；增加画幅选择、提示词示例、状态筛选、描述复用与本窗口草稿保留。生成按钮在底部可达，离页暂停列表轮询，原生图业务和恢复语义继续有效。

`python3 scripts/verify-dsh-desktop.py --suite image-studio --evidence-dir docs/reports/assets/2026-11-20-image-studio-workspace/tests` 的账号 27 项、生图 12 项、回归 159 项通过，类型检查通过；更新后的最终组件／导航测试 8 项通过，合计 206 项。专项各进程上限 60 秒，原始日志与命令见[专项回执](../reports/assets/2026-11-20-image-studio-workspace/tests/verification.json)、[最终界面测试](../reports/assets/2026-11-20-image-studio-workspace/ui-tests.log)。

`--suite repository` 在 27.808 秒内通过 `npm run verify` 对应的边界、许可、类型和整库检查，Vitest 1,563 项通过、1 项跳过，见[整仓结果](../reports/assets/2026-11-20-image-studio-workspace/repository/verification.json)。[浏览器六组检查](../reports/assets/2026-11-20-image-studio-workspace/browser-final/checks.json)验证主页面无模态遮罩、选中反馈与草稿、描述复用与筛选、合成额度换号、图片解码下载、停止、800×600／900×640布局及离页暂停轮询；真实模型调用为零。

最终共享构建 `0.1.0 / 20261120221452` 已安装并重开。[共同构建](../reports/assets/2026-11-20-claude-interaction-colors/package/build.json)的 4,081 个输入构建前后一致，组合 SHA-256 为 `95a61e23b22c75a98e5a8dc4eebfbc0845678b5f095eab8375e9646d1dbbf2c5`，ASAR 为 `ab8fd9ac6d178acc7d28c53fd7d88f7f1ba7a1084f3443f6d344c3281c4e6749`。Native host SHA-256 为 `be0fe1505590fc3c00c5cd022a9457cb9403ca36834c52834bed7182b21799a5`。构建后唯一变化是未入产品的 `scripts/account-navigation.mjs` 验收辅助脚本，精确摘要和复核见[独立安装核对](../reports/assets/2026-11-20-image-studio-workspace/installed-verification.json)。

[安装包实测](../reports/assets/2026-11-20-image-studio-workspace/packaged/result.json)通过主内容区、草稿、浅深色及原生900×640窗口100%／125%缩放。生成按钮在100%时顶563、底603，窗口高640；125%时顶435、底475，CSS视口高512。无前端异常，包摘要不变；原生截图和进程退出证据在同目录。[安装器](../reports/assets/2026-11-20-claude-interaction-colors/installation.json)确认用户数据保持，旧版移入废纸篓，候选副本移除。

完成报告见[生图区独立主页面](../reports/2026-11-20-image-studio-workspace.md)。真实账号资格、免费生图额度、模型画质和跨平台实机不在本轮已验证范围。临时目录与本轮调试进程均按[清理记录](../reports/assets/2026-11-20-image-studio-workspace/cleanup.json)收回，未提交或推送。

<a id="project-workspace-20261120"></a>

## 2026-11-20 项目创建与输入框工作空间完成记录

本轮细化 R29／R66／R82／R92／R96。在“项目群聊”新增创建入口，填写名称、本地文件夹和执行员工后进入真实项目会话；进入项目后的输入框显示目录选择控件，普通员工、私人 Bot 和独立群聊隐藏。完整操作与截图见[项目工作空间报告](../reports/2026-11-20-project-workspace.md)。

复用 NativeProject、Channel、原 WorkspaceConversations、宿主事务和系统 chooseDirectory。项目及首会话原子创建，按项目 ID 处理重试；项目子会话与历史 run 在同一项目下展示，不重复变成独立群聊。发送使用项目真实目录，切换目录产生新的会话作用域，活动或待确认工作阻止更改，历史 run 保留冻结目录。删除已无入口引用的旧项目表单与任务卡。

[宿主专项](../reports/assets/2026-11-20-project-workspace/host-tests.json)164 项通过，[界面专项](../reports/assets/2026-11-20-project-workspace/renderer-tests.json)58 项通过，桌面类型检查通过；[整仓验证](../reports/assets/2026-11-20-project-workspace/verify-final.json)1,554 项通过、10 项条件跳过，24.535 秒。测试均有 60 秒硬上限，最终源码差异与两份验收脚本语法检查通过。

[最终包项目验收](../reports/assets/2026-11-20-project-workspace/packaged-workspace/result.json)通过创建、取消、非法目录、保存、项目隔离、新会话与草稿、重载、浅深色及 900×640 窗口，渲染异常为零；[原有 Workspace 验收](../reports/assets/2026-11-20-project-workspace/package-base-smoke/result.json)12 项通过。目录选择经过真实 preload／IPC，系统弹窗回执为合成夹具；没有真实模型调用。验收范围为本机 Mac Workspace，未代替其他平台实机检查。

[完整构建](../reports/assets/2026-11-20-project-workspace/package/build.json)为 0.1.0／20261120212244，4,076 个输入前后一致，严格签名通过。打包版首次因验收工具过早连接而未取得窗口，改用原延后连接流程后通过；构建后仅两份验收脚本变化，产品源码不变，精确摘要由[安装器记录](../reports/assets/2026-11-20-project-workspace/installation.json)核对。

新包已安装并重开，314 条消息、136 项任务与全部业务指纹保持；主进程和原生宿主正常，无调试参数。旧 App 留在废纸篓，候选 App、测试进程和夹具已清理，调试端口关闭，见[安装后复核](../reports/assets/2026-11-20-project-workspace/installed-verification.json)。未提交或推送，原分支及已有改动保留。

<a id="account-image-studio-20261120"></a>

## 2026-11-20 Codex 多账号与生图区完成记录

本轮细化 R19／R29／R69／R82／R93／R96，增加 Codex 独立账号面板和生图区快捷入口，复用原 Claude 账号管理及 OpenMausBot 主题。生图区选定员工所绑定的账号后逐张执行，结构化限额回执才触发下一账号，实际图片独立保存并按摘要读取；全池耗尽暂停，未知调用持有占用。

[专项](../reports/assets/2026-11-20-account-image-studio/targeted-final/verification.json)共 203 项通过，[最后界面与类型检查](../reports/assets/2026-11-20-account-image-studio/ui-final.json)通过；[整仓](../reports/assets/2026-11-20-account-image-studio/repository-final/verification.json)为 1,546 项通过、1 项既有跳过，每组 60 秒硬上限。整仓包含 app-server 协议、实际子进程、较短模型时限与不覆盖官方基础指令的测试；未把 exec 不存在的图片或结构化错误字段作为契约。

[浏览器记录](../reports/assets/2026-11-20-account-image-studio/browser/checks.json)实际操作两账号添加／登录取消／检测，A 限额后 B 两张图、模态预览、下载、刷新、停止、浅深主题与 900×640 窗口。首次预览 Escape 冒泡关闭父页已修复；浏览器原始下载失败后改为认证 fetch 读取并使用本地 Blob 下载，失败信息可见且临时 URL 有界释放。

CLI 与模型均为离线合成夹具，白色测试图片不是模型质量样例。真实账号登录、图片额度响应、Windows／Linux 实机未验收，免费模式当前限定官方明确的 Free 且无付费 credits。完整来源、永久截图、构建安装与边界见[交付报告](../reports/2026-11-20-account-image-studio.md)。

[最终构建](../reports/assets/2026-11-20-account-image-studio/package/build.json)为 0.1.0／`20261120204101`，4,068 个输入前后一致，严格签名通过，组合摘要 `73701402ea28a356b0f23acf9a9c47b51528863586ab616f11852c2d1dc901e1`。[最终包 renderer](../reports/assets/2026-11-20-account-image-studio/packaged-browser/checks.json)与[包内 Electron](../reports/assets/2026-11-20-account-image-studio/packaged-electron/result.json)分别通过生图区流程和十二项原宿主检查，没有真实模型调用。

[安装](../reports/assets/2026-11-20-account-image-studio/installation.json)替换旧构建 `20261120190957` 并重开，主进程、原生宿主、包身份和所有数据保持项通过；无调试参数。[清理](../reports/assets/2026-11-20-account-image-studio/cleanup.json)删除本轮临时与候选副本，旧 App 移入废纸篓，未清空废纸篓或共享构建缓存。安装后源码无漂移，本轮开发与本机安装交付完成，真实账号质量和跨平台范围单列。

<a id="composer-permission-orange-revision-2-20261120"></a>

## 2026-11-20 完全访问橙色第二次调整

用户再次反馈“没有变化”。检查时安装包仍包含初版颜色，实际日常窗口显示偏浅；本轮把原变量改为浅色 `#b84b0a`、深色 `#ff8a34`，仅同步既有外观脚本的精确颜色断言。实际窗口前后裁切图见[对比](../reports/assets/2026-11-20-composer-permission-orange/revision-2/live-comparison.png)，报告说明取样与验收边界，未宣称用户已认可或与 Codex 官方逐像素一致。

`npm run verify` 在 26.752 秒内退出 0：边界、许可、架构、类型检查和测试通过，Vitest 1,537 项通过、10 项跳过；桌面独立类型检查 2.095 秒通过。两处单行修改、命令和结果见[源码差异](../reports/assets/2026-11-20-composer-permission-orange/revision-2/source-changes.diff)、[整库结果](../reports/assets/2026-11-20-composer-permission-orange/revision-2/verify.json)和[桌面类型检查](../reports/assets/2026-11-20-composer-permission-orange/revision-2/desktop-typecheck.json)。

先制作并安装了只改一个 CSS 文件的签名样式包，比较 279 个归档文件，原生二进制字节保持；见[构建](../reports/assets/2026-11-20-composer-permission-orange/revision-2/package/build.json)与[安装回执](../reports/assets/2026-11-20-composer-permission-orange/revision-2/package/install.json)。并行账号与生图任务随后安装构建 `20261120204101`，新整包已包含本轮颜色，本轮保留该新包并重验。最终 ASAR SHA-256 为 `a2ae11b568334f06e83b8c44b73f220886782846810afa0215bb3402e221cdd1`，见[后续整包记录](../reports/assets/2026-11-20-composer-permission-orange/revision-2/superseding-build.json)。

最终安装包的 13 项外观与异常/清理检查通过，文字与盾牌在默认、悬停、展开时均符合目标色，浅深色对比度分别 5.1866:1、7.0147:1；见[结果](../reports/assets/2026-11-20-composer-permission-orange/revision-2/gui-installed-final/result.json)与[颜色](../reports/assets/2026-11-20-composer-permission-orange/revision-2/gui-installed-final/appearance-checks.json)。CUA 再次观察最终日常窗口，仅持久保存无个人内容的权限标记局部。两次安装数据指纹保持，两轮夹具均退出并清理，候选目录已删除，见[最终复核](../reports/assets/2026-11-20-composer-permission-orange/revision-2/installed-verification.json)。

<a id="composer-permission-orange-20261120"></a>

## 2026-11-20 完成记录：输入框权限文字改为橙色（R29／R82）

用户明确反馈位置为聊天输入框左下角，并选择“更偏橙色，接近 Codex”。实际旧包已显示金色，本次只修改原颜色变量为浅色 `#a85610`、深色 `#ffa85c`；原透明底、细线盾牌和审批行为保留。需求、截图及边界见[交付报告](../reports/2026-11-20-composer-permission-orange.md)。

既有 Electron 外观脚本增加文字与图标的精确颜色断言，以及悬停、展开、关闭菜单检查。旧包因实际 `rgb(148, 98, 0)` 不等于目标 `rgb(168, 86, 16)` 被拒绝，记录见[预期失败](../reports/assets/2026-11-20-composer-permission-orange/old-package-regression/expected-failure.json)。最终包实测浅色 5.2453:1、深色 8.6399:1，两类交互颜色相同，13 个场景与异常/清理检查通过；见[结果](../reports/assets/2026-11-20-composer-permission-orange/gui-packaged/result.json)和[测量](../reports/assets/2026-11-20-composer-permission-orange/gui-packaged/appearance-checks.json)。

桌面类型检查 2.429 秒通过。首次 `npm run verify` 为 1,484 通过、9 失败、1 跳过，失败均为已清理的 `native-build.json` 缺失；重建后的复验被并行任务新增模块造成的架构清单过期阻止。首轮完整打包的 4,051／4,056 个前后输入不一致，12 个路径变化，未安装；失败记录完整保留，没有将共享工作区当前状态宣称为通过。

最终以已验收的 0.1.0／20261120190957 安装包为基底制作样式修订。逐文件比对 279 个 ASAR 内容，仅 `dist/renderer/assets/App-ByMYK779.css` 的颜色变量改变；原生二进制 SHA-256 保持 `ee78f6c2bae6a0e6133809ba63210926ff30f11fe1aec35ba270275be1cbfec5`。包与对应源码改动、签名流程的 7 个输入稳定，完整回执见[build.json](../reports/assets/2026-11-20-composer-permission-orange/style-package/build.json)。这是 CSS 修订的输入范围，不是当前全工作区构建。

样式修订标识为 `2026-11-20T12:11:17.986Z`，基础构建号保留，新 ASAR SHA-256 为 `ab35a8fc23819402ad2aba5d16b51fcb227cc363578cde0d873938ed8fbf613a`。严格签名、守卫安装、主进程和宿主重开、业务指纹保留均通过。安装后 CUA 在实际日常窗口确认橙色文字和盾牌，未保存个人会话截图；[只读复核](../reports/assets/2026-11-20-composer-permission-orange/installed-verification.json)记录版本、摘要、进程和三次隔离验收清理。失败候选与额外副本已删除，共享构建目录因并行任务保留，未清空废纸篓。

<a id="theme-permission-colors-20261120"></a>

## 2026-11-20 完成记录：主题配置入口与权限文字配色（R29／R82）

常用设置导航和侧栏版本菜单新增“外观与主题”，直接提供浅色、深色、跟随系统及 13 套中文色卡。复用原 `omb-skin` 存储和上游组件；系统切换时订阅实际主题，使色卡选中状态同步，模式控件支持方向键、Home／End 与单一 Tab 停靠点。完全访问改为透明底琥珀金色，权限行为保持。

导航回归 3 项通过，桌面类型检查通过，最终 npm run verify 为 1,493 项通过、1 项既有跳过，26.25 秒内完成。包内 Electron 验收覆盖两个入口、全部色卡、系统跟随、重开保存、中文、键盘和 900×640 小窗口；文字对比度为浅色 5.24:1、深色 8.97:1。全部使用隔离数据，没有真实模型调用。

构建 `20261120190957` 的 4,049 个输入稳定，严格签名、安装与重新打开通过。安装前后消息、配置、分工、知识和产物指纹一致；本次替换的旧 App、额外候选副本及 37 项构建产物已清理，其他并行任务候选保留。源码、永久截图、失败记录与完整边界见[交付报告](../reports/2026-11-20-theme-permission-colors.md)。CUA 拒绝实时访问 Codex，本轮颜色按已有金色参考调整，不宣称取得当前官方色值。

<a id="employee-workbench-20261119"></a>

## 2026-11-19 完成记录：员工状态、显式交接与账号额度（R19／R20／R29／R77／R78／R82／R92／R96）

本批落实用户确认的前三项借鉴：员工工作与额度卡、用户选定消息的交接、账号共用读数。保留 Q 版头像、聊天选择和现有工作队列。交付说明及浅深色截图见[员工工作台报告](../reports/2026-11-19-employee-workbench.md)。

### 实现与边界

`EmployeeActivity` 从实际 assignment、同 attempt 的公开 progress 和项目执行记录显示状态，复用原会话导航。`assignment-activity.ts` 集中旧投影与新卡片的运行状态判定。`desktop-snapshot-store.ts` 按订阅者共用一条事件流并合并快照请求，最后一个视图卸载后关闭连接；没有模型监测或新轮询。

`POST /api/employee-handoffs/preview` 校验实际会话归属、已保存文本与目标员工；`/confirm` 再校验指纹，创建目标独立会话并调用原 `message.send`。操作回执只负责投递去重，执行、权限与完成判定仍由 NativeRuntime／WorkspaceRuntime 管理。20 条与 48 KB 为显式材料上限；附件授权、私有记忆、未选消息与原线程不被复制。未知收件状态不会自动重发，R92 的原调用限额不变。

`quota-account.ts` 集中原 Codex／Claude 账号映射，新卡片和旧额度投影共用显式绑定校验。`ConnectionQuotaBinding` 在既有连接设置内提供明确账号选择，保存前读取最新连接、保留其其他字段并拒绝过期绑定，复用原 `connection.save`。额度按账号呈现，运行占用按员工去重；未知、停用、过期与失败不画成满额或零额。其他连接类型没有可核验映射时明确显示未知。Windows 和真实付费订阅调用不由本轮隔离证据代替。

### 验证与构建

详细命令与结论保存在[verification.json](../reports/assets/2026-11-19-employee-workbench/verification.json)。专项启用 `DRAVION_DSH_DESKTOP_INTEGRATION=1`，6 文件、77 项全部通过，含真实隔离 NativeRuntime 进程、WorkspaceRuntime、重启以及运行中丢失发送回执后的去重；耗时 7.08 秒，60 秒硬限。

桌面全部测试 761 项通过、29 项条件跳过；聊天通知 354 项通过；侧栏 47 项通过；额度 DOM 10 项通过；桌面类型检查通过。最终 `npm run verify` 的边界、54 项来源许可、架构清单、辅助测试及类型检查通过，88 文件、1,030 项测试通过、6 项条件跳过，主测试耗时 16.48 秒。新增 schema 后清单过期已通过 `npm run architecture:snapshot` 更新，未跳过校验。

通过既有 `package-verified-macos.py` 生成构建 20261119205436，打包耗时 149.245 秒，21,146 个输入保持不变，严格深度验签通过。[build.json](../reports/assets/2026-11-19-employee-workbench/build.json) 保留精确命令和可执行文件 SHA-256，[source-inputs.json](../reports/assets/2026-11-19-employee-workbench/source-inputs.json) 保留逐文件摘要。

对该签名包运行 `smoke-electron.mjs --employee-workbench`，分别以默认原生宿主与 `DRAVION_WORKSPACE_FIXTURE=1` 验收，均为 `packaged=true`、`fixture=true`、`usedRealModel=false`。两组各 8 项检查通过：额度账号绑定与重载、实际工作导航、停止归属、无执行的材料预览、单次精确交接、原队列执行、重载及资源清理；无渲染异常。800×640 对话框边界与文件栏展开后的标题／按钮不重叠均有几何证据。

证据目录分别为 [native](../reports/assets/2026-11-19-employee-workbench/native/result.json) 与 [workspace](../reports/assets/2026-11-19-employee-workbench/workspace/result.json)。首次布局问题已修复，测试账号按各自提供方显式绑定；过程未修改正式账号配置或发送真实模型测试消息。多会话并排与原生应用同会话跳转不属于本批完成范围。

通过既有 `install-verified-macos.py` 安装到 `/Applications/Dravion.app`，严格核对安装包与构建回执，退出原进程前确认活动或未确认调用为零。安装前后 310 条消息、134 项任务、消息及配置 SHA-256 一致，数据库 `quick_check=ok`。新主进程与宿主正常运行、无调试参数，旧包保留备份，额外候选包已清理；见[installation.json](../reports/assets/2026-11-19-employee-workbench/installation-final.json)。

<a id="employee-conversations-20261116"></a>

## 2026-11-16 完成记录：员工多会话与双栏记录页（R19／R29／R66／R82／R92）

本项完成用户在 2026-11-15 提出的员工多会话需求及随后“大页面、左侧列表、右侧记录”的补充。聊天顶部可新建并打开会话页；列表在切换后保持展开，右侧使用原聊天查看多轮记录、历史分页、附件并直接继续发送。人可读说明见[交付报告](../reports/2026-11-16-employee-conversations.md)。

### 实现与不变量

`apps/desktop-client/renderer/EmployeeConversations.tsx` 复用已有任务筛选、最近排序、时间格式和 Store 新建／切换动作。容器在打开与关闭时保留同一个聊天节点，只保存界面展开状态；会话选择、消息和草稿继续使用原身份。页面展开时暂时隐藏员工导航，左侧 280px 会话列表和右侧原 ChatView 占据主窗口；窄窗口左侧缩为 230px。

`ChatView.tsx` 只增加容器挂点。`Sidebar.tsx`、`SidebarTiles.tsx` 通过既有 `openBot` 保留当前会话，`store.tsx` 删除首次加载强制回主会话的 effect；四项上游改动及 SHA-256 均登记到原 patch manifest。`host/server.ts` 按员工串行执行创建与选择，失败仍交回调用者，后续请求可继续；`projection.ts` 将真实更新时间投影到已有排序字段。没有增加调度器、数据库或线程模型。

### 验证命令与结果

最终代码通过以下检查。后端测试均由进程组包装器施加 60 秒硬上限；详细结论、命令与日志原位置保存在[verification-summary.json](../reports/assets/2026-11-16-employee-conversations/verification-summary.json)。

| 命令 | 结果 |
| --- | --- |
| `npm test -w @dravion/desktop-client -- test/server.test.ts test/projection.test.ts` | 2 文件、219 项通过，1.04 秒 |
| `npm test -w @dravion/desktop-client` | 30 文件通过／3 文件跳过，423 项通过／5 项原有跳过，16.16 秒 |
| `npm run test:notices -w @dravion/desktop-client` | 14 文件、85 项通过，1.50 秒 |
| `npm run test:sidebar -w @dravion/desktop-client` | 2 文件、47 项通过，2.18 秒 |
| `npm run typecheck -w @dravion/desktop-client` | 通过，1.95 秒 |
| `npm run build -w @dravion/desktop-client` | UI／Host 通过，16.28 秒 |
| `npm run verify` | 边界、53 项来源许可、架构、辅助测试、根类型检查和 61 文件／689 项测试通过，20.07 秒 |
| `npm run build:native -w @dravion/desktop-client` | Release 宿主构建通过，235.09 秒；本项未修改 Swift 源码 |
| `node apps/desktop-client/scripts/build-macos-bridges.mjs` | 通过，9.26 秒 |
| `node apps/desktop-client/scripts/prepare-resources.mjs` | 通过，32.03 秒 |
| 在 `apps/desktop-client` 运行 `npx electron-builder --mac dir --arm64 --publish never --config.directories.output=.build/employee-conversations/package` | 最终包通过，53.76 秒 |

Host 的四个新增用例验证独立线程与旧消息续聊、同一宿主状态恢复、越员工归属拒绝、并发新建不丢身份及失败后继续。界面用例验证搜索和中文组词、列表常驻、原聊天节点与草稿保留、防重复创建、失败重试、切员工清理和 Escape 焦点恢复；真实 Store 用例防止 hydrate 后改回默认会话。

两次先前失败分别是重新点击员工后找不到副会话消息、加载后选中项从副会话变为 `dm:engineer`，原始错误摘录见[prior-regressions.json](../reports/assets/2026-11-16-employee-conversations/prior-regressions.json)。后续修复对应导航和加载入口，没有把失败记录改成通过。前期根检查遇到并行 DSH 来源／类型缺口；最终根验证已通过，本轮未修改其业务模块。架构清单由既有 snapshot 脚本重新生成。

### 实际窗口、打包与交付

源码构建及最终签名包均运行 `node apps/desktop-client/scripts/smoke-electron.mjs --employee-conversations`。覆盖运行中新建、后台回复归属、多轮历史续聊、独立草稿、两员工隔离、列表内新建和搜索、重载、浅深色、800×640 双栏、返回员工及清理。最终 [result.json](../reports/assets/2026-11-16-employee-conversations/result.json)记录 `packaged=true`、`fixture=true`、`usedRealModel=false`；页面、控制台及接口错误均为零。

宽窗口实际范围为 1440×932px，左侧 280px、右侧 1160px。截图、布局数据和源码补丁均在[报告资产目录](../reports/assets/2026-11-16-employee-conversations/)，没有引用构建目录截图作为唯一证据。上游 patch manifest 的 70 个修改／新增文件摘要全部匹配。

最终 Mac ARM64 包版本为 `0.1.0／20261115172108`，`codesign --verify --deep --strict` 通过。ASAR SHA-256 为 `93c77d44496085fc04d75987202b8c541b7c318793efcdb3826fe5151655613e`，原生宿主为 `4302d11d2607b147908c37bb127c2f7499b58b876e0b3ca43614685cd8015ca7`；详情见[构建证据](../reports/assets/2026-11-16-employee-conversations/build.json)。独立验收包保留在本轮构建目录，没有替换正式安装。

所有本轮隔离 Electron、宿主和临时数据均正常清理；没有真实模型调用、私人聊天修改、提交或推送。Windows 实机不在本次已验证范围。原分支及已有工作区改动保持。

<a id="learning-robustness-20261114"></a>

## 2026-11-14 完成记录：员工续聊与视频学习可靠性（R29／R33／R59／R71／R82／R91／R95）

本项继续用户关于服务商冲突、网页 10 秒超时和视频总结取材不足的修复要求，已完成实现、针对性验证与正式安装。人可读说明见[员工续聊与视频学习可靠性修复](../reports/2026-11-14-learning-robustness.md)；下方此前“尚未实施”的排查记录保留为当时基线。

### 根因与实现

Codex 原会话的服务商必须与 app-server 启动服务商一致，仅在 thread/resume RPC 中追加 modelProvider 无法解决。`RelayCore/CodexSessionProvider.swift` 以 initialize、config/read 和不含 turns 的 thread/read 读取元数据；`Providers.swift` 将原服务商固定到本次独立进程启动参数。有 sessionID 且已允许 codexCLIFallback 的桌面续聊使用专属 app-server；禁用保底时不绕过原接入。`CodexConnector.swift` 在发 turn 前确认服务商，结构化配置冲突不再重试或降级成另一轮调用。

`electron/browser-timing.ts` 集中定义 8 秒打开、30 秒主文档、50 秒请求预算；`browser-bridge.ts` 断连取消传递给页面操作。`browser.ts` 分离读取标签的资源归属与租约，失败撤权后仍可清理临时页，用户接管后保留。图片、截图和视频帧期间暂时停用该 WebContents 的后台节流并恢复原值；两种已复现的 capturePage 渲染就绪错误最多重试 1.5 秒。图片的 fetch、decode、toBlob 和 FileReader 统一受原有 9 秒预算约束。

新壳 `DesktopBrowser.swift` 接入既有媒体管线；媒体来源同时核对实际 URL 与声明 URL，失效检查锁存撤权。`SourceLearningVideo.swift` 以时段分布计算缺帧位置，最多 24 个采样段；不足一秒的视频允许一个样本。`SourceLearning.swift` 只认可实际交付的帧和转写分页，观察必须引用实际帧时间；字幕已读证据不会被后续无字幕 inventory 或失败转写覆盖。音频文字缺口会在卡片标题、正文和回执标记为部分学习。

本机私有目录补齐 whisper.cpp 1.9.5_2、ggml／libomp、Whisper 多语言 base 模型及 yt-dlp 2026.10.26。Whisper 入口用 wrapper exec 真实路径，使后端发现不受 symlink 影响；动态库重定位和 ad-hoc 签名通过。模型 SHA-256 为 `60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe`。安装程序、来源与哈希均在报告同名资产目录，没有升级全局 Homebrew 或改变全局服务商设置。

### 验证命令与结论

相关回归、真实 Electron 渲染、原生协议和本地转写均通过。后端测试及每组 Electron 夹具的进程硬上限为 60 秒；逐项摘要见[verification-summary.json](../reports/assets/2026-11-14-learning-robustness/verification-summary.json)和[test-conclusions.txt](../reports/assets/2026-11-14-learning-robustness/test-conclusions.txt)。

| 命令或入口 | 结果 |
| --- | --- |
| `python3 platforms/desktop/Scripts/test.py --locked --filter 'SourceLearningTests\|MediaTests\|RelayCodexTests\|CodexSessionProviderTests\|CodexCLITests\|ModelSourcesTests'` | 89 项、7 套件，15.643 秒通过 |
| `swift test --package-path apps/desktop-client/native --scratch-path platforms/desktop/.build --disable-automatic-resolution --skip-build --filter DesktopBrowserTests` | 12 项、1 套件，0.025 秒通过；已先构建测试目标 |
| `python3 platforms/desktop/Scripts/test.py --locked --filter RelayBrowserTests` | 6 项、2 套件，0.767 秒通过 |
| `npm run typecheck -w @dravion/desktop-client` 与 `npm test -w @dravion/desktop-client` | 类型检查通过，28 文件／404 项测试通过 |
| `node apps/desktop-client/test/browser-electron.run.mjs` | 页面组 24 项、时间组 13 项通过，部分基础检查重复 |
| `provider-native-probe.py` | Codex 0.167.0-alpha.4.1 与 0.167.0，16 个隔离协议用例通过，0 次 turn/start |
| 生产 `RelaySmoke media-pipeline` | 7.2 秒合成中文视频，3 帧、转写 completed、缓存校验通过 |
| `npm run verify` | 边界、许可证、架构、辅助测试和类型检查通过；全量 Vitest 在 Temporal 工作流测试期间达到 60 秒硬上限，未完成 |

真实浏览器的慢重定向在 12.235 秒后就绪，无响应主文档在 30.008 秒结束并清理；图片 decode 人为挂起时约 9 秒终止，后续调用可继续。实际解码的帧时间为 0、2、4 秒，请求时间为 0.5、2.5、4.5 秒，证据没有将两者混用。[页面结果](../reports/assets/2026-11-14-learning-robustness/browser.json)、[时间预算结果](../reports/assets/2026-11-14-learning-robustness/browser.timing.json)、[视频帧元数据](../reports/assets/2026-11-14-learning-robustness/browser.video.json)及截图均已保存。

[原生 Codex 探针](../reports/assets/2026-11-14-learning-robustness/provider-native-evidence.md)记录了 RPC 参数方案失败、进程启动参数方案成功的边界。[中文转写实证](../reports/assets/2026-11-14-learning-robustness/transcription-smoke.json)使用本地产生的声音与视频，不包含用户资料。全仓最初架构清单过期已通过既有 snapshot 脚本更新；60 秒超时没有被计为通过，也没有延长硬上限。

### 构建、安装与结束状态

独立源码副本有 3537 个基础输入、252 个辅助输入，合并 SHA-256 为 `915a6418d96a0eca4bf5327c256a05f2813fe424c01e6cc0d602ee9fdb277236`，构建前后稳定。初次打包缺 REA 许可证，修复复制清单后 Release 与严格签名通过。最终版本为 `0.1.0／20261114181013`，ASAR SHA-256 为 `c72c93b67526b0431fba30181edcd24149eac2f5ed44b21d6ff44b549108a52f`，原生宿主为 `c33580844a072c61902d018fc9057e877776912de307b5ceb685a43242569bd5`；见[构建记录](../reports/assets/2026-11-14-learning-robustness/build.json)和[输入指纹](../reports/assets/2026-11-14-learning-robustness/source-after-build.json)。

以 DRAVION_SMOKE_BINARY 指向最终签名包，运行 `node apps/desktop-client/scripts/smoke-electron.mjs`，11 项隔离检查通过，`packaged=true`、`fixture=true`、`usedRealModel=false`；[签名包结果](../reports/assets/2026-11-14-learning-robustness/package-smoke/result.json)确认正常退出、进程与临时数据清理。安装脚本在只读检查与正常退出后替换正式应用，302 条消息、130 个 assignment、消息和配置摘要前后一致，活动或未确认调用为 0，数据库 quick_check 为 ok；[安装记录](../reports/assets/2026-11-14-learning-robustness/installation.json)保留原始摘要。

正式 `/Applications/Dravion.app` 已重新打开，主进程和原生宿主均运行，无调试参数。旧版本移入独立废纸篓目录，未清空；额外候选 App 已删除。本轮没有向真实员工发送测试消息，也没有完成用户抖音视频的在线模型对照；不会把合成材料和协议探针宣称为真实学习完成。改动保留在原分支，未提交或推送，其他未提交工作保留。

<a id="video-learning-quality-audit-20261114"></a>

## 2026-11-14 排查记录：视频总结充分性（尚未实施）

本次回应用户关于总结不充分和 Codex 对比的询问，细化 R33／R71／R82／R91。只读源码确认：新壳 `DesktopBrowser` 未接入已有媒体转写管线；视频门槛只检查至少三个不同时间点；页面获取的 Electron 10 秒、界面打开等待 8 秒与原生请求 12 秒没有统一预算。当前 PATH／正式 sidecars／默认模型路径的检查未发现所需本地 whisper-cli 与模型。截图不能证明具体总结事实错误，也没有同条件 Codex 对照。

复现命令为 `python3 docs/reports/assets/2026-11-14-video-learning-quality-audit/audit.py --output /tmp/dravion-video-learning-audit.json`。源代码判断、行号、文件指纹和本机依赖范围记录在[检查结果](../reports/assets/2026-11-14-video-learning-quality-audit/audit.json)，完整说明及修复顺序在[排查报告](../reports/2026-11-14-video-learning-quality-audit.md)。本次不改生产逻辑、不安装依赖、不调用真实模型或私人视频，不把建议写成功能验收完成。

<a id="dsh-mcp-lifecycle-20261114"></a>

## 2026-11-14 完成记录：DSH 三项 MCP 独立生命周期（R59／R82／R91／R95）

用户截图报 `mcp-client(dravion_capabilities): previous connection cleanup is incomplete; restart the Host`。当前安装版 DSH 0.2.2-rc.3 的状态单元以 Cordis Fiber 为键，原适配在同一角色边界 ctx 中直接 apply 三个服务，使 capabilities 读取到 browser 正在使用的连接状态。旧源码与安装版实际复现此错误，见[修复报告](../reports/2026-11-14-dsh-mcp-lifecycle.md)。

`relay-dsh-tools.mjs` 改由 `ctx.plugin` 为每个租约建立子插件；初始化、依赖、失败回滚及父级释放由原 Cordis 生命周期执行，未修改上游客户端或关闭清理保护。`relay-dsh-tools.test.mjs` 和实际 headless probe 增加三服务并存、新建与续接逐服务调用、逐位置缺工具退出；原始实际图片与撤权校验保留。

使用安装包 Electron Node、ASAR 内 MCP client 与真实回环 MCP 服务，最终 4 项通过、0 跳过、0 真实模型调用，耗时 2761.480959 ms。旧基线 3 通过、1 失败；当前 MCP client 为 0.2.2-rc.3、Cordis 4.1.0，原始模块摘要与逐项覆盖见[验证结果](../reports/assets/2026-11-14-dsh-mcp-lifecycle/verification.json)。源码语法与 diff 检查通过。`npm run verify` 前置检查通过，在应用测试阶段 60.009 秒中止，未报告全量通过。

签名包基线 16.78 秒通过并完成本次进程清理；Release 构建和严格签名通过。正式 `0.1.0／20261114144012` 已安装并重新打开；包内适配脚本与测试源码一致，SHA-256 `32bdc6b73d9b3f939f8ee5ef2947d906e1f0b6ada75882ebcc4f8821ab2bb342`。安装前后消息与配置摘要一致，活动调用为 0，旧应用移入废纸篓；见[安装记录](../reports/assets/2026-11-14-dsh-mcp-lifecycle/installation.json)。

只读核对截图上方的图片失败为旧调用错误，当前完整浏览器脚本已含 AVIF 与抖音作品范围修复，最新调用尚未执行图片工具。没有改写旧消息、重新调用私人学习资料或声称学习已入库；没有改变模型、等级、权限及全局 DSH 配置。本次没有提交或推送。

<a id="browser-lease-20261114"></a>

## 2026-11-14 完成记录：浏览器误撤权与主文档读取（R59／R82／R91／R95）

继续用户在员工回复任务中反馈的 MCP 401、页面 10 秒超时，报告见[浏览器修复与工具接入](../reports/2026-11-14-browser-lease-and-tools.md)。旧基线在真实 Electron 本地页面复现两个失败：iframe 的 hash 更新令主页面租约失效；主文档已就绪但图片挂起时仍等待 loadURL，最终触发 10 秒超时。

`electron/browser.ts` 按主框架管理文档就绪、导航和租约，接管取消挂起导航并保护新页面；撤权原因固定到原租约。`electron/browser-script.ts` 复用仓内 REA MIT 样例的隔离 world／CDP 协议顺序，在现有 WebContents 执行固定脚本，避免 Electron 脚本 API 的 did-stop-loading 等待；不开放远程端口或模型任意脚本入口。图片、视频和知识证据原校验保持。

`DesktopBrowser.swift` 保留已知撤权调用的状态至释放，工具调用返回明确 MCP isError；未知凭据、停用插件和释放后的 token 仍拒绝。90 项原生测试通过，新增真实回环 HTTP 用例验证 200 + isError、原始接管原因、不能恢复旧调用及 401 边界，测试阶段 3.356 秒，硬上限 60 秒。

最终 `browser-electron.run.mjs` 23 项通过，输出见[浏览器结果](../reports/assets/2026-11-14-browser-lease-and-tools/browser.json)。慢图片主文档就绪 5 ms、自动学习授权 62 ms；真实无响应主文档 10009 ms 后失败并释放临时页。覆盖 iframe 与主文档区别、同文档导航、真实接管取消、并发读、分页原图、AVIF、三时点视频、隔离环境、跨会话及关闭撤权。

桌面 28 个文件／403 项测试通过，最终类型检查通过。`npm run verify` 首次因架构清单过期退出，现已用既有脚本更新至 60 routes／88 schemas；再次运行通过前置检查但在应用测试阶段到 60.009 秒中止，未取得完整结论。原始失败与中间脚本等待发现保存在[验证摘要](../reports/assets/2026-11-14-browser-lease-and-tools/validation.json)，没有改动无关后端测试。

Release 宿主、Electron 构建及严格签名通过。最终签名包的 baseline 15.89 秒、browser-overlays 7.68 秒通过，均采用隔离数据且清理本轮进程与临时目录。正式 `0.1.0／20261114134819` 已安装并重新打开，app.asar SHA-256 为 `72ad6d1597e9a9a8dc80dda9ead69a53bc9f5c200eeee1a374f448837a563222`。安装前后 295 条消息、125 个 assignment、消息及配置摘要相同，活动调用为 0，旧版移入废纸篓；见[安装记录](../reports/assets/2026-11-14-browser-lease-and-tools/installation.json)。

REA／Craft Anything 只读调研已按用户指定的 `storytold/craft-anything` 完成，具体命令与来源见[接入说明](../research/rea-craft-anything-2026-11-14.md)。推荐独立 MCP 进程接到原宿主逐调用能力机制；现行本地插件不是通用外部 MCP 安装器。未安装两个工具、未调用真实模型或私人学习页面，不将本地 62 ms 声称为在线模型回复速度。未提交或推送，源码差异与指纹在报告同名 assets 目录。

任务开始日期：2026-11-10。最新续作日期：2026-11-14。共用前端的首次迁移记录保留在第 9 节；Mac 终端、额度、刘海、听写和会话浏览器的接入与复验见第 10 节；内嵌用量监控、原数据验收及安装见第 11 节。R92 的圆形 Bot 与项目群协作完成记录见本文同名章节。Windows 实机尚未验收。

<a id="workbuddy-session-selection-20261114"></a>
## WorkBuddy 会话保存与员工选择完成记录（2026-11-14）

本项续接豆包排查任务的后续要求，细化 R29／R48／R66／R82／R91。WorkBuddy 后台适配器在调用前发布会话编号，由原宿主保存到协作线程；发送回执或结果不明时使用既有 `RelayUnconfirmedExternalExecution`，不能把外部未知执行当作普通失败重发。提交明确拒绝、运行流明确失败／完成分别保留原状态。

侧栏员工头像移除独立详情事件，复用整行 `openBotRow`，点击及 Enter／空格只进入聊天；详情由聊天顶部／菜单明确打开，私人 Bot 既有入口保留。现有员工功能验收脚本按相同入口更新，未更改消息、模型、工作时间和权限权威。

### 回归与证据

旧实现先复现两类失败：`backgroundSessionIsPublishedBeforeFailureAndReusedAfterRestart` 在失败后发现 `published == nil`；普通／图标侧栏点击员工头像令 `settingsOpen == true`。最终验证使用隔离协作数据库和拦截全部 URLSession 请求的夹具，没有向真实 WorkBuddy 发送消息。

| 命令／用例 | 结果 |
| --- | --- |
| `python3 Scripts/test.py --locked --filter 'WorkBuddyAppTests\|WorkBuddyGatewayTests\|SessionRecoveryTests\|SourceLearningTests'` | 55 项，4 个 suite，11.469 秒通过；脚本仅对测试进程组设 60 秒硬限 |
| `backgroundSessionIsPublishedBeforeFailureAndReusedAfterRestart` | 失败前发布编号、原数据库线程保存、释放写锁后回读、新适配器沿用原编号 |
| `submissionAndReplyFailuresKeepTheirActualOutcome` | 14 组参数：提交 400／401／403／429 拒绝，408／断网／缺运行标识／流断开／流 401／无最终事件／流 500／404 后回放超时保持未确认，明确 error 与 completed 分别报告失败与成功；每组 POST 计数为 1 |
| `workBuddyLearningExplainsTransportLimitAndOrdinaryChatRemainsAllowed` | App／CLI 两种入口说明真实浏览器能力限制，普通聊天仍允许 |
| `npm run test:sidebar -w @dravion/desktop-client` | 2 文件，46 项通过，1.46 秒；含私人 Bot 详情、普通／图标员工头像、整行与键盘 |
| `npm run typecheck -w @dravion/desktop-client`、`npm run build -w @dravion/desktop-client` | 类型检查、生产 UI 与 Host 构建通过 |
| `npm run verify` | 边界、51 项来源许可、架构、4 项架构测试、6 项集成规则测试、根类型检查通过；命令 60.011 秒超时，未完成全量测试 |
| 独立 `npm test` | 60.006 秒超时，终止本次测试进程组，未登记全量通过 |
| `node scripts/smoke-electron.mjs --employee-selection` | 实际 Electron 浅深色窗口通过：头像／整行／Enter／空格选择聊天、顶部打开／关闭详情、无渲染异常、清理通过 |
| `node scripts/smoke-electron.mjs --regression-fixes` | 现有员工详情、工作时间、暂停／恢复、模型卡片、输入框及用量入口回归通过，清理通过 |

完整用例及命令摘要位于[验证 JSON](../reports/assets/2026-11-14-workbuddy-session-and-employee-selection/validation.json)、[Swift 测试](../reports/assets/2026-11-14-workbuddy-session-and-employee-selection/swift-tests-summary.txt)、[侧栏测试](../reports/assets/2026-11-14-workbuddy-session-and-employee-selection/sidebar-tests-summary.txt)。窗口证据、本轮精确补丁和文件指纹均在[永久证据目录](../reports/assets/2026-11-14-workbuddy-session-and-employee-selection/)，人可读结论见[修复报告](../reports/2026-11-14-workbuddy-session-and-employee-selection.md)。

### 生产构建与范围

首次 Release 宿主构建通过，218.03 秒；后续打包因其他构建将共享 metadata 改为 Debug，被 `build-macos-bridges.mjs` 的一致性校验拒绝。重新使用原打包命令，Release 宿主再次通过，207.74 秒；共享输出目录随后又因并行签名期间 `locale.pak` 不存在失败。最终使用已有 electron-builder 的配置覆盖能力，复制本次资源到独立目录并独立输出；首次复制的绝对符号链接被验签拒绝，使用 `verbatimSymlinks: true` 保留相对链接后通过。没有改动或关闭构建一致性和签名校验。

最终开发签名包 `0.1.0／20261114134523` 位于 `apps/desktop-client/.build/workbuddy-package-20261114/release/mac-arm64/Dravion.app`，输出 `MAC_PACKAGE_VERIFIED`，未公证。app.asar SHA-256 为 `fed6bbbc5cdd79e6e0ed32a2e2bb80e7c66e57dd904d04eecd550d793bf0a33a`；签名原生宿主为 `767dc521f01cbeff3c7dd2cff0433d50b5a8c13c4e0bb27d140550b78e79f7f5`。签名前后宿主的 Mach-O UUID 都是 `788772B3-2991-3BE0-924D-7966376C43ED`，确认资源快照来自本轮 Release 二进制。

以 `DRAVION_SMOKE_BINARY` 指定该包的 `Contents/MacOS/Dravion`，运行 `node scripts/smoke-electron.mjs --employee-selection`，返回 `packaged=true`、`fixture=true`、`usedRealModel=false`、`result=passed`。浅深色截图已复制到永久证据目录；[发行包运行结果](../reports/assets/2026-11-14-workbuddy-session-and-employee-selection/ui-packaged-result.json)记录无渲染异常及进程／临时数据清理通过。各次打包失败与最终结果保存在验证 JSON，未用失败包交付。

本轮保留 `desktop/scheduler-visuals` 分支及既有改动，没有新开开发会话、提交、推送或替换 `/Applications/Dravion.app`。WorkBuddy 页面工具仍未接入；本轮不证明真实账号持续有效或远端模型的长时间执行。原有临时日志可清理，交付结论不依赖构建目录。

<a id="doubao-persistence-learning-20261114"></a>

## 2026-11-14 完成记录：豆包绑定回读与资料学习错误归属（R61／R82／R91）

用户反馈豆包经常“失效”，截图实际上是资料学习调用前的浏览器检查失败。豆包对话编号和标题原已随连接配置落盘；本次新增重启回读验证，不另存账号凭据或会话副本。交付入口为[豆包对话保存与资料学习报错修复](../reports/2026-11-14-doubao-persistence-and-learning.md)。

根因有两处：`Providers` 另存一份不运行浏览器的客户端名单，跳过豆包后仍读取浏览器的全局 `lastUnavailableReason`；通用桌面又把该属性直接映射为 `lastStatus`，因此另一轮的“员工已连接”被拼进错误。现改用 `RelayBrowserAccess` 的既有能力快照统一检查，删除共享错误属性，由本次获取过程直接报告缺少会话、插件停用、桥接未连接或页面不可用的原因。

`SourceLearningTests/doubaoBindingSurvivesRestartAndUnsupportedLearningDoesNotSend` 先在旧实现中复现错误指引，再在修复后通过，耗时 0.015 秒。它保存编号与标题，重建 Store 回读，确认学习拒绝后绑定仍保留且发送组件没有执行。`DesktopBrowserTests/learningFailureCannotReuseAnotherCallsConnectedStatus` 用先成功、后缺少会话及页面关闭的序列验证错误归属，耗时 0.064 秒；普通聊天没有页面工具时仍返回不可用，不因此拒绝整轮聊天。

核心及页面专项共 35 项通过，核心批次 3.034 秒、页面批次 0.918 秒；桌面宿主 89 项通过，耗时 3.274 秒。边界、51 项登记来源的许可证检查、60 条路由／88 个 Zod schema 的架构清单、类型检查通过，架构审计 4 项和启动规则 6 项通过。`npm run verify` 在测试阶段触及总命令的 60 秒上限；随后单独 `npm test` 仍超过 60 秒，均终止本次进程组，不能记为全量通过。

Release 宿主构建通过，耗时 223.00 秒；隔离启动检查通过，耗时 3.486 秒，验证收件幂等、流式正文与保存记录身份、停止及 HTTP 鉴权。旧验收脚本曾把三条公开进度和一条正文合计为四条回复而失败；按现有 `publicProgress` 协议修正计数后，另外断言实际保存的员工消息只有一条、公开进度仍显示，没有放宽正文身份和停止检查。

命令、构建、启动检查与逐项结论保存在[永久验证记录](../reports/assets/2026-11-14-doubao-persistence-and-learning/validation.json)，本次七个源码／测试文件的准确变更与指纹保存在同目录。没有替换日常安装包，没有用真实豆包账号发送测试消息；豆包 App 的浏览器工具能力及账号有效期不在本次已验证范围内。

<a id="local-plugins-20261113"></a>

<a id="full-local-verification-20261113"></a>

## 2026-11-13 完成记录：知识回执优化与本地功能复核（R33／R82／R91／R95）

优化版已安装到正式入口，原有学习回答已实际显示为知识卡并能打开保存正文。用户要求的本地插件与 MCP 一并复核；报告、截图及原始结论见[知识回执优化与本地功能验证](../reports/2026-11-13-full-local-verification.md)。

### 实现与根因

原回执直接把卡片编号、修订、完整 SHA-256 和 0/0 配图写进回答末尾。`apps/desktop-client/shared/knowledge-receipts.ts` 严格识别宿主旧尾部格式；`renderer/knowledge-receipt.tsx` 默认显示标题、核验状态和打开入口，完整记录按需展开。回答正文、原消息和复制内容保留；无法识别的文本不被猜测性改写。

原生宿主 `Commands.swift` 增加只读 `knowledge.receipt` 与 `knowledge.read`，复用知识库真实保存记录和读取校验，排除私人记忆。先核验再显示保存状态，点击时读实际正文；后续修订、删除、损坏和错号明确区分。组件取消过期请求，文档展示复用现有 `dravion:document` 侧栏。

真实预览暴露了两个布局问题：文档与轨迹缺少浏览器遮挡标记；多个样式分别挤压聊天宽度，使 900 px 窗口中的卡片仅剩 38 px。现在复用 `data-native-view-overlay`，并在 `renderer/styles.css` 集中预览宽度及聊天留白；1050 px 以下覆盖右侧，不再缩窄聊天。附件与文件差异的重复留白规则已移除。

验证程序沿用现有入口。原生测试按完整清单分组并对每组设 60 秒硬上限；动效验收按 R93 的 22 px 输入框、当前项目群入口、扫光周期和真实长轨迹修正。边界检查忽略生成的 `.build` 副本，架构解析支持 Swift 合并命令分支；没有放宽正式源码边界或恢复已移除的旧界面。

### 验证及失败记录

各运行器有重叠，不把数量相加为独立测试总数。最终命令、退出状态和此前失败保存在[命令记录](../reports/assets/2026-11-13-full-local-verification/command-results.json)与[结论摘录](../reports/assets/2026-11-13-full-local-verification/test-results.txt)。

| 命令或范围 | 最终结果 |
| --- | --- |
| `npm run verify` | 57 files／651 tests；完整 19.865 秒，退出 0 |
| 桌面 unit／typecheck | 28 files／403 tests，2.128 秒；类型检查 2.573 秒，退出 0 |
| sidebar／connectors／notices | 分别 44／19／77 项通过；notices 12 files，2.108 秒 |
| `test-native-unit.mjs` | 88 tests in 12 suites passed after 3.363 seconds |
| 原生完整清单及增量 | 初始 1,006 个函数分 12 组；当前新增 2 个函数在 139 tests／5 suites／17.425 秒的补验中通过 |
| `relay-dsh-tools.test.mjs` | 4 项通过，真实已安装运行时配合隔离模型服务 |
| Windows portable | 22 项通过，1 项 Windows 专属命令用例跳过 |

原生 12 组现已全部取得退出 0；初始清单每个函数恰好归属一组。当前完整清单为 1,008 个函数，五个需要显式启用的真实服务或额外夹具输出用例保持跳过，见[最终原生清单](../reports/assets/2026-11-13-full-local-verification/native-final.json)。

首轮锁屏时，第 12 组的 `RelayConversationSwitchTests.appendedAndGrowingRepliesFollowWhileReadingOldHistoryStaysPut` 与 `RelayFollowBottomTests.readingHistoryStaysPutAndReturningToBottomResumesFollowing` 失败，窗口焦点复核也失败。解锁复测前后核对控制台状态，19:00:33 至 19:00:56（北京时间）同一源码取得：窗口 5 项通过、18 tests in 4 suites passed after 4.577 seconds、65 tests in 6 suites passed after 7.124 seconds。原滚动代码及断言未改；原失败不删除，见[控制台复测](../reports/assets/2026-11-13-full-local-verification/console-interactions.json)和[窗口回执](../reports/assets/2026-11-13-full-local-verification/window-lifecycle.json)。

签名候选执行 `verify-flows.mjs` 默认 20 组全部通过；额外 `--execution-notices` 16.498 秒通过。覆盖实际原图、文件预览、知识卡核验与读取、浅深色、900 px 窄窗口、文字扫光、离屏暂停、消息操作、项目群、插件导入导出和撤权，见[包内流程](../reports/assets/2026-11-13-full-local-verification/packaged-flow-verification.json)、[知识卡几何](../reports/assets/2026-11-13-full-local-verification/knowledge-receipt-checks.json)及[执行日志专项](../reports/assets/2026-11-13-full-local-verification/packaged-execution-notices.json)。每组使用隔离数据，记录进程退出与夹具清理。

`browser-electron.run.mjs` 的 17 项真实 Electron 检查通过，包含 PNG 截图、并发读取、AVIF 解码、当前作品范围、三个时间点的视频画面、遮挡、作用域与旧租约撤销。没有调用真实模型，见[浏览器结果](../reports/assets/2026-11-13-full-local-verification/browser.json)与[取帧记录](../reports/assets/2026-11-13-full-local-verification/browser-video.json)。

标准 MCP SDK 握手发现 16 个工具，全部 14 个新增工具实际调用通过：`automation_list/start/status`、`files_list/read/search`、`git_diff/log/status`、`image_info/resize`、`knowledge_read/search`、`read_image`。证据确认真实文本、图片指纹、缩放、Git 无写入、排除私人记忆、真实自动化完成、越界拒绝和错误令牌拒绝；见[MCP 回执](../reports/assets/2026-11-13-full-local-verification/local-mcp.json)。七包在签名包宿主中导出并安装，真实进程重启两次后启停与卸载状态保留，全部卸载后不自动恢复，见[插件重启](../reports/assets/2026-11-13-full-local-verification/packaged-plugin-host-checks.json)。

### 构建、安装与数据核对

构建 266.766 秒、退出 0；3,523 个登记输入在构建前后及安装前一致，组合 SHA-256 为 `6bb8da3f5b2389cf430c08c80085d0107d5b96bf4603cb78f1396f854074473f`。安装前发现另一项任务已安装 `20261113184403`，共同产品源码一致，唯一共同输入差异为本轮动效验收脚本；它额外登记的 251 个输入也与当前工作区一致。见[构建记录](../reports/assets/2026-11-13-full-local-verification/build.json)及[安装版本核对](../reports/assets/2026-11-13-full-local-verification/installation-reconciliation.json)，没有回退执行器日志优化。

正式版本为 0.1.0／`20261113184652`，安装到 `/Applications/Dravion.app` 并启动。app.asar SHA-256 为 `78697b4f9bcfeaa146410fcebdd9b9996d5bf1dd00cbadb097c245d88d134866`；原生宿主为 `6b72f26b432a6c60de2490ccf81d91decd79de68085b9e14e88baa0907abc60a`。严格签名、候选与安装摘要一致，旧主程序正常退出后移入废纸篓，额外候选已删除，见[安装记录](../reports/assets/2026-11-13-full-local-verification/installation.json)。

安装前没有活动或未确认调用；前后 286 条消息、120 个任务和配置摘要一致。只读审计额外确认七插件全部启用、插件记录与远程记录摘要一致，见[数据核对](../reports/assets/2026-11-13-full-local-verification/data-after-installation.json)。验证期初消息数为 285，后来变为 286，来源无法从摘要判断；[原观察](../reports/assets/2026-11-13-full-local-verification/data-change-observation.json)保留，未覆盖或回滚这些消息。

正式 CUA 复核原有学习回答，知识卡显示已保存，实际正文成功打开；本地插件显示已安装七项、全部启用。关闭本次打开的侧栏与插件面板后保留正式应用，未发送真实消息或保存私人截图，见[界面核对](../reports/assets/2026-11-13-full-local-verification/installed-ui-check.json)。Windows 实机、真实账号授权、付费模型、麦克风和系统 Widget 添加未测；不将本地回放推定为这些项目通过。本轮未提交或推送。

安装后 19:07:11（北京时间），共享工作区的 `smoke-electron.mjs` 增加独立录制入口。该开发脚本不随应用打包，普通验收仍限 60 秒；保留此更新，没有改写构建输入清单或重新包装原测试结果。正式包摘要和签名仍与验收一致，已核对本次调试进程全部退出、候选副本清理，见[最终核对](../reports/assets/2026-11-13-full-local-verification/final-check.json)。

## 2026-11-13 完成记录：七类本地插件与实际 MCP 安装（R95／ADR-069）

本机已安装并启用文件、图片、Git、知识库、技能、自动化和会话浏览器七项。侧栏“本地插件”管理安装、启停、卸载、导入和导出；分享包来自签名包真实宿主，见[报告](../reports/2026-11-13-local-plugins.md)与[插件 ZIP](../reports/assets/2026-11-13-local-plugins/Dravion-local-plugins-1.0.0.zip)。

### 实现与边界

`DesktopLocalPluginCatalog` 从随包资源加载目录，严格核对导入内容与版本，使用既有数据库 `desktop-local-plugins/installations-v1` 保存状态。仅首次迁移保留原有浏览器、技能和自动化；空安装记录不再恢复默认项。变更先持久化再撤权，关闭后再打开也不能复活旧租约。

文件路径从冻结目录 FD 按级打开，拒绝越界、符号链接及特殊文件，读取前后核对变化。图片返回真实字节或内存 PNG 预览；Git 使用现有进程运行器和 Seatbelt，禁网络、写入、外部命令及配置过滤器执行。知识复用原索引和修订回执，排除私人记忆；自动化复用已授权脚本及原 bridge 票据，只读轮不提供启动工具。

工具复用 `dravion_capabilities` 的本轮回环 MCP 租约，浏览器保留独立页面 MCP。没有新 Agent Loop、执行器或数据库，也没有改动远程连接配置。包是 Dravion 专用声明式 JSON，实际实现随 macOS 宿主分发；不是通用 MCPB，Windows 不宣称可用。

### 验证命令与结论

下面是本轮原始结论；各组覆盖存在重叠，不能相加作为独立总量。后端测试硬上限为 60 秒，构建分开计时。[验证摘要](../reports/assets/2026-11-13-local-plugins/verification-summary.json)保留结论行与临时完整日志位置。

| 命令或范围 | 原始结论 |
| --- | --- |
| `node apps/desktop-client/scripts/test-native-unit.mjs` | `86 tests in 12 suites passed after 3.449 seconds` |
| RelayCore：CapabilityDiscovery／LocalSkills／ReadImage／Browser／PiAgent／PiSandbox | 两个产品分别 `46 tests in 6 suites passed after 3.427 seconds`、`6 tests in 2 suites passed after 1.004 seconds` |
| `npm run test:connectors -w @dravion/desktop-client` | `Test Files 3 passed (3)`；`Tests 19 passed (19)`；进程 1.309 秒 |
| `npm test -w @dravion/desktop-client` | `Test Files 26 passed (26)`；`Tests 384 passed (384)`；819 毫秒 |
| `npm run typecheck -w @dravion/desktop-client` | 退出 0；1.676 秒 |
| `npm run verify` | `Test Files 55 passed (55)`；`Tests 632 passed (632)`；完整 18.759 秒 |

`officialMCPClientHandshakesDiscoversAndReceivesActualTextAndImages` 通过真实 SDK 连接本轮租约，验证 14 个新增工具被发现、真实文件正文、原图内容指纹、越界拒绝与错误令牌 401。其余原生用例覆盖参数、撤权、在途取消、目录与 Git 边界、知识开关和自动化实际执行回执。

使用候选正式可执行文件运行 `smoke-electron.mjs --local-plugins`，结果为 `passed`、`packaged: true`、`fixture: true`、`usedRealModel: false`，七项检查通过，无 renderer 异常，进程与夹具清理通过。验证真实下载落盘、同文件导入、篡改拒绝、重载、原连接入口、浅深色和窄窗口。证据见[签名包验收](../reports/assets/2026-11-13-local-plugins/packaged-smoke.json)。

使用候选包内 `DravionDesktopHost` 运行 `node --import tsx apps/desktop-client/scripts/test-local-plugin-host.mjs`，真实原生进程重启两次；七包均可导出和安装，停用与卸载保持，全部卸载后不自动恢复，远程连接快照一致。见[重启验证](../reports/assets/2026-11-13-local-plugins/plugin-host-checks.json)与[导出指纹](../reports/assets/2026-11-13-local-plugins/share-packages.json)。

首次全局校验因自动生成的架构清单过期失败。核对后仅更新新增契约和源码计数，没有放宽规则；第二次 `npm run verify` 通过。首次目录读取问题修为重新打开根目录，避免 `dup` 共享 readdir offset；浏览器在途 acquire 通过独立插件代际拒绝关开期间产生的旧租约。对应回归均通过。

### 构建、安装与正式启用

复用参数化签名脚本，构建 299.260 秒、退出 0；3,513 个源码输入在构建前后保持一致，组合 SHA-256 为 `bf43076910a72831d91fd27121640f056db57595320049f294679906b5de6637`。七个声明包随 `DravionDesktopHost_DravionDesktopHost.bundle` 交付且字节与源码一致，见[构建](../reports/assets/2026-11-13-local-plugins/build.json)与[资源核对](../reports/assets/2026-11-13-local-plugins/packaged-resources.json)。

正式版本为 0.1.0／`20261113171825`。app.asar SHA-256 为 `3d3173583ec64b63dd32065dd8d3c091cc16d71322089a80ad8ab18f92eef4f8`；DravionDesktopHost SHA-256 为 `069bbbfa2bab3b5c8292a0b8e1d61c016663f6d147485959172b60bdbd4f7daa`。严格签名验证通过，安装路径为 `/Applications/Dravion.app`。

安装前没有运行中或待确认业务。旧构建 `20261113165355` 正常退出并移入废纸篓；前后 283 条消息、118 条任务及角色、连接、路由、模型时段配置摘要一致。主程序和原生宿主运行，无调试参数，额外候选副本已删除，废纸篓未清空。见[installation.json](../reports/assets/2026-11-13-local-plugins/installation.json)。

正式 CUA 操作依次安装文件、图片、Git 和知识库，最终可见“已安装 7”，七项均“已启用”；原有技能、自动化和浏览器保留。只读数据库复核七项记录与分享包内容指纹一致，消息、配置及远程连接记录摘要不变。Bot 仍为 DeepSeek Harness／`deepseek/deepseek-flash`。见[界面核对](../reports/assets/2026-11-13-local-plugins/installed-ui-check.json)与[持久化核对](../reports/assets/2026-11-13-local-plugins/installed-plugin-checks.json)。

本轮没有发送线上模型消息或保存私人聊天原文；不把本地 MCP 验证写成线上模型实际理解能力。分享包、说明、签名包截图和摘要均位于报告证据目录；正式应用保留打开，隔离验收会话已结束。本轮未提交或推送，未覆盖其他工作区改动。

<a id="browser-source-learning-fix-20261113"></a>

## 2026-11-13 完成记录：AVIF 读取、当前作品与修复包安装（R59／R82／R85／R91）

失败根因和证据归属实现见 E 同名记录。Electron 浏览器回归新增真实 AVIF 解码、SVG／HTML 明确拒绝、登录 article 排除、正文容器外视频、空预加载播放器过滤，以及使用隔离 HTTPS handler 的抖音当前作品范围。缺少作品时返回 accessIssue，真实未加载视频仍保留。媒体先于正文读取再取帧，三类结果的 articleID 一致。

命令为 `env -u DRAVION_BROWSER_LIVE_ARTICLE -u DRAVION_BROWSER_LIVE_EXPECTATION DRAVION_BROWSER_EVIDENCE=/tmp/dravion-source-reading-after/browser node apps/desktop-client/test/browser-electron.run.mjs`，17 项实际浏览器检查通过。AVIF 是本地生成的 12 × 8 图；合成 WebM 请求 0.5／2.5／4.5 秒，返回实际解码 0／2／4 秒的 640 × 360 JPEG，遵循原有一秒抽样范围，没有下载完整用户视频或调用真实模型。结果见[browser.json](../reports/assets/2026-11-13-browser-source-learning-fix/browser.json)、[帧记录](../reports/assets/2026-11-13-browser-source-learning-fix/browser.video.json)和[原始第二帧](../reports/assets/2026-11-13-browser-source-learning-fix/browser.frame-2.jpg)。

真实抖音页面复查正确提取当前说明与播放器，320 字、0 张正文配图、0 张不支持配图、1 个视频，media／article 身份一致；未包含登录或其他系列条目。现场视频元数据尚未 ready，因此本轮不认定全片已经分析或入库。失败图片现场为 HTTP 200、image/avif、11,203 字节。两个本轮 Chrome 标签均已关闭，原有 Chrome／CDP 服务保留；见[live-page.json](../reports/assets/2026-11-13-browser-source-learning-fix/live-page.json)。

### 源码固定与构建

`20261113162617` 候选因最终通用网页视频范围修订被拒，`20261113163622` 候选因并行插件代码变化被拒，两者未安装并已清理。随后按测试时 3,489 个输入的摘要创建独立构建副本，变化的文件只从摘要一致的备份取得，不回退原工作区，也不复用旧原生编译输出。

该副本首次原生编译 240.24 秒，通过后前端解析报告缺少原清单外的共享模块。使用既有前端／宿主真实模块清单补齐 15 个输入，并为共享代码、脚本与许可共 250 个辅助输入增加校验。最终 3,739 个输入打包前后稳定；实际模块核对为 1,225 个仓库输入、4,154 个安装依赖模块，没有未记录或指向原工作区的源码。

最终打包命令由[参数化脚本](../reports/assets/2026-11-13-browser-source-learning-fix/package-verified-macos.py)运行，复用本机校验过的 Pi 归档和 Electron 发行包，71.981 秒、退出 0。基础源码摘要为 `922a28a0682f864786b55f6e1229c3dfbf4efc36be7eef8ac504eb1ec4cc7091`，完整构建输入摘要为 `10c73bae3772f413ebd3aad5817de39d6d015e32933870cbbc4d20ec0d3d44d8`。证据为[完整输入清单](../reports/assets/2026-11-13-browser-source-learning-fix/source-inputs.json)、[构建记录](../reports/assets/2026-11-13-browser-source-learning-fix/build.json)、[独立副本记录](../reports/assets/2026-11-13-browser-source-learning-fix/verified-source-copy.json)、[候选拒绝](../reports/assets/2026-11-13-browser-source-learning-fix/rejected-builds.json)和[依赖补齐](../reports/assets/2026-11-13-browser-source-learning-fix/isolated-build-retry.json)。

### 签名包、安装与数据

最终版本为 0.1.0／`20261113165355`。app.asar SHA-256 为 `ba605b7b9e3c134042a42e80f16b71072cfd404c201a92ee7116a898a74263d1`，DravionDesktopHost SHA-256 为 `edd74c5e0569449e51343d08f778c040620734f7169c7ddf88754cb036e18d64`；`codesign --verify --deep --strict` 通过。

在独立源码副本中运行 `DRAVION_SMOKE_BINARY=/tmp/dravion-source-reading-verified-release/mac-arm64/Dravion.app/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT=/tmp/dravion-source-reading-after/package-smoke node apps/desktop-client/scripts/smoke-electron.mjs`。结果为 `passed`、`packaged: true`、`fixture: true`、`usedRealModel: false`，11 项检查通过，覆盖两轮聊天、重载、浅深色、右侧浏览器和正常退出；没有 renderer 异常，本轮夹具、浏览器和进程均清理。见[验收结果](../reports/assets/2026-11-13-browser-source-learning-fix/package-smoke.json)、[浅色](../reports/assets/2026-11-13-browser-source-learning-fix/app-light.png)与[深色](../reports/assets/2026-11-13-browser-source-learning-fix/app-dark.png)。

安装脚本核对源码和候选摘要，确认没有运行中或未确认业务后正常退出旧版，将 `20261113152639` 移入废纸篓，再安装打开 `/Applications/Dravion.app`。前后均为 283 条消息、118 个任务，消息与配置摘要一致，数据库完整性为 ok；主程序与原生宿主运行且没有调试参数。测试候选已删除，废纸篓未清空；见[installation.json](../reports/assets/2026-11-13-browser-source-learning-fix/installation.json)。

CUA 按正式路径只读核对到 Dravion 窗口、Bot 对话和输入框，旧失败保留，未发送真实消息或保存私人截图／聊天原文。见[窗口核对](../reports/assets/2026-11-13-browser-source-learning-fix/installed-ui-check.json)。Windows 本轮未验收；用户原视频未重新学习入库。报告见[浏览器资料学习失败与 NAS MCP 接入说明](../reports/2026-11-13-browser-source-learning-fix.md)。

## 2026-11-13 完成记录：模型菜单、实际读图与学习工具连接

本次细化 R59／R82／R86／R91／R93，修复长错误说明挤压模型名、DSH 读图只显示文字，以及资料学习未取得 `article` 原文证据的问题。代码、截图及验证摘要见[本轮报告](../reports/2026-11-13-model-menu-read-image-learning.md)；原有公开过程、文字扫光和文件预览保留。

### 根因与实现

`SourceModelMenu` 的 flex 名称列被长原因挤至宽 0、高 715.5 像素；名称和选择标记改用 grid，原因跨列独占下一行。当前签名包在浅色、深色、980 像素窄窗口中的名称列均宽 386、高 36 像素，见[模型行测量](../reports/assets/2026-11-13-model-menu-read-image-learning/composer-controls-checks.json)。

DSH headless 原本过滤图片块。`relay-dsh-tools.mjs` 观察当前会话的最终成功结果，使用官方附件路径读取实际字节、限制单图 8 MB 并计算 SHA-256；`RelayImageGenerationOutput` 关联 call ID 和工具名，核对指纹及 ImageIO 尺寸，保存到本轮 `read-images`。后续文字结果不会覆盖图片回执，旧记录明确提示无法还原。

图片 schema 统一在 `shared/tool-images.ts`；投影隐藏私有路径，`/api/tool-images/content` 按会话、步骤、序号及指纹查找成功回执，复用原文件预览的路径冻结、普通文件和有限读取检查。失败状态撤销授权，图片改写返回 409、删除返回 404、重定向返回 403。前端展开工具后复用 `MarkdownImagePreview`，不进入生成文件列表。

DSH 原能力声明不注入 MCP，学习流程因此有提示而没有 `article`。现在通过 `DRAVION_TOOL_ACCESS` 传递本轮浏览器、能力目录及媒体租约，插件立即删除环境值；overlay 不存令牌。启动等待真实工具注册，错误时明确退出。DSH 0.2.2-rc.1 的新会话事件只读，角色 preset 改在 `agent/created`、工具执行前设置；续接仍校验目录及权限。Codex 共享服务和 OpenCode 原 MCP 不支持声明未改变。

### 验证命令与原始结论

后端测试每轮以 60 秒硬上限约束进程组，编译单独计时。以下保留各次结论，宿主定向用例是全量桌面用例的子集；不能将这些数字相加成不重复总数。

| 命令或范围 | 原始结论 |
| --- | --- |
| `npm run verify` | `Test Files 55 passed (55)`；`Tests 632 passed (632)`；`Duration 15.16s` |
| `npm test -w @dravion/desktop-client` | `Test Files 26 passed (26)`；`Tests 384 passed (384)`；`Duration 1.09s` |
| `server.test.ts`、`projection.test.ts` | `Test Files 2 passed (2)`；`Tests 203 passed (203)` |
| `npm run test:notices -w @dravion/desktop-client` | `Test Files 11 passed (11)`；`Tests 71 passed (71)` |
| `node apps/desktop-client/scripts/test-native-unit.mjs` | `71 tests in 8 suites passed after 3.167 seconds`；编译 36.05 秒 |
| RelayCore 的 ReadImage／ToolActivity／SourceLearning／Browser 筛选 | `28 tests in 4 suites passed after 0.049 seconds`；浏览器另 `6 tests in 2 suites passed after 1.064 seconds` |
| `relay-dsh-tools.test.mjs`，显式提供安装版 CLI 和 node_modules | `tests 4`；`pass 4`；`fail 0`；`skipped 0`；3299.823 毫秒 |
| 桌面类型检查、UI／Host 构建、Mac 打包 | 退出码均为 0 |

DSH 测试使用真实安装版 headless composition、MCP client、工具执行器和附件存储；隔离 adapter 不调用线上模型。覆盖新建／续接、实际 `article`、`read_image` 的 64×48 图片及指纹、原文件改写、角色权限、环境租约清除、缺工具退出及撤权拒绝。完整 TAP 见[DSH 结果](../reports/assets/2026-11-13-model-menu-read-image-learning/dsh-tools-tests.txt)。

当前正式包分别运行 `smoke-electron.mjs --tool-images`、`--composer-controls`、`--artifacts`，三组均为 `result: passed`、`packaged: true`、`fixture: true`、`usedRealModel: false`。无 renderer 异常，进程及夹具清理通过；覆盖放大、Esc、旧图说明、历史重载、模型目录、扫光推进及停止、减少动态效果、Markdown／PDF／图片预览、浏览器恢复和跨会话隔离。完整命令见[验证记录](../reports/assets/2026-11-13-model-menu-read-image-learning/verification.json)。

### 当前安装、指纹与限制

本轮构建 `20261113152438` 通过严格签名及三组窗口验收。准备安装时，候选已被并行清理任务移入废纸篓，正式包已是较新的 `20261113152639`；因此没有替换新版，而是重新验证当前安装。两包前端内容相同，当前原生宿主重新验收，两份 DSH 插件与源码指纹一致。

| 当前构建项目 | SHA-256 |
| --- | --- |
| `app.asar` | `64c70375ecd9c341761f4219176b8767bd2ffda2cb388910ca86f56d30aea8ab` |
| `DravionDesktopHost` | `2aa5dc867c70a610709ee02c47dd82ccce39e8f8686ac5a60b82ba06ee35d53d` |

正式路径 `/Applications/Dravion.app`，版本 0.1.0；`codesign --verify --deep --strict` 通过。CUA 只读检查确认应用及 Bot 聊天正常呈现；主进程和原生宿主运行，无调试参数，运行中或待确认任务为 0。Bot 保持 DeepSeek Harness／`deepseek/deepseek-flash`／默认等级。见[当前安装记录](../reports/assets/2026-11-13-model-menu-read-image-learning/current-installation.json)与[源码指纹](../reports/assets/2026-11-13-model-menu-read-image-learning/source-sha256.json)。

旧失败资料本轮没有重跑或改成成功，旧图缺少实际像素时不能补造历史。安装版 CLI 的工具验证不等于线上模型已学完用户原视频，也没有新增 Windows 实机结论。本轮未写正式业务数据、未提交或推送，调试会话全部结束，保留当前正式应用及用户日常 Chrome。

<a id="browser-reading-and-app-cleanup-20261113"></a>

## 2026-11-13 完成记录：浏览器直接取帧与唯一正式安装（R59／R82／R85／R91）

引用资料与续接授权解析见 E 同日记录。沿用 Electron WebContentsView、共享 RelayBrowserScript 和仓内 WebM，将现有浏览器夹具的视频段改为自动只读 `readURL`；不调用 `handBack`，验证三个实际解码图像与释放临时页。14 项浏览器检查通过，模型调用为零，没有使用外部下载器。

取帧请求为 0.5／2.5／4.5 秒，实际解码为 0／2／4 秒，均为 640 × 360 JPEG。保存每张原始返回图和指纹，见[video-frames.json](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/video-frames.json)；验证使用既有一秒抽样范围。首次新增断言错误假设 0.15 秒精度，保留失败，未修改产品取帧算法。工具读取与模型理解分别记录，没有声称用户外部视频已完整观看。

浏览器命令为 `DRAVION_BROWSER_EVIDENCE=/tmp/dravion-browser-readfix-browser node apps/desktop-client/test/browser-electron.run.mjs`，执行时取消了可选外部文章环境变量。最终包通过 `DRAVION_SMOKE_BINARY=<本轮签名包>/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT=/tmp/dravion-browser-readfix-smoke node apps/desktop-client/scripts/smoke-electron.mjs` 的 11 项基础检查，包括两轮聊天、重载历史、浅深色、右侧浏览器及正常退出。图片和结果为[浅色截图](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/app-light.png)、[深色截图](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/app-dark.png)、[浏览器结果](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/browser-checks.json)与[签名包验收](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/package-smoke.json)。

首次打包因另一项构建改变原生宿主记录而退出；等待结束后，使用独立输出目录和本机已有 Electron 发行包重新构建，76.842 秒、退出 0。命令为 `npm run package:mac -w @dravion/desktop-client -- --config.directories.output=/tmp/dravion-browser-readfix-release --config.electronDist=../../node_modules/electron/dist`。3,489 个输入在构建前后摘要一致；安装前仅发现并行修改的未执行图片验收助手，不属于打包输入，已记录独立安装前摘要。保护检查未关闭。

最终为 0.1.0／`20261113152639`，安装、验收包和宿主一致，`codesign --verify --deep --strict` 通过。app.asar SHA-256 为 `64c70375ecd9c341761f4219176b8767bd2ffda2cb388910ca86f56d30aea8ab`，DravionDesktopHost SHA-256 为 `2aa5dc867c70a610709ee02c47dd82ccce39e8f8686ac5a60b82ba06ee35d53d`。见[build.json](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/build.json)及[installation.json](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/installation.json)。

最初 32 个旧版或重复主 App、被替换的正式主程序和并行构建的较旧副本共 34 个已移到废纸篓；废纸篓未清空。本轮额外验收包已删除，九个扫描根中只剩 `/Applications/Dravion.app` 一个可识别主应用。两个无关应用的 plist 格式错误和系统 AppTranslocation 只读挂载异常保留，未修改对应位置。下文早期记录中的 release／previous 备份路径为历史位置，本次已按用户要求清理。

安装前后 281 条消息摘要、117 条任务计数，以及角色、连接、路由和模型时段配置摘要一致；`weekdays` 集合排序比较。安装器不写业务数据，旧主程序通过 SIGTERM 正常退出；最终主进程 PID 3950、原生宿主 PID 3980，没有调试参数，本轮隔离窗口和进程均退出。见[首次清理](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/cleanup-initial.json)、[补充清理](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/cleanup-final.json)、[最终扫描](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/cleanup-after.json)及[最终状态](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/final-state.json)。

人可读入口为[交付报告](../reports/2026-11-13-browser-reading-and-app-cleanup.md)。未发送真实员工消息，未改变模型、effort、权限或时段，Windows 未实机验证；保留原分支与并行修改，未提交或推送。

## 2026-11-13 完成记录：本轮文件变更、右侧差异与截图校准（R23／R29／R61／R82）

私聊及群聊接入同一份文件变更证据。成功编辑而正文尚未到达时显示实时入口，结束后形成可展开卡片；稳定消息 ID 使实时和历史视图对应同一轮。只读 `turn.changes` 直接访问宿主，避免为每次文件选择生成全量 snapshot。冻结快照、归属校验与续聊说明去重见 E 同日完成记录。

右侧面板按 channel／message／checkpoint／path 绑定读取，切换时撤销旧请求，先读取本轮摘要再取选中文件。支持文件改回原样、缺少 edit 事件的 shell 写入、重试历史、中文及空格、删除与重命名；历史差异不会被后来同名文件覆盖。与既有预览共用右栏，切会话关闭、Esc 关闭和浏览器原状态保留。

单列行号与代码着色复用 vendor CodeBlock 内的同一个 Shiki 实例和语法加载器；before／after 分别处理，通过 React 文本节点显示。超大文件保留原文，着色失败明确显示，不插入不可信 HTML。六个 vendor 文件 currentSHA256 均与 patch manifest 匹配，原 source manifest 未改，见[vendor 核对](../reports/assets/2026-11-13-turn-file-changes/vendor-checks.json)。

### 颜色与几何验证

以用户给定截图的 1272 × 760 视口校准文件变更区域。8 项 CSS 色值和 10 项几何值与基准一致，PNG 实际 7 点取样经 ICC 转换至 sRGB 后最大通道差为 1。原始参考没有 ICC，Electron 截图含 Skia ICC；未将未转换的 RGB 直接比较，也未声称内容不同的整张窗口逐像素相等。

| 项目 | 参考与实现 |
| --- | --- |
| 面板／分隔线 | #ffffff／#ededed |
| 增加行／删除行 | #e6f4e8／#fce7e2 |
| 增加行号栏／删除行号栏 | #edf7ed／#fcede9 |
| 增加标记／删除标记 | #00a240／#ba2623 |
| 面板宽／顶栏高／工具栏高 | 660／44／48 px |
| 文件标题高／代码行高／行号栏宽 | 38／22／48 px |
| 侧条宽／代码字号 | 4／12 px |
| 卡片头高／文件行高 | 64／36 px |

浅色增删文字对比度为 4.83／5.05，深色为 9.43／8.92。窄窗使用覆盖面板，关闭按钮可命中，没有横向溢出。基准、实测 CSS、坐标和每通道差值分别见[参考校准](../reports/assets/2026-11-13-turn-file-changes/reference-calibration.json)、[逐项检查](../reports/assets/2026-11-13-turn-file-changes/turn-changes-checks.json)、[像素结果](../reports/assets/2026-11-13-turn-file-changes/pixel-colors.json)。

### 验证与最终安装

最终投影测试 113 项／1 文件通过，Renderer 65 项／10 文件通过，TypeScript 检查和 UI／host 构建通过。`npm run verify` 55 文件／623 项通过，Vitest 15.35 秒，完整进程 20.006 秒。原生核心 53 项与命令用例的独立证据见 E 记录；范围有重叠，不累计测试数量。

签名包的隔离 Electron 验收实际执行三轮临时文件变更，覆盖实时入口、展开、中文空格、删除重命名、浅深色、窄窗、历史轮次、群聊、重载、切会话、Esc 与浏览器状态。`packaged=true`、`fixture=true`、`usedRealModel=false`，无 Renderer 异常，退出及测试目录清理通过。截图和检查 JSON 已复制到[永久证据目录](../reports/assets/2026-11-13-turn-file-changes/)。

```sh
npm run test -w @dravion/desktop-client -- test/projection.test.ts
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
npm run verify
npm run package:mac -w @dravion/desktop-client
```

本次构建比较 3,323 个登记输入，构建期间及安装前均无变化，聚合 SHA-256 为 `32b68275983a9a96cd4731e9acd7a24047fc0b5e5c4de9e168d66e95408efe6e`。0.1.0／20261113141521 于 2026-11-13 14:24:39（Asia/Shanghai）安装；打包输出 `MAC_PACKAGE_VERIFIED`，`codesign --verify --deep --strict` 通过。源码清单、测试结论及构建记录均在同名证据目录。

app.asar SHA-256 为 `a088df5498c581ca8b207c0cfd9aeea4819b7481ae9dbcd73dd73375abd3df3b`，原生宿主为 `a35e59b98fd7cefa8c9c8ba450ee1ab926cb570eb6002df071c50a6741fc789f`。暂存和安装后均验证与验收包一致；旧包保留于 `apps/desktop-client/release/previous/Dravion-20261113141341-20261113141521.app`，未覆盖并行任务的工作区改动。

安装前无活动、排队或未确认任务，通过应用已有 SIGTERM／app.quit 流程正常退出旧版。安装脚本没有写业务目录，276 条消息 SHA-256 前后一致：`8767a3282d455561b0f6df477038fe67f29c96accf9e757765028d6dfd632dac`，数据库 quick_check 为 ok。

首次配置原始总摘要不一致，安装校验明确退出 1，原结果保留在[installation.json](../reports/assets/2026-11-13-turn-file-changes/installation.json)。追加一次正常重启逐字段比较，仅五处 `weekdays` 的 Set 编码数组顺序变化；排序这些明确的集合后，前后 SHA-256 均为 `149ef03f7925109a68860fa31dac4505c016b72279b526f5040828894aecfae9`。首次只存了总摘要，不能还原首次所有字段差异；追加复核见[restart-check.json](../reports/assets/2026-11-13-turn-file-changes/restart-check.json)。

当前工程师仍为 gpt-6-astra／max，私人 Bot 仍为 DeepSeek Harness／deepseek/deepseek-flash／default，与安装前观察一致。正式主进程及原生宿主稳定运行，没有调试参数；全部本次隔离 Electron／CDP／浏览器进程已退出，未关闭用户日常 Chrome。

交付报告见[文件变更与配色报告](../reports/2026-11-13-turn-file-changes.md)和[员工回复速度报告](../reports/2026-11-13-employee-reply-latency.md)。Windows 未实机验证，未做真实模型速度 A/B；未增加撤销文件功能，未提交或推送。

2026-11-11 的 R83／ADR-062 进一步收敛信息架构：顶部 Bot 是私人助手并从头像详情配置；个人收件箱快捷位改开知识库；Dravion 功能不再显示私人助手、项目与任务、收件箱、后台工作、自动化旧入口或浏览器；工作流、自动化工具和待处理合并为“工作流”中心。项目、任务、回执与浏览器底层能力继续保留，旧深链按 [R 阶段](R-assistant-workspace.md)的兼容规则处理。本文下面的早期 Dravion 功能清单作为历史完成记录保留。

需求来源为 R82，关联 R13、R17、R18、R19、R20、R29、R31、R48、R50、R53、R54、R79 和 G3，决策为 [ADR-061](../decisions.md)。用户已授权实施统一桌面入口，并选择本轮优先补齐 Mac 新壳功能；面向用户的说明见[初次迁移报告](../reports/2026-11-10-universal-desktop.md)和[Mac 功能续作报告](../reports/2026-11-11-mac-desktop-features.md)。

## 1. 目标

Mac 与 Windows 使用同一套 OpenMausBot 前端，通过 Dravion 功能入口使用现有助手、员工和本机项目。界面、消息与功能设置共用既有宿主的业务状态，每个平台明确显示实际支持范围。

旧源码保留在 `platforms/desktop` 和 `platforms/desktop-windows`。本轮只把已接入的能力记为新壳可用，不把源码保留、菜单出现或交叉打包当作对应功能已经通过实机验收。

## 2. 范围与平台能力

下表来自原生宿主、Portable 快照的 `capabilities` 及 Electron IPC 实现。表中的“已接入”描述源码能力；运行证据按第 9 至 11 节单独记录。Windows 的隔离测试在 macOS 上执行，不代替 Windows 实机。

| 能力 | macOS 新壳 | Windows 新壳 |
| --- | --- | --- |
| 聊天、侧栏、主题、头像编辑 | 共用 OpenMausBot 原组件 | 同一份前端源码 |
| 私人助手、员工私聊、群聊 | 原 RelayWorkforceHost | Portable 消息与 assignment 适配 |
| 项目与执行／测试／复审 | 原 RelayScheduler | 旧 Electron Scheduler |
| 员工记忆 | 原员工记忆与上下文 | 启用的记忆写入冻结上下文 |
| 知识卡片编辑与旁读 | 原 RelayKnowledgeStore | 基础本地卡片与文字检索 |
| 调用前自动回忆知识 | 复用原生知识注入与开关 | 未接入，knowledgeRecall=false |
| 模型时段与完整调度设置 | 原生设置入口 | 未移植，modelWindows=false |
| 后台工作流与自动化模块 | 复用原宿主，提供编辑和运行入口 | 未接入 |
| 员工技能、回执与交接处理 | 原宿主命令与记录 | 未接入相应原生能力 |
| GitHub 记录与刷新 | 原自动化模块；fixture 禁止联网刷新 | 未接入 |
| GitHub 连接扩展 | App Device Flow、Keychain、仓库／员工范围、读取与逐次写入确认；需公共 Client ID | 未接入 |
| 用户操作的多标签浏览器 | Electron WebContentsView | 共用同一实现，待 Windows 实机 |
| AI 会话浏览器 | 原租约、只读与工具白名单；人工接管、导航、关闭撤权 | 未接入 |
| 系统屏幕预览与控制 | 未接入 | 未接入 |
| 原生终端 | SwiftTerm PTY、xterm 渲染，标签、尺寸、回放与退出清理 | 未接入 |
| 刘海组件 | 原窗口、偏好和返回新壳的导航 | 未接入 |
| 系统 Widget | Dravionbot 数据发布、签名包及安装登记已接入；系统添加与点击未验 | 未接入 |
| 输入框听写 | Apple Speech 桥已接入；真实麦克风未验 | 未接入 |
| Token 消耗与会话用量 | 复用原账本及计价；主窗口内趋势、分布、筛选、分页和监控开关 | 未接入 |
| 账户额度与余额 | 原 APIUse Store 与读数，quotaRefresh=true；主窗口显示剩余额度及余额，移除旧账户窗口入口 | 未接入，quotaRefresh=false |

能力声明源码为 [DesktopAuthority.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift)、[portable-runtime.ts](../../apps/desktop-client/host/portable-runtime.ts) 和 [Electron main.ts](../../apps/desktop-client/electron/main.ts)。浏览器能显示网页不代表 Agent 已获操作权；Agent 必须持有当前会话租约，人工接管后不能沿用旧令牌。

Mac 与 Windows 各自管理本地数据，本轮没有跨平台数据同步或 Swift 数据到 Portable 的迁移器。上游未接入的设置明确返回错误；线程单独模型覆盖返回 501，不会修改员工的全局模型。实时通话、上游 Webhook 与其他未接入口也不作为本轮完成项。

## 3. 源码复用

前端使用固定快照，平台业务继续复用仓内现有实现。原始来源、许可证和修改清单由[来源登记](../source-provenance.md)统一维护，本阶段不另外建立来源真相。

| 来源 | 本轮使用方式 |
| --- | --- |
| OpenMausBot 0.1.151，提交 f9c25dd2400c62e7e322c894cef32b5203096cbf | `third_party/openmausbot-ui` 的完整 src、shared、public 前端目录；原始哈希见 [source-manifest.json](../../third_party/openmausbot-ui/source-manifest.json) |
| `platforms/desktop/Sources/RelayCore` | macOS 宿主直接链接其 Store、Providers、Scheduler、Workforce、知识与自动化 |
| `platforms/desktop/Sources/Relay` 的 RelayDesktop library | 新旧入口共享 PTY、APIUse 读数与账本、刘海和听写；旧设置窗口仅保留在兼容入口 |
| xterm.js 5.5.0，提交 9ba6c00a195c95fcf8292a2b9084d91450e5daae | 浏览器终端与 fit addon 原源码，MIT；不创建另一套 shell 宿主 |
| `platforms/desktop-windows/electron/core` | Portable 适配器 import 原持久化、执行器与调度器，不复制另一份核心 |
| `assets/brand/providers` | Claude Code、OpenAI、DeepSeek、WorkBuddy 品牌素材 |
| `assets/brand/dravion-mark.svg` | 原创助手轮廓与配色的本仓依据；输出为 [SVG](../../assets/brand/dravion-assistant.svg)、[PNG](../../assets/brand/dravion-assistant.png) 和 React 矢量组件 |

本机 Muse 只提供角色反馈与动效参考，没有复制其素材。Dravion 助手使用代码绘制，未调用图片生成 API。上游前端源码的许可证不替代其中每份第三方资产的许可；随包声明与补丁记录由最终资源准备步骤整理。

## 4. 设计

新壳负责呈现和协议适配，执行仍交给当前平台宿主。稳定身份、输入校验和关闭确认由宿主边界统一处理。

### 4.1 应用与宿主

`apps/desktop-client/renderer/main.ts` 导入上游入口。Dravion 功能弹层与参考文档侧栏使用宿主快照，私人助手、员工、项目任务和旁聊均映射到原实体 ID；界面偏好单独保存，不复制业务数据。

Mac 的 `DravionDesktopHost` 是独立进程，在状态恢复与凭据读取前取得原 Workforce 写锁。Windows 的 PortableRuntime 复用原 Store 与 Scheduler，新增聊天 assignment 与持久化回执；任务和聊天共享连接及工作目录占用，收到消息时冻结员工、项目、记忆与上下文。

### 4.2 消息与失败语义

消息显示 ID 与原生 ID 有明确关联。流式正文和最终落库正文使用同一显示身份，分页携带前一条消息身份与主回复 ID，原前端可沿完整父链显示连续多轮聊天。发送重复使用原回执；已发出但未确认的请求不自动重放。

停止命令必须指向具体调用代次，迟到的停止不取消新一轮。NativeRuntime 在收到关闭回复后继续等真实进程退出，最多等待 5 秒后发 SIGTERM，再各等待 1 秒决定 SIGKILL 与失败；超过总上限仍无退出事件时报告 HOST_CLOSE_TIMEOUT。进程退出不代表外部客户端已确认停止工作。

### 4.3 本机接口与浏览器

HTTP 仅绑定 127.0.0.1，Bearer、Host、Origin 和请求目标均校验。JSON 上限为 1 MiB，上传上限为 20 MiB；普通长度和分块请求超过上限都返回 413。原生 stdout 单条协议消息上限为 32 MiB，未换行输出也受限。

附件目录与文件经 realpath 校验，拒绝符号链接把目录重定向到边界外。HTML、SVG 和脚本附件使用下载及受限 CSP；图片检查类型标识。独立 WebContentsView 使用隔离会话，不接应用 preload，也没有主宿主令牌。

### 4.4 自动化与头像

Mac 自动化 CLI 在初始化 Store 前识别 `--run-automation`，向正在运行的宿主提交固定自动化命令。独立作用域凭据、0600 描述文件和启动／状态两种 RPC 限制其用途，长任务通过票据查询。fixture 明确拒绝真实自动化和其他外部动作。

品牌映射在 `shared/brand-avatars.ts` 集中定义，客户端身份优先于该客户端所用模型。已保存的头像、吉祥物和颜色选择优先；修改这些原头像属性而没有显式品牌选择时清除品牌覆盖。原创助手复用上游动画时钟，减少动态效果或窗口非活动时停止持续动效。

## 5. 实施任务

本轮任务围绕一份前端与两种宿主适配展开。构建、运行和未支持范围分别记录，Windows 目录包不代替目标平台实机验收。

| 编号 | 工作 | 状态 |
| --- | --- | --- |
| U0 | 固定 OpenMausBot 前端源码，建立共用应用入口与构建配置 | 已实现 |
| U1 | Mac 原生宿主、唯一写者、消息身份与关闭生命周期 | 已实现并测试 |
| U2 | Windows Portable 聊天、助手、记忆、基础知识与调度复用 | 已实现，隔离测试通过，目标平台待验 |
| U3 | Dravion 功能页、连续聊天、旁聊、文档与独立浏览器 | 已实现，已有隔离窗口证据 |
| U4 | 官方品牌头像、原创助手、原头像偏好兼容 | 已实现，浅深色和选择器已有证据 |
| U5 | 最终资源与许可整理、打包、复验、报告及进程清理 | 两端目录包完成；Mac 打包与开发窗口复验通过，证据已归档 |
| U6 | Mac 旧桌面服务与会话浏览器接入新壳 | 接入完成，隔离运行与边界证据见第 10 节 |

## 6. 验收条件

每项验收对应稳定的不变量或用户操作，源码存在与实际运行证据分开记录。以下用例索引对应本轮测试文件和第 9 节截图。

| 编号 | 条件 | 证据 |
| --- | --- | --- |
| UAC01 | 两端引用同一原前端，类型契约兼容 | 共用入口、客户端 TypeScript 检查 |
| UAC02 | 连续多轮、流转持久化、200 条分页父链稳定 | projection、Portable、原生 history 测试 |
| UAC03 | 重复发送只产生原回执，未确认发送不重放，迟到停止不影响新调用 | 原生 AuthorityTests 与 Portable 测试 |
| UAC04 | 未授权、无效设置、超大请求和附件越界在写入前失败 | server.test.ts，45 项 |
| UAC05 | 关闭等到进程退出，协议失败和无响应都有界清理 | native-runtime.test.ts，12 项，含真实子进程 |
| UAC06 | Portable 聊天和任务共用资源，未知调用保留占用 | portable-runtime.test.ts，16 项 |
| UAC07 | 品牌头像正确，原头像自定义仍生效，浅深色可辨认 | brand-avatars、server 测试与截图 07、11 至 14 |
| UAC08 | 助手、旁聊、知识与项目入口可操作，浏览器是独立真实页面 | 隔离 Electron 操作记录与截图 01 至 10 |
| UAC09 | 自动化 CLI 只转发一次并复用现有宿主，fixture 不执行外部动作 | AutomationBridgeTests 与 AuthorityTests |
| UAC10 | 构建资源完整、目标平台可启动、关闭无本次进程残留 | 两端资源核对通过；Mac 打包与开发 smoke 通过，Windows 实机未验收 |

## 7. 未完成项与限制

Windows 暂无模型时段、完整工作流、自动化、知识自动回忆及 Mac 的完整调度能力，终端、Widget、刘海、听写、账户额度和 AI 浏览器也未接入 Windows。本轮按用户选择只续作 Mac 功能，不把同一前端或交叉打包当成 Windows 能力对等。

两端均未接系统屏幕预览／通用电脑控制及实时语音通话。旧 Mac 只有针对豆包和 WorkBuddy 的应用桥，不能据此声称已有通用屏幕控制。Mac 会话浏览器已接快照、读写动作及视频帧，下载／转录适配因缺少同步撤权通知而未开放。

Windows 安装、DPAPI、CLI 参数与进程取消还需要 Windows 机器验证。Mac 上的 Portable 测试与交叉产物仅证明各自覆盖范围；原 Mac 功能的历史测试也不能转记为新壳全量通过。

隔离 fixture 使用临时数据、本地固定回复和额度读数，原生侧拒绝模型探测、模型目录、GitHub 刷新、工作流执行、真实自动化及录音，也不发布系统 Widget 样例。第 11 节另行记录签名包的真实账户读取、一次真实模型调用及原数据安装验收，不能由样例截图推导这些结果。真实麦克风识别、系统 Widget 添加和点击仍未验收，Mac 包未公证。

## 8. 用户输入与复核前提

本轮实施授权已经明确，没有新增审批问题。用户自行试用真实数据时，需要先正常退出占用同一数据目录的旧客户端；开发预览可使用 fixture，无需密钥。Windows 实机补验需要 Windows 10／11 x64 环境，暂不要求用户改动现有数据。

本机开发与测试前提、启动命令和数据目录见[客户端 README](../../apps/desktop-client/README.md)。验证结束后正常退出本次应用和开发服务，保留用户原有应用进程。

## 9. 完成记录

以下记录截至 2026-11-11，工作使用已有 `desktop/scheduler-visuals` 分支。关键输出、最终截图和产物哈希保存在仓库证据目录，未安装或覆盖旧应用。

### 9.1 客户端测试与类型检查

完整客户端测试为 6 个文件、206 项通过，耗时 613 毫秒；TypeScript 检查退出码为 0。两条命令均使用 60 秒硬超时。测试覆盖 [server.test.ts](../../apps/desktop-client/test/server.test.ts)、[native-runtime.test.ts](../../apps/desktop-client/test/native-runtime.test.ts)、[portable-runtime.test.ts](../../apps/desktop-client/test/portable-runtime.test.ts)、[projection.test.ts](../../apps/desktop-client/test/projection.test.ts)、[events.test.ts](../../apps/desktop-client/test/events.test.ts) 和 [brand-avatars.test.ts](../../apps/desktop-client/test/brand-avatars.test.ts)。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
python3 - <<'PY'
import subprocess
subprocess.run(['node', '../../node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.config.ts'], check=True, timeout=60)
subprocess.run(['node', '../../node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.json'], check=True, timeout=60)
PY
```

本轮输出结论如下，原始摘要见 [client-tests.txt](../reports/assets/2026-11-10-universal-desktop/client-tests.txt)。

```text
Test Files  6 passed (6)
Tests       206 passed (206)
Duration    613ms
TypeScript  exit code 0
```

### 9.2 原生宿主

原生宿主 12 项测试通过，耗时 0.230 秒，完整结果已保存在 [native-tests.txt](../reports/assets/2026-11-10-universal-desktop/native-tests.txt)。对应源码为 [AuthorityTests.swift](../../apps/desktop-client/native/Tests/DesktopHostTests/AuthorityTests.swift) 与 [AutomationBridgeTests.swift](../../apps/desktop-client/native/Tests/DesktopHostTests/AutomationBridgeTests.swift)，覆盖下列用例。

```sh
cd /Users/dragonfly/codeproject/Dravion
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --package-path apps/desktop-client/native --scratch-path platforms/desktop/.build --disable-automatic-resolution --skip-build
```

该命令使用已构建的测试二进制；源码变更后须先重新构建测试，再执行上述命令。下方保留结论摘录，长期证据使用上面的仓库文件。

```text
Test run with 12 tests in 2 suites passed after 0.230 seconds.
```

```text
sameSendIDReturnsSameReceiptAndDifferentTextIsRejected
writerConflictPrecedesStateRecovery
delayedStopCannotCancelCurrentTurn
unknownEffortIsRejectedWithoutChangingEmployee
snapshotReadsDoNotTriggerRefreshLoop
fixtureRejectsExternalActionsBeforeValidationOrWrites
unacknowledgedSendSurvivesRestartWithoutReplay
historyPageCarriesPrecedingReplyIdentity
newWorkflowFieldsMatchNativeValidation
parserPreservesValuesAndRejectsUnknownOrRepeatedArguments
forwardsExactlyOnceAndRemovesPrivateEndpointOnShutdown
fixtureInvocationUsesExistingAuthorityAndDoesNotOpenAnotherStore
```

原生 HTTP／流式 smoke 已通过，最终复验直接使用 Mac 包内宿主，结果见 [native-smoke.json](../reports/assets/2026-11-10-universal-desktop/native-smoke.json)。[test-native.mjs](../../apps/desktop-client/scripts/test-native.mjs)检查重复发送、流转持久化身份、停止和 HTTP 授权，没有调用真实模型。实际命令如下，外层以进程组执行并设置 60 秒硬超时。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_NATIVE_HOST=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/Resources/dravion/DravionDesktopHost node --import tsx scripts/test-native.mjs
```

RelayCore 的 FileLockLifetimeTests、ConversationRoutingTests 和 EmployeePauseTests 共 18 项通过，耗时 7.619 秒，覆盖既有写锁、会话路由和停止行为。结果见 [relay-regression.txt](../reports/assets/2026-11-10-universal-desktop/relay-regression.txt)。

### 9.3 隔离窗口证据

已完成连续两轮正文、停止、重新载入、原头像换色、旁聊与返回主聊天、助手改名、记忆、知识、项目任务和浏览器操作。18 张窗口截图与 1 张独立静态头像总览保存在仓库的[本轮证据目录](../reports/assets/2026-11-10-universal-desktop/)，没有真实模型调用。

| 图像 | 证明范围 |
| --- | --- |
| [01-main-light.png](../reports/assets/2026-11-10-universal-desktop/01-main-light.png) | 初轮浅色主界面 |
| [02-employees.png](../reports/assets/2026-11-10-universal-desktop/02-employees.png) | 员工功能页 |
| [03-chat-document.png](../reports/assets/2026-11-10-universal-desktop/03-chat-document.png) | 聊天与参考文档同时显示 |
| [04-browser-controls.png](../reports/assets/2026-11-10-universal-desktop/04-browser-controls.png) | renderer 中的浏览器控件，不含独立网页视图 |
| [05-browser-content.png](../reports/assets/2026-11-10-universal-desktop/05-browser-content.png) | 独立 WebContentsView 的网页内容 |
| [06-main-dark.png](../reports/assets/2026-11-10-universal-desktop/06-main-dark.png) | 初轮深色主界面 |
| [07-avatar-editor.png](../reports/assets/2026-11-10-universal-desktop/07-avatar-editor.png) | 原头像编辑器 |
| [08-side-chat-dark.png](../reports/assets/2026-11-10-universal-desktop/08-side-chat-dark.png) | 深色旁聊 |
| [09-projects-dark.png](../reports/assets/2026-11-10-universal-desktop/09-projects-dark.png) | 项目与任务页 |
| [10-task-events.png](../reports/assets/2026-11-10-universal-desktop/10-task-events.png) | 任务事件 |
| [11-brand-avatars-light.png](../reports/assets/2026-11-10-universal-desktop/11-brand-avatars-light.png) | 品牌头像和原创助手的浅色效果 |
| [12-brand-avatar-picker.png](../reports/assets/2026-11-10-universal-desktop/12-brand-avatar-picker.png) | 品牌头像选择器 |
| [13-brand-avatars-dark.png](../reports/assets/2026-11-10-universal-desktop/13-brand-avatars-dark.png) | 品牌头像和原创助手的深色效果 |
| [14-employees-brand-avatars.png](../reports/assets/2026-11-10-universal-desktop/14-employees-brand-avatars.png) | 员工功能页的品牌头像 |
| [15-avatar-sheet.png](../reports/assets/2026-11-10-universal-desktop/15-avatar-sheet.png) | 独立导出的静态头像总览，不是窗口截图 |
| [16-packaged-home-light.png](../reports/assets/2026-11-10-universal-desktop/16-packaged-home-light.png) | 最终 Mac 目录包的浅色主界面 |
| [17-packaged-chat-light.png](../reports/assets/2026-11-10-universal-desktop/17-packaged-chat-light.png) | 最终 Mac 包的连续两轮聊天与重新载入 |
| [18-packaged-chat-dark.png](../reports/assets/2026-11-10-universal-desktop/18-packaged-chat-dark.png) | 最终 Mac 包的深色聊天 |
| [19-packaged-employees.png](../reports/assets/2026-11-10-universal-desktop/19-packaged-employees.png) | 最终 Mac 包的员工品牌头像 |

截图 01 至 10 是品牌头像完成前的第一轮，11 至 14 补充品牌版本，16 至 19 来自最终 Mac 包。图 15 只展示头像素材。静态图片不证明动画节奏、真实模型结果或 Windows 运行；这些结论只能按对应操作与平台证据登记。

### 9.4 最终构建与运行

两端均输出 0.1.0 目录包，Electron 为 45.1.0，应用标识为 `ai.dravion.desktop.universal`。两包的 `app.asar` SHA-256 相同，证明使用同一份前端与 JavaScript 宿主。完整文件大小、哈希和资源清单见 [bundles.json](../reports/assets/2026-11-10-universal-desktop/bundles.json)。

| 平台 | 产物位置 | 验证与签名 |
| --- | --- | --- |
| Mac arm64 | `apps/desktop-client/release/mac-arm64/Dravion.app` | 实际启动及交互通过；adhoc 签名，严格签名检查通过，未公证 |
| Windows x64 | `apps/desktop-client/release/win-unpacked/Dravion.exe` | PE machine=0x8664，资源齐全；未签名，未在 Windows 实机运行 |

Mac 包包含 Release 原生宿主、RelayCore 资源包、OpenCode 与豆包／WorkBuddy 桥。Windows 包包含 OpenCode 1.19.5 x64 与 runtime.json。两端各附 251 个实际使用的 npm 包许可，并保留上游、noVNC、字体、品牌和原生复用模块声明。

在复制后的同等 `.app/Contents/Resources/dravion` 目录中，用当前 Swift 工具链执行了资源定位探针，SwiftPM 的三处 Bundle 候选能读取 `relay-dsh-boundary.mjs`。这项验证没有运行 DeepSeek 或调用模型。

完成 UI、host 和 Release 原生构建后，本机最终打包使用下列命令。`electronDist` 指向本机已存在的官方 Electron 资源，避免再次下载；缓存丢失时可按 README 的常规打包命令重新取得。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node scripts/prepare-resources.mjs
../../node_modules/.bin/electron-builder --mac dir --publish never --config.electronDist=../../node_modules/electron/dist
node scripts/prepare-resources.mjs --win
../../node_modules/.bin/electron-builder --win dir --x64 --publish never --config.electronDist=/Users/dragonfly/Library/Caches/electron/aaf6f0d50457ca990261d018944055084f99ff44386590983c0cfac6a979c69d/electron-v45.1.0-win32-x64.zip
codesign --verify --deep --strict --verbose=2 release/mac-arm64/Dravion.app
```

最终 [Mac 包 smoke](../reports/assets/2026-11-10-universal-desktop/packaged-smoke.json)和[开发模式 smoke](../reports/assets/2026-11-10-universal-desktop/development-smoke.json)均通过。自动操作包含两轮聊天、重新载入历史、官方头像、头像保存与切回自定义、浅深色、员工页、浏览器新建和关闭标签，以及无 renderer 异常。两次均正常退出，无需强制终止；fixture 业务数据已删除，Chromium 缓存在进程退出后由脚本清理。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node scripts/smoke-electron.mjs --dev
DRAVION_SMOKE_BINARY=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion node scripts/smoke-electron.mjs
```

脚本给每次验收设置 60 秒硬截止，只创建隔离临时数据。开发复验先等待 Electron 的页面目标完成初次导航，再连接 Playwright，避免在窗口尚未就绪时提前接管调试目标。原始完整日志留在本机 `/tmp/dravion-final-package-{mac,win}.txt` 和 `.build/*-smoke/electron.log`，这些临时文件可随清理移除，关键结论使用本节的持久证据。

### 9.5 根仓库验证

最终 `npm run verify` 全部通过：边界、49 个登记来源的许可检查与 TypeScript 通过，35 个测试文件共 454 项通过，测试耗时 13.54 秒。完整命令耗时 14.863 秒、退出码 0；外层进程组设置 60 秒硬截止，实际没有触发终止。持久输出与复核方法见 [validation.md](../reports/assets/2026-11-10-universal-desktop/validation.md)。

首轮曾因 Temporal CLI 下载超时失败。预取 SDK 指定版本的官方 CLI 到原缓存后，使用相同测试完成最终轮；没有修改或跳过测试。首轮的超时包装器错误、下载版本及哈希也在上述摘要中记录。完整原始日志保留于本机 `/tmp/dravion-root-verify-final.txt`，可随临时目录清理。

### 9.6 进程与工作区

最终两种 Electron smoke 均正常退出并完成本次临时数据清理。最终进程检查见 [validation.md](../reports/assets/2026-11-10-universal-desktop/validation.md)；本次开发服务、原生宿主、调试连接均关闭，没有安装、提交、推送或覆盖原应用。

旧客户端与用户原有工作区改动保留。Windows 实机与真实模型验证仍未完成，构建二进制留在生成目录，截图、测试摘要与哈希留在仓库中。

## 10. Mac 功能续作完成记录

2026-11-11 按用户选择完成 U6 的 Mac 功能接入，继续使用已有分支，未安装、提交或推送。第 9 节保留首次迁移时的历史结果；本节记录最终开发签名包及本轮复验，面向用户的说明见[Mac 功能报告](../reports/2026-11-11-mac-desktop-features.md)。

### 10.1 实现与需求对应

新旧入口共享原桌面服务，OpenMausBot 保留原页面、头像和交互。前端只负责呈现与协议转换，原生宿主继续拥有 PTY、账户读数、权限、刘海窗口和业务导航。

| 需求与能力 | 本轮实现 | 对应证据 |
| --- | --- | --- |
| R82、R13，共用源码 | Relay 改为可链接的 RelayDesktop library，旧入口由 MainActor 上的 RelayLauncher 启动；OpenMausBot 增加输入框下方与顶栏挂点 | 原客户端构建、895 项回归、来源校验 |
| R79、R18，本机终端 | 复用 SwiftTerm PTY，xterm 负责渲染；目录、多标签、收起、拖动和键盘调整高度、刷新回放与进程退出 | 包内 Mac 功能 smoke，原生 DesktopServicesTests |
| R18，额度与听写 | 复用 APIUse Store、原账户设置窗口和 Speech；取消后迟到授权不能启动录音 | 额度交互、两项听写取消测试、fixture 拒绝真实账户和录音 |
| R48，刘海与系统小组件 | 复用原 NSPanel、偏好与 Widget 数据协议；会话、员工、任务和新任务导航回到新壳 | 原生窗口生命周期与四种导航、包内偏好操作、Widget 签名检查 |
| R82、G3，会话浏览器 | Electron WebContentsView 使用原租约与 RelayBrowserScript；人工接管、导航、隐藏和关闭撤权 | 浏览器 10 组检查、原生 DesktopBrowserTests、包内作用域检查 |

终端由原生服务保存 shell 身份和有序输出，最多 8 个标签，单标签回放上限 512 KB；刷新或切换聊天不会创建另一份 shell。关闭先回收所拥有的 shell 和前后台作业，再确认退出；fixture 只允许临时工作目录，使用独立 shell 环境。

会话浏览器的私有回环凭据经 stdin 传给原生宿主，不暴露到网页。读取、写入和媒体帧都受当前会话及调用租约约束；恢复可见状态不会恢复已撤销的租约。原生 WebContentsView 无法跟随另一 renderer 的 CSS 位移动画，因此浏览器弹层关闭该动画，避免页面与窗口错位。

额度、刘海、听写和 Widget 复用原有数据与权限边界。fixture 禁止真实账户窗口、录音和 Widget 发布；原生窗口生命周期由宿主启动、禁用、重新显示和关闭统一管理。听写授权取消的测试只证明取消语义，不证明实际识别质量。

源码来源见[来源登记](../source-provenance.md)与[校验结果](../reports/assets/2026-11-11-mac-desktop-features/source-verification.json)。OpenMausBot 原始清单包含 2,190 个文件，14 个修改文件均已登记，未发现未登记修改；xterm.js 5.5.0 的 109 个导入文件校验通过且未修改。原始清单没有重写成本轮文件的哈希。

### 10.2 测试与复现

最终单元测试、类型检查和构建通过。下表的用时采用各测试运行器输出，旧客户端四个测试运行分别统计；总计 895 项，包含 WorkBuddyBridge 的 22 项，不把另一次定向复测重复加到总数中。

| 验证 | 最终结果 | 用时 |
| --- | --- | --- |
| 新客户端 | 8 个文件，234 项通过；TypeScript 和 UI／host 构建通过 | 测试 0.616 秒，UI 构建 16.70 秒 |
| 新原生宿主 | 4 个 suite，25 项通过 | 2.492 秒 |
| 旧客户端 WorkBuddyBridge | 1 个 suite，22 项通过 | 0.010 秒 |
| 旧客户端会话与界面 | 22 个 suite，109 项通过 | 4.148 秒 |
| 旧客户端核心 | 79 个 suite，758 项通过 | 31.146 秒 |
| 旧客户端浏览器与预览 | 2 个 suite，6 项通过 | 0.792 秒 |
| 根仓库 verify | 边界、50 个登记来源许可、TypeScript 通过；37 个文件，482 项通过 | 测试 22.78 秒 |

原始结论行和新增原生用例保存在[验证摘录](../reports/assets/2026-11-11-mac-desktop-features/validation-output.txt)，结构化统计见[validation.json](../reports/assets/2026-11-11-mac-desktop-features/validation.json)。后端测试进程组设置 60 秒硬截止，最终各轮均未触发。

旧客户端首轮的 `appliedOrCancelledDecisionsDoNotForgetAccountFailureAndFreshRecoveryPersists` 和 `manualSkillSurvivesRestartWithoutChangingFactsOrPermissions` 曾报 `.locked`。两个 suite 定向复测 22 项通过，耗时 6.855 秒，随后完整回归通过；本轮没有修改其锁实现或测试，偶发锁失败原因仍未定位。

客户端和根仓库检查可在仓库根目录顺序复现。下面的包装器确保测试超时时终止整个进程组，保留实际退出码；构建不计入后端单元测试的 60 秒上限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os
import signal
import subprocess

commands = [
    ['npm', 'test', '-w', '@dravion/desktop-client'],
    ['npm', 'run', 'typecheck', '-w', '@dravion/desktop-client'],
    ['npm', 'run', 'verify'],
]
for command in commands:
    process = subprocess.Popen(command, start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(f'Timed out after 60 seconds: {command}')
    if code:
        raise SystemExit(code)
PY
```

原生测试先构建再运行，两个脚本均限制测试进程组为 60 秒。新旧 Swift 包共享构建目录，必须按下面的顺序执行，不同时构建。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py
node apps/desktop-client/scripts/test-native-unit.mjs
```

浏览器独立验证使用真实 Electron WebContentsView 和本地页面，不调用模型。[10 组结果](../reports/assets/2026-11-11-mac-desktop-features/browser-tool-smoke.json)覆盖只读快照、交还后填入和点击、密码输入拒绝、真实 PNG、网页隔离、人工接管、折叠恢复、导航换页、原生 scheme 拒绝及 endpoint 关闭。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_BROWSER_EVIDENCE="$PWD/.build/browser-self-review" node test/browser-electron.run.mjs
```

### 10.3 最终应用包

当轮最终产物位于 `apps/desktop-client/release/mac-arm64/Dravion.app`，版本 0.1.0，构建号 20261111112802，架构 arm64。外层、原生 helper 与 Widget 均为同一 Team 的 Apple Development 签名，签名、App Group、原生资源和动态库闭包检查通过；未公证、未安装覆盖旧应用。该历史测试目录已在第 13 节清理，当前唯一安装包为 `/Applications/Dravion.app`。

| 组件 | 最终值 |
| --- | --- |
| 外层 Bundle ID | ai.dravion.desktop.universal |
| 原生 helper Bundle ID | ai.dravion.desktop.universal.native |
| Widget Bundle ID | ai.dravion.desktop.universal.Widget |
| App Group | GLW4LC32UW.local.relay.native |
| 原生宿主 SHA256 | d0dbdd32eec5e02dc434a13e83e32c52cc501829580b66a736ff9716eb7f4006 |
| app.asar SHA256 | 31a22896f8daf55f4f6075b565c5fe0698aadfe7d082e3b5ecc2826772be1d05 |

完整哈希、权限及资源清单见[打包验证](../reports/assets/2026-11-11-mac-desktop-features/macos-package-verification.json)。包内保留 251 个 npm 依赖对应的 262 份法律文本，另补充 22 份原生与 xterm 法律文本；文件数不等于依赖项目数。

原生宿主位于 `Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost`，Widget 位于外层 `Contents/PlugIns`。打包副本移除绝对构建路径，保留相对动态库查找路径；Widget 使用独立临时工程构建。签名工具的 ignore 参数必须是函数，传入数组会被丢弃并导致 helper 重新签名丢失 App Group，本轮已改成统一的路径判断函数并通过最终校验。

本机已有 Electron 资源时，最终包按下列顺序产生。完整前提是 Xcode、xcodegen、既有执行器资源和可用开发证书，详情见[客户端 README](../../apps/desktop-client/README.md#打包)。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node scripts/build-native.mjs
node scripts/build-macos-bridges.mjs
npm run build
node scripts/prepare-resources.mjs
../../node_modules/.bin/electron-builder --mac dir --arm64 --publish never --config.electronDist=../../node_modules/electron/dist
```

### 10.4 包内交互、截图与清理

最终包运行了三组隔离验收：[基础交互 10 组](../reports/assets/2026-11-11-mac-desktop-features/packaged-baseline.json)、[Mac 新增功能 14 组](../reports/assets/2026-11-11-mac-desktop-features/packaged-mac-features.json)和[原生协议 7 组](../reports/assets/2026-11-11-mac-desktop-features/packaged-native-smoke.json)，均通过且未调用真实模型。基础与新增交互各自启动一次应用，各自受脚本的 60 秒硬截止保护。

新增功能使用真实 PTY 键盘输入，检查目录、标签、折叠、鼠标与键盘调整尺寸；刷新与切换聊天后核对 shell PID、环境和回放。随后验证员工浏览器作用域、独立浏览器不继承会话、额度刷新与账户选择、刘海设置与恢复位置、单标签关闭及整体退出后所有已记录 shell 和前后台作业均消失。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" DRAVION_SMOKE_OUTPUT="$PWD/.build/mac-features-packaged-baseline" node scripts/smoke-electron.mjs
DRAVION_SMOKE_BINARY="$PWD/release/mac-arm64/Dravion.app/Contents/MacOS/Dravion" DRAVION_SMOKE_OUTPUT="$PWD/.build/mac-features-packaged-ui" node scripts/smoke-electron.mjs --mac-features
```

包内原生协议验收直接启动 helper，重复发送只产生一条收件，流式回复与落盘身份一致，旧停止请求不能影响新调用。下方复核命令同样给进程组设置 60 秒硬截止。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
python3 - <<'PY'
import os
from pathlib import Path
import signal
import subprocess

native = Path.cwd() / 'release/mac-arm64/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
environment = dict(os.environ, DRAVION_NATIVE_HOST=str(native))
process = subprocess.Popen(['node', '--import', 'tsx', 'scripts/test-native.mjs'], env=environment, start_new_session=True)
try:
    code = process.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit('Native smoke timed out after 60 seconds')
raise SystemExit(code)
PY
```

截图均已复制到持久证据目录。下表区分包内页面截图、浏览器工具截图和原生面板抓取，各自只证明对应范围。

| 场景 | 持久截图 | 证明范围 |
| --- | --- | --- |
| 终端 | [浅色](../reports/assets/2026-11-11-mac-desktop-features/terminal-light.png)、[深色](../reports/assets/2026-11-11-mac-desktop-features/terminal-dark.png) | 包内页面与真实 PTY 样例输出 |
| 额度 | [浅色](../reports/assets/2026-11-11-mac-desktop-features/quota-light.png)、[深色](../reports/assets/2026-11-11-mac-desktop-features/quota-dark.png) | 固定读数、布局与账户选择，不证明账户联网读取 |
| 刘海 | [设置页](../reports/assets/2026-11-11-mac-desktop-features/companion-dark.png)、[原生面板](../reports/assets/2026-11-11-mac-desktop-features/native-companion.png) | 设置页来自最终包；面板来自真实 NSPanel 的内容 view 抓取，不证明系统 Widget 注册 |
| 会话浏览器 | [包内入口](../reports/assets/2026-11-11-mac-desktop-features/session-browser.png)、[工具页面](../reports/assets/2026-11-11-mac-desktop-features/browser-tool-page.png) | 前者为 about:blank 的作用域状态，后者为独立真实网页工具验证 |
| 基础聊天 | [浅色](../reports/assets/2026-11-11-mac-desktop-features/packaged-chat-light.png)、[深色](../reports/assets/2026-11-11-mac-desktop-features/packaged-chat-dark.png) | 原页面、头像与固定回复的包内回归 |

两组包内 UI 验收与原生验收均正常完成临时数据清理。最后进程核对未发现本轮 Electron、原生宿主、浏览器测试或开发服务残留，用户已安装的旧应用继续运行。没有使用真实聊天、模型、账户凭据、录音或系统 Widget 写入作为本轮证据。

## 11. Dravionbot 内嵌用量监控与安装完成记录

2026-11-11 按用户最新范围，只把 Token 消耗、账户额度、余额和相关小组件接入新壳。此前已获授权的备份、真实验收及安装同时完成；第 9、10 节保留各轮原始结论，不将本轮结果倒填到旧记录。面向用户的说明见 [用量监控与安装报告](../reports/2026-11-11-mac-usage-and-install.md)。

### 11.1 实现与复用边界

新壳从“Dravion 功能”的“额度与用量”进入，默认显示 Token 消耗。三个视图共享宿主状态，账户链接在同页选中对应账户。

| 用户可见能力 | 既有实现与本轮胶水 | 验证 |
| --- | --- | --- |
| Token 总量、参考费用、趋势与分布 | 原 AgentLedgers、SpendSummaryCache、SpendSummary；RelayDesktopSpend 有界投影 | DesktopSpendTests、样例与签名包实机 |
| 时间及客户端筛选、会话分页 | 已加载账本复用；每页 25 条，最多 100 个模型、62 个趋势点 | 非首屏分页、筛选保留与大小边界测试 |
| 未报告用量和缺价提示 | 保留账本与计价状态，缺失分类不变成零 | 原生投影测试、真实部分统计提示 |
| 监控启停与窗口生命周期 | 显示时读取，关闭取消并释放；generation 拒绝过期结果 | 启停、读取失败与迟到结果测试 |
| 账户剩余额度与余额 | 原 UsageStore、RelayQuotaReading；余额不产生百分比 | 两项 quota projection 测试、真实账户读数 |
| 主窗口内查看 | React 内嵌三个视图，删除 quota.openSettings 命令与原窗口控制器引用 | IPC 拒绝旧命令、同窗切换与分页 |
| Dravionbot 小组件 | 原发布器与 App Group；RelayWidgetLink 选择宿主 URL scheme | 链接解析契约、打包签名、登记与发布文件 |

原始日志路径及凭据不进入前端统计投影，会话名称有界截短。Dravion 任务统计与本机客户端统计可能重叠，前者单独折叠并明确不能直接相加。APIUse 的完整设置、插件、更新与独立弹窗没有迁入新宿主，兼容源码及上游许可仍保留。

### 11.2 自动验证

关键输出保存在仓库内 [validation.md](../reports/assets/2026-11-11-mac-usage-and-install/validation.md)，包含本轮原生测试名称与结论行。原始完整日志位于 apps/desktop-client/.build，随构建目录清理。

| 命令 | 结果 | 原始日志名 |
| --- | --- | --- |
| node scripts/test-native-unit.mjs | 32 tests / 5 suites；2.671 秒通过，执行阶段 60 秒进程组硬截止 | mac-usage-native-tests.log |
| npm test（desktop-client） | 240 tests / 8 files；619 毫秒通过 | mac-usage-js-tests.log |
| npm run typecheck（desktop-client） | 退出码 0 | mac-usage-types.log |
| npm run verify（仓库根） | 边界、许可、类型通过；488 tests / 37 files，14.90 秒 | mac-usage-root-verify.log |
| npm run build（desktop-client） | UI 与宿主构建通过 | mac-usage-client-build.log |
| npm run build:ui（最终 CSS 调整后） | 构建通过 | mac-usage-ui-build.log |
| node scripts/build-native.mjs | Release 编译通过，212.38 秒；此时间属于编译 | mac-usage-native-release.log |
| electron-builder --mac dir --arm64 --publish never | MAC_PACKAGE_VERIFIED | mac-usage-package.log |

最终签名包内的 DravionDesktopHost 另行执行 `node --import tsx scripts/test-native.mjs`。外层进程组硬截止 60 秒，7 组检查全部通过：启动、不产生刷新循环、收件幂等、流中与落盘消息同一身份、过期停止不误停、确认停止、HTTP 授权。输入及回复来自隔离执行器，结果见 [packaged-native-smoke.json](../reports/assets/2026-11-11-mac-usage-and-install/packaged-native-smoke.json)。

本轮修改了 smoke-mac-features.mjs 中的页面路径，但未执行该脚本。实际 UI 验证使用桌面自动化操作，不将脚本中的检查清单直接记成执行证据。

### 11.3 界面与真实读数

开发预览使用固定隔离数据，读取及聚合仍走生产统计接口。验证了 Token、额度和会话三个视图，Codex 与全部客户端筛选，今天与全部记录，会话第二页，以及监控关闭、重新开启。样例合计 39,520,000 tokens；Codex 合计 19,376,000，今天 1,599,000，32 个会话。账户示例剩余 66%、82%、38%、82%，余额示例 ¥28.60。

| 截图 | 性质 |
| --- | --- |
| [usage-light.png](../reports/assets/2026-11-11-mac-usage-and-install/usage-light.png) | 开发预览，隔离样例，浅色总量与趋势 |
| [usage-dark.png](../reports/assets/2026-11-11-mac-usage-and-install/usage-dark.png) | 开发预览，隔离样例，深色 Token |
| [usage-breakdown-dark.png](../reports/assets/2026-11-11-mac-usage-and-install/usage-breakdown-dark.png) | 开发预览，隔离样例，客户端与模型分布 |
| [usage-sessions.png](../reports/assets/2026-11-11-mac-usage-and-install/usage-sessions.png) | 开发预览，隔离样例，会话分页 |
| [quota-light.png](../reports/assets/2026-11-11-mac-usage-and-install/quota-light.png) | 开发预览，隔离样例，浅色剩余额度 |
| [quota-dark.png](../reports/assets/2026-11-11-mac-usage-and-install/quota-dark.png) | 开发预览，隔离样例，深色额度与余额 |

完成上述验证后，最终签名包从 release 目录读取本机原数据：Token 总量非零、趋势及模型分布显示；部分来源和缺价分别提示。账户视图显示可用的剩余额度，对未返回限额或缺少凭据的账户显示明确原因；会话用量能够进入第二页，三个视图留在同一主窗口。脱敏记录见 [release-ui-verification.json](../reports/assets/2026-11-11-mac-usage-and-install/release-ui-verification.json)。

真实账户金额、会话标题、原始路径和日志没有作为仓库截图或证据保存。上述窗口验证发生在复制安装前，不能写成安装后的截图。

### 11.4 真实模型与原数据

2026-11-11 14:07:44 至 14:07:53（Asia/Shanghai），签名包通过 Bot 发出一次明确限制为文本回复的验收请求，未调整模型、思考等级、时段或权限。Codex 官方命令行的 gpt-6-astra 准确回复“Dravionbot 实机调用正常”，调用状态 succeeded；上报普通输入 20,129、输出 104、缓存读取和写入均为 0 tokens。原任务状态语义保持不变，证据见 [real-model-usage.json](../reports/assets/2026-11-11-mac-usage-and-install/real-model-usage.json) 与 [UI 完成记录](../reports/assets/2026-11-11-mac-usage-and-install/real-model-ui-verification.json)。

安装前已建立本机私有备份，位置为 `/Users/dragonfly/Library/Application Support/Dravion Backups/20261111-132205-universal-mac`。包含原业务目录、旧安装、偏好与 App Group；18,749 个文件和符号链接、361,889,089 bytes 逐项验证，目录模式 0700。未导出 Keychain，原始数据摘要不进入仓库。

安装后再次通过只读数据库和状态比较验证保留情况。176 条原消息无丢失、无正文变化；原对象无丢失，59 条原 assignment 无变动；现有消息数 178，增加的是这次验收的一问一答。2 个项目、7 个角色、29 个任务及其他状态字段语义一致，仅忽略既有 weekdays Set 的序列化顺序。数据库 quick_check 为 ok，无活动或排队调用。

新对象只涉及本次调用、收件和桌面视图状态；原 assistant-context 的 token 计数、当前线程的调用信息及员工记忆导入检查时间按原逻辑更新。脱敏结果见 [data-preservation.json](../reports/assets/2026-11-11-mac-usage-and-install/data-preservation.json)。

### 11.5 安装与 Widget

2026-11-11 14:09:35（Asia/Shanghai）完成替换，目标为 `/Applications/Dravion.app`。替换前确认旧主程序和新 release 主程序均退出，且没有活动或排队 assignment；先复制到暂存包并验签，再将旧安装移入私有备份、将新包移动到目标位置。最终应用、原生宿主和 Widget 的版本均为 0.1.0，构建号均为 20261111135811，架构 arm64。

| 内容 | 最终值 |
| --- | --- |
| 主应用标识 | ai.dravion.desktop.universal |
| 原生宿主标识 | ai.dravion.desktop.universal.native |
| Widget 标识 | ai.dravion.desktop.universal.Widget |
| 共用 App Group | GLW4LC32UW.local.relay.native |
| 原生宿主 SHA-256 | 7b0a44809f85dfe0f293b4f51bb0ca157353216b02bf798804f3b1fba35b8767 |
| app.asar SHA-256 | a7871f7c43ff91ac27d341e33275e1add6ae07626d35df6c8279bcbb5f199edd |

构建包、暂存包和安装包均通过 `codesign --verify --deep --strict`，三个组件使用同一 Apple Development 签名。元数据见 [package-metadata.json](../reports/assets/2026-11-11-mac-usage-and-install/package-metadata.json)，安装及唯一宿主父子关系见 [install-verification.json](../reports/assets/2026-11-11-mac-usage-and-install/install-verification.json)。

`pluginkit -m -A -D -v -i ai.dravion.desktop.universal.Widget` 最终只列出安装目录的扩展，release 目录的临时登记已撤除。snapshot.json、spend.json、local-costs.json、sessions.json、balances.json 均为合法 JSON，并在安装后由新宿主更新；独立 DragonAPI 进程没有运行。证据见 [widget-registration.json](../reports/assets/2026-11-11-mac-usage-and-install/widget-registration.json) 和 [widget-publish-verification.json](../reports/assets/2026-11-11-mac-usage-and-install/widget-publish-verification.json)。

### 11.6 验证限制与结束状态

安装后桌面自动化选择正在运行的新应用时持续返回 `timeoutReached`；按路径选择还曾读到旧应用标识。重新登记应用、刷新和重建工具连接后仍未取得安装后的窗口树。因此不把安装后 GUI 再验、系统 Widget 添加或实际点击记为通过；复制前同一签名包的 UI 结果、安装后进程和数据结果分别保留，不将工具失败解释成产品功能已通过。

真实麦克风听写、Windows 实机和未接入的平台能力仍无本轮结果，Mac 包未公证。本次开发预览及隔离宿主已退出，临时访达窗口已关闭；安装版作为日常应用运行，没有留下本次浏览器调试会话。没有删除独立 DragonAPI、提交或推送代码。

完整原始日志保留在 `apps/desktop-client/.build/mac-features-*.log`、`apps/desktop-client/.build/macos-*.log` 和 `platforms/desktop/.build/mac-features-legacy-*.log`，可随构建目录清理。关键输出、截图、来源校验和包哈希已留在报告的 assets 目录；第 7 节列出的真实权限验收、未接能力和 Windows 实机限制继续有效。

## 角色头像续作完成记录（2026-11-11）

本次按 R82 将十种几何头像映射为可辨识的角色图片，并增加豆奶与经典圆脸墨镜猪猪侠。供应商品牌、上传图片和节日造型仍走原路径；两个角色编辑入口共用同一目录与选择器。

### 实现与素材

原 `cursor`、`blob`、`circle`、`squircle`、`capsule`、`drop`、`shield`、`hexagon`、`diamond`、`star` 依次对应奶龙、奶蛙、水豚噜噜、布丁狗、玉桂狗、美乐蒂、库洛米、Hello Kitty、帕恰狗、可洛比。新增 `dounai`、`ggbond` 由同一 botBodySchema 接受，旧数据不迁移。

十二张成品均为 512×512 RGBA PNG，合计 1,275,237 bytes。原图字节、处理参数和摘要在 assets/avatars/characters，原图裁切与重采样脚本为 apps/desktop-client/scripts/prepare-character-avatars.py。豆奶使用 Naiwa Hub 的短发黄身二创；猪猪侠最终采用小红书 Roy猪金刚在 2026-01-13 发布的《请选择你的idol猪》第 1 张，不使用现代装甲形象。

待机、思考和工作动作由 CharacterAvatar 的共享 CSS 层表达，十二款分别配置节奏与幅度；工作状态以真实 busy 为准。单次招呼复用 AvatarGreetingFrame 和既有 greeting 控制器，持续动作使用原全局动效与可见性策略，支持减少动态效果、失焦、离屏和快速切换。

### 自动检查

全部命令在本机隔离环境执行，未调用真实模型。结果摘录如下，原日志留在本轮构建目录，关键结论保存在 [validation.json](../reports/assets/2026-11-11-character-avatars/validation.json)。

| 检查 | 结果 |
| --- | --- |
| npm run verify | 40 个文件、528 项测试；14.79 秒；边界、许可和类型检查通过 |
| desktop-client typecheck | 通过 |
| desktop-client test | 11 个文件、280 项测试；0.706 秒 |
| desktop-client build | 通过，Vite 生产界面 16.91 秒，Electron 宿主构建通过 |
| 头像浏览器检查 | 8 组检查通过，12 款动作时间轴与姿态均有变化，Chrome 已退出 |
| 编译版 Electron 专项 smoke | 通过，12 选项逐一保存与同步，2 新角色重开后恢复，真实 fixture 忙碌驱动工作动作 |
| Mac 包专项 smoke | 同一套用例通过，无 renderer 异常，临时数据与进程全部清理 |
| vendor 摘要与 diff | 26 个当前补丁摘要一致，原始 2190 文件摘要保持；限定 diff --check 通过 |

浏览器逐项结果见 [artwork-preview-checks.json](../reports/assets/2026-11-11-character-avatars/artwork-preview-checks.json)，编译版见 [electron-smoke.json](../reports/assets/2026-11-11-character-avatars/electron-smoke.json)，Mac 包见 [packaged-smoke.json](../reports/assets/2026-11-11-character-avatars/packaged-smoke.json)。浅深色截图、16–112px 尺寸矩阵和工作动作 GIF 都位于同一仓库证据目录。

### 本地包与结束状态

独立输出为 apps/desktop-client/release/character-avatars/mac-arm64/Dravion.app，版本 0.1.0。codesign --verify --deep --strict 通过，角色 NOTICE 与源码逐字节一致。包未公证，没有替换日常安装版，没有提交或推送。

| 文件 | SHA-256 |
| --- | --- |
| app.asar | dee8ad6e2212a5681d4bc6f4145ca609573fef450592d14bad05e41459e9a516 |
| 原生宿主 | 89aab44e5dc22b782e446f9dbe1e1c913eb531cc066a32b055c9f174200e4f86 |
| 角色素材 NOTICE | 5d65732ddf476ca2cb81c791aec575f89d1ce78884773bb9ce231eb62413211f |

包元数据见 [package-verification.json](../reports/assets/2026-11-11-character-avatars/package-verification.json)。本次打开的两个小红书标签、隔离 Chrome 和 Electron 已关闭；本地测试包的临时 Widget 登记已移除，只保留 /Applications/Dravion.app 的登记。没有更改已有分支或其他任务改动，完整可读交付见 [角色头像报告](../reports/2026-11-11-character-avatars.md)。

## 12. 桌面端兼容修复与合并安装完成记录（2026-11-11）

上一轮已安装包构建号为 20261111154453，角色头像与窗口恢复修复候选包为 20261111155116。归一化比较显示两个包的前端差异只落在 `dist/renderer/assets/App.js` 与猪猪侠图片，原生机器码摘要一致，因此可以把交互动效、窗口恢复和最新头像合入同一安装包，不重新声明平台能力。

### 12.1 安装与数据边界

2026-11-11 17:12:47（Asia/Shanghai）完成替换。安装前只读检查了 Workforce 数据库，64 条分工全部为 `completed`、`failed` 或 `cancelled`，活跃或未确认调用为 0；随后退出上一轮留在 release 目录的 fixture 实例。安装器先复制到 `/Applications` 下的暂存包并验签，再将旧包改名为回滚包，替换成功后删除暂存与回滚目录。

旧应用 ZIP 备份位于 `/Users/dragonfly/Library/Application Support/Dravion Backups/20261111-155035-effects-restored/Dravion-before-effects.app.zip`，归档 SHA-256 校验通过。安装器没有写入业务数据，`pluginkit` 最终只登记 `/Applications/Dravion.app/Contents/PlugIns/PulseWidget.appex`。

| 内容 | 最终值 |
| --- | --- |
| 主应用标识 | ai.dravion.desktop.universal |
| 版本与构建号 | 0.1.0 / 20261111155116 |
| app.asar SHA-256 | dee8ad6e2212a5681d4bc6f4145ca609573fef450592d14bad05e41459e9a516 |
| 原生宿主 SHA-256 | 89aab44e5dc22b782e446f9dbe1e1c913eb531cc066a32b055c9f174200e4f86 |
| 代码签名 | codesign --verify --deep --strict 通过 |
| 安装前活跃调用 | 0 |

安装结果见 [install-result.json](../reports/assets/2026-11-11-merged-desktop-install/install-result.json)，包差异与原生代码比较见 [package-comparison.json](../reports/assets/2026-11-11-merged-desktop-install/package-comparison.json)和 [native-comparison.json](../reports/assets/2026-11-11-merged-desktop-install/native-comparison.json)。

### 12.2 安装后隔离验收

安装后直接使用 `/Applications/Dravion.app/Contents/MacOS/Dravion` 启动四组 fixture 验收。交互动效 12 项检查与 5 项窗口恢复检查通过；十二款角色头像逐一保存、豆奶和猪猪侠重开恢复、真实忙碌动作与减少动态效果通过；头像招呼的事件同步、快速替换、浅深色、减少动态效果与失焦通过。所有套件均确认无 renderer 异常，退出后删除临时数据。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/installed-merged-interaction \
  node scripts/smoke-electron.mjs --interaction-effects
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/installed-merged-window \
  node scripts/smoke-window-lifecycle.mjs
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/installed-merged-characters \
  node scripts/smoke-electron.mjs --character-avatars
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
  DRAVION_SMOKE_OUTPUT=.build/installed-merged-avatar-greetings \
  node scripts/smoke-electron.mjs --avatar-greetings
```

仓库根 `npm run verify` 为 40 个文件、528 项测试，14.19 秒通过，边界、许可和类型检查均通过。桌面工作区类型检查退出码为 0，测试为 11 个文件、280 项通过。结果为 [interaction-result.json](../reports/assets/2026-11-11-merged-desktop-install/interaction-result.json)、[window-lifecycle-result.json](../reports/assets/2026-11-11-merged-desktop-install/window-lifecycle-result.json)、[character-avatars-result.json](../reports/assets/2026-11-11-merged-desktop-install/character-avatars-result.json)和 [avatar-greetings-result.json](../reports/assets/2026-11-11-merged-desktop-install/avatar-greetings-result.json)。

安装后的数据库再次执行只读 `quick_check`，结果为 `ok`，分工仍为 64 条且没有活动调用。最后进程核对未发现安装版、release 目录、原生宿主或浏览器测试进程残留。安装后的浅色和深色输入框、角色选择器与改派纸飞机截图保存在[合并安装证据目录](../reports/assets/2026-11-11-merged-desktop-install/)。

为核对用户反馈的“从应用程序打开后空白”，本轮还执行了不带 fixture 的 `open /Applications/Dravion.app`。LaunchServices 启动后系统报告 1 个窗口，辅助功能树包含主聊天正文、员工、项目和可输入消息框，现场截图也确认页面不是空白。该截图含真实会话，没有写入仓库，只保存脱敏启动结果；随后通过原生界面按 Command-Q，主进程和原生宿主都退出。结果见 [launch-verification.json](../reports/assets/2026-11-11-merged-desktop-install/launch-verification.json)。

### 12.3 验证限制

本次 UI 套件使用 fixture，没有重新发起真实模型调用；系统小组件添加、实际桌面点击、Windows 实机和 Developer ID 公证仍没有本轮证据。这些限制不否定安装包本身已替换、已验签且安装后窗口可启动的结果。面向用户的完整说明见[桌面端兼容修复与角色头像合并安装报告](../reports/2026-11-11-merged-desktop-install.md)。

## 13. 旧产物清理与实机巡检（2026-11-11）

用户要求只保留最新版本并清理旧应用和旧产物。本轮把仓库内 9 个 `release`、`.build`、`dist` 目录，备份中的 3 个旧 App 和 1 个旧应用压缩包移入专用废纸篓目录，共约 22 GB；`/Applications/Dravion.app`、`RelayNative` 用户数据、`AppGroup` 和备份元数据保留。因为终端删除被安全策略拦截，产物没有直接永久删除，而是放在 `/Users/dragonfly/.Trash/Dravion-cleanup-20261111-1725`，可恢复。

系统登记方面，61 个 App/框架路径、55 个 Widget 扩展和 16 个后续 LaunchServices 缓存路径已注销，旧 Widget 进程已停止。最终 LaunchServices 旧路径剩余 0 个，Widget 只登记安装目录中的扩展。清理后重新核对安装版构建号 `20261111155116`、`app.asar` 与原生宿主哈希、代码签名和数据库 `quick_check`，均未变化；业务消息仍为 186 条，活跃或未确认分工为 0。

安装版随后从 `/Applications` 实际打开并逐页巡检，应用当前仍运行在主聊天页。共确认 8 个可复现问题：员工页忽略 `paused` 导致与侧栏状态不一致；Electron 主窗口拒绝所有网页权限，通知开关不可用且提示错误；多个额度账户同名；会话标题把多行消息拼接；项目路径从两端被裁切；额度页首次进入不自动读取；浏览器地址栏缺少可辨识输入边界且使用英文占位；设置页有整段英文回退。

本轮没有发送模型消息或修改源码。清理证据、问题复现、严重级别和源码位置见[清理与巡检报告](../reports/2026-11-11-desktop-cleanup-and-bug-review.md)，机器可读结果见 [cleanup-result.json](../reports/assets/2026-11-11-desktop-cleanup-and-bug-review/cleanup-result.json)和 [bug-review.json](../reports/assets/2026-11-11-desktop-cleanup-and-bug-review/bug-review.json)。

## 14. 缺陷修复完成记录（2026-11-11）

用户要求修复第 13 节列出的全部问题。修复沿用原宿主和现有组件，没有建立新的调度、账户或会话数据源；最终构建号为 20261111180028，已替换 `/Applications/Dravion.app`。

| 问题 | 修复 |
| --- | --- |
| 员工暂停状态不清 | 员工选项和列表读取 `paused`；新增 `role.paused` 原生命令与暂停/恢复按钮，配置启用和当前工作状态分开显示 |
| 通知被全局拒绝 | 主窗口仅允许 `notifications`，其他网页权限继续拒绝；提示改为系统通知设置，旧浏览器站点说明移除 |
| 额度账户同名 | `RelayDesktopQuotaAccount` 和额度行使用重名序号映射，例如“账号 1、2、3” |
| 会话标题拼接 | 开头是 Markdown 线程链接时只使用链接标签；多行回退标题只取首行；UsageLedger 缓存版本升到 11 |
| 项目路径裁切 | 主目录压成 `~`，完整路径进入 title，详情左对齐并以右侧省略号收束 |
| 用量首次为空 | 页面可见且监控开启、无已有报告或错误时自动触发一次 `quota.spend.refresh` |
| 浏览器地址栏不清晰 | 增加背景、边框和聚焦描边，补齐中文占位与最大化/全屏提示 |
| 设置中英混杂 | 补齐 zh.json 中账户、外观、主题、语言、Grok 导入、通知与语音提示等缺失翻译 |

自动验证使用安装目录，不调用真实模型。安装版专项回归 5 项功能检查和 9 项基础 smoke 通过；包内原生 smoke 7 项、原生宿主单元测试 43 项、桌面工作区 288 项、仓库总验证 536 项通过。会话标题专项 4 项通过，真实账户页显示“DeepSeek · Claude Code（账号 1/2/3）”，实机会话标题显示“继续完成任务你好”。

`app.asar` SHA-256 为 `4b8349e694b83665ba6cc9eb3cd5056224516c28a8630dcac01a574aa728bf9b`，原生宿主为 `dfee784265c6ab087006c525bb5ce1a6ac8e40e9136bcf6d1f83c39580469537`，签名检查通过。安装前活跃调用为 0，安装器没有修改业务数据。Windows 实机、公证和系统小组件实际添加仍不在通过范围内。

完整说明见[桌面客户端缺陷修复报告](../reports/2026-11-11-desktop-bugfixes.md)，机器可读证据见 [validation.md](../reports/assets/2026-11-11-desktop-bugfixes/validation.md)和 [regression-checks.json](../reports/assets/2026-11-11-desktop-bugfixes/regression-checks.json)。

## 15. 浏览器右侧面板修复（2026-11-11）

用户要求浏览器打开后显示在右侧，不再覆盖成独立模态层。对照原版 OpenMausBot 后确认，原设计是将电脑面板作为主内容旁的 `aside`，默认 400px、左侧拖动调整、右上角关闭；Dravion 的浏览器视图本身没有问题，差异来自仍被 Dravion 功能 `dialog` 承载。

浏览器现从 `dialog` 移入固定右侧栏，主内容按实际面板宽度收缩。普通浏览器和员工会话浏览器共用右侧宿主，仍保留原作用域、只读策略、接管与关闭撤权。宽度继续使用 OpenMausBot 原面板的共享状态，范围为 360–960px。布局变化还修正了 xterm 首次视口同步与销毁之间的竞态，打开右栏或刷新页面时不再产生渲染器异常。

最终构建号为 `20261111183649`，安装包签名通过。包内 Mac 功能专项 19 项、基础 smoke 10 项、旧缺陷回归 7 项通过；仓库总验证 44 个文件、536 项测试通过。应用已打开并停留在浏览器右栏可见状态。`app.asar` SHA-256 为 `9a19b37230ee7e64efc50e2089626cb419705bfd132142887282ec37adb2913d`，原生宿主为 `3fab35d398ba6017dee451bebb1f1899c0a733c5d606f399dea3e7c639fc89ee`。本轮生成的打包目录已移入废纸篓 `Dravion-browser-right-panel-build-artifacts-20261111-1841`，报告证据仍保存在受版本管理的 `docs/reports/assets`。

证据见[浏览器右栏修复报告](../reports/2026-11-11-browser-right-panel.md)与[验证记录](../reports/assets/2026-11-11-browser-right-panel/validation.md)。Windows 实机、公证、Widget 实际添加和真实外部网站人工浏览不在本轮通过范围内。

## 16. 消息发送与回复修复（2026-11-11）

用户反馈发送消息后没有回复。数据库和宿主日志确认消息已经进入 Worker，Codex 实际返回 `401 Unauthorized`，但投影把所有系统消息标成普通工具通知，界面在默认设置下将其隐藏；失败卡片的重试入口也缺少对应宿主路由。

系统失败消息现在按共享失败卡片协议投影，直接显示原因、详情和重试。Bot 的编辑端点只接受原消息不变的重试，并调用原生 `assistant.retry` 创建新 attempt；不会复制用户消息，改写历史正文则明确拒绝。新增投影与 HTTP 回归覆盖失败可见和单次重试。

最终构建号为 `20261111185524`，签名通过。安装后两条旧 `401` 和新 `429` 均显示为失败卡片，点击重试生成了新执行版本。切换到“Claude · 复审”的客户端默认模型后，消息序号 `40` 发出并由序号 `41` 收到真实正文“消息回复已修复”，assignment 为 `completed / ended`。

仓库总验证 44 个文件、538 项测试通过；桌面工作区 15 个文件、290 项测试通过；包内基础 smoke 10 项、回归 7 项通过。当前 Bot 回答员工为“Claude · 复审”，用户可在 Dravion 功能中修改。Codex 自定义 CLI 令牌仍需单独更新，Anthropic 账户验证和外部 `429` 仍可能发生，但会明确显示并可重试。

证据见[消息回复修复报告](../reports/2026-11-11-message-reply-fix.md)与[验证记录](../reports/assets/2026-11-11-message-reply/validation.md)。

## 17. 模型连接精简与全链路完成记录（2026-11-11）

用户要求沿用自己的旧 Dravionbot 连接设置，检查模型是否真正连通，精简重复的连接配置，并完成从 Bot 消息到员工正文回复的全链路。本轮没有建立第二套连接、凭据或调用状态；页面读取原连接的客户端、账号、模型和员工关系。

### 17.1 页面与连接检测

“模型与连接”现在只显示连接概况、六张旧连接卡片、关联员工、模型、客户端状态、最近调用状态、检测消息和时间。原来的“添加连接”、API 协议、地址、可执行文件、密钥和模型时段表单不再出现在这个页面。Bot 的回答员工仍在“私人助手”页选择，员工实际使用的模型仍归员工配置，避免同一项目被多个页面重复编辑。

连接检测结果由原生 `connection.probe` 写回原 `RelayConnection`。成功时保存版本、登录状态和检测时间；失败时保存脱敏后的具体原因。重启后页面读取持久化结果，不会退回旧缓存或把“客户端进程存在”显示成“模型调用可用”。实现位于 [settings.tsx](../../apps/desktop-client/renderer/settings.tsx:22)与 [Commands.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift:51)。

界面回归明确检查六张连接卡片存在、每个连接均有检测入口，并禁止重新出现“添加连接”和“API 协议”原始表单。包内专项结果见 [package-regression.json](../reports/assets/2026-11-11-model-connections/package-regression.json)。

### 17.2 DeepSeek 启动器与检测结果

DeepSeek Harness 安装包内的 `dsh` 是读取和执行位不足的 shell 脚本，直接按可执行文件探测会得到“未找到”。现在只有默认随包脚本走私有启动器：Dravion 在自身数据目录创建固定 `0700` 权限的 `exec -a` 包装器，不改 `/Applications/DeepSeek Harness.app` 文件，也不提升其安装权限。实现位于 [Providers.swift](../../platforms/desktop/Sources/RelayCore/Providers.swift:147)，回归位于 [ExecutorBinaryIdentityTests.swift](../../platforms/desktop/Tests/RelayCoreTests/ExecutorBinaryIdentityTests.swift:29)。

最终重启后显示 4 个客户端可用、2 个需处理、6 个旧配置。Claude Code 为 `2.1.319` 且已登录；Codex App 握手成功并保留命令行保底；DeepSeek Harness 为 `0.2.2-rc.1`；Codex 官方命令行的客户端和登录可用。WorkBuddy 与豆包均因 Dravion 尚未获得 macOS 辅助功能权限而失败。Codex 官方命令行最近一次真实调用仍返回自定义令牌 `401`。这些状态由检测结果和最近 assignment 分别显示，见 [connection-results.json](../reports/assets/2026-11-11-model-connections/connection-results.json)。

### 17.3 最终安装包真实回复

最终安装版构建号为 `20261111194300`，签名通过。Bot 当前回答员工为“Claude · 复审”，使用客户端默认模型。2026-11-11 19:46:22，消息序号 `46` 发出“请只回复：持久化版本连接正常”；19:47:32，消息序号 `47` 收到员工正文“持久化版本连接正常”。

对应 assignment 为 `asg-C5E2F646-3E5A-4EC8-AD8C-AE51BC5E2C18`，`state=completed`、`callState=idle`、`execution=ended`，attempt 数为 1。调用记录报告 Claude Code、模型 `claude-fable-5-2`、输入 13,287 tokens、输出 3,092 tokens、状态 `succeeded`。请求开始时出现了一条 `unrecognized_model` 进度诊断，但同一 attempt 随后完成并持久化为正文回复；报告保留这条过程信息，不把中间诊断改写成终态失败。

数据库摘录见 [message-flow.txt](../reports/assets/2026-11-11-model-connections/message-flow.txt)，最终聊天和连接页截图为[真实回复](../reports/assets/2026-11-11-model-connections/final-persistence-success.png)与[连接页](../reports/assets/2026-11-11-model-connections/connections-final.png)。

### 17.4 自动验证与安装清理

仓库总验证为 44 个测试文件、538 项测试，14.50 秒通过；桌面工作区为 15 个文件、290 项测试通过；原生 RelayCore 为 759 项、79 个 suite，浏览器为 6 项、2 个 suite。与安装包哈希相同的 release 包重新执行基础 smoke 10 项和连接页专项 8 项，均通过，包含渲染器无异常、进程退出和隔离数据清理。完整记录见[验证记录](../reports/assets/2026-11-11-model-connections/validation.md)。

| 内容 | 最终值 |
| --- | --- |
| 主应用标识 | ai.dravion.desktop.universal |
| 版本与构建号 | 0.1.0 / 20261111194300 |
| app.asar SHA-256 | a475a95aa5515518f10a97bb6af7b473525a13a4925b8a14952b5c7b0895ea90 |
| 原生宿主 SHA-256 | 12718b8f2ecf26937bfa66a247b53be4663d419cd6ebf3ce44f28942571d20a7 |
| 代码签名 | codesign --verify --deep --strict 通过 |
| 最终真实回复 | 消息 46 → 47，completed / ended |

旧应用已移至 `/Users/dragonfly/.Trash/Dravion-model-connections-persist-install-20261111-194405`，本轮约 3.5 GB 构建目录已移至 `/Users/dragonfly/.Trash/Dravion-model-connections-build-artifacts-20261111-1951`，均可恢复。安装、用户数据与报告证据保留，仓库内不再保留本轮 `release`、`.build`、`dist`、`resources` 或 SwiftPM 构建目录。

本次没有提交、切分支、创建 worktree、推送或部署。WorkBuddy／豆包的系统权限、Codex 自定义令牌、Claude 上游账户验证、Windows 实机和 Mac 公证仍按外部条件或未验范围记录。面向用户的完整说明见[模型连接与全链路报告](../reports/2026-11-11-model-connections.md)。

## 18. WorkBuddy 思考等级与员工私聊重试（2026-11-11）

用户在 WorkBuddy 私聊发送“你好”后连续看到“当前连接与模型不支持思考等级 high”，修正配置后点击“重试”又出现“该原版入口尚未接入”，随后还遇到 `E_PASTE_FAILED`。本轮按三处独立边界修复，没有把旧值静默折算成其他思考等级。

### 18.1 配置、重试与输入

WorkBuddy 员工原先保存 `effort=high`，而 WorkBuddy App 当前没有可验证的思考等级参数。用户已要求修复，因此通过员工设置显式改为“沿用客户端默认”，最终状态为 `default`。策略仍是旧的不支持值可保留、拒绝执行，不能被代码自动猜测替代。

员工私聊的失败卡片原先只实现 Bot `/assistant` 重试。现在新增原生 `chat.retry`：校验失败消息、员工、频道、原用户消息和是否有其他开放 attempt 后，复制原 assignment 的请求与冻结项目上下文，创建新 assignment，并把新 ID 追加到原用户消息。用户消息不复制，任务号、项目和指令不改变。实现位于 [WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift:591)、[Commands.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift:25)和 [server.ts](../../apps/desktop-client/host/server.ts:243)。

WorkBuddy 5.9.3 的约 2,570 字提示词会在输入框显示，但 Electron 辅助功能回读无法稳定确认完整粘贴。长提示词文件交接阈值从 6,000 收紧到 1,500 字，完整正文写入任务文件，输入框只放文件路径和末尾 1,000 字。输入前还会先点击文本区中心取得真实网页键盘焦点，再执行粘贴；较长文本使用有上限的扩展回读窗口。实现位于 [WorkBuddyApp.swift](../../platforms/desktop/Sources/RelayCore/WorkBuddyApp.swift:245)与 [main.swift](../../platforms/desktop/Helpers/WorkBuddyBridge/main.swift:445)。

### 18.2 最终实机调用

最终安装版构建号为 `20261111202439`。用户消息 `msg-2e258ddc-eaf`（序号 11，正文“你好”）被失败重试复用，新的 attempt 为 `asg-ded624da-94f.o1.a1`。调用于 2026-11-11 12:26:24Z 开始，12:26:46Z 完成，assignment 为 `completed / idle / ended`，状态 `succeeded`，报告模型 `DeepSeek-V4.1-Flash`。

WorkBuddy 返回的正文开头为“你好。我在。Dravion 这边的活随时可以开始……”。消息序号 14 是员工回复，序号 11 仍只有一条用户消息，没有因为重试新增重复发送。数据库 `quick_check=ok`，运行中 assignment 和未确认调用均为 0。

证据见 [message-flow.txt](../reports/assets/2026-11-11-workbuddy-effort-retry/message-flow.txt)和[最终回复截图](../reports/assets/2026-11-11-workbuddy-effort-retry/workbuddy-success.png)。

### 18.3 验证与安装

仓库总验证为 44 个测试文件、539 项测试，14.47 秒通过。原生测试包括 WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 761 项和浏览器 6 项，全部通过。最终包基础 smoke 10 项、旧缺陷与连接页回归 8 项通过；两组均无渲染器异常并完成隔离数据清理。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261111202439 |
| app.asar SHA-256 | 33b6472dc6a6dceba9bfa8c4afcbc9dee6121c0756dc675e34021923c77b589a |
| 原生宿主 SHA-256 | 36ac612e3c632489568be228894ac1ff2b5cdd4fb9a9048db78157c68c2cd21d |
| WorkBuddy 侧车 SHA-256 | 9fa6fc69cf190f7e0803b3dfcf401bcf66f5808af0e6ec37753f9f3b101eb9f7 |
| 代码签名 | codesign --verify --deep --strict 通过 |
| 最终回复 | 消息 11 复用 → 消息 14，completed / ended |

旧应用与约 3.5 GB 构建目录分别移至 `/Users/dragonfly/.Trash/Dravion-workbuddy-retry-v2-install-20261111-2027` 和 `/Users/dragonfly/.Trash/Dravion-workbuddy-retry-build-artifacts-20261111-2031`，均可恢复。应用保持打开在 WorkBuddy 成功回复处。

完整记录见[验证记录](../reports/assets/2026-11-11-workbuddy-effort-retry/validation.md)和[WorkBuddy 修复报告](../reports/2026-11-11-workbuddy-effort-retry.md)。Windows 实机、Mac 公证和其他客户端账号问题不在本轮通过范围内。没有提交、切分支、推送或部署。

## 19. WorkBuddy 后台自动化与员工可用性（2026-11-11）

用户要求 WorkBuddy 调用全部在后台静默运行，不把操作步骤写进 Dravion，并继续把用户消息和员工最终正文显示在原消息框。用户同时反馈 DeepSeek 不可用，要求如果原因是工作时间，就在点击头像后的详情里提供对应设置。

### 19.1 WorkBuddy 后台 Gateway

生产路径新增 [WorkBuddyGateway.swift](../../platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift)。它从已运行且已登录的 WorkBuddy `codebuddy --prewarm` 进程发现本机 Gateway：先读取 `SERVER__PORT`；值为 `0` 时通过 `/usr/sbin/lsof` 找到该进程实际监听的回环端口。`POST /api/v1/runs` 提交运行，`GET /api/v1/runs/:runId/stream` 读取最终 Markdown。

Gateway 密码只存在于进程环境内存中，不写状态、日志、报告或证据。适配器不再调用 `emit(.status, ...)`，因此准备、发送和等待不会成为前端步骤。旧 `Helpers/WorkBuddyBridge` 仅在测试显式选择 `background: false` 时运行；生产失败不会静默回退到辅助功能。

### 19.2 异步流、历史回填与恢复

实测 WorkBuddy 5.9.3 会在 `POST /runs` 已接受后暂时返回 SSE 404；后台运行仍能成功生成正文。适配器先短间隔重试流订阅，并对 404 使用同一 Gateway 的 `/api/v1/sessions/live` 与 `/api/v1/sessions/:id/history?limit=12` 接回结果。提交前记录相同提示词的历史匹配数量，回填必须看到新的匹配记录，避免旧回复冒充本次结果。全程不重新提交 run。

旧前台桥曾留下未确认 assignment，导致后续消息被锁住。原生宿主新增 `chat.confirmStopped`，员工详情的异常状态提供“已确认停止”按钮；操作只把原 assignment 置为 `cancelled/idle` 并解除项目锁，不重发原消息。实现位于 [Commands.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift)与 [DravionEmployeeDetails.tsx](../../apps/desktop-client/renderer/DravionEmployeeDetails.tsx)。

### 19.3 员工工作时间详情

DeepSeek 的连接检测和模型可用性均正常；实际暂停原因是员工工作时间：

| 字段 | 值 |
| --- | --- |
| 时区 | `Asia/Shanghai` |
| 工作时段 | 周一至周五 `09:00–18:00` |
| 当前状态 | 员工启用、未全局暂停，但当前时间不在工作时段 |

员工头像详情新增工作状态，读取宿主快照中的真实 `waits` 原因。非工作时段可修改时区和该员工已有时间窗，包括起止时间与星期；不在详情里重复展示模型或 API 凭据。纯时间判断和格式化在 `apps/desktop-client/shared/employee-availability.ts`，相关前端测试 294 项通过。

### 19.4 安装版消息验证

最终安装包构建号为 `20261111213921`，签名严格校验通过。用户消息 `msg-b490977e-0f0`（序号 18）被失败重试复用；WorkBuddy 运行 `ddf65106-0635-4cd9-89f3-266ab6f9cc70` 完成后，员工回复 `msg-c73ccf65-aee`（序号 22）写入同一 `dm:buddy-engineer`。最新 assignment `asg-1012e583-528` 为 `completed / idle / ended`，数据库 `quick_check=ok`，用户消息只存在一条。

安装版截图显示用户在聊天右侧，员工最终正文在左侧；本次新调用没有在两条消息之间生成任何 WorkBuddy 操作步骤。调用前后前台应用均为 Dravion。之前调试产生的 404 失败回执作为历史保留，未删除原消息审计记录。

### 19.5 验证与构建

仓库验证为 45 个测试文件、542 项测试通过。桌面原生总计 907 项通过：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 765 项、浏览器 6 项；WorkBuddy App 21 项包含实际端口发现、后台无进度事件、历史新记录选择和未确认调用恢复。最终包基础 smoke 10 项、回归 smoke 8 项通过。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261111213921 |
| app.asar SHA-256 | bbc2fa278aa6040d3ce0e0b5ae33f515c3090a405518d782d8c94d1e26297f0f |
| 原生宿主 SHA-256 | bff6ee0e0fce23ca537d012aabaeaa08364fed3cbbd16057119010abdf995453 |
| 真实 WorkBuddy 运行 | ddf65106-0635-4cd9-89f3-266ab6f9cc70 |
| 最终消息 | msg-b490977e-0f0 复用 → msg-c73ccf65-aee |
| 最终正文 | Dravion 后台自动化正常 |
| 代码签名 | codesign --verify --deep --strict 通过 |

证据见 [WorkBuddy 后台自动化报告](../reports/2026-11-11-workbuddy-background-automation.md)、[截图](../reports/assets/2026-11-11-workbuddy-background-automation/workbuddy-background-reply.png)、[消息流](../reports/assets/2026-11-11-workbuddy-background-automation/message-flow.txt)和[安装信息](../reports/assets/2026-11-11-workbuddy-background-automation/installed-app.json)。

本轮没有提交、切分支、创建 worktree、推送或部署。旧安装版已移入废纸篓备份；最终应用保持打开在 WorkBuddy 成功回复处。

## 20. 员工头像工作状态与立即工作（2026-11-11）

用户要求所有员工头像都能直接打开详情，在详情内用“工作状态”替代“接单”，并可暂停、恢复、立即处理排队工作以及打开独立时间设置卡片。本轮同时回答了 React 与 Swift 的分工问题：React 负责全部可见界面，Swift 负责本机状态、调度、进程和系统能力。

### 20.1 头像入口与工作状态

侧栏员工头像现在是独立按钮，点击只打开对应员工详情，不触发整行聊天切换的冒泡。详情显示“可以工作／当前休息／工作中／已暂停／已停用／等待中”之一，并读取真实 `waits` 原因；可见文案、员工页按钮和全天说明均已移除“接单”用语。实现位于 [Sidebar.tsx](../../third_party/openmausbot-ui/src/components/Sidebar.tsx)、[DravionEmployeeDetails.tsx](../../apps/desktop-client/renderer/DravionEmployeeDetails.tsx)和 [employee-availability.ts](../../apps/desktop-client/shared/employee-availability.ts)。

“立即工作”调用新增的原生命令 `work.startNow`。它只给该员工当前已经排队的私聊、Bot 或任务会话工作做一次性工作时段放行，不永久修改排班；停用、暂停、模型时段、连接并发、项目锁和未确认调用仍按原规则执行。实现位于 [ConversationQueue.swift](../../platforms/desktop/Sources/RelayCore/Workforce/ConversationQueue.swift)和 [Commands.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift)。

### 20.2 时间设置弹窗

“设置时间”使用 `createPortal` 渲染当前窗口上层的居中卡片，修改时区、时段、星期、开始和结束时间。打开后焦点进入时区字段；Esc、背景点击、关闭和取消都会关闭卡片并把焦点还给原按钮。浅色和深色均使用现有主题变量，窄窗口下卡片改为贴近可用宽高。

对应组件和样式位于 [DravionEmployeeDetails.tsx](../../apps/desktop-client/renderer/DravionEmployeeDetails.tsx)与 [styles.css](../../apps/desktop-client/renderer/styles.css)。浅色、深色截图分别保存在[员工状态](../reports/assets/2026-11-11-employee-work-status/packaged-regression/employee-work-status-light.png)、[深色员工状态](../reports/assets/2026-11-11-employee-work-status/packaged-regression/employee-work-status-dark.png)、[浅色弹窗](../reports/assets/2026-11-11-employee-work-status/packaged-regression/employee-hours-modal-light.png)和[深色弹窗](../reports/assets/2026-11-11-employee-work-status/packaged-regression/employee-hours-modal-dark.png)。

### 20.3 验证

仓库总验证为 45 个文件、542 项测试通过；桌面前端类型检查通过，16 个文件、294 项测试通过。原生测试总计 908 项通过：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 766 项、浏览器 6 项；Dravion 桌面原生命令测试另有 45 项通过，包含 `work.startNow` 的真实入队转发。

全量测试还发现受保护能力评测中 E07 的参考实现需要创建合成符号链接，但临时目录监测把所有符号链接都判为失败，导致测试结果取决于采样时机。现在 `RelayBenchmarkCase` 可对明确声明的测试题放行 disposable scratch tree 内的合成符号链接，沙箱写边界不变；35 道参考实现和错误基线测试稳定通过。实现位于 [RelayBenchmarkCatalog.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayBenchmarkCatalog.swift)、[RelayBenchmarkVerifier.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayBenchmarkVerifier.swift)和 [RelayBenchmarkExpertCases.swift](../../platforms/desktop/Sources/RelayCore/Evaluation/RelayBenchmarkExpertCases.swift)。

安装包回归使用最终 release 包，10 项交互检查全部通过，包含头像打开详情、无“接单”文案、时间弹窗、浅深色、Esc 关闭、员工暂停恢复、连接页、浏览器、额度和渲染器异常检查。结果见 [packaged result.json](../reports/assets/2026-11-11-employee-work-status/packaged-regression/result.json)。

### 20.4 安装与实机状态

最终安装包构建号为 `20261111221124`，`codesign --verify --deep --strict` 通过。安装前 Workforce 数据库 `quick_check=ok`，没有 running 或 unconfirmed 调用；DeepSeek 有 1 条按工作时间正常排队的消息。旧安装包保存在 `/Users/dragonfly/.Trash/Dravion-employee-work-status-install-20261111221124`，可恢复。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261111221124 |
| app.asar SHA-256 | 1f25ed327e73ffe940eb5056172e46bf5af6adb5bf8d4cd986c9a260fdc614e2 |
| 原生宿主 SHA-256 | 4bcce2491690830143f843d332657d587ba81e0a443c17ac653d3252b7632c0c |
| 代码签名 | codesign --verify --deep --strict 通过 |
| 安装位置 | `/Applications/Dravion.app` |

安装版已打开并停留在 DeepSeek 员工详情。现场显示“工作状态 · 当前休息”、`Asia/Shanghai` 周一至周五 `09:00–18:00`，以及“立即工作／暂停工作／设置时间”。DeepSeek 同时保存了连接不支持的 `effort=high`，本轮通过应用自己的 `role.patch` 命令显式改为 `default`，工时、模型、项目和其他字段保持不变。

随后对原排队消息 `asg-18b11c4d-5eb` 执行真实“立即工作”。assignment 从 `queued / idle` 进入 `running / running`，约 4 秒后成为 `completed / idle / ended`；用户消息 `msg-caa0cc37-7f4` 收到员工正文 `msg-a0964f46-50a`，模型 `deepseek/deepseek-flash` 为 `succeeded`，输入 8,241、输出 139 tokens。结果见 [deepseek-live-flow.json](../reports/assets/2026-11-11-employee-work-status/deepseek-live-flow.json)和[成功截图](../reports/assets/2026-11-11-employee-work-status/installed-deepseek-success.png)。

本轮约 3.8 GB 的 `release`、`.build`、`dist` 和 `resources` 已移入 `/Users/dragonfly/.Trash/Dravion-employee-work-status-build-artifacts-20261111-2218`，可恢复；安装应用和仓库证据未清理。

面向用户的完整说明见 [员工工作状态与立即工作报告](../reports/2026-11-11-employee-work-status.md)。本轮没有提交、切分支、创建 worktree、推送或部署。

## 21. 输入框全选反馈修复（2026-11-11）

用户输入多行长文本后全选，原聊天编辑器的选区背景使用 `--color-raised-hover`。深色主题中 composer 为 `#1f1f1f`、raised-hover 约为 `#2c2c2c`，两者过近，视觉上无法判断是否选中全部文字。

### 21.1 选区修复

聊天 `.mention-editor textarea::selection` 改用主题强调色 68% 作为背景，并继续使用 `--color-ink` 保证文字可读；普通文本选区从强调色 45% 提高到 58%。透明 textarea 与 mention mirror 的结构不变，`@` 高亮、光标和输入行为没有改动。实现位于 [styles.css](../../third_party/openmausbot-ui/src/styles.css)，补丁登记在 [DRAVION-PATCHES.md](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

新增 [selection-style.test.ts](../../apps/desktop-client/test/selection-style.test.ts) 防止聊天选区重新使用 raised-hover，并检查普通选区继续使用主题强调色。打包回归新增长文本全选流程，覆盖浅色和深色截图，同时检查 selectionStart/End 确实覆盖全部文本。

### 21.2 验证与安装

仓库总验证为 46 个文件、544 项测试通过；桌面工作区类型检查通过，17 个文件、296 项测试通过。最终 release 包专项回归 11 项通过，包含浅色、深色长文本全选截图、员工工作状态、时间弹窗、连接页、浏览器、额度和渲染器异常检查。结果见 [packaged result.json](../reports/assets/2026-11-11-composer-selection/packaged-regression/result.json)。

最终安装包构建号为 `20261111222955`，签名严格校验通过。安装前数据库 `quick_check=ok`，没有 running 或 unconfirmed 调用。旧安装包保存在 `/Users/dragonfly/.Trash/Dravion-composer-selection-install-20261111222955`，可恢复。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261111222955 |
| app.asar SHA-256 | 447885bca4e46d861ad4204b4ea851f027160f2022b47148e55fa7b16fbc0cdb |
| 原生宿主 SHA-256 | 6803686cc6d9afbd8f5796f627646c3f606bc8a9f2a8c87c709eb0219eb7b6fb |
| 代码签名 | codesign --verify --deep --strict 通过 |
| 安装位置 | `/Applications/Dravion.app` |

浅色和深色截图见 [composer-selection-light.png](../reports/assets/2026-11-11-composer-selection/packaged-regression/composer-selection-light.png)与 [composer-selection-dark.png](../reports/assets/2026-11-11-composer-selection/packaged-regression/composer-selection-dark.png)。应用已重新打开，输入框草稿已清空。

本轮约 3.8 GB 的构建目录已移入 `/Users/dragonfly/.Trash/Dravion-composer-selection-build-artifacts-20261111-2235`，可恢复；安装应用和仓库证据保留。

完整说明见 [输入框全选反馈修复报告](../reports/2026-11-11-composer-selection.md)。本轮没有提交、切分支、创建 worktree、推送或部署。

## 22. 豆包后台直连（2026-11-11）

用户要求豆包按 WorkBuddy 的方式适配：调用过程在后台静默完成，Dravion 消息框只显示用户正文和豆包最终回复。豆包没有公开的 Agent Gateway，现有回环端口属于内部 AHA 运行时；接入继续遵守“不读私有数据、不用调试端口、不改豆包安装包”的边界。

### 22.1 后台桥

[DoubaoBridge](../../platforms/desktop/Helpers/DoubaoBridge/main.swift) 新增 `background` 请求字段。生产默认不调用 `NSRunningApplication.activate`，正文通过 AX 写入输入框，Return 使用 `postToPid` 定向发送，随后继续用无激活的界面快照轮询最终回复。准备、输入、发送和轮询不产生 Dravion 消息或适配器状态步骤。

Chromium 会把 `\n` 和 `\r` 写入压成空格，桥会把后台正文转换为 Unicode 行分隔符 `U+2028`，比较时把 `U+2028`、`U+2029` 与普通换行统一。占位文字改为读取原生 `AXPlaceholderValue`，兼容豆包新版“发消息或按住空格说话...”，不再误报 `E_DRAFT_PRESENT`。

后台模式不再要求绑定会话必须显示在当前页面。桥先读取当前聊天页；若用户正在豆包的其他对话或首页，会通过侧栏链接在后台选中绑定会话，再输入和发送。此过程不激活豆包、不切前台，也不发送额外消息。只有侧栏里找不到绑定会话时返回 `E_SESSION_NOT_VISIBLE`，提示用户重新绑定；旧 `E_SESSION_NOT_CURRENT` 文案仅保留给旧侧载版本兼容。

豆包会在 assistant turn 后追加可点击的推荐追问，它们是与正文并列、带 `suggest-list-item` 类名的结构节点。桥只过滤这一层界面建议，不匹配问题文案；修复后的真实会话快照只剩模型正文“豆包后台链路正常”。另外，Mac 锁屏时 Chromium 会把 AX 应用节点折叠成递归引用，桥会返回 `E_SCREEN_LOCKED` 并停止遍历，解锁后继续工作。

### 22.2 Dravion 全链路

连接 `9D1425FE-018C-4D0F-A85A-3B5C82231093` 已绑定当前豆包会话 `38453162537946114`，并新增员工 `doubao-engineer`（豆包 · 工程师），只接受聊天工作。连接检测返回“豆包 App 后台已连接 · 已绑定这个对话，请保持打开 · 检测未发送消息”。

安装版从 `dm:doubao-engineer` 发出三行验收消息；assignment `asg-5080018b-192` 从 running 进入 completed / idle / ended，attempt 数为 1，约 9 秒后员工回复写入同一会话。用户消息 `msg-618cae97-0f9` 只存在一条。该次历史回复 `msg-1e588fa6-f26` 暴露了推荐追问混入正文的问题，证据保留并标注为修复前。随后真实桥快照确认过滤结果只返回“豆包后台链路正常”；最终 Dravion 消息框复跑需要在解锁 Mac 后补做。

完整 Dravion 调用期间前台进程始终是 `/Applications/Dravion.app/Contents/MacOS/Dravion`，豆包进程没有切到前台。消息、assignment 和前台记录见 [message-flow.json](../reports/assets/2026-11-11-doubao-background/message-flow.json)与 [foreground.json](../reports/assets/2026-11-11-doubao-background/foreground.json)。

### 22.3 验证与安装

豆包桥解析器自检通过，覆盖占位文字、`U+2028` 多行转换、虚拟化消息、新发送确认、推荐追问结构过滤和锁屏状态。仓库总验证为 47 个文件、547 项测试通过；最终源码的原生测试总计 909 项：WorkBuddy Bridge 23、RelaySession 113、RelayCore 767、浏览器 6。最终 release 包专项回归 10 项通过，且无渲染器异常。

最终安装包构建号为 `20261111232937`，签名严格校验通过。数据库 `quick_check=ok`，当前运行中或未确认 assignment 为 0。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261111232937 |
| app.asar SHA-256 | d132dcbdc740ee92b69e58e52af24aa60fd17d2057dd0163ed5c2e60dcfd37e7 |
| 原生宿主 SHA-256 | edec139185563336e3d8091d1e53b514394f963e0cafddf77055a4e2761daefb |
| 豆包桥 SHA-256 | e49b0a4e99bf3fdab9e875963dc983b37c7a8ec121773b416e1545fe3499745d |
| 代码签名 | codesign --verify --deep --strict 通过 |

安装版已重新打开。旧截图 [dravion-doubao-reply.png](../reports/assets/2026-11-11-doubao-background/dravion-doubao-reply.png) 保留为修复前证据，最终截图待解锁后补跑。过滤后的真实正文、锁屏状态、完整测试和包信息见[豆包后台直连报告](../reports/2026-11-11-doubao-background.md)。

旧版已移到 `/Users/dragonfly/.Trash/Dravion-doubao-suggestions-install-20261111232937`。约 6.8 GB 可重建构建目录已移到 `/Users/dragonfly/.Trash/Dravion-doubao-suggestions-build-artifacts-202611112335`，安装应用、源码、用户数据和报告证据保留。

本轮没有提交、切分支、创建 worktree、推送或部署。

## 23. Pi 原生 Super-agent 与可见工具轨迹（2026-11-12）

用户确认 Bot 要以 Pi 的 Agent Loop、内置工具和持久会话为主，使用体验应接近 Codex：有长期会话，能看到工具输入、输出和执行结果，复杂任务继续通过现有 route 调度其他员工。本轮需求编号为 R85／R86，决策为 ADR-064。

### 23.1 执行与调度

桌面新增 `RelayPiAgent`，使用官方独立 Pi 1.5.2 二进制运行 JSON 模式。每位员工使用隔离的 `pi-agent/<employee>/agent`、session 和 prompt 目录；模型配置、MCP 配置和设置分别写入 `models.json`、`mcp.json`、`settings.json`。Pi 默认只读 CC Switch 当前启用的 Codex 服务商，模型配置只写 `$DRAVION_PI_API_KEY` 环境变量引用，真实密钥不写入文件，也不复制进 Dravion 状态。

Pi Bot 的根 assignment 使用执行 stage，简单工作直接完成，复杂工作调用 `dravion_capabilities.route_work`。工作分工仍写入原有 assignment／thread，Dravion Host 保留员工范围、能力档位、权限、项目锁、调用席位、回执和父会话续接。没有新增 Agent 间旁路。实现位于 `platforms/desktop/Sources/RelayCore/PiAgent.swift`、`Workforce/WorkRoutingHost.swift` 和 `Workforce/WorkforceHost.swift`。

升级迁移把现有 Bot 员工一次性设为 `pi-bot`，标记保存在 Workforce 数据库。用户以后手动选择其他员工时不会被后续启动覆盖。安装后数据库中的 assistant settings 为 `{"employeeID":"pi-bot"}`。

### 23.2 会话与工具展示

Pi native session 通过 `--session-id` 和独立 `--session-dir` 续接，不再被 Bot 的 bounded context 逻辑清空。JSON 事件解析包含 `session`、文本更新、最终正文、工具开始、工具更新、工具结束和 `agent_settled`。工具事件保留参数、部分输出、最终输出、失败和耗时。

React 投影把工具步骤转换成原前端的 activity 行，默认收在“已工作”下，展开后可看到工具名、输入和输出。完成事件不会覆盖开始事件的路径与内容。实现位于 `apps/desktop-client/host/projection.ts`、`platforms/desktop/Sources/RelayCore/Workforce/ToolActivity.swift` 与 `apps/desktop-client/scripts/smoke-electron.mjs`。

### 23.3 平台 Pi 镜像

`agents/pi/Dockerfile` 当前固定 Pi 1.5.2 和 pi-acp 0.0.34。镜像 `dravion/agent-pi:1.5.2` 构建成功，镜像 SHA-256 为 `sha256:a090fb8f79e910819fdc57d2311fad224bfca91c8c28cd647749804641a5476b`。容器内 ACP v1 `initialize` 返回 `loadSession: true`、`mcpCapabilities.http: false`，证明握手可用，并再次确认平台 Tool Gateway 必须继续通过 Pi 自己的 `mcp.json` 注入。

### 23.4 验证与安装

真实 Pi 用例通过：模型先调用 `write`，Pi 实际写出 `hello.txt`，下一次模型请求收到工具结果，第二次调用使用原 session 继续；另一用例真实调用注入的 `route_work` MCP。两条结果见 `docs/reports/assets/2026-11-12-pi-superagent/pi-integration.txt`。

原生全量为 RelayCore 789 项、82 个 suite，浏览器 6 项、2 个 suite；加上会话 113 项和 WorkBuddy Bridge 23 项，共 931 项，均在测试入口的硬上限内通过。根仓 `npm run verify` 为 47 个测试文件、549 项测试通过，类型、许可、边界和架构快照同时通过。测试脚本固定 Swift Testing 最大并行宽度为 5，避免多个网络监听和等待 suite 在 14 核上互相拖垮。

最终安装包构建号为 `20261112114144`，严格签名检查通过。`.app` smoke 的 11 项检查通过，包含真实安装包启动、可见 Pi 工具轨迹、两轮聊天、历史重载、浅深色、员工页、右侧浏览器、渲染器异常和退出清理。证据见 `docs/reports/assets/2026-11-12-pi-superagent/packaged-smoke-ccswitch/`，摘要见 `build-ccswitch.json`。

安装后 Pi 外部配置来源为 CC Switch 当前 `DeepSeek-company`，地址 `api.deepseek.com`、模型 `deepseek-flash`。实际连接检测返回“Pi 1.5.2 · CC Switch · DeepSeek-company · deepseek-flash 已返回正文”，Bot 消息栏中实际回复“CC Switch 全链路已打通”。界面证据见 `installed-ccswitch-connection.jpg`，桌面与容器真实模型结果见 `ccswitch-real-model.json` 和 `ccswitch-container-real.json`。

### 23.5 CC Switch 凭据来源与真实模型收口

用户在 2026-11-12 确认外部 Key 应来自本机 CCS（CC Switch），允许修改但默认读取现有配置。新增 `CCSwitchConfiguration.swift`，以 SQLite 只读模式读取 `~/.cc-switch/cc-switch.db` 中当前启用的 Codex 服务商；连接解析、模型目录、检测和真实调用共用这一份结果。Pi 连接默认使用自动来源，手动连接仍保留自己的地址、模型和 Keychain 覆盖。

真实验收不只检查二进制版本。隔离对话返回正文，两轮调用续接同一 native session；写文件任务 5 秒完成、4,271 tokens，并实际写入标记。1.5.2 容器也使用同一 CC Switch 服务商完成外部模型写文件，工具事件完整，取消 2.114 秒，容器已回收。容器的 Docker 默认运行时通过，gVisor 与平台签发模型令牌仍留给 M2 平台联调。

安装前版本已移到 `/Users/dragonfly/.Trash/Dravion-ccswitch-final-previous-20261112-1142.app`，可恢复。新应用已安装到 `/Applications/Dravion.app` 并保持打开。本轮没有提交、切分支、创建 worktree、推送或部署。

## 24. WorkBuddy 超时溢出与知识库续答（2026-11-12）

用户反馈 WorkBuddy 在“你能读知识库吗”之后只回复“我先实际看一下，不靠猜。”便中断。真实运行证明该短句不是本轮最终回答：WorkBuddy 后续继续执行工具并生成完整知识库答案，但 Dravion 在任务提交后立刻丢失了运行流。

### 24.1 根因与修复

`RelayWorkforceHost` 的 30 天调用上限被 `WorkBuddyGateway` 原样换算为 `2,592,000,000` 毫秒。该值超过 Node 定时器可安全表示的 `2,147,483,647` 毫秒，WorkBuddy 的 `setTimeout` 立即触发，运行流随即被删除；WorkBuddy Agent 本身仍在后台继续运行。修复把发送给 Gateway 的值限制为 `2,147,000,000` 毫秒，Dravion 自己的 30 天空闲保护保持不变。实现位于 `platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift`。

同一用户消息在失败或应用重启中断后，原生层原先只接受紧邻的最后一条失败回执。现在只允许该用户消息最新一轮的失败或明确取消重试，仍拒绝旧轮次、成功后的旧消息、复制用户消息和仍在执行的任务。实现位于 `WorkforceHost.swift`、`WorkforceDatabase.swift`、`apps/desktop-client/host/server.ts` 与 `client-cancel.ts`。

### 24.2 真实回答与消息身份

安装版使用原消息 `msg-d2a65f3a-2a4`（序号 31）点击“重试”，没有新增重复用户消息。WorkBuddy 运行 `3eed9382-f796-4e0a-9352-66d55101e1e3` 于 11:07:55 完成，assignment `asg-4460ceb0-66f` 为 `completed / idle / ended`，员工回复 `msg-40bfc072-f17` 为 `succeeded`。

最终正文为 1,182 字符，明确回答“能读，当前 3005 张卡片”，并列出 note 3001、skill 2、problem 1、delivery 1，以及实际知识库路径、分页计数和抽读卡片依据。用户消息 ID 在数据库中仍只有一条。

### 24.3 验证与安装

WorkBuddy 专项 25 项、ReasoningEffort 重试回归 7 项通过。仓库 `npm run verify` 为 47 个测试文件、549 项测试通过；原生全量按 `Scripts/test.py` 的 60 秒进程上限通过，WorkBuddy Bridge 23、RelaySession 113、RelayCore 789、浏览器 6，共 931 项。

最终安装包构建号为 `20261112110423`，`codesign --verify --deep --strict` 通过。旧安装包保存在 `/Users/dragonfly/.Trash/Dravion-timeout-previous-20261112110514.app`，可恢复。

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261112110423 |
| app.asar SHA-256 | `a8e1273d0a7ff1456a5415f7e2167dce0abefc5235d19387a515de0379248a67` |
| 原生宿主 SHA-256 | `adc720d4dde566159c83bbd04f05e892f5555c93b0170ee067426ac350ccc8c2` |
| WorkBuddy sidecar SHA-256 | `1a9f83046609b2ad4c89b9e016c198ee6cacfca142d463ca9f6f3266888f867c` |
| 代码签名 | `codesign --verify --deep --strict` 通过 |
| 安装位置 | `/Applications/Dravion.app` |

证据见[安装版截图](../reports/assets/2026-11-12-workbuddy-knowledge-continuation/workbuddy-knowledge-answer.jpg)、[验证记录](../reports/assets/2026-11-12-workbuddy-knowledge-continuation/verification.md)、[安装信息](../reports/assets/2026-11-12-workbuddy-knowledge-continuation/installed-app.json)和[用户报告](../reports/2026-11-12-workbuddy-knowledge-continuation.md)。本轮没有提交、切分支、创建 worktree、推送或部署。

## 25. 输入框右键菜单（2026-11-12）

用户反馈输入框鼠标右键没有任何操作。根因是 Electron 主进程只注册了顶部应用菜单，没有监听主窗口的 `context-menu`；Electron 不会自动提供 Chromium 的页面右键菜单。

新增 `apps/desktop-client/electron/context-menu.ts`，在主窗口 `webContents` 上构建中文原生菜单。可编辑区域提供撤销、重做、剪切、复制、粘贴、删除和全选；非编辑区域只在有选区时提供复制和全选。菜单项根据 `editFlags` 和当前选区启用或禁用。

安装版构建号 `20261112132033` 已实际右键验证：菜单出现，全选、复制、清空后粘贴均成功。定向 3 项测试、类型检查、`npm run verify` 的 48 个文件／553 项测试和安装包 smoke 11 项通过。证据见[右键菜单报告](../reports/2026-11-12-input-context-menu.md)与[界面截图](../reports/assets/2026-11-12-input-context-menu/context-menu.jpg)。

## 26. 输入框内模型与思考等级（2026-11-12，R88）

用户要求模型选择和思考等级回到输入框内部，与参考的 Codex 输入区位置保持一致。`ChatView.tsx` 不再在聊天头部渲染模型选择器，而是把同一个 `ModelPicker` 传入 Composer 的右下角操作组；`Composer.tsx` 将该控件排在麦克风和发送按钮之前。`ModelPicker.tsx` 新增 composer 模式，仍在同一个模型胶囊中显示模型名及其原生思考等级，点击后沿用原模型菜单。

思考等级沿用原 `setModel` 更新路径和原生 `effortLevels`。没有可验证等级时，控件保持可见但禁用并显示“思考：默认”，不制造固定档位；旧的不支持值可以显示，但不会被标成已验证。打开模型菜单后仍复用原 provider、账号、模型和思考菜单逻辑。

桌面客户端类型检查、19 个测试文件／305 项测试，以及 ModelPicker 与 ChatView 控件定向 98 项测试通过；统一 Renderer/Host 构建通过。专项 Electron fixture 的 3 项功能检查、渲染器无异常和退出清理通过，浅色与深色截图见[输入框控件报告](../reports/2026-11-12-composer-model-controls.md)。

## 27. 工作空间视觉与过程呈现（2026-11-12，R89）

员工页改为团队目录和员工详情两栏。目录顶部列出“全部员工”和各真实部门及人数，下面只显示当前部门的员工；新建和编辑员工都可填写部门。部门保存继续使用 `bot:<id>` 展示偏好中的 `section`，没有新增部门数据库。未设置部门的员工统一显示为“未分组”，侧栏也使用同一分组名称。实现位于 `apps/desktop-client/renderer/people.tsx`、`apps/desktop-client/shared/employee-directory.ts` 与 `apps/desktop-client/host/projection.ts`。

项目会话不再用成员头像堆叠表示项目，改用首字母与项目文件夹标记组成的稳定方形标识；项目列表复用同一个 `ProjectMark`。实现位于 `apps/desktop-client/renderer/ProjectMark.tsx`、`third_party/openmausbot-ui/src/components/Sidebar.tsx` 与应用内项目列表。

知识库拆为 `knowledge.tsx` 和 `knowledge-presentation.ts`。顶部保留准确总数及最近 60 条限制，工具栏提供当前载入范围的搜索与类型筛选；左侧是紧凑知识索引，右侧默认显示总数、最近样本构成与最近更新，选中卡片后进入 Markdown 阅读、编辑和删除。减少重复一级标题，局部搜索范围继续显式说明。

`TurnPresence` 的头像改为独立静态锚点和小型状态点，并由 `MessagesList`／`Transcript` 插在当前轮最新用户消息之后。真实工具流水仍在其下方，头像不持续呼吸、不做视线追随，也不展示隐藏推理。聊天与群聊共用这一位置规则。

桌面客户端 21 个测试文件、312 项测试通过；根仓 `npm run verify` 为 50 个测试文件、560 项测试通过，边界、许可、架构清单、类型检查同时通过。签名安装包的 `--ui-refinement` 隔离专项为 8 项通过，覆盖项目标识、部门目录、知识概览/阅读器、浅深色、头像在工具流水上方、头像无无限动画、渲染器无异常和退出清理。

最终安装包构建号为 `20261112141825`，`codesign --verify --deep --strict` 通过。旧版构建 `20261112141700` 保存在 `apps/desktop-client/.build/install-backup/Dravion-20261112141700.app`，可恢复。构建与安装信息见 `docs/reports/assets/2026-11-12-desktop-workspace-refinement/installed-app.json`，用户说明见[桌面工作空间视觉报告](../reports/2026-11-12-desktop-workspace-refinement.md)。

本轮没有提交、切分支、创建 worktree、推送或部署。

## 28. 私人 Bot 与浏览器学习链路（2026-11-12，R90）

用户指出左侧不应同时出现 Bot 和员工，Bot 是私人模型入口，不是调用其他员工的调度器。实现给角色增加 `personalAssistant` 身份，桌面员工快照、群成员、@ 候选、任务派单和协作候选统一使用 `assignableEmployees()`；内部仍保留 Bot 的模型与会话能力。Bot 详情不再提供“回答员工”，只显示自己的连接、模型和工作项目。

旧版本给私人 Bot 附带的 `workRouting` 已停止创建，`route_work` 也不会注入。历史遗留路由在点击“立即回答”时清理，解决“按钮显示已处理但消息仍排队”的问题。一次迁移把旧普通员工回答者恢复到私人 `pi-bot`，但保留历史消息、assignment 和知识卡片。

Pi 继续使用自己的模型 API、工具和 native session。CC Switch 只提供当前服务商地址与密钥，模型菜单中的选择不被默认模型覆盖；本次最终请求确认实际模型为 `deepseek-flash`。内置浏览器自动打开在主界面右侧，固定使用隔离的持久分区，关闭页面仍撤权。

浏览器工具改为串行执行，解决 Pi 并行抽帧时第二个调用直接报忙的问题。视频取帧先恢复媒体状态，再以 `requestVideoFrameCallback` 的解码时间戳确认画面；播放推进、缓存跳转或播放结束后仍可继续取后续时间点。跨域媒体无法画入 Canvas 时，Electron 截取已完成 seek 的可见视频区域作为图像证据。

学习汇总仍通过 `<dravion-knowledge>` 交给 Host 单写者入库，新增 `video` 类型说明。模型漏填来源 URL 时，Host 只使用当前用户消息中已经存在的 HTTP(S) 链接补全；不会使用模型生成的“来源”。本地 Electron 夹具的页面暗号为“蓝鲸 47”，视频为 6 秒、深青／灰紫／玫瑰色三段，连续 0.5、2.5、4.5 秒三帧均通过。

根仓 `npm run verify` 通过：50 个测试文件、560 项测试，边界、许可、架构快照和类型检查均通过。桌面客户端 21 个文件、312 项和 Electron fixture 的 13 组检查通过。原生针对性测试通过；完整 `Scripts/test.py` 在 60 秒硬上限到达时仍在运行并被执行器终止，因此不把它记为全量通过。

最终安装版包含工作空间视觉后续构建，严格签名通过。实际安装版确认 Bot 与员工分组分离、点击学习消息会自动打开右侧浏览器，`snapshot` 读取到真实 DOM 和暗号。真实模型最终返回上游 `401 unauthorized client detected`，而同一 native session 的请求模型已确认是 `deepseek-flash`，因此不再构成模型名被覆盖的问题；后续模型回答验收需要修复 CC Switch 当前服务商的 Key/客户端授权。完整说明见[私人 Bot 与浏览器学习报告](../reports/2026-11-12-private-bot-browser-learning.md)。

## 浏览器与弹窗层级修复完成记录（2026-11-12，R82／R59）

用户截图中的“应用”弹窗被右侧网页覆盖。根因是 Electron WebContentsView 独立于主渲染器绘制，普通 CSS z-index 无法把弹窗放到原生网页之上；右栏只同步了位置，没有同步被弹窗遮挡的状态。本项覆盖 UAC08 的浏览器真实页面交互与 UAC10 的关闭清理。

复用 OpenMausBot LocalVmWorkspace 中的检测逻辑，提取为 `src/hooks/use-native-view-obscured.ts`，原 VM 面板与 Dravion BrowserPage 共用。补充 HTML dialog、alertdialog、隐藏属性及整窗模态背景；BrowserController 的 show 命令接收经过 Zod 校验的 obscured 布尔值，统一控制原生视图绘制与 pageVisible。

弹窗打开后保留 WebContentsView、标签、地址和页面内输入，同时撤销旧租约。被遮挡时调整尺寸或新建标签也不能把网页显示到弹窗上方；关闭全部弹窗后恢复显示，不恢复旧授权。真正关闭浏览器仍沿用原来的销毁路径。深色底层背景改用现有主题色。

原安装版曾在“设置弹窗遮挡原生网页”断言上失败。最终采用同一安装位置复验，专项 6 项通过。完整基础 smoke 中的员工头像数量检查改为与宿主快照一致：当前隔离宿主提供 6 名员工，原脚本写死 7 名导致误报；仍检查员工列表非空及每名员工的头像呈现，没有修改产品员工数据。

### 验证与构建

以下检查均已完成；运行型测试限制在现有 60 秒边界内。原生 Release 宿主重新构建完成，构建耗时 222.97 秒；构建时间不属于单元测试执行时间。

| 命令或检查 | 原始结果摘要 |
| --- | --- |
| 根仓库 `npm run verify` | boundaries ok；licenses ok；architecture inventory ok；50 files、560 tests passed，15.70 秒 |
| 桌面 `npm test` 与 `npm run typecheck` | 21 files、312 tests passed，1.33 秒；tsc 退出码 0 |
| `node test/browser-electron.run.mjs` | 13 checks；ok=true；modelsCalled=0 |
| 签名包基础 smoke | 11 checks；passed；进程与 fixture 清理通过 |
| 签名包 `--browser-overlays` | 6 checks；passed |
| `/Applications/Dravion.app` 的 `--browser-overlays` | 6 checks；passed；浅深色、嵌套弹窗、搜索输入、保留页面和退出清理 |

独立签名验证包构建号 `20261112142706`，原生宿主 SHA-256 为 `0eb675e8f5fd63ad8aab507513d92395585a2334d6e5be16c6eca0cda03ca478`。安装位置复验使用构建 `20261112141825`，两份应用的 app.asar SHA-256 均为 `256fb6829bdef1a30da337f6f5a220c05ec3b5dbfee8b45e90bb3ded23272fcb`。签名验证返回 MAC_PACKAGE_VERIFIED。

关键截图、逐项检查、构建摘要与 8 个调试端口关闭记录保存在 [证据目录](../reports/assets/2026-11-12-browser-dialog-layering/)。完整构建及测试日志留在 `apps/desktop-client/.build/browser-overlay-*.log`，随构建目录清理；上述结论与截图已另行保存在仓库中。未以隔离预览宣称真实模型调用或 Windows 实机通过。

面向用户的说明见[修复报告](../reports/2026-11-12-browser-dialog-layering.md)。本轮不新建开发会话，保留既有及并行改动，未提交或切换分支。

## 首页 Bot 圆角验证与并行方案冲突（2026-11-12，R89）

本聊天在用户审阅预览并回复“可以”后实现 Bot 22px、员工行 16px 圆角、浅中性悬浮、略深选中及 150ms 背景过渡。共享 CSS 同时提供状态点外圈颜色；保留焦点轮廓与减少动态效果，删除无人调用的 `rowSurface` 并调整两处既有样式断言。

14:54 的 Renderer/Host 构建成功，Renderer 用时 16.56 秒。随后发现同一仓库另一项正在进行的任务已将 `SidebarTiles.tsx` 改为圆形高亮，并修改 `Sidebar.tsx` 加入工作区导航。本轮未覆盖这些并行改动，当时向用户询问统一方案；用户随后选择第二种圆形高亮，最终记录见本文件“首页 Bot 圆形方案最终确认与验证”，不记为完整安装交付。

### 卡片阶段验证结果

以下记录对应本轮卡片版本，测试执行早于后续并行修改。真实 UI 证据来自共享前端的显式 PortableRuntime fixture，不是原生 Mac 或 Windows 实机验收。

| 检查 | 执行结果 |
| --- | --- |
| `npm test --workspace @dravion/desktop-client` | 21 个文件、312 项通过 |
| 桌面与根仓 `npm run typecheck` | 退出码 0 |
| 根仓测试 | 50 个文件、562 项通过 |
| 架构审计单元测试 | 4 项通过 |
| 边界与许可检查 | 2 个 pack；51 项已登记来源 |
| `npm run verify` | 在 `architecture inventory is stale: docs/architecture/evidence/p0-source-inventory.json` 停止 |
| 上游侧栏三文件定向测试 | 修改前后均为 91 项通过、9 项失败，失败名称一致 |
| `npm run build --workspace @dravion/desktop-client` | Renderer 16.56 秒；Electron Host bundle 成功 |
| 共享前端隔离视觉专项 | 8 组检查通过，正常退出并清理临时数据 |

定向命令为 `npx vitest run --root . --config apps/desktop-client/vite.config.ts third_party/openmausbot-ui/src/components/Sidebar.simple-mode.test.ts third_party/openmausbot-ui/src/components/Sidebar.pinned-circle-threads.test.ts third_party/openmausbot-ui/src/components/SidebarBotListItem.test.ts`。基线通过临时 Vite 插件加载预修改副本，没有回滚用户文件。失败名称与前后计数见 [validation.json](../reports/assets/2026-11-12-sidebar-rounded/validation.json)；另一个 `Sidebar.rows.test.ts` 因未安装 happy-dom 无法启动，没有增加依赖。

视觉专项逐项验证浅深色；22px／16px 圆角与 150ms 背景过渡；已选中员工在 hover 时底色稳定；状态点外圈共用背景变量；键盘焦点 2px；减少动态效果沿用全局 0.01ms 上限；无页面异常；进程退出及 fixture 清理。结果见 [result.json](../reports/assets/2026-11-12-sidebar-rounded/result.json) 与 [CSS 实测记录](../reports/assets/2026-11-12-sidebar-rounded/visual-states.json)。

原生开发启动与新签名包均遇到 `articleScript` 缺失；`npm run build:native --workspace @dravion/desktop-client` 又因 `ProjectTeam.swift` 引用未完成的 `RelayWorkAssignment.projectTeam`、`RelayAgentRequest.projectTeam` 字段失败。本轮没有伪造该字段，也没有修复无关业务代码。截图改用测试构建明确选择既有 PortableRuntime/PortableFixtureRunner，仍加载同一生产 Renderer，Mac 窗口平台没有伪装。

截图 Renderer 的 App 代码块 SHA-256 为 `6c280c59fca7c2e58e6ada0a4d51ed35ff2c57beaecfa91fa9e750e35879e77a`。`validation.json` 保留了证据记录时的源码摘要，明确标出两份组件已被并行修改，未宣称当前共享源码等于截图版本。完整日志与临时验收脚本留在 `apps/desktop-client/.build/sidebar-rounded/`，随构建目录清理；关键证据已复制到仓库。

用户入口为[圆角方案验证报告](../reports/2026-11-12-sidebar-rounded.md)。保留现有分支与所有并行工作，没有提交、创建 worktree、推送或替换 `/Applications/Dravion.app`。

## Bot 主动使用技能与重复工作自动化（2026-11-12，R40／R74／R85／R86／R90）

本轮补齐 Pi Bot 的本地技能发现与按需读取，复用原有 `dravion_capabilities` 的 list／describe、Pi Agent Loop、沙箱与工具回执，没有新增执行引擎。共享执行指令要求根据任务选择技能、实际调用工具、验证结果；重复且规则明确的操作优先变成可复用脚本或现有工作流，后续运行不逐项、逐轮调用模型。

### 实现记录

`RelayLocalSkills` 扫描已安装的 Codex、Agents、Claude、DSH、WorkBuddy 用户技能目录，规范化路径去重，排除已停用及仅允许显式调用的条目。开始调用时只注入最多约 1,200 token 的摘要，正文按需读取；技能文件最多 256,000 字节，超过 28,000 字节时通过显式文件读取加载完整正文。插件缓存不属于已安装目录。

正文与 `agents/openai.yaml` 策略共同参与版本指纹。读取时重新校验目录、版本和策略，Pi 原生会话复用时检查目录指纹；变化后启动新会话，继续使用宿主已有的有界任务背景。资源目录加入 Seatbelt 只读范围，目录外文件和技能源码写入继续被拒绝。Pi 通过 `--append-system-prompt` 接收角色指令。

轨迹区分目录查询、正文加载、长正文位置和实际文件读取。修复 Pi 结束回执省略 arguments 时丢失技能分类的问题，并保留模型原生 `stopReason=error`／`errorMessage`，使 HTTP 401 不再被替换成“没有返回最终正文”。原则同时写入根 AGENTS、开发准则、调度规则、需求与桌面规则。

### 验证记录

最终验证结果如下。原生测试按互不重叠的筛选分组，每个测试进程组保持 60 秒硬截止；最初单次运行到时终止，未提高上限。完整数量通过实际编译产物的测试列表核对，针对性测试不另加到总数。

| 验证 | 实际结果 |
| --- | --- |
| `npm run verify` | 567 项测试、边界、许可、架构审计和类型检查通过；测试 19.97 秒 |
| 桌面前端 | 319 项测试通过；类型检查通过；Renderer 17.11 秒构建完成，Electron Host bundle 成功 |
| 原生针对性验证 | 62 项、6 个 suite，通过；11.715 秒 |
| 调度原生用例 | 86 项通过；17.285 秒 |
| 受限执行基准 | 9 项通过；27.420 秒 |
| 其余原生用例 | 873 项通过：Bridge 23、界面 113、Core 731、浏览器 6；最长目标 42.748 秒 |
| 原生宿主构建 | `DravionDesktopHost` 成功；49.72 秒 |
| Electron 技能轨迹回放 | 浅深色、技能正文展开、结果回读、无页面异常、退出及清理通过 |
| 本机已安装技能 | 原生只读扫描发现 27 份，diagnostics 为空 |
| 当前在线 Bot 模型 | `deepseek-flash` 返回 HTTP 401：`unauthorized client detected`，在线自主选择验收未通过 |

关键新增用例包括 `pinnedPiDiscoversLocalSkillRunsItsScriptAndVerifiesTheFileThroughProviders`、`detailRechecksRevisionPolicyAndFolderIdentity`、`explicitOnlyPoliciesCannotBeBypassedWithQuotedKeysOrWhitespace`、`largeInstalledSkillsRemainDiscoverableAndRequireAnExplicitFileRead`、`skillResourcesAreReadableButCannotBeModifiedOrEscapeThroughLinks`、`skillsUseActualToolReceiptsAndKeepFailureState` 和 `nativeModelErrorIsNotReplacedByEmptyOrPartialSuccess`。

原生完整清单为 968 项：[测试标识](../reports/assets/2026-11-12-bot-skill-autonomy/native-test-identifiers.txt)。[验证记录](../reports/assets/2026-11-12-bot-skill-autonomy/verification.txt)保存精确命令和结果；[针对性输出](../reports/assets/2026-11-12-bot-skill-autonomy/targeted-test-results.txt)保留关键用例名称。[构建及源码指纹](../reports/assets/2026-11-12-bot-skill-autonomy/verified-files.json)用于核对本次共享工作区的验收版本。

Pi 协议用例使用真实 1.5.2 进程、真实 MCP 和 Seatbelt，模型端为确定性的本地测试服务。5 次模型响应驱动目录、正文、脚本和文件回读四次实际工具调用，未用技能正文不进入上下文；[原始工具回执](../reports/assets/2026-11-12-bot-skill-autonomy/pi-tool-loop.json)记录输出 `ALPHA`、`BETA`。这不是在线模型自主选择的证据。

在线 smoke 复用保存的 Bot 模型和 CC Switch 配置，仅操作隔离文本文件，没有更改正式聊天或账号。服务商 401 回执见 [真实模型结果](../reports/assets/2026-11-12-bot-skill-autonomy/real-model-evidence.json)。Claude／Codex 的自动技能选择核对官方文档；DSH 的有效 headless 配置确认 `skill`、`tool-skill` 启用且无 patch 缺失警告，其余接入边界见 [执行器核对](../reports/assets/2026-11-12-bot-skill-autonomy/executor-audit.json)。

用户入口为 [Bot 技能与自动化报告](../reports/2026-11-12-bot-skill-autonomy.md)。截图和摘要全部存入同名 assets 目录；完整临时日志在 `platforms/desktop/.build/skill-autonomy-verify/`，随构建目录清理。本轮保留工作区及并行改动，没有提交、推送或替换已安装应用。

交付时再次核对 `verified-files.json`：原生宿主、Electron Host 和本轮关键源码匹配；Renderer 的 `index.html` 已被并行构建更新。截图仍只证明所记录版本的界面，未将后生成的前端构建冒充为同一次验收。

用户随后询问两种方案有什么差别，补充同头像、同员工行的并排交互预览，该预览步骤没有修改产品代码。卡片高亮为 78×92px、22px 圆角，圆形高亮为头像外围 68×68px、50% 圆角；两边员工行均为 16px。悬浮／选中、浅深色、8 个嵌入头像解码、320px 无横向溢出、减少动态效果及页面无异常共 9 组检查通过，独立浏览器已关闭。对比图见 [comparison-selected-light.png](../reports/assets/2026-11-12-sidebar-rounded/comparison-selected-light.png)，原始检查见 [comparison-validation.json](../reports/assets/2026-11-12-sidebar-rounded/comparison-validation.json)；用户现已选择第二种圆形高亮。

## 首页 Bot 圆形方案最终确认与验证（2026-11-12，R92 修订 R89）

用户查看并排对比后明确回复“选第二个”，最终采用头像外围圆形高亮。保留 R92 的员工／项目群聊导航，Bot 磁贴仍为 78×92px、头像 56px，头像外围高亮为 68×68px、50% 圆角，名字在圆形外；员工行 16px 圆角，过渡统一为 170ms。

清理 `third_party/openmausbot-ui/src/styles.css` 中旧 22px 卡片、重复的圆角和减少动态规则，只保留员工底色及状态点变量。`apps/desktop-client/renderer/sidebar-workspace.css` 统一管理形状与过渡，Bot 背景和状态点使用同一 `--tile`。新增 `shares the Bot highlight color with its status rings` 回归，保留其它任务的组件、导航和业务改动；补丁清单仅更新本轮 `src/styles.css` 摘要。

### 最终验证结果

以下为第二种方案的本轮检查，单元测试命令设置 60 秒硬超时，Electron 专项也有 60 秒上限。完整命令、退出码、源码与构建摘要见 [validation.json](../reports/assets/2026-11-12-sidebar-rounded/circle/validation.json)。

| 检查 | 执行结果 |
| --- | --- |
| `npm run test:sidebar --workspace @dravion/desktop-client` | 1 个文件、27 项通过；进程用时 1.85 秒 |
| `npm test --workspace @dravion/desktop-client` | 21 个文件、319 项通过；进程用时 1.15 秒 |
| `npm run typecheck --workspace @dravion/desktop-client` | 退出码 0；1.69 秒 |
| `npm run verify` | 完整入口退出码 0；28.81 秒 |
| 边界、许可与架构清单 | 2 个 pack、51 项来源、60 个路由、88 个 Zod schema；均通过 |
| 架构审计测试、根仓类型检查与测试 | 4 项审计测试通过；类型检查通过；50 个文件、568 项测试通过 |
| 独立 Renderer 构建 | 17.81 秒；保留既有 chunk 大小与第三方注解警告 |
| 显式 PortableRuntime Electron 界面专项 | 9 组检查通过；窗口退出，数据与缓存清理通过 |

第一次尝试通过通用 Vite 配置运行侧栏测试时缺少 jsdom，未记为通过；随后复用已经提供的 `test:sidebar` 专用入口与 happy-dom，27 项通过，本聊天没有增装依赖。完整检查首次误扫 `.build/sidebar-rounded/final-renderer` 下的生成文件；移入已有 `dist` 排除目录后重跑通过，没有修改校验器或刷新无关架构基线。

### 最终界面证据与清理

截图使用真实共享 React Renderer，加显式 PortableRuntime/PortableFixtureRunner 测试宿主；没有读取正式用户数据、调用真实模型或伪装 Mac 原生宿主。两次运行均确认 68px 圆形、透明外磁贴、16px 员工行、170ms 过渡、选中 hover 稳定、状态点颜色一致、Bot 圆形键盘焦点与员工 2px 焦点、减少动态效果不超过 0.01ms、无页面异常和退出清理。

逐项结果见 [result.json](../reports/assets/2026-11-12-sidebar-rounded/circle/result.json)，CSS 实测见 [visual-states.json](../reports/assets/2026-11-12-sidebar-rounded/circle/visual-states.json)，浅深色实图见 [sidebar-light-dark.png](../reports/assets/2026-11-12-sidebar-rounded/circle/sidebar-light-dark.png)。调试端口 60431、60965 均返回连接拒绝，隔离进程正常退出，临时业务数据和 Chromium 缓存已删除。

截图 App 代码块 SHA-256 为 `86817f8bb43301d48c6071e8528537ed5982b2b3cf30e21563ac076aa28696b6`，共享样式 `src/styles.css` 为 `114aefbaaf6900286ea5994412b2007eea6aa2fa91a6a24289e01b0ec9921403`。关键证据已复制进仓库；完整日志与临时测试工具留在 `apps/desktop-client/.build/sidebar-rounded/`，随构建目录清理。

用户入口为[最终方案报告](../reports/2026-11-12-sidebar-rounded.md)。保留现有分支和并行改动，没有提交、推送、创建 worktree 或替换 `/Applications/Dravion.app`；此结果不作为原生安装或 Windows 实机验收。

## Bot 头像边缘贴合修复（2026-11-12，R92）

用户反馈头像边缘仍有空隙。根因是 56px 头像配了 `inset: -6px` 的 68px 圆形背景，同时品牌／角色头像还保留独立圆角底板。仅在 `apps/desktop-client/renderer/sidebar-workspace.css` 将背景改为零 inset、56px 同尺寸圆形，移除 Bot 局部底板，使用零偏移 outline 保留贴边焦点；按钮不新增 overflow 裁切，头像资源、内容尺寸、员工行和全局头像文件均未修改。

### 回归与构建

先更新几何断言并新增 `keeps one flush circular surface behind Bot artwork without clipping status badges`，旧样式下两项失败、26 项通过。修复后侧栏 28 项通过；另一项任务追加项目卡片测试后保留其改动，再次执行侧栏专项为 36 项通过。各测试命令均设置 60 秒硬超时。

| 检查 | 结果 |
| --- | --- |
| `npm run test:sidebar --workspace @dravion/desktop-client` | 最终 36 项通过；1.89 秒 |
| `npm test --workspace @dravion/desktop-client` | 21 个文件、320 项通过；1.25 秒 |
| 桌面类型检查 | 退出码 0；1.77 秒 |
| `npm run verify` | 完整入口通过；19.58 秒；含 568 项根仓测试、4 项架构审计测试及类型、边界、许可、架构清单检查 |
| 独立 Renderer 构建 | 17.46 秒；保留既有 chunk 大小警告 |
| 显式 PortableRuntime Electron 专项 | 10 组检查通过，退出和临时数据清理通过 |

### 界面与清理证据

真实共享 React Renderer 实测确认高亮和头像均为 56px、四边 inset 为 0、outline-offset 为 0、局部底板透明、按钮 overflow 可见，员工头像原有底色与 16px 行圆角不变。浅深色、170ms 过渡、已选中项悬浮稳定、状态点同色、可见键盘焦点和减少动态效果均通过。该证据使用临时 fixture，不证明 Mac 原生或 Windows 实机安装可用。

修复前后图见 [avatar-before-after.png](../reports/assets/2026-11-12-avatar-edge-gap/avatar-before-after.png)，实测尺寸见 [visual-states.json](../reports/assets/2026-11-12-avatar-edge-gap/visual-states.json)，逐项检查见 [result.json](../reports/assets/2026-11-12-avatar-edge-gap/result.json)。调试端口 49378 已确认连接拒绝，隔离窗口正常退出，业务数据与 Chromium 缓存均已删除。

本轮侧栏样式 SHA-256 为 `7c3ca4331412a191b469625c17b3a4b912058535910c27eca45ba334882e7158`，截图 App 代码块为 `695e642085a6d9c95151078e83edfd4a6c775d190e3e900e94c2a59e2a2665bc`。命令、退出码、回归前后计数和并行改动范围见 [validation.json](../reports/assets/2026-11-12-avatar-edge-gap/validation.json)；完整临时日志留在 `apps/desktop-client/.build/sidebar-rounded/edge-gap-*`，关键证据已复制进仓库。

面向用户的入口为[头像边缘修复报告](../reports/2026-11-12-avatar-edge-gap.md)。未提交、推送、切换分支、创建 worktree 或替换安装版；并行的项目卡片测试及业务改动完整保留。

## 圆形 Bot 与受控项目群协作完成记录（2026-11-12，R92／ADR-067）

用户本轮确认私人 Bot 是主要入口，每个员工都能主动为当前用户任务建项目群并邀请同事；二级导航为“员工／项目群聊”，不是部门。R89 的早期 22px 外框与部门导航由本轮确认修订，保留圆形头像背景、名字和 16px 员工行。这里是 Mac 原生宿主与签名包验证，不以早期 Portable fixture 替代。

### 实现与约束

`ProjectTeam.swift` 在既有 Channel、assignment、ConversationRouting 与 RelayWorkPolicy 上实现受控提案，事务中创建群、成员和分工。私人 Bot 不进入普通员工列表，不重开旧 route／route_work；本轮 project_team 使用现有 capability lease，非 MCP 连接使用明确提供的输出协议，二者共用严格参数与 attempt 校验。

协作继承已冻结的工作项目及权限，最多两名协作者、四次托管执行调用。原负责人释放项目后子分工执行，全部结束后只建立一个稳定 ID 的汇总调用；私人批次背景不复制给协作者。禁止递归来源、混派、改提案扩充调用与全员广播。停止先保存门控，再取消实际归属的调用，未知外部执行继续保留保护。

`DesktopAuthority` 投影共享设置、原任务状态与原回复用量，`Commands` 提供设置和停止；缺失 token 单列，不新建账本或声称精确 token 硬限。前端集中映射私人身份的群成员、负责人、消息作者和显式 @，旧宿主不伪造 projectTeam 能力。

侧栏复用 Sidebar、SidebarTiles 和现有会话选择，页签不清除草稿。实机暴露私人 Bot 缺少上游 chief/defaultBot 标签时退回普通置顶行，现按真实 assistant 身份提取顶部入口；既有员工分组、置顶与头像工作反馈保留。旧页面的“部门”文案改为员工分组，不迁移或删除数据。

### 自动化与真实窗口结果

以下结果均来自本轮实际执行；原生测试进程组与根验证分别受 60 秒硬上限保护，编译不计入测试时间。原生专项不代表全部原生 suite。

| 命令或场景 | 原始结果 |
| --- | --- |
| 根仓库 npm run verify | 50 files、567 tests passed，15.27 秒；边界、许可、架构审计与类型检查通过 |
| 桌面 npm test | 21 files、319 tests passed，0.867 秒 |
| 桌面 npm run test:sidebar | 26 tests passed，2.67 秒；真实私人身份、旧偏好、工作反馈、草稿、深链、搜索和键盘 |
| 桌面 npm run typecheck | tsc 退出码 0 |
| 原生 Scripts/test.py --locked --filter | 74 tests in 5 suites passed，9.907 秒 |
| 签名包 --project-team | 9 checks passed；packaged=true、fixture=true、usedRealModel=false |
| 同一签名包 --ui-refinement | 8 checks passed；项目标识、员工分组、知识库与过程头像回归 |
| vendor 当前摘要 | 37 项修改／新增条目全部匹配，source-manifest.json 保持原始内容 |

原生过滤表达式为 `ProjectTeamTests|ConversationRoutingTests|PersonalAssistantTests|AssistantInboxTests|CapabilityDiscoveryTests`。覆盖普通员工与私人 Bot、真实入队、唯一汇总、批次隔离、冻结权限、允许名单、幂等、调用预算、递归拒绝、停止、未知保护、无广播、显式声明以及真正 HTTP 的 schema／lease 撤销。此前更早的并行技能目录测试失败未沿用为现状，本轮五个 suite 已全部通过。

签名包正常样例 `asg-16786227-7FDC-485D-9651-212151290809` 完成，callsUsed=3、maximumCalls=4、summaryCount=1；停止样例 `asg-02FE8D37-C865-4B95-8451-2AE493CF05A0` 为 cancelled，callsUsed=2、summaryCount=0，协作者实际停止，active=false。不是靠隐藏控件或模拟 API 返回成功。

圆形 Bot 外磁贴背景为透明，头像高亮 border-radius=50%，员工行 border-radius=16px。浅色、深色和 980×760 窗口截图已逐张核对，减少动态效果保留原全局不超过 0.01ms 的上限。两组 smoke 均无 renderer exception，正常退出并清理 fixture；调试端口 60776、61455 经 lsof 确认无监听，本轮启动的窗口及进程没有遗留。

### 构建与交付证据

原生 Release 构建成功，首次用时 225.93 秒。完整打包两次在桥接组件的构建记录一致性检查明确失败，原因是并行会话写入同一记录；未更改检查或覆盖并发源码。原生构建完成后，从 build-macos-bridges、prepare-pi-sidecar、前端／Host build、prepare-resources 到 electron-builder 顺序续跑成功。

产物是 `apps/desktop-client/.build/project-team-package/mac-arm64/Dravion.app`，构建号 `20261112155434`，二次运行签名检查返回 MAC_PACKAGE_VERIFIED。app.asar SHA-256 为 `ffd076205c1818d9a067647ae5f8697f719858a7ece7cdc1d04bb4934211f100`，原生宿主 SHA-256 为 `891b0a550b68669703ab054c0a928b83b7cf3b30403a75c21c271060766871d3`。开发签名有效，未公证，未替换安装版。

关键日志、签名结果、源码摘要、原生快照、逐项检查和截图均在 [证据目录](../reports/assets/2026-11-12-project-team-navigation/)。其中 validation.json 记录签名包、分工结果、端口清理与相关源码哈希；原始临时编译日志在 `/tmp/dravion-project-team-*.log`，随系统清理，不作为唯一证据。

报告为[项目群聊与圆形 Bot 入口](../reports/2026-11-12-project-team-navigation.md)。Mac 已接入，Windows 主动协作与真实模型选人质量未验证，不宣称 token 节省比例。保留 `desktop/scheduler-visuals` 分支和所有并行改动，没有提交、创建分支、创建 worktree、推送或操作真实用户数据。

## 项目卡片整块点击与安装完成记录（2026-11-12，R65／R66／R82）

用户要求先修复项目整块卡片不能收起、展开的问题，再替换安装版。本轮复用 `GroupListItem`、`useSearchDisclosure` 和既有 macOS 打包、Electron 隔离验收流程，没有创建新的选择状态或执行引擎。

### 修改与回归

原卡片主体只 dispatch select，只有左侧箭头切换子列表。主体现在与箭头共用切换函数，处理本次显式选中与自动展开 effect 的顺序，避免从其他会话切入时立即把主动收起覆盖。原生按钮提供 aria-expanded，键盘、鼠标共用一条处理路径；内部操作继续作为独立兄弟按钮，原子任务选择不变。

新增 8 项 DOM 回归，覆盖卡片主体、图标、标题的连续点击，未选中但已展开的项目，刷新与外部选择，独立菜单／新建操作，以及图标栏、单线程和私聊边界。新增 `smoke-project-card.mjs` 并接入 `smoke-electron.mjs --project-card`，复用临时 fixture、动态调试端口与 60 秒硬截止。

| 实际命令或场景 | 原始结果 |
| --- | --- |
| `npm run test:sidebar --workspace @dravion/desktop-client` | 36 tests passed，1.45 秒 |
| `npm run test --workspace @dravion/desktop-client` | 21 files、320 tests passed，0.813 秒 |
| `npm run typecheck --workspace @dravion/desktop-client` | tsc 退出码 0 |
| `npm run verify` | 50 files、568 tests passed，测试阶段 16.17 秒；全部前置检查通过 |
| `npm run package:mac --workspace @dravion/desktop-client` | 原生 Release、桥接、Pi、Renderer、Host、资源和签名全部通过；MAC_PACKAGE_VERIFIED |
| 开发产物／签名包／安装位置 `--project-card` | 每次 7 checks passed，24 次展开状态核对，浅深色截图通过 |
| 新签名包 `--bot-skills` | 5 checks passed，四条真实 Pi 回执通过原生宿主回放并保持调用关联 |

首次根验证指出架构清单过期，按既有 `npm run architecture:snapshot` 刷新后完整入口通过，清单为 60 条路由、88 个 Zod schema。没有跳过或放宽检查。关键原始结论在[validation.txt](../reports/assets/2026-11-12-project-card-toggle/validation.txt)，完整临时日志在 `.build/project-card-toggle/`，后者不作为唯一证据。

### 安装、身份与清理

签名包版本为 0.1.0，构建号 `20261112162117`，已经替换 `/Applications/Dravion.app`。旧构建 `20261112160139` 保存在 `apps/desktop-client/release/previous/Dravion-20261112160139-20261112162546.app`。安装前后严格签名验证通过，安装器没有修改数据目录。

验收包与安装包的 app.asar SHA-256 均为 `dc930c48870bcfa793da17fe8b3828096bc6d0873ddc8d542df780a2a8c6b9a2`；原生宿主均为 `55fe16134ce5e193b9c55cf6d9d94c101b64378a4eefadb4570d4c23b3977d27`。2594 份构建输入源码在打包前后保持一致；Sidebar.tsx 当前摘要为 `0f3ba7463955c2905fe6ae98dbaf6474683d96b592f31b7dde5f104d8a71fb75`，vendor patch-manifest 已同步，原始导入摘要保持不变。

安装位置复验使用临时数据，未向日常聊天发送测试消息。随后在 16:28:23（Asia/Shanghai）正常重开日常应用，主程序 PID 9138、其原生宿主 PID 9146 均在运行，未携带调试参数。测试端口 51398、52456、52599、53101 全部连接拒绝，四组隔离进程正常退出并清理临时业务数据与缓存；用户日常浏览器没有被操作。

安装、源码核对、逐次点击和清理 JSON 与四种卡片状态截图保存在[本轮证据目录](../reports/assets/2026-11-12-project-card-toggle/)。报告为[项目卡片整块点击与安装版更新](../reports/2026-11-12-project-card-toggle.md)。包内包含前轮 Bot 技能接入；此次只回放真实工具回执，没有重新验证在线模型或 Windows 实机。保留全部并行改动，没有提交、推送、创建分支或工作树。

## GitHub 连接扩展完成记录（2026-11-12，R94／ADR-068）

连接扩展新增 GitHub App Device Flow、Keychain 令牌、仓库与员工范围校验、受控读取以及 Issue／PR 待确认写入。Mac 复用 RelayCore connected-app lease；Windows 不声明接入。GitHub App `Dravionbot` 已由用户确认创建，App ID `5727573`、公开 Client ID `Iv23lijyDLtGTufb4aPe`，只安装到当前账号和 `cDragonFly69/Dravion`。

### 实现与边界

公共 Client ID 默认从 `apps/desktop-client/config/github-app.json` 进入构建资源，`DRAVION_GITHUB_CLIENT_ID` 可临时覆盖。Client Secret、Private Key 和用户令牌不进入前端、日志或仓库；用户提供的私钥没有被读取或使用。Device Flow 的用户令牌与 refresh token 只保存在钥匙串；401、刷新中断和可能轮换的 refresh token 使连接重新授权，不重试旧凭据。断开连接删除本地令牌并取消 pending，但 GitHub 端 App 安装要在 GitHub 设置中移除。

连接按仓库集合和 Bot／员工授权。宿主核对 App 安装、暂停状态、仓库范围以及 Contents、Issues、Pull requests 权限。读取工具只返回最多 30 项和 120 KB 文本，并把 GitHub 正文标记为 untrusted。写入工具不能直接 PUT GitHub：它只创建绑定员工、会话和 revision 的待确认提案，用户核对完整 Issue／PR 内容后才允许一次 POST。首版不推送、合并或删除；相同提案、并发确认和 unknown 结果都不会自动重放。

### 验证与证据

GitHub 原生 20 项测试通过，覆盖授权等待与 slow_down、错误码、未安装仓库和缺失权限、Issue／PR 精确 payload、403／422／500、超时、外部结果链接、跨会话隔离、并发刷新、并发确认、重启 unknown 和严格参数。客户端连接 UI 12 项通过，Electron 隔离验收 6 组通过；浅色、深色、窄窗口、授权码、待确认 Issue／PR、unknown 和退出清理均无 renderer exception。

实际命令与原始结果：

| 检查 | 结果 |
| --- | --- |
| 原生 `swift test --filter GitHubConnectorTests` | 20 tests、1 suite 通过；进程 0.142 秒 |
| 桌面 `npm run test:connectors` | 2 files、12 tests 通过 |
| Electron `--github-connector` | 6 checks 通过；fixture=true、usedRealModel=false、正常退出并清理 |
| GitHub App 配置 | Device Flow 开启、Webhook 关闭、Redirect URI 为空；Contents read、Issues write、Pull requests write、Metadata read |
| App 安装 | installation `181225543`；当前账号、Only select repositories、仅 `cDragonFly69/Dravion` |
| 真实 Device Flow | 账号 `@cDragonFly69` 授权成功；构建 `20261112195641` 写入 Keychain，`needsAuthorization=false` |
| 真实只读 | Bot 调用 `github_read` 读取 `README.md`；blob SHA `80b737f91cf29fbc3c414bbca45ab905bd911f17`，首行 `# Dravion` |
| 写入审批 | `github_propose_write` 生成 pending Issue 提案；随后拒绝为 `rejected`，GitHub Issue 搜索为 0，没有远端测试记录 |

最终签名包构建号 `20261112195641` 已安装，签名有效；上一版 `20261112194150` 保留为可恢复备份。公开 Client ID 已固定到 `apps/desktop-client/config/github-app.json`，不再依赖手工环境变量。用户提供的 GitHub App Private Key 没有被读取或使用。

关键截图、真实连接结果、ARIA、逐项结果和测试日志保存在[GitHub 连接证据目录](../reports/assets/2026-11-12-github-connector/)。面向用户的说明和配置步骤见[GitHub 连接扩展报告](../reports/2026-11-12-github-connector.md)。真实授权的读取链路已验收；真实批准的 Issue／PR 写入没有执行，测试提案已拒绝且远端无残留。

### 原生连接弹窗关闭命中修复

用户在安装版反馈右上角 X 点不了。复现发现按钮的 React handler 正常，辅助功能动作也能关闭；失败发生在原生鼠标命中层。连接面板使用 HTML `<dialog>`，而共享拖拽区选择器只匹配显式 `[role="dialog"]`。`<dialog>` 的隐式角色不会命中属性选择器，导致位于窗口顶部 52px 内的 X 仍被 `-webkit-app-region: drag` 吞掉。

修复在 `third_party/openmausbot-ui/src/styles.css` 将原生 `dialog` 加入统一 no-drag 边界，不改按钮事件或增加关闭旁路。`window-drag-regions.test.ts` 新增原生 dialog 元素用例，先确认旧选择器失败、修复后 16 项通过。连接界面冒烟也改为通过鼠标中心坐标关闭，而不是依赖元素默认点击。

构建号 `20261112194150` 已安装，签名有效；上一版 `20261112184644` 保留备份。安装后用真实鼠标坐标点击 X，连接扩展消失并返回“连接应用”和聊天输入框。根仓 `npm run verify` 为 51 个文件、576 项测试通过。报告见[连接扩展关闭按钮修复](../reports/2026-11-12-dialog-close-drag-region.md)。

## 原生思考等级崩溃修复与续作安装（2026-11-12，R88／R93）

最终重建发现，模型菜单选择第二个 CC Switch 供应商并应用 `ultra` 后，整页进入错误边界。根因不是保存失败，而是 `effortLabel` 把任意原生等级拼成 i18n 键；本地词典没有 `model.effort.ultra`，翻译函数随后读取 `undefined.includes` 并抛错。原生等级本来允许客户端扩展，不能把它收窄成固定档位。

修复在 `third_party/openmausbot-ui/src/components/ModelPicker.tsx` 集中判断已知等级：有本地翻译时才查询词典，其他合法原生值原样显示。新增回归渲染未在词典中的 `ultra`，同时断言触发按钮和帮助文本仍显示该值。没有折算成 `high`、没有修改已保存配置，也没有改变实际调用参数。

冒烟脚本同时补充失败诊断：页面异常、console error、原验证错误和焦点状态会写入仓库输出目录，后续不再只剩一条 locator 超时。此次修复前截图与诊断保存在[证据目录](../reports/assets/2026-11-12-composer-unknown-effort-fix/)。

### 验证、签名包与安装

| 检查 | 实际结果 |
| --- | --- |
| ModelPicker 定向测试 | 1 file、39 tests passed；包含未知 `ultra` 等级回归 |
| 桌面客户端测试 | 22 files、328 tests passed |
| 根仓库 `npm run verify` | 51 files、576 tests passed；边界、许可、架构清单、类型检查通过 |
| 签名包输入框专项 | 7 checks passed；packaged=true、fixture=true、usedRealModel=false |
| 签名包 GitHub 连接界面 | 6 checks passed；packaged=true、fixture=true |
| 签名包员工／项目页面回归 | 8 checks passed |
| 签名包项目群协作回归 | 9 checks passed |

签名包构建号 `20261112184644`，深度签名校验有效，未公证。安装后 app.asar SHA-256 为 `ffc39f89723d77cc73aa4f3a73f8f08e5eae956eeb601ff585d3ed43957fc7fa`，原生宿主为 `7aac9d282db3292503aa777585f84d19f4b401488e0ee9f2e8a8995e7dc518a8`。旧版 `20261112162117` 备份在 `apps/desktop-client/release/previous/Dravion-20261112162117-20261112184644.app`。

安装前后没有正在执行的任务。日常应用和原生宿主已正常重启，未携带调试参数；安装包构建时没有公开 GitHub Client ID，因此 GitHub 卡片明确禁用连接，不宣称真实授权可用。报告见[原生思考等级与桌面续作修复](../reports/2026-11-12-composer-unknown-effort-fix.md)。

## 思考等级死锁与未接入入口提示（2026-11-12，R93／R94）

截图里的两处问题同一轮修完：一是任务会话失败卡片没有任何可操作入口，二是原版未接入入口用红色失败横幅显示。

死锁的成因在两层。原生 `retryChat` 拒绝 `task:<runID>` 会话中的直接问答，理由是该会话已有 `taskChatRunID`，于是历史失败即使等级改回默认也无法重试；界面上又没有任何地方能改回等级，因为失败卡片只是结果投影，不写配置。修复分三步：`WorkforceHost.retryChat` 允许直接问答重试一次，仍要求最新用户消息、可重试的失败回复、没有开放中的调用；宿主新增 `POST /api/threads/:id/effort-repair`，只把该员工的等级设为 `default`，把原值返回给界面；`EffortRepairNotice` 在群聊、任务会话和私聊的错误横幅之后挂载，先说明哪条等级挡住了这次回答，改完再提供一次重发。

不制造新死锁的约束放进 `Persistence.saveConnection`：连接类型改成无法验证等级的类型（API、OpenCode、DeepSeek Harness、WorkBuddy、豆包、Pi）时，若还有员工挂着非默认等级，保存被拒绝并点名员工。等级永远只被取消，不被折算。

提示层级：`state/chat-error.ts` 增加 `isUnimplementedEntry`，`state/store.tsx` 让 501／`NOT_IMPLEMENTED` 走 `kind: "note"` 的中性提示（20 秒自动消失），真实失败仍走红色横幅。顺带修正群组重试把群 id 当员工 id 的传参。

### 验证与安装

| 检查 | 实际结果 |
| --- | --- |
| 原生 `TaskChat\|ReasoningEffort` | 3 suites、32 tests passed |
| 原生整包 | 102 suites passed；10 个需嵌套 `sandbox-exec` 的套件因机器限制失败 |
| 桌面提示与 501 判定 | 12 tests passed |
| 桌面宿主路由 | 69 tests passed |
| 桌面客户端全量 | 348 tests passed |
| 根仓库 `npm run verify` | 55 files、596 tests passed；边界、许可、架构、`tsc -b` 通过 |

签名包构建号 `20261112225540`，深度签名校验有效，未公证。安装版 `app.asar` SHA-256 为 `ea1932027edac4c0e0c3d7c383ed470bee4297f5f8deba6126f5eb94d5708eda`；旧版 `20261112223319` 备份在 `apps/desktop-client/release/previous/Dravion-20261112223319-20261112225540.app`。安装后以真实数据目录启动过一次，主进程与原生宿主正常。

本轮没有安装版界面截图：安装版直接启动时 Electron 自身的沙箱初始化被本机拒绝，隔离冒烟连不上页面；打包时 `prepare-resources` 也被本机的批量删除守卫中断一次，重跑即通过。`scripts/build-native.mjs` 增加了与 `Scripts/test.py`、`Scripts/bundle.py` 一致的 `DRAVION_SWIFTPM_DISABLE_SANDBOX` 开关，默认行为不变。报告见[思考等级死锁与未接入入口提示](../reports/2026-11-12-effort-level-deadlock.md)。

## 公开阶段说明、文字扫光与生成文件预览完成记录（2026-11-13）

本次完成 WorkBuddy 分享续作及用户随后要求的执行过程扫光，细化 R27／R53／R55／R82／R89／R93。Mac 签名包已安装，私人 Bot 按用户已选方案改用 DeepSeek Harness；报告与仓库证据见[执行过程与文件预览报告](../reports/2026-11-13-workbuddy-progress-preview.md)。

### 实现与根因

公开的 `phase: commentary` 事件投影为有稳定 ID 的独立消息，按原顺序与工具步骤交错；最终正文仅采用最终回复及兼容的无 phase 正文。`WorkforceProgress.finishing` 保留公开说明，`PublicProgressRow` 和未结束的 `ToolActivity` 复用已有 `ShimmerLabel`。只在当前公开步骤执行时扫光，完成、失败或中断后停止，不投影私有 analysis。原有减少动态效果、窗口失焦和离屏门控继续生效。

生成文件统一使用 `shared/artifacts.ts` 的路径、类型和 revision。Pi 写入的开始参数与同 ID 成功结果配对，原生图片回执与文件回执固定成功时的解析路径；删除事件不复活旧文件。宿主按请求的具体会话查回执，再检查 revision、冻结路径、O_NOFOLLOW 与 dev/ino；读取上限为 8 MB，返回 no-store、nosniff 与 sandbox 头，不把任意正文路径当授权。

macOS Foundation 会把 `/private/tmp`、`/private/var` 简写为 `/tmp`、`/var`，Node realpath 则保留完整路径，最初导致真实预览 403。修复仅规范化系统 `/tmp`、`/var`、`/etc` 别名，仍拒绝成功回执后被替换的任意 symlink。设置对话框的 Esc 先由当前模态层处理，避免同时关闭其下的文件预览。

首个签名包验收发现另一处确定的状态竞态：`botPatched` 保留本地选中的 threadId，却无条件合并背景会话的文件列表，随后原会话刷新会把历史文件当新版本弹出。回归先复现 3 项失败，再在原 `store.tsx` 与 `room-frames.ts` 边界让文件随所属会话更新；完整切换响应同时替换 threadId 和文件列表，迟到背景通知不覆盖当前文件。没有用等待时间或忽略断言掩盖问题。

四个回归用例为 `does not attach a background conversation's files before its switch response arrives`、`does not forget viewed revisions when a late frame from another conversation arrives`、`clears deleted files when the announcement belongs to the shown conversation`、`preserves a room's files when a stale announcement has no transcript for its other thread`，修复后全部通过。

### 验证命令与结果

所有单元测试使用 60 秒进程上限，Electron 验收入口也有 60 秒硬截止。下表按各运行器单独统计，不将重叠范围相加；结论行原文已保存为 [test-results.txt](../reports/assets/2026-11-13-workbuddy-progress-preview/test-results.txt)。

| 命令或范围 | 最终结果 |
| --- | --- |
| `npm run verify` | 55 files、619 tests passed；Vitest 阶段 14.83 秒，边界、许可、架构与类型检查通过 |
| `npm run test -w @dravion/desktop-client` | 26 files、371 tests passed；0.848 秒 |
| `npx vitest run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts apps/desktop-client/renderer/artifact-preview.test.tsx apps/desktop-client/renderer/artifact-thread.test.ts apps/desktop-client/renderer/chat-progress.test.tsx` | 3 files、19 tests passed；0.598 秒 |
| `python3 platforms/desktop/Scripts/test.py --filter 'TurnChangesTests\|ImageGenerationTests\|WorkforceProgressTests' --locked` | 35 tests、3 suites passed；5.978 秒 |
| `node apps/desktop-client/scripts/test-native-unit.mjs` | 70 tests、7 suites passed；3.077 秒 |
| `npm run typecheck -w @dravion/desktop-client` | exit 0 |
| `DRAVION_SMOKE_BINARY=<签名包>/Contents/MacOS/Dravion node apps/desktop-client/scripts/smoke-electron.mjs --artifacts` | 8 组通过，packaged=true、fixture=true、usedRealModel=false |
| 同签名包运行 `smoke-electron.mjs` 默认组 | 11 组通过，图标、头像、两轮聊天、历史、浅深色及浏览器通过 |

文件专项实际生成 PNG、Markdown 和 PDF。扫光采样的背景位置从 `168.167% 0px` 变化为 `128.365% 0px`；完成后 running 过程行与工具扫光为零，历史重载保留 4 条公开说明。图片实际解码，PDF 查看器可见正文，下载 HTTP 200、`application/pdf`、attachment 文件名及 `%PDF-` 签名均正确。关闭、重开、同名更新、减少动态效果、切换聊天与浏览器原状态保留全部通过，见 [artifact-checks.json](../reports/assets/2026-11-13-workbuddy-progress-preview/artifact-checks.json)。

真实连接使用隔离的 `RelaySmoke client <临时目录> platforms/desktop/.sidecars deepseek-harness deepseek/deepseek-flash`，两轮分别返回 `RELAY_NATIVE_OK` 和 `RELAY_RESUME_OK`，同一原生 session，exit 0、4.34 秒。没有给用户私人聊天发验收消息，session 原文没有进入仓库，仅保存[脱敏连接证据](../reports/assets/2026-11-13-workbuddy-progress-preview/deepseek-connection.json)。

### 签名、安装与清理

Release 原生宿主、桥接、UI 和资源构建均通过。使用本机已校验的 Pi 1.5.2 归档及 Electron 45.1.0 分发目录打包，输出 `MAC_PACKAGE_VERIFIED`，构建号为 `20261113115554`。安装前通过应用菜单正常退出旧版，暂存副本校验后以 rename 替换，并保留失败回滚路径。

| 项目 | 实际值 |
| --- | --- |
| 安装位置 | `/Applications/Dravion.app` |
| 安装构建号 | `20261113115554` |
| 上一版构建号 | `20261112230140` |
| 旧版备份 | `apps/desktop-client/release/previous/Dravion-20261112230140-20261113115554.app` |
| 安装版 app.asar SHA-256 | `4facec75b8ce6bf20e6844d8247b730ccd4a2cf0bef94c37c39b490391860cf4` |
| 原生宿主 SHA-256 | `c6707e2cc7fe6c8f9ea61cbd7920b7e8c337cea0d32a5a3028af15b4a93c70d4` |
| `codesign --verify --deep --strict` | 暂存包与安装版通过，未公证 |

安装版与验收包摘要一致，安装程序没有写入用户业务目录。启动后主进程和原生宿主均存活，未带调试参数；界面确认私人 Bot 使用 DeepSeek Harness、`deepseek/deepseek-flash`、默认思考等级，待回复队列为空。安装记录见 [installation.json](../reports/assets/2026-11-13-workbuddy-progress-preview/installation.json)，启动与界面记录见 [installed-ui-check.json](../reports/assets/2026-11-13-workbuddy-progress-preview/installed-ui-check.json)。

全部隔离验收窗口、调试进程和测试目录已清理，未关闭用户日常 Chrome。关键截图与逐项结果已复制到 `docs/reports/assets/2026-11-13-workbuddy-progress-preview/`；完整构建日志留在 `/tmp/dravion-workbuddy-followup.w43DP5/`，随临时目录清理。Office 当前仅提供下载，Windows 未实机验证；普通问候若无公开步骤则只显示最终回复。保留既有分支与并行改动，未提交或推送。

## Bot 连接、消息菜单与功能接口验收完成记录（2026-11-13）

本次对应 R57／R82／R85／R86／R88／R90／R93，修复用户截图中的连接配置与消息菜单问题，并检查关联桌面功能和平台接口。用户最终确认保留 DeepSeek Harness／`deepseek/deepseek-flash`；安装时与安装后均核对该选择，未切回 Pi。人可读说明见[本轮报告](../reports/2026-11-13-bot-protocol-message-actions.md)。

### 根因、实现与能力边界

Pi 原先没有独立解析角色固定的 CC Switch 供应商，可能把模型名称与当前 Codex 地址、协议和凭据混用。现在模型目录和执行共用供应商来源，保留 Pi 的默认思考等级，执行前验证模型白名单，新增凭据纳入脱敏；不改变 CC Switch 全局当前项。

消息菜单原先受聊天滚动容器裁切，现在使用原 React portal、共享位置算法和焦点关闭逻辑。签名包验收又稳定复现缩窗后锚点离开屏幕，菜单顶边为 −85px；共享算法现同时约束上下坐标，两项越界回归先失败后通过。菜单内 Escape 先关闭自身，中文组词不关闭，方向键跳过不可用编辑项。

回复引用在原生发送事务中校验同一会话，复用幂等回执，并将有界引用正文加入实际执行提示；Portable 保持相同约束。Bot、私聊、任务、群的置顶共用线程偏好写入，并校验已读历史页的消息身份。历史编辑仍未实现：宿主能力声明、菜单、快捷键和入口一致禁用；改写正文返回 501，原文不变的失败重试保留。

平台轮询与直接领取复用带执行器身份的能力判断。设备不满足要求时领取返回 409，原事务回滚，租约仍 offered；其他执行器的能力不再混入。前端使用的快照 schema 原样移至 shared，消除浏览器误引入 Node 模块的问题。

重复验收复用 `verify-flows.mjs` 与 `verify-isolated-api.mjs`，分别管理既有 Electron 流程和临时 PostgreSQL／OpenBao／S3／Docker 沙箱。最后检查发现原集成初始化仍加载项目 `.env`，现新增显式进程环境来源；缺参和未知来源直接报错，普通集成入口保留原行为。五项来源回归纳入根仓库验证，修复后重新执行完整 73 项集成测试。

### 实际模型、协议与自动验证

真实模型使用独立会话和样例文件，没有向用户聊天发消息。DeepSeek Harness 新会话返回 `RELAY_NATIVE_OK`，同会话续接返回 `RELAY_RESUME_OK`；仅保留会话摘要，见[连接证据](../reports/assets/2026-11-13-bot-protocol-message-actions/deepseek-harness-live.json)。

DeepSeek 官方 `/responses` 请求返回 HTTP 200、completed 与预期文本，TLS 校验开启。真实 Pi 1.5.2 使用官方配置发现和读取技能，执行 `uppercase.sh`，再用 read 工具核对 `ALPHA`／`BETA` 输出，报告输入 3715、输出 821 tokens，8 条工具记录。第一次因使用 shell 回读而不满足验收要求记录失败；明确读取要求后通过，未放宽沙箱。见[HTTP 探测](../reports/assets/2026-11-13-bot-protocol-message-actions/responses-probes.json)与[Pi 工具证据](../reports/assets/2026-11-13-bot-protocol-message-actions/pi-live-tools.json)。

以下计数按独立运行器和批次记录，不相加为不重复总数。后端单元测试每轮执行进程上限 60 秒；早期超时和构建锁等待不计为通过。完整结论行见[test-results.txt](../reports/assets/2026-11-13-bot-protocol-message-actions/test-results.txt)，最新命令结果见[交付检查](../reports/assets/2026-11-13-bot-protocol-message-actions/checks-delivery.json)。

| 命令或套件 | 本轮结果 |
| --- | --- |
| `npm run verify` | 边界、许可、架构、验收脚本、类型通过；55 文件／623 项，测试阶段 16.19 秒 |
| `npm test -w @dravion/desktop-client` | 独立批次 26 文件／371 项通过 |
| `test:sidebar`／`test:connectors`／`test:notices` | 分别 44／12／67 项通过 |
| 原生桌面宿主最终批次 | 71 项／8 套件，3.600 秒 |
| RelayCore 主套件／其余／基准 | 86／753／9 项；分别 17.335／39.407／25.626 秒 |
| WorkBuddy 桥／RelaySession／浏览器 | 23／113／6 项通过；另有 1 项 allowlist 回归 |
| Pi 模型来源回归 | 8 项通过，0.910 秒 |
| 设备直接领取回归 | 4 项通过，5.71 秒；修复前错误返回 200 |
| `node --test scripts/integration-setup.test.mjs` | 环境来源 5 项、筛选边界 1 项均通过；修复前分别记录失败 |
| `node scripts/verify-isolated-api.mjs` | 最终 16 文件／73 项，31.92 秒；使用显式隔离环境并清理容器 |
| 桌面 typecheck／build／package:mac | 通过；最终目录包严格签名校验通过 |

源码桌面十二组分别通过，覆盖聊天、消息操作、输入框、工作空间、浏览器层级、既有缺陷、项目群、技能回放、项目卡片、GitHub 连接、Mac 功能和附件。每组保留结果，见[源码流程汇总](../reports/assets/2026-11-13-bot-protocol-message-actions/flow-verification.json)。技能界面回放使用既有确定性模型回执，与本次真实 Pi 调用分开记录。

### 签名包、安装与清理

本任务生成的签名包五组串行验收全部通过，使用隔离数据且无真实模型调用。基础聊天 18.30 秒，消息操作 13.81 秒，模型选择 9.83 秒，文件预览 15.96 秒，工作空间 9.77 秒。初始包的两项输入失败在原包独立重跑通过，原因未确认；菜单越界则稳定复现并修复。原断言保留，见[包内流程](../reports/assets/2026-11-13-bot-protocol-message-actions/packaged-flow-verification.json)和[失败与修复记录](../reports/assets/2026-11-13-bot-protocol-message-actions/regression-history.json)。

结束检查发现当前安装已由另一项任务更新为构建 `20261113141521`，前端摘要与本轮构建完全相同。保留较新的原生宿主，对其独立副本补跑五组均通过：基础聊天 18.12 秒、消息操作 13.94 秒、模型选择 10.12 秒、文件预览 15.94 秒、工作空间 9.85 秒。当前安装与验收副本的两个摘要一致，Bot 仍为 DeepSeek Harness／`deepseek/deepseek-flash`；见[当前安装](../reports/assets/2026-11-13-bot-protocol-message-actions/current-installation.json)与[当前包验收](../reports/assets/2026-11-13-bot-protocol-message-actions/packaged-current-flow-verification.json)。

安装版本为 0.1.0，构建 `20261113141341`，位置 `/Applications/Dravion.app`。安装前运行、排队及未确认调用为零，旧程序正常退出；前一构建 `20261113115554` 已保留在 release/previous。新主进程和原生宿主已启动，安装程序没有改写业务数据。签名为 Apple Development，未公证，候选、暂存与安装包均通过 `codesign --verify --deep --strict`。

| 构建项目 | SHA-256 |
| --- | --- |
| app.asar | `a088df5498c581ca8b207c0cfd9aeea4819b7481ae9dbcd73dd73375abd3df3b` |
| DravionDesktopHost | `56e01c56cec0bcbe0db0d03e4b28f8ee2c282dd2300a664eba98ba229616f0f1` |

上表为本任务安装的 `20261113141341` 历史摘要。结束时保留的较新构建 `20261113141521` 使用相同 app.asar，其原生宿主 SHA-256 为 `a35e59b98fd7cefa8c9c8ba450ee1ab926cb570eb6002df071c50a6741fc789f`。当前菜单坐标与截图另存为 [current-message-actions-checks.json](../reports/assets/2026-11-13-bot-protocol-message-actions/current-message-actions-checks.json)。

安装身份、备份和 Bot 配置见[安装记录](../reports/assets/2026-11-13-bot-protocol-message-actions/installation.json)。[浅色菜单](../reports/assets/2026-11-13-bot-protocol-message-actions/message-menu-light.png)、[深色菜单](../reports/assets/2026-11-13-bot-protocol-message-actions/message-menu-dark.png)、[窄窗口菜单](../reports/assets/2026-11-13-bot-protocol-message-actions/message-menu-narrow.png)和[引用重载](../reports/assets/2026-11-13-bot-protocol-message-actions/message-reply-persisted.png)均来自最终签名包；菜单命中坐标保存在[操作检查](../reports/assets/2026-11-13-bot-protocol-message-actions/message-actions-checks.json)。

本轮调试窗口、夹具进程、临时服务和容器均结束，保留正常运行的正式应用，未关闭用户日常 Chrome。长日志留在 `/tmp/dravion-protocol-audit-20261113/`，可随临时目录清理；结论、截图和模型证据已复制进仓库。既有分支和并行改动保留，未提交、推送或另建代理会话。

### 未支持与未验证项

历史消息编辑、上游应用事件／Webhook／实时通话及部分管理接口仍为明确未接入，不用空成功代替。默认本机网关 3300 端口连接被拒绝，真实转发和结算未验；Agent Router 本轮 25 秒超时，未再次复现 401，也不能宣布其鉴权恢复。Windows 实机、麦克风、系统 Widget 添加及 GitHub 用户授权未在本轮验证，其他执行器的协议夹具不替代每个账号的在线调用。报告按功能列出这些边界。

## 执行器日志收纳与过程单行显示（2026-11-13）

本次细化 R27／R53／R61／R82／R89，按用户实际截图把工具操作、模型警告和重连记录呈现为紧凑灰色行，正常公开进度仍独立成段。详情默认折叠，完成和重载后可展开；私聊、私人 Bot 与群聊共用同一组件。报告见[执行器日志收纳与过程显示](../reports/2026-11-13-execution-log-presentation.md)。

根因在 `RelayEventCollector.consume` 将 stderr 当作正文；现在进入 status 通道。原生进度日志保存有界完整详情，去重比较完整内容并保留截断标记。投影只拆分来源可确定的旧版 Codex 混合日志，不改带阶段、来源 ID 或代码围栏的模型文字。终止状态、错误和重试仍由原执行器决定。

`npm run verify` 通过边界、许可、架构、类型检查、4 项架构脚本测试、6 项环境脚本测试及 651 项应用测试。桌面端测试 403 项、界面组件测试 77 项、原生定向测试 39 项通过；原生测试执行耗时 11.352 秒，测试进程硬上限 60 秒。命令和结论行保存于[验证记录](../reports/assets/2026-11-13-execution-log-presentation/validation.json)。

Electron 专项验证覆盖默认折叠、实际重连次数、鼠标和键盘展开、真实 `/bin/cat` 输入输出、完成后详情、重载顺序、浅深色、850 px 窄窗口、最终失败及群聊隔离。回放的连接事件明确标为 fixture；没有调用在线模型。检查与清理结果见[验收回执](../reports/assets/2026-11-13-execution-log-presentation/result.json)，像素取色与对比度见[几何记录](../reports/assets/2026-11-13-execution-log-presentation/execution-checks.json)。

浅色过程文字为参考图的 `#767779`，正文为 `#191c1f`，通知行字号 14 px、行高 20 px、最小高度 28 px；深色正常文字与过程行对比度分别约 17.18:1、7.79:1。最终失败仍显示错误卡片。截图不是整图逐像素一致或上游网络恢复的证据；旧记录已丢失的原文无法补回。共享构建记录的并行改写被检测后停止打包，候选与安装信息在本轮报告中记录。

最终签名包 `0.1.0／20261113184403` 已安装到 `/Applications/Dravion.app` 并启动，前端 SHA-256 为 `41b0fcbacfaaaea3c242df888ccec5258373ee8c46d832873ebc5d00ab5bd0cd`，原生宿主为 `7f39871510317a55d3780b82c2bd04d869e20b621bdc59eeac87e7a2b1ed47b4`。该包再次通过日志专项与原有文件预览回归；安装前后 286 条消息、120 个任务和配置摘要一致，没有活动或未确认调用。安装状态见[安装记录](../reports/assets/2026-11-13-execution-log-presentation/installation.json)，旧版移至废纸篓，本次独立构建副本已清理。Mac 锁屏阻止了正式窗口的额外 CUA 核对，视觉证据明确来自同一签名包的隔离窗口；[最终核对](../reports/assets/2026-11-13-execution-log-presentation/final-check.json)保留此边界。

## 功能与动效慢速验收录屏（2026-11-14）

用户要求用 mock 数据重跑实际 App 的功能与动效验收，参考所给连续录屏，放慢操作并交付清晰的视频。本次复用原有 Electron 隔离启动、原生 fixture、各专项 smoke 场景与清理机制；需求细化 R27／R53／R61／R82／R89。报告见[功能与动效慢速验收录屏](../reports/2026-11-14-acceptance-walkthrough.md)。

新增 `apps/desktop-client/scripts/record-acceptance.mjs` 作为入口，`record-execution-notices.mjs`、`walkthrough-features.mjs` 编排实际交互，`native-window-recording.mjs` 只捕获指定隔离 PID 的主窗口，`finish-acceptance-recording.mjs` 校验成功状态后无损导出。节奏与内容由两份 JSON fixture 管理；普通 smoke 仍有 60 秒硬截止，完整慢速录制单独限时 720 秒。

预演和正式录制均通过 15 项功能检查、无 renderer exception、真实 PTY 退出与本轮进程／目录清理，共 18 项检查。覆盖进度、工具、诊断、重连、历史、失败、头像、输入、文件预览和差异、项目协作、轨迹与交接、终端、知识、本地插件及用量；视频为 18 个功能章节加片头。主要阅读页停留 8 秒，详情 10 秒，常规操作前光标提示 1.1 秒。

正式录制使用 `/Applications/Dravion.app` 的既有构建 `0.1.0／20261113184652`，app.asar SHA-256 为 `78697b4f9bcfeaa146410fcebdd9b9996d5bf1dd00cbadb097c245d88d134866`。本轮未重打包、安装或替换 App。macOS 原始 MOV 正常录满 600 秒后封装，依据 `contentSeconds=395.422` 去掉尾部等待；交付 MP4 实际为 395.586667 秒、1552 × 1072、H.264、12193 帧、27338704 字节。

视频 SHA-256 为 `917fb0133fdfe39e3cbd97fb132caa75d482dff8ac530ea35fe29cdb44c9eae2`。导出使用 `-c:v copy`，不缩放、调色或改变帧率；保留原生 PDF 子视图。完整解码使用 `-fps_mode passthrough -enc_time_base demux`，避免默认 null 输出时间基对系统可变帧率产生舍入冲突。交付视频的工具、PDF、差异、交接、知识和结尾已逐帧抽取核对。

验收命令为以下两条，在仓库根目录运行。第二条要求成功录制、正常退出、fixture=true 和清理通过，失败录制不能导出。

```sh
DRAVION_SMOKE_OUTPUT=/tmp/dravion-walkthrough-new node apps/desktop-client/scripts/record-acceptance.mjs
node apps/desktop-client/scripts/finish-acceptance-recording.mjs /tmp/dravion-walkthrough-new /tmp/dravion-walkthrough-export-new
```

6 个脚本语法检查、2 份 JSON 夹具解析通过。`npm run verify` 的边界、许可、架构、4 项架构脚本测试、6 项环境脚本测试及类型检查通过，但根应用测试阶段在 60 秒上限被中止；单独 `npm test` 也在 60.02 秒超时，未取得完整应用测试结果，不登记为全量通过。未将 fixture 结果用于证明在线模型、真实网站或远程 MCP 可用。

本轮隔离主进程 62477 及其进程组已退出，CDP 60201 端口已关闭，无剩余系统录屏，所有本轮终端已回收，正式 App 保留。视频、7 张交付视频抽帧、章节表、录制／预演／媒体／清理／语法与验证摘要均在[永久证据目录](../reports/assets/2026-11-14-acceptance-walkthrough/)。临时日志与废弃试录留在 `apps/desktop-client/.build/acceptance-walkthrough-20261114/`，随构建目录清理。保留原分支及并行改动，未提交或推送。

<a id="progress-order-browser-pause-20261117"></a>

## 公开执行过程顺序与临时遮挡（2026-11-17）

用户要求修复视频学习截图中的弹层撤权和过程文字乱序，细化 R27／R53／R59／R71／R82／R91。代码、隔离证据及可读说明见[本轮报告](../reports/2026-11-17-progress-order-and-browser-pause.md)，永久资产位于 [2026-11-17-progress-order-and-browser-pause](../reports/assets/2026-11-17-progress-order-and-browser-pause/)。没有安装或替换正式 App，也没有改写原会话。

修复前新增测试分别复现：早期无 phase／final_answer 文字被投影到 video_frame 后；成功工具跨越进度、失败和其他 turn 折叠；消息 reducer 回放有 4 项失败，群聊重复候选正文、私聊复用 ID 时保留旧正文；只读视频被遮挡后 valid 从 true 变成 false。原始失败日志为 /tmp/dravion-order-stream-before.log 和 /tmp/dravion-order-browser-before.log，永久摘要在 [verification.txt](../reports/assets/2026-11-17-progress-order-and-browser-pause/verification.txt)。

宿主投影保留公开步骤顺序，只将最后且其后没有其他公开事件的文字视为当前回答候选；已落盘最终回答去重，analysis 阶段不投影。工具折叠仅合并连续成功段，使用段首 ID。群聊复用 visibleMessages 父链与宿主 activeLeaf，保留未确认发送；SSE 权威消息可更新重复 ID，迟到 POST 不覆盖。新增 chat-stream-order 回放逐一对照实时、最终与 JSON 历史快照，覆盖两个会话类型、两种 phase、同时间戳、乐观发送和旧 POST。

Electron 将页面可用与临时可见分开，只为本轮分享链接 reading 租约保留临时遮挡权限；工具开始、结果返回及截图前等待可见，8 秒后明确报错。普通租约遮挡、接管、导航、关闭、作用域和来源变化继续撤权，不恢复已撤销调用。浏览器 page fixture 26 项通过，25.87 秒；250ms 遮挡期间同一次 frame 未返回，恢复后返回真实图像；8 秒超时后 valid 仍 true，再次读取可用。三帧尺寸均 640×360，取样与解码时刻、字节数和 SHA-256 见 [video-checks.json](../reports/assets/2026-11-17-progress-order-and-browser-pause/video-checks.json)。

最终命令与结果如下，单元测试进程均有 60 秒硬超时。后端桌面测试 33 文件通过、4 文件跳过，共 453 项通过、9 项跳过，15.76 秒；渲染器及原状态测试 18 文件、351 项通过，3.19 秒。上游 store／snapshot-navigation／room-navigation 的 259 项已纳入 test:notices。activity-runs 分组专项另有 21 项通过；其完整上游 suite 的既有 pt-br 翻译用例失败未记为通过。

```sh
npm test -w @dravion/desktop-client
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
DRAVION_BROWSER_FIXTURE_SUITE=page DRAVION_BROWSER_EVIDENCE=/tmp/dravion-order-browser-final node apps/desktop-client/test/browser-electron.run.mjs
npm run package:mac -w @dravion/desktop-client
```

签名包 0.1.0／20261117105755 的严格深度验签通过，未公证。ASAR SHA-256 为 f8668ff08761e9e77583f3a9ecd638c59f6a91ee71fc2bbca0bc754175fd0265；原生宿主为 accdd01306315013dd13666804842d8ff82df952c051527b4e48a4cc49922793。包内 Electron 主程序与 dist 相等，摘要 a41aa338d38004b7dc05b0a58872bcef090ea6953a642b01b753095424e479c6。构建和源文件摘要见 [build.json](../reports/assets/2026-11-17-progress-order-and-browser-pause/build.json)。本轮没有修改 Swift 生产代码。

签名包 --execution-notices 最终 9 项通过，--browser-overlays 6 项通过；均 packaged=true、fixture=true、usedRealModel=false。四组 DOM 顺序断言覆盖私聊完成、私聊重载、群聊完成、群聊重载，确认最初说明、真实 cat 命令与后续说明各一条且有序；浅深色和 850px 窄窗无横向溢出。两次中间验收分别因误选宿主通知、刷新后回到默认私聊而失败，修正具体命令选择器和显式重新打开群聊后通过，未降低断言或伪造业务结果。

边界与许可检查通过；npm run verify 在 check:architecture 提示 p0-source-inventory.json 过期后退出 1，未进入后续全仓检查。静态比较显示当前共享工作区同时涉及 runtime-host、desktop-host、nativeDesktop、Swift Codable 等变化，未覆盖其基线。所有本次调试窗口、端口和隔离业务数据均已清理，见 [cleanup.json](../reports/assets/2026-11-17-progress-order-and-browser-pause/cleanup.json)；未提交、推送、切分支或新建 worktree。

原视频链接未提供，E_MEDIA_ACCESS 的网站登录／验证码／下载限制未实测。missingSeconds 与学习完成校验保持真实失败，未把基础设施取帧验证当作视频理解或原网站成功证明；Windows 亦未实机验收。

<a id="latest-macos-install-20261114"></a>

## 最新 macOS 安装与旧应用清理（2026-11-14）

用户要求清除旧 App 并创建最新安装，沿用 R82／ADR-061 和唯一正式安装要求。本轮重新打包、安装并打开当前工作区版本 `0.1.0／20261114153107`，生成经过挂载验证的 Apple Silicon DMG；报告见[最新 macOS 安装与旧应用清理](../reports/2026-11-14-latest-macos-install.md)。

复用 `package-verified-macos.py`、`install-verified-macos.py`、`scan-apps.py` 及既有 `npm run package:mac`。打包使用已安装 Electron，耗时 79.303 秒；3,533 个输入的构建前、构建后和最终指纹均为 `e88dc02972fd9de480a3bc601e3db7c13bd8fca11520bc243d0ea03285dc0fef`。前端 ASAR SHA-256 为 `72ad6d1597e9a9a8dc80dda9ead69a53bc9f5c200eeee1a374f448837a563222`，原生宿主为 `d1725cd69f8b3b8a6403c5a50c81a8efc5d05aee62b8e8aa9c2c43e1e6bc19f6`；严格深度验签通过。

桌面 `npm run typecheck -w @dravion/desktop-client` 1.798 秒通过；实际安装 DSH 的 MCP 回归 4 项通过、0 跳过，命令耗时 3.524 秒。签名包 baseline smoke 17.413 秒通过 11 项检查，含两轮聊天、历史重载、浅深色、浏览器和正常退出；明确使用隔离数据，不调用真实模型。适配脚本 SHA-256 保持 `32bdc6b73d9b3f939f8ee5ef2947d906e1f0b6ada75882ebcc4f8821ab2bb342`，包内与源码逐字节一致。上轮全仓校验 60 秒超时的限制保留，本轮未重复全仓测试。

DMG 为 `/Users/dragonfly/Downloads/Dravion-0.1.0-20261114153107-mac-arm64.dmg`，289,492,116 字节，SHA-256 为 `9614547055b6a9d579b6042f3127644aca0088f9cea02637b178187ddf82862a`。`hdiutil verify`、只读挂载、包内签名、构建号、ASAR／宿主摘要以及 Applications 链接均通过，验证后卸载；完整命令见[镜像记录](../reports/assets/2026-11-14-latest-macos-install/installer.json)。

安装时原应用正常退出，297 条消息、126 条 assignment、配置摘要和数据库完整性前后一致。之后 15:38 起有新的用户会话活动；实时消息、任务、配置和旧消息行的原始字节摘要随后变化，未将运行中快照声明为安装快照相同，也未回滚或改写数据。安装时点的相等检查与后续活动分别记录于[安装记录](../reports/assets/2026-11-14-latest-macos-install/installation.json)、[实时数据复核](../reports/assets/2026-11-14-latest-macos-install/live-data-followup.json)。

旧正式安装及两份构建副本移入本轮废纸篓目录；参数化清理程序复用既有身份、版本、占用进程检查，未清空废纸篓。测试候选与 DMG 暂存 App 已删除，最终九处路径扫描仅剩 `/Applications/Dravion.app`；两个无关 plist 和一个系统挂载扫描异常如实保留。主进程及原生宿主各一份，无调试参数；CDP 59469 关闭，DMG 卸载，测试数据清理完成。证据位于[本轮资产目录](../reports/assets/2026-11-14-latest-macos-install/)，未提交或推送。

<a id="browser-session-video-learning-20261117"></a>

## 浏览器会话视频学习与正式交付（2026-11-17）

用户补充抖音分享链接并要求 Dravion 能实际读取、理解和保存，细化 R33／R59／R71／R82／R91，同时交付前一批 R27／R53 的过程顺序与临时弹层修复。此次真实学习、校订后正式入库、签名安装均已完成；可读说明见[浏览器会话视频学习报告](../reports/2026-11-17-browser-session-video-learning.md)，[永久证据目录](../reports/assets/2026-11-17-browser-session-video-learning/)保存回执、构建清单与截图。本节补充最新交付状态，不改写上一节“当时尚未安装”的历史记录。

### 取材与提交的实现

页面能播放而独立读取失败的根因是媒体取材缺少当前 Chromium 会话，并且作品使用分离音视频轨。`apps/desktop-client/electron/browser-media.ts` 从已授权页面实际观察到的资源读取，512 KiB 分块、256 MiB 总量上限、120 秒截止，验证 HTTP、媒体类型、长度和偏移；导航、关闭、接管或来源改变时取消。模型没有取得 Cookie、签名地址或任意 URL 下载接口。

`browser.ts`、`browser-agent.ts` 与两个原生浏览器宿主共用租约边界。同 URL 且来源不变的历史更新不误撤权；播放器就绪有界等待，确认当前可见作品和分离轨道后暂停，防止换片。`RelayMediaPipeline` 注入浏览器取材能力，复用已有 probe、轨道时长检查、合并、取帧和转写；合并后清除 URL 文件属性缓存，避免回执字节数仍指向旧文件。

真实模型曾把完整知识卡写成错误结束标签，原入口因此拒绝保存。`SourceLearning.swift` 增加结构化 `learning_submit`，复用同一来源与阅读证据校验，只暂存卡片；正常结束后由原 `KnowledgeEmployee.ingest` 保存并回读文件与索引。页面换代清除暂存，畸形旧格式、重复卡片、缺读和来源不一致仍显式失败。浏览器插件版本更新到 1.0.1，并保留正式用户原有启用状态。

### 真实视频学习与正式保存

本次实际命令在 `apps/desktop-client` 执行，调用原来选择的 `deepseek/deepseek-flash`，effort 为 `default`。运行使用隔离业务目录，模型与网站为真实调用；运行完成后清理隔离进程和数据，原始输出只保留在临时证据目录。

```sh
node scripts/check-browser-media.mjs \
  'https://www.douyin.com/video/7707870854420637154' \
  /tmp/dravion-live-learning-final \
  --learn '/Users/dragonfly/Library/Application Support/RelayNative'
```

原分享链接为 `https://v.douyin.com/XtjsupOoUy0/`。合并媒体为 90.166667 秒、1080 × 720 像素、1,617,715 字节，带音轨；SHA-256 为 `6dbf293007c3517382a2b5894f3a832fdeb27cdd59df024ea6ddad3fd56e50c6`。生成 19 张 OCR 取样图，模型实际分四页读完 27 段转写，offset 为 0、8、16、24。

实际交付画面为 4、11、19、26、33.966、45、50、60、64、71.5、77、86.5 秒，共 12 张；45、50、60 秒来自本地媒体工具，其余来自浏览器解码画面。最终 `readyForAnalysis` 和 `audioTextComplete` 为 true，`issues` 与 `missingSeconds` 为空。逐图字节、尺寸、摘要和提交结果见 [real-learning.json](../reports/assets/2026-11-17-browser-session-video-learning/real-learning.json)。取材为时间点抽样，不表示逐帧连续观看或每句分析均正确。

隔离学习卡 `kc_01M7M77BG4SHQNC2JEG0EM5D1F` 的 revision 为 1，回读 SHA-256 为 `d2507c0963e112f112e3774569287163e61adeaa41ec13435012cf31deed7967`。复核 45 秒提示词和 85 秒结尾图后，校正两处没有依据的“加群／完整版”推断；[校订记录](../reports/assets/2026-11-17-browser-session-video-learning/content-review.json)与[学习正文](../reports/assets/2026-11-17-browser-session-video-learning/learned-card.md)均保留。

正式应用停止后，参数化 [save-verified-learning.ts](../reports/assets/2026-11-17-browser-session-video-learning/save-verified-learning.ts) 通过 `NativeRuntime` 的 `knowledge.remember` 和 `knowledge.read` 导入校订结果，没有直接写 SQLite。正式卡为 `kc_01M7M96KV8F309X61D4X60DDDE`，revision 为 1，回读 SHA-256 为 `2af3f70c6c23346cf5a8643bf601969ee1fa33bf6723e92b7c914870515ca4a1`，正文摘要为 `fa4bfd162a08b901c4694977d80551e629b7b698442d99308c24b2e4f08e97ec`。

标题为“用一段提示词让AI每天扫免费额度（抖音：平安喜乐.）”。[正式保存回执](../reports/assets/2026-11-17-browser-session-video-learning/formal-save.json)记录 `userChatsModified:false`；浏览器插件 1.0.1 指纹为 `534e3f297ca3cf654ce9a1772a2d962e31d9a5b2d05a2bd3fc16e3d3584a3268`。正式 UI 列表已看到新卡；正文以原知识接口回读为证，没有声称在正式聊天里重新跑了一遍模型或在正式 UI 打开了正文。

### 自动化与包内验证

以下常规命令已执行通过。完整结论行和原始临时日志路径见 [verification.json](../reports/assets/2026-11-17-browser-session-video-learning/verification.json)，单元测试进程均设置 60 秒上限；不同测试组有重叠，不相加作为独立用例总数。

```sh
npm run verify
npm test -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
node apps/desktop-client/scripts/test-native-unit.mjs
```

根仓库 75 文件通过、1 文件跳过，853 项通过、1 项跳过，测试阶段 18.01 秒；桌面端 42 文件通过、5 文件跳过，569 项通过、11 项跳过，15.49 秒。原生宿主 116 项／18 suites 通过，3.548 秒；插件版本更新后再次通过同样 116 项，3.724 秒。核心学习／媒体／知识为 60 项／6 suites，3.907 秒；原生浏览器与预览为 6 项／2 suites，26.440 秒。

关键回归包括 `structuredSubmissionUsesEvidenceAndOriginalWriter`、`malformedClosingTagIsRejectedWithoutInventingACompleteCard`、`generatedMediaDoesNotCountAsReadAndTranscriptPaginationCannotBeSkipped`、`mediaAndFramesReadBeforeArticleRemainEvidenceForTheSameDocument`、`browserAcquirerFeedsExistingProbeFramesAndTranscriptWithoutDownloader`、`splitBrowserTracksMustMatchAndMergeBeforeEvidence` 和 `hostMediaSourceUsesTheLeaseAndNavigationOrTakeoverRevokesIt`。核心聚合日志包含两个测试进程，复现入口与 suite 列表如实记录，未臆造未保留的原始完整 shell 调用。

签名候选包依次独立执行 `smoke-electron.mjs --browser-overlays`、`--execution-notices`、`--knowledge-receipt`，分别通过 7、10、8 项检查。运行参数、二进制与验收脚本摘要存于各组 `runner-inputs.json`；三组均为 `packaged:true`、`fixture:true`、`usedRealModel:false`。覆盖浅深色、窄窗、群聊与历史顺序、工具展开、弹层关闭恢复及知识正文读取、修订、删除失败。

三组均无 renderer exception。顺序组保留 Canvas2D 性能 warning；知识组主动读取已删除卡片，返回 HTTP 400／`HOST_REJECTED` 是预期用例，未吞错。结果见[弹层回执](../reports/assets/2026-11-17-browser-session-video-learning/overlays/result.json)、[顺序回执](../reports/assets/2026-11-17-browser-session-video-learning/order/result.json)、[知识卡回执](../reports/assets/2026-11-17-browser-session-video-learning/knowledge/result.json)。隔离截图不冒充正式视频的在线模型结果。

### 构建、安装及并行工作保留

签名安装包为 0.1.0／20261117160028，严格深度验签通过，未公证。3,628 个构建输入的前后清单完全一致，combined SHA-256 为 `98ce0ab0acef4b5412452e2df6a6a9d0132a53929b9bb166527659c5186a184e`；完整清单保存在同名资产目录的 `source-before-build.json` 与 `source-after-build.json`。

ASAR SHA-256 为 `e2ae6c297bbaaf4611f8988856c156784a24c1010ba03ef1a8b9d213355ff774`，原生宿主为 `7cab05a5f79cd73788fa8113325780f58a44da382e480da4ecf6b1fb8709374a`。实际打包命令及 150.238 秒耗时见 [build.json](../reports/assets/2026-11-17-browser-session-video-learning/build.json)。初次打包因中途新增工作区测试文件而不满足输入一致性，未采用该包，没有把失败构建登记为通过。

第二次构建完成后，其他工作修改了五个已登记输入：会话宿主、会话快照、两个 smoke 脚本和会话测试。复用的签名安装脚本增加 `--accepted-post-build-changes`，要求稳定构建摘要匹配，实际变化精确等于逐文件的构建／当前摘要记录；安装仍核对签名、ASAR、原生宿主、单写者和业务状态。安装的是已测试的稳定快照，这五项后续变更不在包内，也未被覆盖；详见 [source-drift.json](../reports/assets/2026-11-17-browser-session-video-learning/source-drift.json)。

`/Applications/Dravion.app` 已安装并正常启动，旧构建 20261114181013 移到本轮废纸篓目录，未清空废纸篓。安装前后 308 条消息、133 个任务、0 个活动或未确认调用、数据库 `quick_check:ok` 均一致；消息摘要为 `9474fe226f196690eb493e70f8f558c44ef1180ff7137cdd6f12889dbd478662`，配置摘要为 `708afca33c7b02e85ac679dd732bae5bfa9733418557f16dd12d42b4ecf650b7`。完整参数与前后比较见 [installation.json](../reports/assets/2026-11-17-browser-session-video-learning/installation.json)。

最终正常主进程 PID 为 35678，原生宿主 PID 为 35762，安装文件摘要仍与测试包相符。本轮 CDP 59518、61667、63306 均已关闭，隔离运行均退出；拒绝采用的构建 20261117155531 和安装后的候选暂存目录已删除。仓库 `release/` 被其他迁移验收使用，保持原样；没有关闭其他任务、用户日常 Chrome 或既有 CDP 代理。证据见 [cleanup.json](../reports/assets/2026-11-17-browser-session-video-learning/cleanup.json)。

### 已知失败与验证边界

较早一次模型错误闭合旧知识标签而被拒绝保存；8 KiB 是进度预览长度，不是权威最终结果被截断。另一次在线验收与其他验证同时进行，在 OCR 阶段因窗口隐藏撤权而停止；隐藏来源未证实，之后单独运行成功，真正隐藏仍撤权。初次原生测试发现插件遗漏工具声明，补齐并升版后 116 项全部通过；这些失败与处置保存在验证记录中。

本次只证明 macOS 当前 DeepSeek 连接对这条公开作品完成读取、抽样分析、提交和保存。Windows、其他网站／执行器、验证码页面未实测；视频中所称定时扫描、自动填表、免费额度和工具效果未实际执行。正式入库的是经两处内容校订的真实模型结果，原语音识别和模型分析仍有局限，不据此声称所有能力均等同 Codex。

永久目录只保存本次公开资料必要摘要、两张画面、隔离界面截图与回执；没有数据库、私人聊天、Cookie 或媒体签名 URL。长日志和原始模型输出仍在验证记录注明的 `/tmp` 路径，随临时目录清理。保留共享工作区、既有分支和其他任务改动，未提交或推送。

<a id="cute-employees-emotion-ball-20261119"></a>

## 经典球球、Q 版员工头像与界面学习完成记录（2026-11-19）

本次细化 R33／R82／R89，按用户提供的两条抖音作品完成个人版视觉替换和学习笔记保存。功能与 Mac 安装已交付；根验证及窗口专项的未通过项在下文单独记录。[交付报告](../reports/2026-11-19-cute-employees-emotion-ball.md)和[永久证据目录](../reports/assets/2026-11-19-cute-employees-emotion-ball/)提供复核入口。

私人助手使用 `sam70361/aora-bot` 的 `emotion-ball` 分支固定提交 `f793bb445ebad66a1a19bae75b4c27b306d2f95e`。四个原版模块转为 ES 模块并保留许可、署名及个人学习限制，随应用复制声明。侧栏主入口在待机时播放经典表情，恢复原版睡眠粒子和庆祝效果；真实忙碌、减弱动态、失焦、离屏与卸载通过现有状态接线，不由职业简介制造工作状态。

十二个既有保存编号对应一套原创动物员工画稿，旧内置原图、裁切图及四张旧伙伴 SVG 移除。四类客户端默认员工头像使用新画稿，连接设置继续使用品牌标志，上传图片及裁切偏好保持兼容。五十一项头像单测、桌面类型检查与构建通过；独立 Chrome 图鉴八项通过。

直接运行签名 Mac 包，球球十八项、角色头像七项检查通过，均为 `packaged=true`、`fixture=true`、`usedRealModel=false`。球球检查测量可见主体和连续 SVG 帧；十二个头像逐一保存并回读，覆盖重载、真实夹具工作与完成、浅深色和减少动态。没有 renderer exception；资料页的未接入 Slack 管理接口返回 501，诊断回执如实保留。

氟西汀作品 `7705115162525715045` 的一张长图已读取并校订，界面建议写入开发约定及学习笔记。正式卡片 `kc_01M7QB2R3GTRWF2ABASPJPG9PK` 保持修订 1，文件摘要为 `65b8cc392ccac45d689d8ba05f989d2fe7a0c2d7ebe4456795196e5299e8525d`。安装后从实际知识库搜索并打开该卡片，确认正文及原作链接可见，未重复入库。

Mac 个人版 0.1.0／20261119184709 已安装到 `/Applications/Dravion.app` 并启动，严格深度验签通过，未公证。采用 3,634 个输入保持一致的构建快照；ASAR 摘要为 `f625a7c5a077e4f8600d2c9c12bbeeacf871dec0d67283f0525a663d435682d8`。首个构建因并行源码变化被拒绝，未安装；稳定构建之后两项独立源码变化按逐文件摘要登记，安装的仍是已验收快照。

安装前后 310 条消息、134 个任务、消息及配置摘要一致，活动或未确认调用为零，数据库检查 `ok`。旧版正常退出并保留在废纸篓备份目录，未清空废纸篓；候选应用副本已删除，隔离进程和本轮调试端口已关闭。现有共享分支及并行改动保留，未提交或推送。

仓库总验证的边界、许可、清单、十四项脚本测试及根类型检查通过，完整测试在六十秒上限终止；工作区员工删除和未确认调用两项失败已单独复现，未由本轮头像任务修改。原生窗口恢复专项两次未取得初始焦点，返回 `Timed out: reset window`，不算通过；渲染器焦点与连续帧检查不代替这项验证。Windows 本轮未实机验收。

<a id="muyu-muse-integration-20261119"></a>

## Muyu 账号与翻译、Muse 竖栏实施记录（2026-11-19）

本轮细化 R06／R11／R13／R19／R26／R29／R77／R78／R82／R89／R93／R96，按用户要求先安装 Craft Anything 并与 REA 实际分析 Muyu／Muse，再接入适用功能。开发实现、隔离验收与清理已完成；[本轮报告](../reports/2026-11-19-muyu-muse-integration.md)明确区分开发构建、真实账号与正式安装的范围。

### 安装、分析与实现

Craft Anything 0.6.1 CLI 已安装，ZIP SHA-256 `ddbae05f52a5526e149f656b0b44cf73a60ad9ec0a33d718f330bf231b988c2f` 与官方校验值一致。doctor 的本机 MCP 自检返回协议 `2025-06-18` 与 30 个工具；这只证明工具自身启动，不证明已注入 Dravion 员工。本轮按开发期工具使用，不修改全局客户端注册，也不新增通用 MCP 安装器。

REA 6.8.0 已实际检查两个应用并提取 Muyu ASAR。Craft 的 Muyu `js_app_map` 为 partial：1,130 个已列文件因限额未读，图保留 1,500 个节点、丢弃 20,829 个节点；不能称完整分析。Muse 的 Craft 结果仅覆盖 hatch 单个 HTML，主界面以本机原生窗口观察为依据。安全摘录和工具结果指纹见[工具证据](../reports/assets/2026-11-19-muyu-muse-integration/tool-analysis-summary.json)。

Claude 官方登录链接沿用已有 CA 账号系统，并据本机官方二进制补齐登录地址白名单。Codex 设备登录适配复用所选执行器和 `CODEX_HOME`，提供登录状态与取消入口；本机 `codex login --help` 确认 `--device-auth`。认证源与模型执行归属不能分离；在线官方文档未成功取得，本轮没有声称核实其最新正文。

翻译默认关闭，由用户选择 Claude 订阅或本地 DSH 员工，进入原 Workspace 队列并关闭工具。单次最多 120 秒，受更短模型策略约束；排队可取消，未知调用须显式核实后解除，不能自动重放。真实浏览器合成调用在私聊验证输入预览、采用后重载、网络失败重试的原文关联，以及完成回复自动翻译与切回原文；群聊验证预览、采用、发送与完成回复译文显示。

私聊与群聊共用翻译组件，原文关联、缓存、代码／路径／链接保护及会话隔离由同一服务处理；成功翻译更新账号最近成功时间。译文继续使用原 ChatMarkdown 渲染器，附件路径有静态结构审查与聊天回归证据；没有声称完成带附件翻译的浏览器验收。

Muse 式窄竖栏复用现有导航入口及偏好，保留私人 Bot、员工、项目群和并行任务的状态、交接及额度功能。Muyu／Muse 的源码和素材没有进入产品；动画时间和曲线由本轮设计，未宣称测量或逐像素复刻。浅深色、窄窗口、键盘与减少动态的浏览器检查已通过，见[浏览器验收记录](../reports/assets/2026-11-19-muyu-muse-integration/ui-smoke.json)。

### 最终验证与未验范围

最终四文件 TypeScript 专项为 51 项通过、7.42 秒，草稿恢复 26 项通过；DSH 宿主 7 项通过、1.90 秒，固定真实运行时配合合成模型 11 项通过、2.248 秒，包含翻译不公布工具和拒绝模型伪造工具调用。原生 Codex 登录以真实合成子进程验证 2 项、0.588 秒，覆盖所选执行器、`CODEX_HOME`、设备码、已登录保留、退出及取消。聊天回归 18 文件、354 项通过，测试 2.21 秒、进程 2.700 秒。

`npm run verify` 最终退出码 0，91 文件通过、2 文件跳过，1,152 项通过、6 项跳过；Vitest 15.72 秒，全流程 20.107 秒，受进程组 60 秒硬上限约束。增量曾使架构清单过期，经 `npm run architecture:snapshot` 更新后完整通过，最终一轮清单检查直接通过。桌面类型检查 1.643 秒，独立 UI 构建全流程 16.918 秒、Electron 宿主构建 0.357 秒，均退出码 0；原生 Debug 最终构建日志 6.42 秒。准确命令、历史测试等价复现命令、指纹与清理结果见[最终验证记录](../reports/assets/2026-11-19-muyu-muse-integration/final-validation.json)；[首轮摘录](../reports/assets/2026-11-19-muyu-muse-integration/preliminary-validation.json)仅保留历史，不将重叠测试相加。

共享渲染产物被并行构建更新后，最终使用 `npm run build:ui --workspace @dravion/desktop-client -- --outDir .build/muyu-muse/renderer` 独立构建，再以 `DRAVION_SMOKE_RENDERER` 指向该目录执行 smoke。验收 15.305 秒退出成功，183 个 HTML／JS／CSS 指纹前后一致，关键 UI 源码构建前后和最终核对时一致；截图对应这份独立产物。

真实 Chrome 验收共 6 次合成模型调用、0 次真实调用，无页面异常，覆盖账号、设备登录、私聊／群聊翻译和导航。代理进程已结束，smoke／Playwright Chrome 无残留、临时夹具目录为空；用户原有 Muse 窗口保留。没有操作真实 Claude／Codex 账号或覆盖日常安装包，Windows、Linux、在线翻译质量与正式包均未验收；完整窗口 JSON、凭据及用户数据不纳入永久证据，其他会话的完成记录不归为本批新增成果。

## 厂商原型 Q 版头像完成记录（2026-11-19）

本轮细化 R82／R89，按用户最新指定改为 Claude 的橙色 Clawd、DeepSeek 蓝色胖鲸、GPT 花结和 WorkBuddy 双耳伙伴。原普通动物画稿移除，四家各三款装扮沿用十二个已保存编号；上传图与裁切偏好保留。未识别厂商且未选择头像时走既有通用渲染，不再隐式显示为 Clawd。[交付报告](../reports/2026-11-19-provider-mascots.md)与[永久证据](../reports/assets/2026-11-19-provider-mascots/)提供复核入口。

表情直接使用固定 Emotion Ball 的 EMOTION_SEED 与 EB_RINGS.EXPRESSIONS，由 PortraitFace 适配眼形坐标并沿用 ballEmotion 状态映射。真实忙碌才触发工作表情，过程头像 animated=false；持续眨眼和身体动作服从减少动态、失焦及离屏规则。没有引入新依赖或修改上游表情源码；品牌原始素材、来源和个人学习许可保留。

`timeout -k 5 60 npm run verify` 最终为 90 文件通过、2 跳过；1,122 项通过、6 跳过，测试耗时 17.66 秒。桌面类型检查通过。头像、品牌映射、招呼专项 137 项通过，耗时 1.11 秒。厂商浏览器预览六项、十二款图鉴八项通过，包括 16–112 像素、浅深色、动态时间线与暂停。[验证摘要](../reports/assets/2026-11-19-provider-mascots/verification.json)

签名包 `20261119215759` 的头像专项八项、招呼与球球十八项通过，packaged=true、fixture=true、usedRealModel=false；实际宿主保存十二款、重载、忙碌与完成、800×640 视口及滚动访问最后一款均验证。无 renderer exception，原资料页未接入的 Slack 接口 501 在诊断中单列。首次球球回归仍查找旧 fox 编号而超时，改读 catalog 后通过，未把失败算作成功。

Mac 0.1.0／20261119215759 安装到 `/Applications/Dravion.app`，严格深度签名校验通过，未公证。构建 144.752 秒，21,164 个登记输入稳定，ASAR SHA-256 为 `5119a67534f43005b5d8372f0bbc001bbdd3ef94ec4e4bc6493b9123cc15cf63`，原生宿主为 `8e324300ae2ef65412650e41a1abf17fd4b6ec15daf2c986867797170a91187f`。安装前后 310 条消息、134 个任务及消息／配置摘要相同，活动或未确认调用为零，数据库检查 ok；旧版正常退出并在废纸篓备份，新版主进程与宿主运行且无调试参数。

构建后本任务改了两份独立验收脚本，其他任务改了十份翻译、登录、DSH 文件。安装器按 post-build-changes.json 逐文件核对，后续修改保留于共享工作区，不属于此次已安装快照。首个构建未含通用头像身份修正，未安装并已清理。Windows 未实机验证；此记录不把其他会话功能或其后续源码算作已验收。[安装记录](../reports/assets/2026-11-19-provider-mascots/installation.json) · [清理记录](../reports/assets/2026-11-19-provider-mascots/cleanup.json)

## 知识库 Linear 风格 UI 完成记录（2026-11-20）

本轮细化 R35／R82／R87／R89，完成知识库的紧凑查找工具栏、分层列表、独立滚动阅读区、同区新建和窄窗口列表／正文切换。准确总数与最近 60 条的搜索边界保持一致；空库、无匹配结果和保存失败各自呈现，筛选与保存失败保留草稿，返回恢复列表滚动及焦点。代码位于 `apps/desktop-client/renderer/knowledge.tsx` 与独立 `knowledge.css`，复用既有主题、组件和 WorkspaceRuntime。完整说明见[交付报告](../reports/2026-11-20-knowledge-linear-ui.md)与 [K 阶段完成记录](K-knowledge-base.md)。

知识专项 16 项、renderer 独立类型检查、独立 Vite 构建和 7 组真实浏览器验收通过；1440 至 375 像素视口无横向溢出，浅深色共 18 处文字对比度最低 5.23:1，页面异常与真实模型调用均为零。独立产物整体 SHA-256 为 `5aa5c60e24b99f34e09eabe31cd64f3667d610ca4d2ef84f15c8986066c62372`，验收前后一致。[验证汇总](../reports/assets/2026-11-20-knowledge-linear-ui/validation.json)与[浏览器证据](../reports/assets/2026-11-20-knowledge-linear-ui/ui-smoke.json)保存在永久报告目录。

最新全仓验证被架构清单过期阻塞；完整桌面类型检查另被其他任务的 `workspace-opencode-quality.live.test.ts:94` 字段错误阻塞，两项均未算作通过。本轮只交付源码及隔离验收产物，没有替换日常安装包，也未验收 Windows、Linux 或安装后的桌面壳。浏览器、宿主、Runtime 和临时目录已按[清理记录](../reports/assets/2026-11-20-knowledge-linear-ui/cleanup.json)关闭与移除。

<a id="chat-native-feedback-20261120"></a>

## 聊天留白、原生过程与附件预览实施记录（2026-11-20）

本轮细化 R23／R27／R29／R71／R78／R82／R89／R96，承接用户对聊天底部间距、直接执行颜色、附件与产物预览、原生过程和侧栏 Bot 的截图反馈。当前状态为开发源码与隔离验收完成；没有替换日常安装包。[本轮报告](../reports/2026-11-20-chat-native-feedback.md)提供功能、限制与复核命令。

聊天末尾留白独立设为 2rem（32 px），“直接执行”的 full 标签区分浅深金色。侧栏与聊天顶部 Bot 均监听窗口 pointermove，按可见性、减少动态和卸载状态停止；历史工具失败仅在未读时告警，新执行优先，手动表情继续保留。顶部 Bot 的空闲动画开关修正后，已重建并完成最终浏览器验收。

DSH／Claude 写文件回执、Claude 未附 status 的工具终态以及 DSH 实际读取图片的回执统一归一化，供公开过程与阶段资料共同使用。文件结果按回执完成顺序合并，按 attempt 隔离并去重；失败与缺少终态的写入不计入成功产物。公开过程继续保留原事件顺序，只展示公开回执，不承诺隐藏推理。

聊天文件入口依据原生消息的精确引用及冻结 cwd，或成功产物回执，复用 `serveArtifact` 的符号链接、权限与大小边界。冻结目录外、没有成功回执的旧临时文件仍拒绝读取，没有另开任意路径访问接口。

消息中的图像链接提供缩略图和大图，文本／PDF 使用对话框，HTML／Markdown 复用上游预览。输入图片可附加并预览，但当前真实执行器 images 能力未接通，发送被明确阻止；界面预览不能算作模型已收到图片。文件引用解析来自 Apache-2.0 OpenMausBot 的既有固定版本，详见[来源登记](../source-provenance.md)。

最终后端 server／projection／workspace-runtime／workspace-tool-receipts 专项 4 文件、250 项通过，2.88 秒，总墙钟时间 3.43 秒；renderer 专项 21 文件、371 项通过，2.27 秒。永久结论见[后端摘录](../reports/assets/2026-11-20-chat-native-feedback/backend-tests.txt)与[界面测试摘录](../reports/assets/2026-11-20-chat-native-feedback/renderer-tests.txt)。后端的 MaxListenersExceededWarning 保留；摘录包含确切命令、cwd、60 秒进程组硬超时包装及退出码 0。

[完整桌面类型检查](../reports/assets/2026-11-20-chat-native-feedback/typecheck.txt)通过。架构清单正常重建后，根目录 `npm run verify` 通过，计 1,293 项通过、10 项跳过，103 文件通过、3 文件跳过，耗时 16.04 秒，详见[全仓摘录](../reports/assets/2026-11-20-chat-native-feedback/workspace-verify.txt)。该结果包含共享工作区其他任务；各组覆盖重叠，不相加为本批独立新增总数。

独立 renderer 构建命令为 `npm exec -w @dravion/desktop-client -- vite build --outDir .build/chat-native-feedback/renderer`，16.98 秒通过，保留既有大 chunk 警告。独立 host 使用 esbuild、node24 与 external electron 构建，660 个输入指纹均一致。renderer SHA-256 为 `d7cc6e477512f131cc14e6ce7eca52feaaa7281075676524157dad09932d5016`；源码、host、preload 及 renderer 指纹见[构建记录](../reports/assets/2026-11-20-chat-native-feedback/build-and-source-checks.json)。

浏览器 smoke 使用本机 Google Chrome、真实 WorkspaceRuntime 与隔离合成执行器，8 组检查通过，退出码 0，合成调用 2 次、真实模型调用为零。它验证已读失败恢复、回复图片与文本预览、冻结目录内精确引用、成功／失败／图片回执、浅深色、鼠标跟随、输入图片能力提示和窄窗口。完整数据见[浏览器记录](../reports/assets/2026-11-20-chat-native-feedback/browser-checks.json)，报告展示对应截图；旧失败截图已移除。

浅深色实测末条消息与输入框间距均为 50.5 px，独立 padding 为 32 px；1000 px 视口内输入框底部为 984 px。金色状态对比度分别为 5.119897722738596:1 和 5.609078306068638:1；侧栏与顶部 Bot 的眼睛变换均有前后记录，减少动态采样 5 帧只有 1 个唯一帧。pageErrors 与 blockedRequests 均为空，renderer 指纹在验收前后一致。

[最终检查记录](../reports/assets/2026-11-20-chat-native-feedback/final-checks.json)保留九张截图的 SHA-256、代码审查范围与清理结果。smoke 的 finally 已关闭本次 Chrome、server 和 Runtime，并移除夹具目录；剩余调试进程与夹具目录均为空，REA 提取目录也已移除。

本批没有正式安装、真实模型或 Windows／Linux 实机结论，PDF／HTML 查看器也没有单独列入这八组浏览器检查。Muyu 调查仅提供静态参考，安全摘要见[参考分析](../reports/assets/2026-11-20-chat-native-feedback/reference-analysis.json)，不复制其私有代码或用户数据。

<a id="codex-composer-reference-20261120"></a>

## Codex 式输入区与原生客户端调查记录（2026-11-20）

本轮细化 R13／R18／R23／R26／R29／R71／R78／R80／R82／R89／R96，以用户最新截图为视觉基准，修订完全访问、排队消息、文件修改汇总及侧栏底部。实现、包内界面的隔离浏览器验收、定向静态调查与 Muyu 布局观察均已完成。Dravion 0.1.0、构建 `20261120153038` 已安装并重新打开，签名、源码一致性与业务数据保留核对通过。[本轮报告](../reports/2026-11-20-codex-composer-reference.md)承载功能、调查发现与验收边界。

完全访问使用透明底、细线盾牌和橙金文字，沿用原审批与权限边界。队列紧贴输入框上沿，单行截断正文，提供删除、更多菜单中的编辑，以及准确命名的“停止并继续”；不支持的重启菜单隐藏。文件汇总为居中单按钮，使用实际 diff 的数量、绿色新增和红色删除，未知不补零，partial 明确提示；新轮次无变更时清除旧摘要。

排队 HTTP 的 followUp=queue 原先返回 501，现提交到既有 Workspace 队列。chat.cancelQueued 原子校验 channel、queued 与 idle，拒绝已运行或项目调度的工作；取消成功后才恢复编辑草稿。Bot／group 共用带 turnId 的停止调用，queueId 校验防止出队竞态，原调用确认停止后才推进下一条，不新增调度权威。

同轮追加删除左深色竖栏底部重复登录箭头。MuseActivityRail 已移除 connections 入口，settings 按 id 贴底；simpleDesk 底部移除本地插件／Dravion 功能两行与大应用胶囊，改由 DravionSidebarFooter 提供连接卡、头像／用户名、真实工作区和版本菜单。连接卡打开已有模型页，版本菜单保留本地插件、应用、员工、额度及设置入口。

侧栏复用 useDesktopSnapshot 单订阅与既有账号菜单，managedClaudeProbe 从设置页抽到 `apps/desktop-client/shared/connection-status.ts`。Codex 登录状态仅应用于匹配的 connectionID，不把 CLI 可用或未知状态记为已登录，不制造套餐或最新版本信息。[connection-status 测试](../reports/assets/2026-11-20-codex-composer-reference/connection-status-tests.txt)1 文件、10 项通过，193 ms；[侧栏回归](../reports/assets/2026-11-20-codex-composer-reference/sidebar-regression.txt)2 文件、47 项通过，1.35 秒；[完整桌面类型检查](../reports/assets/2026-11-20-codex-composer-reference/sidebar-typecheck.txt)通过。

侧栏测试修正旧的单任务不可展开断言，按现有产品检查首条任务可见、收起时保留当前任务。该测试调整没有改变其他会话负责的产品行为；测试结果不相加为本批独立新增数量。

执行会话通过 CUA 只读观察本机 Muyu 2.0.1，确认底部浅灰账号卡包含提供方、截断标识与真实状态，下方左侧为用户信息、右侧为版本及更新状态。当前 ASAR SHA-256 为 `35fa5b7ceeca97d33db2a62bae3adc6b264c5a648a31af81ccb57b6146e57244`，与 11 月 19 日工具分析的包不同，旧 REA／Craft 覆盖不延伸到当前包，详见[观察记录](../reports/assets/2026-11-20-codex-composer-reference/muyu-sidebar-observation.json)。Dravion 只参考布局，没有复制私有代码、素材、个人资料或参考应用截图。

原生调查对象为本机 Codex 26.1111.71025／28661（位于 ChatGPT.app，bundle id 为 com.openai.codex）和 Claude 6.6395.1。REA 6.8.0 实际检查三个 ASAR 容器，Craft 0.6.1 完成八次单输入静态映射；独立有界 ASAR 读取器读取 31 个资源，11 个定向源码分支形成事实，未把读取过程称为 REA 提取。版本、输入与工具输出指纹见[调查摘要](../reports/assets/2026-11-20-codex-composer-reference/native-app-analysis.json)。

Codex 原生 turn/steer 向活动轮次追加输入，校验 expectedTurnId 并区分接受与未知；当前 Dravion 适配只有 turn/start 与 turn/interrupt，未实现这一运输。“停止并继续”按实际动作命名。原生 steer 与 Claude Agent 工具开放属于本轮调查得到的能力差异，本轮没有授权扩大这些工具或承诺全部接入。Claude 所查 Send now 有停止当前回复、开始新回复或下一步读取等分支，不能统一解释为无中断 steer。

Codex 的委派需要任务或项目／技能指令表达意图、运行时开放多 Agent 工具、模型实际调用创建工具，界面再按父子线程与生命周期事件呈现。Claude 使用 Agent（兼容旧名 Task）工具及 task 系统事件关联父子任务。Dravion 能显示部分原生事件不等于工具已开放；所查 Claude 订阅工具表没有 Agent／Task，父子关联字段也未专门保留。本轮未实际触发子 agent，不把原生子任务等同于员工分工。

本机 Codex 的 collabAgentToolCall／subAgentActivity 与公开文档部分类型名有差异，适配需按版本验证。Codex 与 Claude 主包分别有 7／8 项原生扩展完整性差异，以 observed-untrusted 保留；选定 31 个资源的声明哈希核对一致。REA 清单完整与八次 Craft 单文件 complete 不代表应用全覆盖。调查未读取用户配置或账号数据，31 个提取资源与 8 个临时 Craft 项目已清理；产品未导入参考应用私有源码或素材，见[来源登记](../source-provenance.md)。

最终根目录 `npm run verify` 为 1,489 项通过、1 项跳过，总耗时 29.081 秒；[执行记录](../reports/assets/2026-11-20-codex-composer-reference/repository-final/verification.json)与[完整日志](../reports/assets/2026-11-20-codex-composer-reference/repository-final/repository-validation.txt)已归档。桌面后端最终重跑为 1,201 项通过、50 项跳过，总耗时 16.04 秒，见[执行记录](../reports/assets/2026-11-20-codex-composer-reference/backend-final-retry.json)及[日志](../reports/assets/2026-11-20-codex-composer-reference/backend-final-retry.txt)；两组均使用 60 秒进程组硬上限。[renderer 回归](../reports/assets/2026-11-20-codex-composer-reference/renderer-final.log)为 23 文件、399 项通过，测试耗时 2.19 秒，各组数量不相加。

构建 `20261120152114` 的实际包内 renderer 通过[五组隔离浏览器检查](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/browser-checks.json)，合成调用 2 次、真实模型调用为零，pageErrors 与 externalRequests 均为空。最终构建 `20261120153038` 的 renderer 与其字节一致，因此沿用该组截图和操作结果；[最终包关联](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120153038/package-reference.json)还确认本轮 34 个相关源码文件匹配。

新增浏览器检查断言无 connections 箭头、settings 贴底，连接卡打开模型页；版本菜单七项与原账号菜单可用，实际点击本地插件及连接应用进入不同页面。深色 OpenAI 图标计算样式为 invert(1)，浅色为 none，窄窗口无侧栏溢出。永久截图包括[浅色侧栏](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-light.png)、[深色侧栏](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-dark.png)和[版本菜单](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/sidebar-menu.png)，均为包内界面与隔离数据，不展示用户的日常账号窗口。

浅深色完全访问文字对比度分别为 5.37:1 与 7.84:1，填充为 rgba(0, 0, 0, 0)；950 px 高视口内输入框底部位于 934 px。浏览器记录与最终包的 renderer SHA-256 均为 `a46cdd1f9595d2ae17e476cb3f691f07a13da1ead5a9d5a93a1d82ccca1577b0`。[浅色细节图](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-light-detail.png)和[深色细节图](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/composer-dark-detail.png)展示输入区配色、贴边队列和居中摘要。[清理记录](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120152114/browser-cleanup.json)确认本次 Chrome 已断开，server 与 Runtime 已关闭，临时夹具目录已删除。

[验证后源码复核](../reports/assets/2026-11-20-codex-composer-reference/packaged-20261120153038/source-after-verification.json)确认最终包的 4,036 个源码输入无差异；[差异检查](../reports/assets/2026-11-20-codex-composer-reference/diff-check-final.json)覆盖本轮 34 个相关文件，没有空白格式问题。共享最终包的[构建记录](../reports/assets/2026-11-20-dsh-completion/package-final-v2/build.json)、[安装记录](../reports/assets/2026-11-20-dsh-completion/package-final-v2/install.json)和[七组 Electron GUI 验收](../reports/assets/2026-11-20-dsh-completion/gui-packaged-v2/summary.json)作为同包证据引用，本轮没有重复安装或增加真实模型调用。

[安装后只读复核](../reports/assets/2026-11-20-codex-composer-reference/installed-app-verification.json)确认 `/Applications/Dravion.app` 为 0.1.0／`20261120153038`，严格签名通过，ASAR 与原生宿主哈希匹配候选包，主进程 PID 81072 与宿主 PID 81159 已启动且无调试参数。安装记录确认消息、配置、任务、知识与产物指纹前后一致，安装器未写入应用数据，当前业务权威为 Workspace。至此实现、永久证据、报告与安装重开均已交付，原生 steer／Agent 工具接入保持调查所得的现有能力边界。

<a id="employee-management-20261120"></a>

## 员工管理目录与资料页完成记录（2026-11-20）

用户反馈员工管理入口展示的内容不符合预期，本轮将默认长表单调整为普通员工目录，选择员工后再打开资料。实现、最终包隔离验收及整库验证均已通过，Dravion 0.1.0、构建 `20261120163905` 已安装并重新打开，业务数据保留核对通过。[改版报告](../reports/2026-11-20-employee-management.md)保留前后对照与验收范围。

本轮增量对应六项既有需求，保持现有员工身份、调用和业务数据权威。具体关系如下。

| 需求 | 本轮增量 |
| --- | --- |
| R19 长期员工 | 按概览、配置、工作安排、记忆与技能组织已有身份及长期资料 |
| R29 功能与数据保留 | 复用保存、暂停、值班、项目、记忆、技能及额度入口，保存失败保留草稿 |
| R66 会话导航 | 工作记录复用 openThread 定位原会话，目录返回保留原筛选 |
| R82 统一桌面 | 员工管理目录、组合筛选、明确资料层级、浅深色及窄窗口适配 |
| R92 私人 Bot 与协作边界 | 目录只展示普通员工，私人 Bot 独立，原协作者与调用限额不变 |
| R96 本地唯一业务宿主 | 复用 WorkspaceRuntime、快照和既有命令，不新增业务写入者或调度器 |

`apps/desktop-client/renderer/employees.tsx` 提供默认目录、名字／职责／分组／连接／模型搜索，以及分组和工作状态筛选。employeeActivity 仍是状态来源，工作中、待处理、排队、空闲与暂停／停用分开判断；员工停用时，未确认调用仍显式可见。空结果可清除筛选，新增仅从明确入口打开。

选中员工后默认概览，展示当前或最近工作、原会话入口、模型、项目、工作时间、记忆技能和额度。配置、工作安排、记忆与技能三个标签复用 `apps/desktop-client/renderer/people.tsx` 中的 EmployeeEditor，标签切换保持挂载和草稿，方向键及 Home／End 切换焦点，滚动时标签固定在顶部；返回目录恢复筛选。目录采用紧凑行高、中性浅深色和细分隔；员工已移除时显示资料不可用，不渲染新增表单。

资料保存继续调用 role.patch、role.create、role.project、role.paused 及既有记忆／技能命令，分组通过原 bots PATCH 保存。运行权限、暂停与启用分离，原值班组件和审批／未知保护继续保留。`apps/desktop-client/renderer/employee-management.css` 管理本页布局，DravionExtension 的标签改为“员工管理”；没有改写调用、会话或数据权威。

新增员工与保存分组是两次既有写入。员工创建成功后分组保存失败，同一表单重试保留原 ID，改用 role.patch 更新资料并重试分组保存，不重复 role.create；只有全部成功才进入资料页。失败原因和草稿保留，没有把部分成功当成完整保存。

旧 employee-page-flat 静态断言由 `apps/desktop-client/renderer/employees.test.tsx` 十一项真实渲染交互测试替换，涵盖默认目录与私人 Bot 排除、组合筛选、停用时未确认工作、显式资料打开与返回、标签草稿及原命令、保存失败、键盘、openThread、移除员工、显式新增及分组失败重试不重复创建。`apps/desktop-client/renderer/duty.vitest.config.ts` 保留原三十三项值班测试，合计 44 项通过，执行耗时 0.876 秒；桌面类型检查耗时 2.281 秒通过，见[命令、结果与输入指纹](../reports/assets/2026-11-20-employee-management/renderer-validation.json)。两组均使用 60 秒进程组硬上限。

最终根目录 npm run verify 为 1,486 项通过、1 项跳过，总耗时 27.252 秒，进程组硬上限 60 秒，见[执行记录](../reports/assets/2026-11-20-employee-management/repository-validation-final/verification.json)与[完整日志](../reports/assets/2026-11-20-employee-management/repository-validation-final/repository-validation.txt)。前一次因构建目录清理后缺少 `apps/desktop-client/.build/native-build.json` 导致九项失败；原生构建恢复该记录后重跑通过，原[失败日志](../reports/assets/2026-11-20-employee-management/repository-validation/repository-validation.txt)保留，未放宽验证条件。

五份既有 smoke 脚本已适配新的资料入口。新增 `apps/desktop-client/scripts/smoke-employee-management.ts` 复用现有 WorkspaceRuntime、host 与 Playwright，以合成员工、合成进度和独立临时目录运行，不调用真实模型或接触用户数据；finally 关闭本次浏览器、服务及运行时，并移除业务夹具。

[改版前记录](../reports/assets/2026-11-20-employee-management/baseline-checks.json)使用旧安装包提取的 renderer，SHA-256 为 `a46cdd1f9595d2ae17e476cb3f691f07a13da1ead5a9d5a93a1d82ccca1577b0`；[改版前图](../reports/assets/2026-11-20-employee-management/before-light.png)使用同一组合成员。旧包身份仅证明对照来源，不能作为本次新实现已安装的证据。

[最终签名包浏览器记录](../reports/assets/2026-11-20-employee-management/browser-checks.json)有三组通过：八位普通员工及真实状态；组合筛选、标签草稿、配置和暂停恢复写入原宿主；原会话导航、显式新增、800 px 窄窗口与减少动态。renderer SHA-256 为 `0b32dced4c6df11864ae772aaf7e53d84a03046328d02421be982fc2c36b8060`，pageErrors 与 externalRequests 均为空，usedRealModel 为 false。[浏览器清理](../reports/assets/2026-11-20-employee-management/browser-cleanup.json)与[对照清理](../reports/assets/2026-11-20-employee-management/baseline-cleanup.json)的四项结果均为 true。

最终包永久截图包括[浅色目录](../reports/assets/2026-11-20-employee-management/directory-light.png)、[深色目录](../reports/assets/2026-11-20-employee-management/directory-dark.png)、[浅色概览](../reports/assets/2026-11-20-employee-management/profile-light.png)、[深色概览](../reports/assets/2026-11-20-employee-management/profile-dark.png)、[深色配置](../reports/assets/2026-11-20-employee-management/configuration-dark.png)、[窄窗口目录](../reports/assets/2026-11-20-employee-management/directory-narrow.png)与[窄窗口配置](../reports/assets/2026-11-20-employee-management/configuration-narrow.png)。全部改版图已使用最终签名包 renderer 重新验收生成，图中仍为隔离数据，不展示用户的日常账号窗口或真实模型表现；Windows／Linux 实机未纳入本轮验收。

[包内实现关联](../reports/assets/2026-11-20-employee-management/package-inclusion.json)确认构建 `20261120163905` 的 4,048 个源码输入一致，包含员工目录、样式、表单、重试保护和测试等最终变更。最终 ASAR SHA-256 为 `e272825fe47a0f96304c716700acd70530a280afb76c299286e317d88f126571`，原生宿主 SHA-256 为 `34517013a5c293e42fd5cae565b57fc1d9f410890fe1e791a4236b98754667e3`。

正式安装与重新打开引用另一聊天的[永久安装记录](../reports/assets/2026-11-20-sidebar-bot-appearance/package-final/install.json)。本会话仅只读等待并复用同一签名包，没有重复安装、修改业务数据或向另一聊天发消息。[安装后只读核验](../reports/assets/2026-11-20-employee-management/installed-verification.json)确认已安装包身份匹配、严格签名通过、主进程和原生宿主正在运行且没有调试参数；其中直接计算的 183 个 renderer 文件组合指纹与浏览器验收一致。

安装前后消息、配置、任务、知识库及产物指纹均保持一致，所有 dataPreservation 检查为 true，当前业务权威仍为 Workspace，安装器未写入应用数据。至此实现、永久证据、报告、构建安装与重新打开均已完成，本轮没有等待用户补充或决定的事项。

[最终复核](../reports/assets/2026-11-20-employee-management/final-review.json)确认八个本轮关键源码输入在安装后仍匹配包内构建指纹，git diff --check 通过，尾随空白为空，两次浏览器清理完整；八张截图的 SHA-256 已固定。该记录与报告相互关联，未运行额外模型、测试或重复安装。

## 2026-11-20 侧栏主题与 Bot 外观修复完成记录

本轮细化 R82／R89，修复浅色窗口竖栏仍为黑色，以及 Bot 变红、持续左偏的问题。实现、永久证据、报告、构建安装及清理均已完成；[交付报告](../reports/2026-11-20-sidebar-bot-appearance.md)解释原因与验收范围。

竖栏统一使用既有主题变量，覆盖背景、普通／选中／悬停图标、圆盘、分隔线和提示框。错误表情从上游 34 号永久红色、−6° 左倾改为 13 号中性提醒；双眼按当前眼环质心居中，清除素材本身的左偏坐标。鼠标静止 1.2 秒后平滑清除跟随偏移，离窗也归位；失焦、离屏和减少动态时立即清除平滑残留，卸载释放事件和定时器。真实错误提示、失败状态及员工官方图标保留。

[最终项目验证](../reports/assets/2026-11-20-sidebar-bot-appearance/verify-final.log)有 1,477 项通过、10 项跳过，桌面类型检查通过，Bot 原状态逻辑 7 项通过。[包内 Electron 验收](../reports/assets/2026-11-20-sidebar-bot-appearance/gui-packaged/result.json)通过主题、官方头像、两处 Bot 外观／跟随／归位、真实夹具任务及可见失败消息等检查，未调用真实模型。浅深色普通图标对比度为 5.61:1 与 8.00:1；中性提醒为米白、0°，双眼中点相对球体中心偏差为 0.525 个 viewBox 单位。暂停与卸载时采样五帧均不再变化。

[最终构建](../reports/assets/2026-11-20-sidebar-bot-appearance/package-final/build.json)为 0.1.0／`20261120163905`，4,048 个源码输入构建前后一致、严格签名通过。[安装记录](../reports/assets/2026-11-20-sidebar-bot-appearance/package-final/install.json)确认已替换 `/Applications/Dravion.app` 并重新打开，消息、配置、任务、知识和产物指纹保持一致。[独立复核](../reports/assets/2026-11-20-sidebar-bot-appearance/installed-verification.json)确认源码与包身份没有变化，四次验收端口全部关闭、临时目录全部移除。本轮不声称解决截图中的 Codex 403 账号拒绝，也未增加公证或跨平台验收声明。

[旧 App 清理](../reports/assets/2026-11-20-sidebar-bot-appearance/cleanup/old-apps.json)删除被替换版本和首个未采用候选，新版额外副本由安装器清除。[构建产物清理](../reports/assets/2026-11-20-sidebar-bot-appearance/cleanup/build-artifacts.json)删除 31 个固定目标，约 2.42 GB；保留源码、依赖、迁移备份与用户数据。首次构建因输入变化被拒绝的记录仍保留，没有把不稳定候选用于安装。

<a id="dragon-app-icon-20261120"></a>

## 用户指定龙形应用图标完成记录（2026-11-20）

按用户附件与明确指令替换应用图标，细化 R29／R82 并修订旧奶白渐变图标规则。原稿以原字节保存到 `assets/brand/dravion-app-icon-source.png`，SHA-256 为 `06d60ad4614a37f62377069ee3c84f562b17cd690a42c85408f5f2a0805281fd`。仅处理外围白背景、透明阴影和等比尺寸；主应用、原生宿主、Widget、Windows ICO／PNG 与品牌 PNG 共 14 个输出由 `scripts/generate-app-icons.py` 复用 Pillow 和 macOS iconutil 导出。

初次 PNG ICNS 封装在直接图片读取中正常，但正式 Finder 小尺寸出现花屏；恢复 Apple 原生编码后，以临时应用和最终已安装应用的 `NSWorkspace.icon(forFile:)` 分别验证 16／32／64／128／256 像素的浅深背景显示。失败证据与修正范围保留在[完整报告](../reports/2026-11-20-dragon-app-icon.md)，没有把直接图片预览当成系统图标服务的验收。

最终共同构建 `20261120190957` 已安装并重新打开，4,049 个输入在构建期间稳定，签名、进程与业务数据保留通过。对应整仓验证 1,493 项通过、1 项既有跳过，包内 Electron 12 项检查通过；本轮再次核对 14 个图标相关输入和正式主应用／宿主的 ICNS，均一致，见[独立复核](../reports/assets/2026-11-20-dragon-app-icon/installed-verification.json)。ICNS SHA-256 为 `fc19160b9b202d0a513760d397bff3243fa46403866a0cc7058f5d483d1b1ad0`。

最终屏幕因 macOS 锁屏未能再次截取，报告中的最终系统图标图为离屏绘制；Windows 仅完成资源导出，不声明实机通过。本轮候选目录移入废纸篓，临时校验 App 与图片已清理；保留正式新版、源码、业务数据和报告，没有发送跨聊天消息或清空废纸篓。

<a id="desktop-performance-translation-20261120"></a>

## 桌面读取响应与翻译调查完成记录（2026-11-20）

本轮回应点击／加载慢及 Muyu 翻译借鉴是否经过实际调查的问题，细化 R29／R35／R78／R82／R87／R96。源码、专项与整库验证、最终包界面和安装均已完成，Dravion 0.1.0、构建 `20261120175949` 已重新打开，原有业务数据保留；[交付报告](../reports/2026-11-20-desktop-performance-translation.md)记录响应样本、调查边界及永久证据。

WorkspaceDatabase 提供按数据分类写入、事务回滚与 SQLite 外部提交变化的读取版本；WorkspaceDesktopData 复用它缓存状态、对象分组和旧消息分组，返回独立副本。知识读取只在版本变化时重新校验原记录并构建内存投影；知识、消息和其他业务仍由原 Workspace 保存，未新增可写数据库。

原 trigram 索引先延迟构建，专项测量随后发现首次无匹配搜索仍阻塞 2,151.211 毫秒，最终改用已预处理字段的原生字面匹配，保持原排序、过滤与分页。最终同类首次搜索为 2.803 毫秒；重复搜索为 2.480–2.901 毫秒，不能宣称所有查询均快于旧索引命中。

同一真实库只读样本的普通知识数为 3,011、投影消息为 302。知识首个样本从 3,204.515 降为 495.126 毫秒，后续两次从 537.794–544.091 降为 0.244–0.326 毫秒；快照首个样本从 593.121 降为 60.094 毫秒，后续从 618.556–643.272 降为 13.223–13.863 毫秒。快照聚合大小从 5,913,550 变为 5,913,544 字节，两轮间后台仍运行，不能称全部业务字节一致。证据见[原基线](../reports/assets/2026-11-20-desktop-performance-translation/read-path-before.json)、[搜索定位](../reports/assets/2026-11-20-desktop-performance-translation/search-read-before.json)与[最终读取](../reports/assets/2026-11-20-desktop-performance-translation/read-path-final.json)，均不包含启动、原生 IPC 或浏览器点击计时。

`host/workspace-read-commands.ts` 集中声明翻译进度及知识的八项只读命令，Runtime 不通知变化或刷新 admission，HTTP 不重新获取全局快照；修改型命令保持原行为。翻译界面分离读取错误与执行状态，提供“重新读取进度”，继续读取原翻译 ID，保留取消及未确认调用保护。

[最终宿主专项](../reports/assets/2026-11-20-desktop-performance-translation/targeted-final-tests.json)为 8 文件、177 项通过，命令总耗时 4.339 秒；[翻译共享与界面最终专项](../reports/assets/2026-11-20-desktop-performance-translation/translation-ui-final-tests.json)为 2 文件、28 项通过，总耗时 0.729 秒，均有 60 秒硬上限。缓存覆盖写删、回滚、外部提交及返回值独立；界面确认首次读取失败后恢复同一任务，只提交一次翻译，并忽略已变化输入的旧响应。[宿主日志](../reports/assets/2026-11-20-desktop-performance-translation/targeted-final-tests.log)中的 MaxListenersExceededWarning 原样保留，未宣称已修复。

11 月 19 日永久记录证明 REA 与 Craft 实际用过，但旧 Muyu Craft 仅 12 项、状态 partial，缺少翻译专项事实与指纹。本轮针对 Muyu 2.0.1 完成 REA 容器检查、11 个选定资源校验与 1 处直接静态阅读、6 次 Craft 单文件分析及相关分支核对，补齐方向、门控、发送时机、SSE、缓存和原文保护。调查只证明所选静态路径，不证明真实服务或整包动态行为；当前包也不同于旧包。

[调查摘要](../reports/assets/2026-11-20-desktop-performance-translation/reference-analysis.json)保留实际命令、源文件哈希、局限和清理。未启动 Muyu、读取账号／聊天或调用真实模型；11 个提取资源与 6 个 Craft 项目已删除，产品未导入私有源码。Dravion 的缺少语言跳过规则、尚无部分译文契约等差异单独记录，不扩成本轮未授权的接入承诺。

最终包 renderer 使用 3,000 条合成知识、39 个会话及 314 条消息完成[浏览器交互验收](../reports/assets/2026-11-20-desktop-performance-translation/packaged-browser/checks.json)。员工目录五次点击为 36.218–92.837 毫秒，知识首屏 71.290 毫秒、首次搜索 34.185 毫秒、详情 255.905 毫秒，12 次只读查询触发 0 次全局快照刷新，页面异常和外部请求为空。宿主首次装载为 347.877 毫秒、renderer 导航可用为 262.306 毫秒，均不包含原生整机启动；四张浅深色员工／知识截图见交付报告。

[实际包内 Electron 验收](../reports/assets/2026-11-20-desktop-performance-translation/packaged-electron/result.json)有 12 项检查通过，真实 Swift 系统进程配合隔离合成执行器，验证唯一 Workspace 权威、发送与历史重载、取消、技能及文件产物、配置删除和待处理工作。未调用真实模型或真实 DSH；[权威记录](../reports/assets/2026-11-20-desktop-performance-translation/packaged-electron/workspace-authority.json)与[输入指纹](../reports/assets/2026-11-20-desktop-performance-translation/packaged-electron/runner-inputs.json)保留具体范围。

[整库最终验证](../reports/assets/2026-11-20-desktop-performance-translation/repository-final/verification.json)等价执行 npm run verify 内容，测试分四片，每个进程组硬上限 60 秒。共 119 个文件，其中 118 通过、1 跳过；1,493 项通过、1 项既有跳过，边界、许可、架构、集成设置、清理及类型检查均通过。首轮因架构清单过期与缺少 native-build.json 造成九项原生测试失败，更新清单并完整构建恢复元数据后重跑通过，原[失败记录](../reports/assets/2026-11-20-desktop-performance-translation/repository-verification/verification.json)保留，没有改为跳过。

[最终构建](../reports/assets/2026-11-20-desktop-performance-translation/package-final/build.json)的 4,054 个输入前后一致，组合 SHA-256 为 `0d2e71c6fddf474d9e5eb248f2fcac4c04651c2b130a650178596f33bed4a3df`，当前源码只读复核亦全部匹配。首次输出目录被纳入源码扫描，943 个生成文件导致候选拒绝；[拒绝记录](../reports/assets/2026-11-20-desktop-performance-translation/package/rejection.json)确认原源码未变，改用既有忽略目录后重打通过。

[安装记录](../reports/assets/2026-11-20-desktop-performance-translation/installation.json)确认 0.1.0／`20261120175949` 严格签名通过，已安装包与验收包一致，主进程和原生宿主运行且无调试参数。消息数 314、任务数 136 及消息／配置／知识／产物指纹保持，全部 preserved 检查为 true，安装器未写入业务数据。[安装后启动](../reports/assets/2026-11-20-desktop-performance-translation/installed-startup-after.json)首次导航可用为 1,669 毫秒，与[旧版](../reports/assets/2026-11-20-desktop-performance-translation/installed-startup-before.json)的 1,651 毫秒接近；条件未受控，不作为端到端启动加速证明。

[最终清理](../reports/assets/2026-11-20-desktop-performance-translation/final-cleanup.json)确认 renderer 提取目录、失败候选、浏览器／隔离服务、Electron 夹具进程和调试端口均已清理，新版额外副本已删除。正式应用保留运行，旧应用只移入废纸篓，未清空废纸篓或共享构建缓存。本轮代码、永久证据、报告及安装重开已交付，无等待用户决定的事项。

18:21（上海时间）按用户后续要求再次打开最新产物并清理旧构建。正式 `20261120175949` 已置前并显示八位员工的管理目录；签名及包指纹复核通过。复用固定目标与占用检查，将 31 项可重新生成的构建产物（约 2.35 GB 分配空间）及剩余发布日志移到废纸篓，正式应用和原生宿主继续运行，源码、依赖、运行 sidecar、业务数据与报告保留；没有清空废纸篓或宣称已释放磁盘。证据见[预检](../reports/assets/2026-11-20-desktop-performance-translation/reopen-cleanup/artifact-preview.json)及[执行回执](../reports/assets/2026-11-20-desktop-performance-translation/reopen-cleanup/cleanup-result.json)。

## 2026-11-20 模型选择弹窗修复完成记录

本轮细化 R67／R82／R88／R89，解决用户截图中模型“选择的选不到”。旧版完整来源菜单沿用简单菜单 480 像素上限，用量与连接同时出现后列表只剩 98 像素；搜索回车读取父级另一份 query，导致有结果仍不能回车选择。根因、操作说明及截图见[交付报告](../reports/2026-11-20-model-picker-usability.md)。

`ModelPicker` 复用位置算法为完整菜单单独安排 680 像素高度预算，并限制在可用视口内。`SourceModelMenu` 使用有界 flex、独立底部确认区、滚动列表与尺寸观察，展开／重开／窗口缩放后露出模型；搜索键盘共用实际输入值，Escape 先清搜索再关闭。底部明确当前使用与待应用，继续显式保存，保留等级、私人来源、供应商和忙碌调用边界。

针对性命令 `npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 有 74 项通过；来源测试 7 项通过，桌面类型检查通过；`npm run verify` 在 21.484 秒内完成，1,477 项通过、10 项跳过。命令、日志及 60 秒硬超时记录均在 [永久证据目录](../reports/assets/2026-11-20-model-picker-usability/)。

旧安装包复现、开发版两轮、Workspace 开发验收、最终签名包与输入框回归均使用临时数据。最终 `--model-picker` 的真实窗口在 1440×960 下列表高 304 像素，在 900×640 下为 187 像素；滚轮访问末尾、鼠标选中、搜索回车、无匹配禁用、Escape、持久化、连接与等级同时保存、浅深色均通过。用量响应明确为合成夹具，没有真实模型调用。

构建 `20261120172606` 的 4,050 个输入构建前后一致，严格签名通过，已替换 `/Applications/Dravion.app` 并重开。安装记录确认 314 条消息、136 条分工、配置、知识库、产物及数据库状态保持一致。构建后仅修订未入包的旧输入框验收断言，使其正确区分 Workspace 和旧宿主错误文案；精确逆替换可恢复构建时摘要，最终包回归通过，安装器显式登记该差异。

旧 App 已按精确身份删除，新版额外候选副本由安装器清除；本轮 30 项构建产物共约 2.36 GB 按固定清单清理，保留源码、依赖、备份与用户数据。七次验收全部正常退出、端口关闭、临时目录删除。最终进程、签名与八个本轮关键源码摘要复核见 [installed-verification.json](../reports/assets/2026-11-20-model-picker-usability/installed-verification.json)。安装后另有五个宿主／翻译文件发生共享工作区变化，已记录当前摘要与未入包事实，不覆盖其他工作。本轮不声明解决账号 403、增加公证或完成 Windows／Linux 实机验收。

<a id="provider-avatar-refresh-20261120"></a>

## 2026-11-20 豆包与 Claude 官方头像完成记录

本轮落实 R82 最新补充。豆包原先没有品牌编号与连接映射，现复用已签名 Doubao 2.36.8 的公开应用图标，提供官方短发女孩头像、`doubao-app` 默认映射和选择器选项；豆包模型名也由同一映射识别。Claude 改用官方 CLI 2.1.319 的正面待机字形，转为居中 SVG，并调整显示比例。上传图片、显式头像选择、私人助手身份和真实工作状态仍使用原优先级及实现。

[素材来源](../reports/assets/2026-11-20-provider-avatar-refresh/asset-origin.json)记录豆包原 ICNS 摘要与签名主体、Claude 来源版本；原图、默认字符姿势、许可与十一份文件摘要保存在 `assets/brand/providers`。本轮未读取用户数据或凭据，未复制客户端运行时代码。

专项命令为 `vitest run --config vitest.config.ts test/brand-avatars.test.ts test/character-avatars.test.ts test/projection.test.ts test/server.test.ts --maxWorkers=3`（在 `apps/desktop-client` 下执行），373 项通过，桌面类型检查通过。`preview-avatars.mjs` 和 `verify-provider-avatars.mjs` 的七组正式组件检查覆盖浅深色、16–112 像素、状态、招呼、暂停与窄窗口。[完整证据](../reports/assets/2026-11-20-provider-avatar-refresh/targeted-verification.json)记录命令、时间与结果；后端每组进程限时 60 秒。

首次打包期间另一任务修改共享源码，候选被[指纹校验拒绝](../reports/assets/2026-11-20-provider-avatar-refresh/package/rejection.json)，未安装且已删除。最终复用项目工作空间任务的共同签名包 `0.1.0 / 20261120212244`，4,076 个源码输入构建前后一致，组合 SHA-256 为 `b7f77400e70dbb75db4c1222866b9132021ece5d18d4e2934811a0c6296c8588`。[共同包核对](../reports/assets/2026-11-20-provider-avatar-refresh/shared-build-verification.json)确认本轮十四个头像输入原样入包。首次整库分组验收为 1,555 项通过、1 项跳过；共同源码最后 `npm run verify` 为 1,554 项通过、10 项跳过，两次口径各自保留。

最终对该签名包执行 `smoke-electron.mjs --character-avatars`，九项检查通过，包括豆包／Claude 保存与重载、原角色兼容、浅深色、800 像素窗口可点击及工作动效结束。[包内结果](../reports/assets/2026-11-20-provider-avatar-refresh/packaged-final/result.json)和截图均已永久保存。它使用隔离合成数据，不代表真实模型验收。

应用已安装并重新打开。[安装核对](../reports/assets/2026-11-20-provider-avatar-refresh/installed-verification.json)确认 ASAR 为 `9df9769b24649bb16bca78abe2505c38d527181ff96c484705f6390ad7326291`，主进程与原生宿主无调试参数；共同安装记录确认所有业务摘要保持。旧 `20261120204101` 已移入废纸篓，新包候选副本与本轮临时预览已清理，永久证据与共享缓存保留。代码未提交或推送；完整人可读交付见[头像优化报告](../reports/2026-11-20-provider-avatar-refresh.md)。

<a id="claude-interaction-colors-20261120"></a>

## 2026-11-20 Claude 风格选中态与按钮完成记录

本轮细化 R29／R82，落实用户“选中的样式和按钮不要蓝色，按照 Claude 的配色”的要求。交互强调色集中在 `apps/desktop-client/renderer/interaction-palette.css`，覆盖按钮、选中标记、焦点、复选控件和文字选择；十三套主题与预览继承同一语义变量，沿用原皮肤状态和持久化。原蓝色来自上游默认 accent／focus；主按钮另修正不存在的 `color-accent-on` 引用。色卡中英文描述、三份上游文件的补丁摘要、需求与来源记录同步更新。

本机 Claude 6.6395.1 的静态样式提供 15° 陶土品牌色与暖灰参考，记录文件 SHA-256 为 `d6be24cc805f64dad91d1c45de0405d2518b0875830d43e4317775371bd6febc`。没有复制私有实现或读取账号数据。浅色按钮为 `#ad5035`、深色为 `#d97757`，对应前景为 `#fffdf9`／`#211a16`；显示模式由原主题的 color-scheme 决定。

桌面 `npm run typecheck -w @dravion/desktop-client` 通过。最终 `python3 scripts/verify-dsh-desktop.py --suite repository --evidence-dir docs/reports/assets/2026-11-20-claude-interaction-colors/repository-delivery` 执行 `npm run verify`，1,563 项通过、1 项既有跳过，总计 26.51 秒，每组进程保持 60 秒硬上限。初次架构清单过期按既有生成器修复；界面检查中的同名函数和过渡态取色问题均保留失败记录并修正。

构建 `0.1.0 / 20261120221452` 的 4,081 项源码输入构建前后一致，组合 SHA-256 为 `95a61e23b22c75a98e5a8dc4eebfbc0845678b5f095eab8375e9646d1dbbf2c5`；ASAR 为 `ab8fd9ac6d178acc7d28c53fd7d88f7f1ba7a1084f3443f6d344c3281c4e6749`。以 `DRAVION_WORKSPACE_FIXTURE=1` 对该签名包执行 `smoke-electron.mjs --appearance`，17 项检查通过，覆盖全部主题、系统跟随、重载、900×640、浅深色按钮状态、对比度及原完全访问文字。浅／深主按钮对比度分别为 5.20:1／5.50:1，禁用态按透明度合成后为 5.24:1／6.74:1；禁用状态是隔离样式探针，不是实际保存失败。

通过原验证安装器替换 `/Applications/Dravion.app` 并重开，签名、包身份、主进程与原生宿主核对通过，无调试参数。前后 314 条消息、136 项分工、配置、知识库与产物摘要一致。旧 `20261120212244` 移入废纸篓，候选 App 副本与全部验证夹具清理，未清空废纸篓；Windows／Linux 没有实机验收。代码、截图、构建与安装回执见[人可读报告](../reports/2026-11-20-claude-interaction-colors.md)及[证据目录](../reports/assets/2026-11-20-claude-interaction-colors/)。

<a id="claude-account-surface-delivery-20261121"></a>

## Claude 风格账号入口与界面层次交付复核（2026-11-21）

本轮完成 R29／R82 的账号入口与配色细化：左下角使用紧凑头像、真实资料显示名、工作区状态和下拉箭头，独立保留桌面组件入口；账号菜单增加身份信息，沿用原模型账号、额度与设置入口。默认浅色采用暖纸底色，深色采用炭灰层次，输入区、菜单、边框和三级文字统一调整，发送按钮使用陶土色。没有根据参考图虚构套餐，原认证、账号绑定、权限及主题持久化路径保持。

中断期间的共同签名包已经通过账号／侧栏九项检查与外观十八项检查，包括浅深色、十三套主题、草稿保持、键盘、长名称、窄窗口、折叠侧栏及按钮对比度。本轮复用[账号结果](../reports/assets/2026-11-21-employee-status-and-account/gui-packaged/result.json)、[外观结果](../reports/assets/2026-11-21-employee-status-and-account/appearance-packaged/result.json)、[76 项专项与类型检查](../reports/assets/2026-11-21-employee-status-and-account/targeted-verification.json)及[整仓验证](../reports/assets/2026-11-21-employee-status-and-account/repository-final/verification.json)（1,571 项通过、1 项既有跳过），没有重复测试或再次安装。

北京时间 18:06 的[只读复核](../reports/assets/2026-11-20-claude-account-surface/delivery-recheck.json)确认已安装包全部 275 个前端文件匹配已验收冻结清单，七个上游文件摘要匹配补丁登记，严格签名通过；主程序与原生宿主正常运行且无调试参数，正式应用已打开到前台。版本为 0.1.0，基础构建号为 `20261121161859`，前端修订时间为北京时间 2026-11-21 17:34:38，ASAR SHA-256 为 `6caf9742cd202c79351dd07b37305230cd735a10c1e22236fb64065401a271cd`。

该产物是共同签名包的冻结前端更新，当前共享工作区仍有后续修改，不等于整个现有工作区重新全量构建。验收使用隔离合成账号，不代表真实账号认证、额度、翻译或生图质量，也不包含 Windows／Linux 实机。安装数据保留与清理沿用[共同回执](../reports/assets/2026-11-21-employee-status-and-account/installation.json)；六张最终浅深色截图已复制到本轮永久证据目录，并校验与来源一致。代码、证据与独立[人可读总结](../reports/2026-11-20-claude-account-surface.md)齐全，未提交或推送。

## 2026-11-21 Codex 思考等级与执行提示修复记录

本轮细化 R67／R82／R88，回应用户截图中的重复重连、服务繁忙提示、未知模型资料和等级只能默认。实现与开发界面验收已完成，候选包与正式安装状态以[交付报告](../reports/2026-11-21-codex-model-effort-fix.md)为准；所有证据位于 `docs/reports/assets/2026-11-21-codex-model-effort-fix/`，没有取消真实任务、提交或推送代码。

### 实现及边界

输入框复用 OpenMausBot 的 `ModelPicker`、同一 `writeEffort/setModel` 与员工配置，增加独立 `ReasoningEffortControl` 小浮层、分档滑条、原生名称、恢复默认、键盘与焦点恢复。`ChatView` 显式开启等级入口；浅深色及 760×640 窄窗口通过。没有第二份等级选择状态，运行中修改仅用于后续调用，旧未知值保持可见且不折算。

原刷新只重读静态目录，现 `model-source-refresh.ts` 请求 `connection.models` 后刷新投影。`RelayReasoningModel.providerID`、`ModelSources`、`Persistence`、WorkspaceRuntime 与两个 Swift 命令入口统一区分默认客户端及供应商范围；同来源原生空等级也具权威，拒绝错误 scope 与读取中配置变化。CC Switch 凭据只通过受保护环境传递，不改其全局选择，不把 Codex 等级赋给 Pi。

`Providers.codexSelection` 为 MCP 启动预检、会话恢复、CLI 与 AppServer 共用所选模型及显式 effort。执行记录合并只发生在同一次 attempt、相邻、相同次数与原因的重连；原文合并保留，跨正常进度、不同原因及显式不同 turn 不合并。服务繁忙中文说明只在结构化诊断佐证时折叠重复最终回声；失败状态与 retry 保留，普通模型正文不误分类。

模型名不一致没有被认定为实际换模。当前仓库无硬编码 `gpt-5.6-luna`，本机没有子 Agent 模型覆盖；修复了预检配置不一致，但没有证据把截图中的该警告唯一归因于预检。服务繁忙依赖上游，本轮没有真实模型调用或恢复证明。

### 自动化原始结果

以下验证均保存完整日志；针对性测试与整仓测试部分重叠，不将数量相加。后端测试执行以进程组 60 秒为硬上限，Swift 编译与测试分开执行。

| 验证 | 原始结果与证据 |
| --- | --- |
| 宿主 validation／projection／notices | 3 文件，183 项通过；[host-tests.txt](../reports/assets/2026-11-21-codex-model-effort-fix/host-tests.txt) |
| 等级组件及刷新胶水 | 5 文件，98 项通过，桌面 typecheck 通过；[ui-unit-tests.txt](../reports/assets/2026-11-21-codex-model-effort-fix/ui-unit-tests.txt) |
| 渲染提示相关回归 | `npm run test:notices -w @dravion/desktop-client`，23 文件，401 项通过，3.194 秒；[renderer-notices-tests.txt](../reports/assets/2026-11-21-codex-model-effort-fix/renderer-notices-tests.txt) |
| 整仓 verify 等价步骤 | 边界／许可／架构／集成设置／清理／类型检查及四分片测试通过，124 文件通过、1 文件既有跳过；1,598 项通过、1 项既有跳过；[verification.json](../reports/assets/2026-11-21-codex-model-effort-fix/repository-final/verification.json) |
| Swift 相关套件 | 首轮 68 项含 4 issues，ModelSources、RelayCodex、Codex CLI 三套件通过；ReasoningEffort 两个用例内部 3 秒等待超时，单独重跑 8 项均通过，10.267 秒；[首轮日志](../reports/assets/2026-11-21-codex-model-effort-fix/swift-tests.txt)、[重跑日志](../reports/assets/2026-11-21-codex-model-effort-fix/swift-effort-recheck.txt) |
| 原生隔离边界 | `AuthorityTests/systemModelCatalogFixtureCannotReachRealExecutablesOrSharedSockets`，1 项通过，0.310 秒；[native-catalog-boundary-tests.txt](../reports/assets/2026-11-21-codex-model-effort-fix/native-catalog-boundary-tests.txt) |

隔离宿主仅允许本次 fixture-home 内解析符号链接后仍在边界内的显式可执行 Codex `model/list`；真实探测、外部 executable、指向外部的符号链接与共享桌面 socket 仍拒绝。GUI 首轮因旧隔离 guard 拒绝合成目录执行器而失败，修正守卫后重跑；失败目录 `model-picker/`、`model-picker-native/` 保留清理回执，没有把失败抹掉。

Swift 更早的锁竞争超时、并行源码变化编译失败与旧 CLI fixture 的全局 `-c` 解析错误，分别保留在 `swift-tests-lock-timeout.txt`、`swift-tests-concurrent-source-failure.txt`、`swift-tests-before-fixture-update.txt`。最终相关套件结果见上表，不将旧失败记录表述为通过。

### 客户端与真实窗口证据

20:31 上海时间，已安装 Codex CLI `0.171.0-alpha.13` 只读 `model/list` 返回 `gpt-6-astra: low,medium,high,xhigh,max,ultra`（默认 low）及 `gpt-6.2-astra: xhigh,max`（默认 max），进程 exit 0，见[local-codex-model-catalog.json](../reports/assets/2026-11-21-codex-model-effort-fix/local-codex-model-catalog.json)。CC Switch 的当前目录在截图后有更新，因此本次观测不用于倒推截图当时的能力，也不代表所有供应商。

Workspace 权威下开发版实际 Electron 窗口配合真实 Swift 系统进程与隔离 Python JSONL 执行器，[模型检查 15 项通过](../reports/assets/2026-11-21-codex-model-effort-fix/model-picker-final/result.json)：原生刷新六档、键盘、滑条点击、reset、reload、Esc 焦点、长目录、搜索、连接切换与 CCS 全局不变。[执行提示 10 项通过](../reports/assets/2026-11-21-codex-model-effort-fix/execution-notices/result.json)：stderr 与结构化重连各合并一行、保留详情、主题窄窗、群聊与历史重载、最终 failed 与 retry。各目录均保留截图、输入指纹、renderer diagnostics 与 cleanup；没有真实模型调用。

### 打包及安装保护

首次全量打包因另一任务在构建中修改六个翻译／启动相关输入被拒绝，[rejection.json](../reports/assets/2026-11-21-codex-model-effort-fix/package-final/rejection.json)记录 4,102 个输入变为 4,104 个。未安装该候选；遵从用户“不发消息，等待它完成”的约束，只读检查其他任务进度，不请求跨聊天冻结。

真实库只读安装预检为 `integrity=ok, activeOrUnconfirmed=2`。两条记录分别是同一翻译的 queued assignment／idle call 与 pending effect，创建于 `2026-11-21T11:40:10.664Z`，见[installation-preflight.json](../reports/assets/2026-11-21-codex-model-effort-fix/installation-preflight.json)。这是安装器防止丢失未结束工作而拒绝退出应用，不是自动审批拒绝；没有绕过保护、取消工作或直接写业务库。

第二次构建在检测到另一任务继续修改翻译依赖时主动停止，自己启动的全部构建进程退出，没有产生 App 候选，见[停止记录](../reports/assets/2026-11-21-codex-model-effort-fix/package-candidate2/rejection.json)及[清理](../reports/assets/2026-11-21-codex-model-effort-fix/package-candidate2/cleanup.json)。随后只读等待共享源码稳定，复用翻译任务生成的共同签名包，未向另一聊天发消息。

### 最终候选验收（21:10 上海时间）

共同候选 `0.1.0 / 20261121210536` 的 4,110 个输入在构建前后保持一致，组合 SHA-256 为 `9d0b50f5857cc83773d088836f192579d75bd168a9dc19ec9d34c173a1929335`；ASAR 为 `3344df3112342551257a1fc719450d6305e495685eee85d9cc4e614439401d24`，原生宿主为 `0b64225c47ccc199667e06b75dc9324dfef4b3cad1d9514b715a294aaa42c877`。构建与严格签名通过，原始记录复制到[package-shared](../reports/assets/2026-11-21-codex-model-effort-fix/package-shared/build.json)，并独立确认 20 个本轮关键输入原样包含，见[shared-build-verification.json](../reports/assets/2026-11-21-codex-model-effort-fix/shared-build-verification.json)。

稳定共享源码对应的整仓验证为 1,602 项通过、1 项既有跳过，124 文件通过、1 文件既有跳过，所有前置检查与类型检查通过。复用另一任务已完成的验证，没有重复运行；[结果](../reports/assets/2026-11-21-codex-model-effort-fix/shared-repository-final/verification.json)及[复制来源摘要](../reports/assets/2026-11-21-codex-model-effort-fix/shared-repository-final/provenance.json)保存在本轮证据目录，294 个验证输入的当前摘要仍一致。

用签名候选本身运行 `smoke-electron.mjs --model-picker` 与 `--execution-notices`，分别[15 项](../reports/assets/2026-11-21-codex-model-effort-fix/model-picker-packaged/result.json)和[10 项](../reports/assets/2026-11-21-codex-model-effort-fix/execution-notices-packaged/result.json)通过，`packaged=true`、`authority=workspace`、`fixture=true`、`usedRealModel=false`。协议执行器只接收 initialize／initialized／model/list；没有真实模型任务。两个真实窗口均正常退出、调试端口关闭、隔离数据删除，无 renderer 异常；浅深色与窄窗截图保存在对应目录。

[最终复核](../reports/assets/2026-11-21-codex-model-effort-fix/final-review.json)确认当前全量源码仍匹配该包、严格签名有效、截图摘要固定。21:09 的[再次安装预检](../reports/assets/2026-11-21-codex-model-effort-fix/installation-preflight-latest.json)当时被同一旧翻译阻挡；后续用户明确选择取消旧翻译并安装，操作结果见下节。永久证据不依赖可清理的候选目录。

### 用户确认后的取消、安装与重开（21:23 上海时间）

用户回复“取消旧翻译并安装（推荐）”后完成了正式替换。窗口自动化连接连续超时，取消改用应用原有 `WorkspaceEngine.stop` 领域命令；没有直接 SQL 改状态，没有启动 WorkspaceHost 或执行器，也没有发送跨聊天消息。

先运行 `node node_modules/vitest/vitest.mjs run packages/workspace-core/test/engine.test.ts -t 'can cancel before launch without starting an external call'`，1 项通过、9 项未选择，进程组 60 秒硬上限，耗时 0.668 秒，见[取消回归](../reports/assets/2026-11-21-codex-model-effort-fix/cancellation-regression.json)。旧版随后通过 SIGTERM 进入 Electron 的 `app.quit`／`runtime.close` 流程，全部进程正常退出，未强杀，见[退出回执](../reports/assets/2026-11-21-codex-model-effort-fix/normal-shutdown.json)。

[维护入口](../reports/assets/2026-11-21-codex-model-effort-fix/cancel-queued-translation.mjs)只取消用户确认的 19:40:10 旧翻译，在独占写入租约及一个原子事务内核实 queued／idle／not_started 与唯一 pending effect，然后执行 `translation-stop:<id>`。分工变为 settled／cancelled，effect 变为 cancelled，原文和翻译对象不变；除正常引擎记录与该分工／effect 外，58,791 条受保护记录的摘要一致，见[取消回执](../reports/assets/2026-11-21-codex-model-effort-fix/translation-cancellation.json)。未发起真实模型调用。

[取消后只读检查](../reports/assets/2026-11-21-codex-model-effort-fix/installation-preflight-after-cancellation.json)确认 336 条消息和原文保留，`activeOrUnconfirmed=0`、`databaseQuickCheck=ok`。随后执行既有 `scripts/install-verified-macos.py`，来源参数为本轮 `package-shared/build.json` 与 `source-after-build.json`，没有绕过任何源码、活跃任务或签名保护。

[安装记录](../reports/assets/2026-11-21-codex-model-effort-fix/installation.json)为 `status=passed, phase=verified`：`/Applications/Dravion.app` 现为 `0.1.0 / 20261121210536`，ASAR／原生宿主匹配已验收包、严格签名通过，主程序及原生宿主运行，无调试参数。安装前后 336 条消息、148 条分工、配置、知识库及附件摘要全部一致。旧版 `20261121192826` 移入专属废纸篓目录，未清空；本轮额外候选副本已删除。正式窗口未能重新目视确认，包内界面证据仍为此前通过的 25 项隔离验收，安装后的启动由实际进程与完整性记录确认。

<a id="provider-model-catalog-20261122"></a>

## 2026-11-22 供应商模型目录修复

按用户截图细化 R67／R82／R88／R96，采纳 ADR-073。原 Codex 刷新把原生结果裁回配置模型，Claude／Pi 只重读配置；现供应商模型来自对应 HTTP 接口，原生目录只提供能力。ModelSources 的同一个有效组用于展示、保存和执行；配置模型有独立来源标记，接口计数保持真实。

### 实现与验证

ProviderModelDiscovery 复用原 API 边界、CCS 只读选择器和 CodexConnector。接口原始名称、标签、时间与配置指纹保存到 providerModelCatalogs，地址和密钥不进入缓存。读取中配置变化、错误供应商、无效目录及不完整分页拒绝保存；多个供应商刷新合并最新元数据，保留员工和连接默认。Pi 当前选择与显式绑定共用目录，不继承 Codex 等级。

`python3 platforms/desktop/Scripts/test.py --locked --filter 'ModelSourcesTests|CCSwitchConfigurationTests|DeepSeekTranslationTests'` 通过 28 项 Swift 测试定义，用时 2.659 秒；参数化分支覆盖五种 HTTP 拒绝、无效 JSON／分页、超限和凭据回显。API 独有模型能保存并传到实际隔离 Claude／Codex CLI，配置模型在接口未列出时仍能保存和预检。完整名称与输出见 [native-release-inputs.log](../reports/assets/2026-11-22-provider-model-catalog/native-release-inputs.log)。

Workspace 专项 314 项通过，103 项菜单／等级／原控件测试通过，桌面类型检查和构建通过。完整回执见 [workspace-verified](../reports/assets/2026-11-22-provider-model-catalog/workspace-verified/verification.json)、[菜单测试](../reports/assets/2026-11-22-provider-model-catalog/ui-release-inputs/result.json)、[类型日志](../reports/assets/2026-11-22-provider-model-catalog/desktop-typecheck.log)及 [构建日志](../reports/assets/2026-11-22-provider-model-catalog/desktop-final-build.log)。

`python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4` 完整 verify 链通过：四片分别 644、225、381、373 项，共 1,623 项通过，1 项既有跳过，各进程组硬上限 60 秒。首次仅架构库存未更新而失败；通过原 architecture:snapshot 更新库存后整链通过，后续 UI 滚动定位变化再次核对库存通过。[整库回执](../reports/assets/2026-11-22-provider-model-catalog/repository-final/verification.json)保留各项原始结果，首次失败记录未覆盖。

### 实际窗口与真实接口

Workspace 权威、实际 Electron 窗口、真实 Swift 系统进程与隔离模型接口完成 17 项检查。接口分页列出 25 个模型；未预填模型的供应商自动取得新模型，整行位于滚动区域内，默认等级和模型选择可保存，reload 保留且不重复请求接口。浅深色与窄窗口、搜索、连接切换、思考等级和 CCS 全局不变均通过，见 [窗口回执](../reports/assets/2026-11-22-provider-model-catalog/development-verified/result.json)、[接口请求](../reports/assets/2026-11-22-provider-model-catalog/development-verified/supplier-api-requests.json)与 [清理](../reports/assets/2026-11-22-provider-model-catalog/development-verified/fixture-cleanup.json)。

真实 DeepSeeklglg 元数据 GET 用时 0.162 秒，接口返回 2 个模型，其中 1 个配置中没有；另保留 1 个接口未列出的配置模型，共 3 个有效选择。Agent Router 返回 HTTP 401，AI INPUT 返回 HTTP 403，xsj-1000 TLS 连接失败（-1200），未降低证书校验或换用其他来源。这些是目录接口观测，不宣称所有模型可推理；真实推理调用为零，来源 ID、凭据和私人数据未保存。见 [DeepSeek](../reports/assets/2026-11-22-provider-model-catalog/real-deepseek-final/results.json)与 [Codex 供应商](../reports/assets/2026-11-22-provider-model-catalog/real-codex-final/results.json)。

首次窗口验收的备用连接未绑定额度，脚本等待额度菜单而失败；修正该作用域的断言及搜索状态后重验通过。截图发现新数据到达后的行定位需要再次触发，已补充目录内容依赖和完整行边界断言，最终图像通过。所有本轮窗口和接口进程均已关闭，未操作日常 Chrome 或真实聊天。

### 打包与安装

候选为 0.1.0／20261122021754，4,110 个源码输入前后一致，合并 SHA-256 为 4eea6cfc688f5541378190d1fb0fc3e90c78752b7c65fcd90525ac79d78cb646，严格签名通过，用时 395.196 秒。归档 SHA-256 为 6e17cf71da538afb98140e720856faa304efd345be7b65cd3fe37b4e923fb0bb，原生宿主为 f0042594e8028917190277dc2b86433ecd3db34d9cbedfb936da3261318756f4，见 [打包回执](../reports/assets/2026-11-22-provider-model-catalog/package/build.json)。

签名包再次以 Workspace、真实 Electron／Swift 和隔离元数据接口完成 17 项窗口检查，源码、脚本和可执行文件指纹在验收期间未变，见 [包内回执](../reports/assets/2026-11-22-provider-model-catalog/packaged-window/result.json)及 [清理](../reports/assets/2026-11-22-provider-model-catalog/packaged-window/fixture-cleanup.json)。

构建前预检为 Workspace、338 条消息、149 项分工、activeOrUnconfirmed=0、databaseQuickCheck=ok。打包期间 02:17 新增一项 queued／idle 分工及 pending effect，安装器因 activeOrUnconfirmed=2 在应用替换前停止，没有写入安装状态或动业务数据。用户随后明确选择保留工作、等结束再安装；当时按此授权只读等待。原始 [预检](../reports/assets/2026-11-22-provider-model-catalog/installation-preflight.json)、[安装保护输出](../reports/assets/2026-11-22-provider-model-catalog/installation-run.log)与 [等待](../reports/assets/2026-11-22-provider-model-catalog/installation-wait.jsonl)保留，旧候选未作为最终交付安装。

11 月 22 日上午继续时，正式应用已退出，正常打开旧版后原队列仍为 queued／idle。只读检查宿主 work:blocked 记录，并复用 workHoursPermit 计算，确认门控来自员工工作时间：周一至周五 09:00–18:00（Asia/Shanghai），下一次可接单为 2026-11-23 09:00。原工作及排班未改，见 [等待原因回执](../reports/assets/2026-11-22-provider-model-catalog/installation-wait-diagnosis.json)。安装输入的 4,110 个文件再次比对全部一致；最终 [本轮源码差异](../reports/assets/2026-11-22-provider-model-catalog/task-changes.diff)与 [摘要](../reports/assets/2026-11-22-provider-model-catalog/source-change-review.json)已补入两个新增文件及最后的滚动定位／整行断言。

当时在构建临时目录启动安装续接进程，等待原 installation-ready-preflight.json 成功回执后执行同一 install-verified-macos.py 命令，未修改冻结的产品或 scripts 输入。原只读等待超过 90 秒不更新则显式停止；安装器仍检查实时任务、源码、包身份和签名。[旧续接回执](../reports/assets/2026-11-22-provider-model-catalog/installation-continuation.json)保留当时的命令与等待状态，之后已由队列修复交付流程接替。

11 月 23 日续接完成：原排队消息成功结束，供应商模型目录修复已包含在正式安装的 0.1.0／20261123111209 中。当前安装版 18 项统一菜单验收与最终整库检查通过，安装前后数据摘要一致，完整身份、窗口和来源保留记录见 [手动聊天完成记录](#manual-chat-response-20261122)。交付入口为 [供应商模型目录修复报告](../reports/2026-11-22-provider-model-catalog.md)。没有取消或重发原工作、提交、推送或恢复本地推理模型。

<a id="app-update-bot-sessions-20261124"></a>

## 应用更新与 Bot 会话入口完成记录（2026-11-24）

本轮细化 R29／R66／R82／R89／R96，源码已接入并通过合并后自动化验证，GUI 与构建由主协调串行执行。完整可读说明见[报告](../reports/2026-11-24-app-update-bot-sessions.md)，不能把本记录视为真实发布源或升级安装通过。

会话根因是 EmployeeConversations 在 Workspace Provider 外挂载后返回空，并排除了 assistant。现在 ChatView 只在原 Provider 内的头部挂载新建与历史控件，chat-tools 移除右栏死挂载；沿用 bot.tasks、threadId、newTask 和 switchTask。总助手、员工隔离、搜索、创建防重和失败恢复继续由既有状态路径承担。

更新采用主进程单份 AppUpdateService，通过 trusted IPC 暴露 state/check/openRelease/onState。版本读取 app.getVersion，Mac 构建号校验 macos-package.json 的 version/buildNumber；preload 由 BrowserWindow 附加参数取得同一版本，Vite 使用 package 元数据。无源、开发运行及构建元数据异常均不可检查；显式 DRAVION_UPDATE_FEED_URL 缺省为空，fixture 强制禁用。HTTPS 清单只接受 ai.dravion.desktop.universal、稳定三段版本、对应平台架构及同站发布页；15 秒超时、256 KiB 响应上限、禁止重定向，复用 NetworkService.fetch。检查不下载、不重启，失败清除旧发布操作并保留上次成功检查时间。

生产源码合并后，app-update.test.ts 与 workspace-conversations.test.ts 共 20 项通过，进程耗时 3.524 秒。服务覆盖缺源零请求、非法配置、开发运行、版本比较、平台架构、应用身份、错误地址、超限／HTTP 响应释放、并发检查、失败保留旧检查时间、超时、关闭与构建元数据验证。六个 UI 测试文件共 72 项通过、3.355 秒，覆盖更新状态、迟到初始快照、发布页动作、错误与取消订阅，以及会话和统一设置原有回归。

桌面 tsc --noEmit 2.154 秒通过；preload.cjs、smoke-employee-conversations.mjs、smoke-settings-consolidation.mjs 的 node --check 与 git diff --check 通过。每个测试／类型检查命令设置 60 秒超时。准确命令与输出见[验证记录](../reports/assets/2026-11-24-app-update-bot-sessions/validation.json)、[服务输出](../reports/assets/2026-11-24-app-update-bot-sessions/service-tests.txt)、[UI 输出](../reports/assets/2026-11-24-app-update-bot-sessions/renderer-tests.txt)。

22 个源文件与测试文件先在独立副本实现，解冻后用 apply_patch 局部合并；ChatView 的原输入已被消息气泡任务修改，导入和头部 hunk 单独应用，没有覆盖气泡变化。[输入摘要](../reports/assets/2026-11-24-app-update-bot-sessions/inputs.json)、[合并摘要](../reports/assets/2026-11-24-app-update-bot-sessions/change-manifest.json)及[最小补丁](../reports/assets/2026-11-24-app-update-bot-sessions/settings-sessions.apply_patch)保留追溯。临时副本在 apps/desktop-client/.build/next-settings-sessions，随构建目录清理；永久证据不依赖它。

本子任务未运行共享 dist 构建、GUI 或安装，未调用真实模型或更新源，未提交推送。两个 smoke 脚本已补头部入口、assistant 会话隔离与真实安装版本／缺源断言，等待统一包验收。无真实更新地址、签名发布资产及升级执行证据，不声称自动更新已可用。

<a id="desktop-continuation-20261124"></a>

## 会话用量与自动压缩续接记录（2026-11-24）

本轮续接 R18／R29／R77／R78／R82／R96 的三个中断任务，源码、隔离证据与[人可读报告](../reports/2026-11-24-desktop-continuation.md)已经汇总。此记录是部分完成状态：候选包仍在验收，真实多子智能体、所有连接的压缩、真实更新源和线上 DeepSeek 回执没有通过验收。

DeepSeek 用量以真实回执结构传递单条输入、输出、缓存和失败状态，从完整调用账本按会话或项目任务归属累计，缺失与部分上报单独显示。`third_party/openmausbot-ui/src/components/ChatView.tsx` 与 `GroupView.tsx` 已挂载逐条和汇总组件，对应补丁摘要已更新。会话与任务浏览器 fixture 检查累计、未知状态、键盘展开、重载、深浅色和汇总位置；真实服务调用为零，嵌入右栏布局没有单独窗口验收。详见[用量报告](../reports/2026-11-24-deepseek-token-usage.md)、[结果](../reports/assets/2026-11-24-deepseek-token-usage/browser/result.json)和[浅色截图](../reports/assets/2026-11-24-deepseek-token-usage/browser/conversation-tokens.png)。首次 smoke 发现组件未挂载，修正后又发现汇总被标题栏遮挡并修正，失败记录均保留。

Claude 保留既有 `claudeCompactPercent` 语义，正常账号会话传递 `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`；只对父会话已完成的 `compact_boundary` 产生公开状态。Codex 使用独立的 `codexCompactPercent`，0 交给客户端默认值，30–95 按上下文容量计算 `model_auto_compact_token_limit`，并保留输出预算；账号执行与旧 Swift 宿主路径均传参。翻译、关怀与非对应连接不混用这些设置。

发现 `RelayCapabilityProfiles` 仍把新增压缩配置描述为不受控，已更新为按传输区分：Codex CLI／App Server 与本地 DSH 标明已接入配置，共享 Codex 服务仍标为未知，外部 DSH 保持原状态；能力表版本递增，避免旧快照冒充新语义。原生专项运行两个测试定义，其中 CLI／App Server 的 nil、0、160,000 三种阈值各做一组，共六组参数，全部通过，见[测试原文](../reports/assets/2026-11-24-context-compaction/capability-swift-actual.log)。

DSH 桌面 profile 将上游默认固定 65,536 token 预留改为受模型窗口限制的预算。针对 8,192、32,768、128,000 和 2 token 上下文测试实际上游配置解析；上游合成 agent loop 测试确认步骤间压缩执行，实际 Swift 系统宿主与隔离 DSH 迁移打开测试通过。这些结果不证明线上长会话实际发生压缩。

`npm run verify` 在 46.390 秒通过，142 个测试文件通过、3 个跳过，1,859 项通过、10 项跳过；首次执行因架构快照过期失败，核对当前清单并运行 `npm run architecture:snapshot` 后复验。原始记录见[首次验证](../reports/assets/2026-11-24-context-compaction/repository-verify.json)、[最终验证](../reports/assets/2026-11-24-context-compaction/repository-verify-final.json)与[日志](../reports/assets/2026-11-24-context-compaction/repository-verify-final.log)。

能力表修正后，再次运行完整 `npm run verify`，34.673 秒通过，仍为 1,859 项通过、10 项跳过；回执及输出见[最终重验](../reports/assets/2026-11-24-context-compaction/repository-verify-after-capability.json)和[日志](../reports/assets/2026-11-24-context-compaction/repository-verify-after-capability.log)。

`test/workspace-codex-agent.test.ts`、`test/context-compaction.test.ts`、`test/dsh-compaction-profile.test.ts`、`test/workspace-claude-process.test.ts` 共 36 项通过，23.885 秒；桌面类型检查 2.285 秒通过，最终 renderer 与 host 构建 20.132 秒通过。Swift 原生配置 3 项及 RelayCore 事件／工具 17 项通过；后端测试单次进程硬上限 60 秒。对应[压缩专项](../reports/assets/2026-11-24-context-compaction/codex-claude-compaction-final.json)、[类型检查](../reports/assets/2026-11-24-context-compaction/desktop-typecheck-last.json)、[构建](../reports/assets/2026-11-24-context-compaction/desktop-build-final.json)、[宿主配置](../reports/assets/2026-11-24-context-compaction/native-host-tests-xcode.log)和[RelayCore](../reports/assets/2026-11-24-context-compaction/swift-core-actual.log)。初次 Swift 测试未选择 Xcode 工具链、初次受沙箱限制构建失败，切换工具链并获批后均通过，原始失败记录未删除。

真实 Electron 的隔离 Workspace 会话窗口验证新建、历史、切换、草稿和总助手入口，18.424 秒通过；设置窗口验证版本、缺源、翻译及网络，初次在草稿首字符多出一个空格处失败，补充初始、代理操作后及关闭前断言，两次复验分别 8.537 和 9.236 秒通过，尚不能确定首次异常原因。对应[会话窗口](../reports/assets/2026-11-24-context-compaction/employee-conversations-final/result.json)、[首次失败](../reports/assets/2026-11-24-context-compaction/settings-consolidation-final.log)、[两次复验](../reports/assets/2026-11-24-context-compaction/settings-consolidation-repeat/result.json)及同目录清理回执。均为合成数据，测试窗口和进程已关闭。

首个包构建 371.774 秒，4,224 项输入前后一致，严格签名通过，build 为 20261124094431；发现能力表旧状态后主动终止其后续验收并关闭该包的隔离进程、删除本次临时数据。它不作为安装依据，见[中止记录](../reports/assets/2026-11-24-context-compaction/desktop-candidate.json)、[清理](../reports/assets/2026-11-24-context-compaction/interrupted-candidate-cleanup.json)与[包摘要](../reports/assets/desktop-release-20261124-093941/build.json)。

使用当前可用 Codex 账号在隔离目录执行两个算术子任务，限制只读与无外部工具，150 秒超时，没有取得两个子线程的完成回执；本试验直接使用 CLI，未覆盖完整 Dravion 员工链。选中员工的模型为空，CLI 使用默认模型；[脱敏日志](../reports/assets/2026-11-24-context-compaction/live-codex-subagents.log)的 `respectsConfiguredModelWindow=true` 只反映空模型配置检查，不能证明实际默认模型符合时段。复用脚本已改为要求明确模型，并检查该连接所有模型的时段。Codex 官方源码显示子线程可以覆盖模型或等级，账号路径继续禁用 native multi-agent；旧 Swift 路径依赖提示词继承，强制模型时段尚未证明。

REA 与 Craft 对本机 Codex／Claude 的检查为有范围的静态研究，见[REA](../reports/assets/2026-11-24-context-compaction/native-study.json)与[Craft](../reports/assets/2026-11-24-context-compaction/craft-summary.json)。WorkBuddy CLI 使用临时自定义模型配置和 loopback 接口完成请求，未读取真实 home 或调用外部模型；CC Switch 本机二进制未能反编译，公开版本说明与二进制字符串只支持有限的配置对照。见[隔离请求](../reports/assets/2026-11-24-desktop-workflows/workbuddy-cli-fixture.json)、[压缩能力审查](../reports/assets/2026-11-24-desktop-workflows/workbuddy-compaction-audit.json)及[CC Switch 对照](../reports/assets/2026-11-24-desktop-workflows/ccswitch-static-findings.json)。

应用更新源尚未配置，真实升级不可验收；未执行真实 DeepSeek 服务测试。保留已有工作区改动，未提交或推送。

### 2026-11-24 续接验收与安装

长任务验收脚本已迁移到当前会话侧栏；项目总览不再被误当作真实会话请求工作目录。使用合法上传图片修正队列转移测试，图片摘要在转移后仍保持一致。整库验证通过 1,875 项、跳过 10 项，桌面类型检查及构建通过。

构建 `20261124155420` 的签名、工作区、输入区、长任务、会话和设置隔离验收通过；已安装并重启，安装前后数据核对一致，旧版保留。原生 Codex CLI 与 App Server 在合成服务下各完成两个子智能体调用并收到结果；真实账号、子智能体策略强制继承及更新源仍待验证。[报告和证据](../reports/2026-11-24-desktop-continuation-followup.md)记录了具体边界。

<a id="chat-model-queue-widgets-20261124"></a>

## 聊天模型、图片与排队续作记录（2026-11-24）

本轮细化 R18／R29／R48／R67／R78／R82／R96，用户确认只移除界面中的上游许可展示。代码和隔离验证的可读入口为[报告](../reports/2026-11-24-chat-model-queue-widgets.md)；第三方许可、NOTICE 和打包声明保留，旧刘海偏好、任务及额度数据不删除。

供应商来源允许在明确支持自定义 ID 的情况下选择未在本地目录列出的模型；禁止把手动输入当作供应商可用性回执，允许范围与模型时段仍生效。输入区将所选模型、供应商、已冻结调用和执行器实际报告区分；用户截图曾明确显示图片输入尚未接入、附图消息暂不能发送，现将 Codex 图片通过校验后的原生输入传递，预览右键复制使用 Electron 原生菜单。活动与事件接口从同一会话投影工具回执，失败命令详情显示原始输出和非零退出码。

原生桌面桥将刘海面板和组件发布集中暂停，能力快照如实返回不可用；配置、展开和位置重置请求明确报错，已有偏好不改写。额度读取仍工作。设置页在浅深色均显示暂停提示，帮助和关于中的上游许可入口已移除，补丁及原始来源摘要已登记。

排队保留原有个人开关与持久队列。新的 `smoke-queue-input.ts` 使用临时工作区和可控执行器，分别验证总助手、普通 Codex 员工在执行中通过回车和发送按钮排队，完成前只运行第一条，随后按顺序各运行一次；六次调用均为合成输入，浏览器和工作区均已关闭。[回执](../reports/assets/2026-11-24-chat-model-queue-widgets/queue-final/queue-checks.json)和[清理](../reports/assets/2026-11-24-chat-model-queue-widgets/queue-final/cleanup.json)保留。该验证没有复现用户原场景，不能证明真实会话中此前无法排队的原因。

源码运行的原生 Electron 窗口完成两种主题、应用允许的 900px 最小宽度、三张附件、右键菜单与系统剪贴板像素、原生图片参数、调用身份、活动与事件接口，以及桌面组件暂停和许可入口验证，未发现 renderer 异常。截图与[结果](../reports/assets/2026-11-24-chat-model-queue-widgets/chat-visual-final/result.json)均保留，剪贴板已恢复、窗口及临时目录已关闭。模型窗口另验证目录分页、未配置供应商模型、手动 ID 保存与重载、401／403 保留选择和来源，见[模型验证](../reports/assets/2026-11-24-chat-model-queue-widgets/model-picker/result.json)。

桌面投影及工具回执测试 153 项、设置测试 118 项、Workspace 原生集成 4 项和 Swift 桌面服务 9 项通过；Swift 进程 5.883 秒，硬超时 60 秒。整库 `npm run verify` 33.694 秒完成，1,877 项通过、10 项跳过；见[整库结果](../reports/assets/2026-11-24-chat-model-queue-widgets/verify-complete/verify.json)、[输出](../reports/assets/2026-11-24-chat-model-queue-widgets/verify-complete/verify.log)及 [Swift 输出](../reports/assets/2026-11-24-chat-model-queue-widgets/native-final/swift-tests.log)。

首次窗口脚本请求 760px 原生宽度，低于应用的 900px 最小宽度，因而超时；按真实最小值重验通过。旧排队脚本先卡在改版后的设置页，未触达排队逻辑，故新增只验证该场景的可复用脚本。首轮整库验证因架构清单过期停止，更新清单后受限环境又拒绝 `ps`；允许进程检查后重验通过。Swift 首次测试使用命令行工具链缺少 XCTest，改用 Xcode 工具链后通过。上述失败不是用户真实执行失败的复现。

用户截图至少有一次 `listen EPERM`，说明该命令受所在环境的端口权限限制；无法从截图判断所有失败步骤的共同原因。没有更改沙箱、跳过失败或调用真实收费模型，手动模型的真实支持情况仍须供应商回执确认。

最终复查发现 Codex 报告模型不一致的错误提示把变量写成了普通文字。已改为显示实际请求值和返回值；[原生协议测试](../reports/assets/2026-11-24-chat-model-queue-widgets/model-mismatch/swift-test.json)在 4.422 秒内通过，并确认不发送该轮请求。发现问题时停止了本次尚在 Swift 编译中的候选 `desktop-release-20261124-164005`，它没有作为安装依据；修正后重新构建。

### 最终打包、续接与安装（2026-11-24）

修正后的候选 `desktop-release-20261124-164834` 已构建并通过严格签名检查，构建号 `20261124165335`。[构建记录](../reports/assets/2026-11-24-chat-model-queue-widgets/build.json)中 4,234 个输入的 SHA-256 为 `0dde3856ccaf2b01df1cf11949f00952031f99082c956a5435db2cc21fb9d43a`；续接时重新扫描，文件集合和全部摘要仍与构建前一致，无需重建或重新请求模型。

该包的[工作区](../reports/assets/desktop-release-20261124-164834/workspace/result.json)、[输入区](../reports/assets/desktop-release-20261124-164834/composer/result.json)和[长任务](../reports/assets/desktop-release-20261124-164834/long-task/result.json)验收通过，补充的[聊天与图片](../reports/assets/2026-11-24-chat-model-queue-widgets/packaged-chat/result.json)及[模型选择](../reports/assets/2026-11-24-chat-model-queue-widgets/packaged-model-picker/result.json)也通过。窗口、临时数据和调试会话的清理结果随各套件保存；均为隔离数据和合成服务，不替代真实账号验收。

首次续接的安装申请因自动审批返回账号用量上限而未执行。用户要求继续后，通过正常审批重新运行 `scripts/install-verified-macos.py`，已将 `20261124155420` 替换为 `20261124165335`，完成正常退出、严格签名检查、应用及原生宿主重启，未带调试或 fixture 参数。安装版归档 SHA-256 为 `b51c05674125a154ffa12aab153ca52e72defa067c7cf0b80d1f886097e5bc24`，原生宿主 SHA-256 为 `e96b10aa0afdbc0dfb1be1fab91be4e17506d49340711c8ec2e57736b289755c`，均与已验收候选一致。

[安装回执](../reports/assets/2026-11-24-chat-model-queue-widgets/installation.json)的 `status=passed`、`phase=verified`。安装前后均无运行中或未确认任务，数据库检查为 `ok`；370 条消息、配置、知识及附件摘要和 165 条分工记录数量一致，安装器未写入业务数据。[独立复核](../reports/assets/2026-11-24-chat-model-queue-widgets/installation-verification.json)的九项检查全部通过。旧应用保留在 `.Trash/Dravion-replaced-20261124-164834/`，没有清空废纸篓；应用暂存目录和已替换构建副本已清理。保留已有未提交工作，未提交或推送。

<a id="codex-composer-layout-20261124"></a>

## Codex 参考排版、原生模型目录与公开摘要（2026-11-24）

本轮按用户六张截图细化 R18／R29／R67／R78／R82／R96，修订 ADR-073 与此前默认三列模型菜单的呈现。代码、隔离验证、最终签名包与安装均已完成；[人可读报告](../reports/2026-11-24-codex-composer-layout.md)提供功能、截图和复核入口，以下保留完整验证口径。

### 排版与目录实现

ChatView 的 GlassScrollFrame 使用已有普通流布局，标题、会话用量与滚动正文各占空间；关闭右栏时，会话操作行预留固定展开入口的位置。Composer 删除底部听写与语音通话入口，保留草稿、附件、发送、排队和停止的同一流程；空闲空草稿保留禁用箭头。上下文、模型、原生等级和供应商为单行，冻结调用身份保留在悬停详情。

发送圆直径 28px，蓝色 `#2d67c5`、深色输入底色 `#343435`；默认模型菜单宽 260px、深色底色 `#2d2e2e`，只显示标题与模型行，供应商按钮进入原完整来源面板。用户原图为裁剪图，不把菜单裁剪高度当固定弹层高度。原图字节、SHA-256 和测量依据见[原图清单](../reports/assets/2026-11-24-codex-composer-layout/reference/references.json)与[规格](../reports/assets/2026-11-24-codex-composer-layout/reference-spec.json)。

Providers 合并同一供应商的原生模型 ID、API 模型和配置项，ModelSources 统一用于菜单、保存与调用校验；API 计数和原缓存不伪造，原生来源不代表供应商已经接受请求。`nativeCatalogComplete` 记录原生目录是否完整，旧缓存派生 `nativeCatalogMissing`，首次展开补读一次，完成后重开复用；读取失败保留 API 目录与明确问题。配置指纹、模型时段、允许范围和等级检查继续沿原边界执行。

### 可见原生过程

Codex CLI `reasoning.text` 和 App Server `item/reasoning/summaryTextDelta`、reasoning `summary[]` 进入同一公开进度管线。分段按 item ID 与 summaryIndex 合并，终态替换分段，重复完成及迟到增量不重复显示；外部 thread／turn 和私有 content、encrypted 内容不展示。原生摘要不覆盖最终答复，不作为完整回复或任务完成信号；匹配最终答复的去重只针对 legacy／final_answer 阶段。

样式参考官方 CLI 公开摘要的弱色、斜体和圆点，沿原事件顺序保留 commentary、工具与答复。没有读取 Codex 桌面私有实现或生成不存在的思考。公开协议及样式出处登记于 [source-provenance](../source-provenance.md)，五个上游文件保留原始导入摘要，当前摘要通过参数化脚本单独更新。

### 自动验证原文

整仓验证最终运行 `npm run verify`，36.045 秒退出 0，144 个测试文件通过、3 个跳过；1,878 项通过、10 项跳过。边界、许可、架构、清理、类型和各测试分片均通过，见[回执](../reports/assets/2026-11-24-codex-composer-layout/upgrade-repository-verified.json)与[日志](../reports/assets/2026-11-24-codex-composer-layout/upgrade-repository-verified.log)。首次重跑被沙箱禁止 `ps` 而失败，正常获批后通过，没有跳过保护；[失败日志](../reports/assets/2026-11-24-codex-composer-layout/upgrade-repository-verify.log)保留。

`npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts` 最终 5 文件、116 项通过，1.961 秒，覆盖紧凑模型菜单、旧缓存只刷新一次、完整缓存重开不刷新、不兼容等级须明确选择、原供应商及模型 ID 不变；[回执](../reports/assets/2026-11-24-codex-composer-layout/upgrade-ui-tests.json)。桌面类型检查 2.209 秒、前端与宿主构建 21.257 秒通过，[类型](../reports/assets/2026-11-24-codex-composer-layout/upgrade-typecheck.json)、[构建](../reports/assets/2026-11-24-codex-composer-layout/upgrade-desktop-build.json)。

`python3 Scripts/test.py --locked --filter 'ModelSourcesTests|RelayCodexTests|codexCLIReasoning|WorkforceProgressTests|WorkforceActivityTests'` 通过 76 项测试、5 套件，19.559 秒；脚本先编译，测试进程组硬上限 60 秒。用例包含 `legacyApiCacheRequestsNativeCompletionWithoutDiscardingItsApiDirectory`、`nativeRefreshPreservesSupplierScopesAndOnlyQueriesMetadata`、`codexCLIReasoningUsesVisibleSummaryWithoutBecomingTheFinalAnswer` 与公开摘要分段、去重、外部身份过滤。完整名称和参数分支见[原生日志](../reports/assets/2026-11-24-codex-composer-layout/native-upgrade-final.log)。

事件投影及模型名称 159 项通过、0.963 秒；过程和提示组件 36 文件、581 项通过、3.929 秒，见[投影](../reports/assets/2026-11-24-codex-composer-layout/event-projection-tests.json)、[渲染](../reports/assets/2026-11-24-codex-composer-layout/progress-ui-tests.json)。这些结果与整仓验证存在覆盖重叠，不相加宣称独立测试总数。

### 窗口、失败与清理

开发版真实 Electron 窗口配合实际 Swift 系统进程和隔离模型接口，验证浅深色、1200×850、900×680 与 125% 缩放：标题与正文不相交、历史与展开入口不相交，五个输入控件同基线且无语音入口。十个原生 GPT 夹具中仅一个由 API／CCS 同时列出，其余也可沿原供应商保存；上下文以明确合成的 56k／258k 显示 22%。见[窗口结果](../reports/assets/2026-11-24-codex-composer-layout/window-upgrade-verified/result.json)和[测量](../reports/assets/2026-11-24-codex-composer-layout/window-upgrade-verified/codex-layout-checks.json)。

旧缓存的原生 Codable／分组行为由 Swift 用例验证，GUI 通过受控的旧目录响应重放验证首次自动补读；原生 trace 只含 initialize、initialized、model/list，累计两次 model/list 分别为初始夹具读取与一次补读，后续重开不再读取。最初尝试通过设置请求写入旧探测元数据，被 `客户端探测结果不能由设置请求覆盖：reasoningModels` 正确拒绝，未放宽该边界；[该轮失败及清理](../reports/assets/2026-11-24-codex-composer-layout/window-upgrade-final/result.json)保留。

既有输入区的模型／等级／供应商保存、忙碌下一次生效、重载、失败保留原选择、CCS 当前不变、DSH／Pi 边界、浅深色、草稿、附件和窄窗检查通过，[结果](../reports/assets/2026-11-24-codex-composer-layout/composer-reference-workspace/result.json)及[清理](../reports/assets/2026-11-24-codex-composer-layout/composer-reference-workspace/fixture-cleanup.json)保留。首次缺少工作区夹具环境而被脚本拒绝，之后按脚本要求重跑，没有改生产代码绕过断言。

早期响应拦截错误绕过旧测试清理，专用进程与临时目录已定向回收；脚本现捕获未处理 Promise 拒绝、保留原失败、关闭自己的进程组并删除临时目录。[恢复回执](../reports/assets/2026-11-24-codex-composer-layout/window-verified/cleanup-recovered.json)和[受控失败验证](../reports/assets/2026-11-24-codex-composer-layout/cleanup-negative/verification.json)证明没有把失败转为成功。未触及用户日常浏览器，所有模型服务均为隔离夹具，无收费调用。

### 签名候选

第一轮候选 `20261124225350` 的 4,236 项输入前后一致，严格签名与基础三组包内验收通过。复查发现旧缓存需要补齐，因此该包未安装，改用完整性元数据修复后重建；[替代记录](../reports/assets/2026-11-24-codex-composer-layout/superseded-candidate.json)记录原因。第二轮 `20261124230742` 通过后，再去掉等级文字旁多余的下拉箭头，见[外观替代记录](../reports/assets/2026-11-24-codex-composer-layout/superseded-visual-candidate.json)。

### 最终签名包、窗口与安装（2026-11-24 23:18 上海时间）

最终构建为 `0.1.0 / 20261124231145`，`python3 scripts/release-desktop.py` 在 155.740 秒完成打包，严格签名通过。4,236 个输入在构建前后保持一致，源码组合 SHA-256 为 `21788fe73d65b555935b4ccd1082852770cf9038361863a052b2d16e6fbb72b8`；ASAR 为 `3a5456421ffffd412ebef3a09671f3ac662f3bb5cad793106a534b9e3879feaf`，原生宿主为 `c9db20a926ea7c83fe2ea0ac1452c711820d1924a2b2a42868d94e475fca680e`。见[构建回执](../reports/assets/2026-11-24-codex-composer-layout/build.json)。

最后的装饰箭头移除后，控件套件再次 116 项通过、1.856 秒，类型检查 2.173 秒通过；最终打包重建前端，原生逻辑自 76 项测试后没有变化。对应[控件](../reports/assets/2026-11-24-codex-composer-layout/reference-final-ui-tests.json)、[类型](../reports/assets/2026-11-24-codex-composer-layout/reference-final-typecheck.json)。没有把此前完整 verify 冒充最后外观调整后的整仓重跑。

最终包的[工作区](../reports/assets/2026-11-24-codex-composer-layout/release-gates/workspace.json)、[输入区](../reports/assets/2026-11-24-codex-composer-layout/release-gates/composer.json)、[长任务](../reports/assets/2026-11-24-codex-composer-layout/release-gates/long-task.json)和[排版窗口](../reports/assets/2026-11-24-codex-composer-layout/packaged-window/result.json)均通过，`packaged=true`、`fixture=true`、`usedRealModel=false`。各数据副本的[来源与摘要](../reports/assets/2026-11-24-codex-composer-layout/release-gates/provenance.json)固定，清理回执保留在同目录。

首份自动跟随底部的截图没有实际展示历史摘要，因此补用[可复用截图脚本](../reports/assets/2026-11-24-codex-composer-layout/capture-reasoning.py)，通过真实滚轮解除跟随，再确认摘要矩形完全处于标题和输入区之间。浅深色均为 italic，可见范围 top=315、bottom=348.4375，见[可见区域](../reports/assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/reasoning-dark.json)、[深色图](../reports/assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/reasoning-dark.png)与[重验回执](../reports/assets/2026-11-24-codex-composer-layout/packaged-reasoning-review/result.json)。此脚本只改变截图前的用户滚动操作，不改包内代码或业务数据。

六种窗口／主题组合的发送按钮均为 28×28 CSS px，模型菜单为 260px；去掉语音与等级装饰箭头，五个操作控件同基线。原生 PNG 含 Skia ICC，直接比原始 RGB 会误判蓝色；转换至 sRGB 后，参考的输入底色、发送蓝色与菜单底色均在一个通道等级内匹配。[视觉复核](../reports/assets/2026-11-24-codex-composer-layout/visual-verification.json)固定九张最终截图摘要。

运行原 `scripts/install-verified-macos.py` 将 `20261124165335` 替换为 `20261124231145`，安装回执 `status=passed, phase=verified`。安装时旧应用已经没有运行进程，新应用及原生宿主已打开，没有调试参数；未修改业务库。安装前后 370 条消息、165 条分工、配置、知识库与附件摘要全部一致，activeOrUnconfirmed=0、databaseQuickCheck=ok，见[安装记录](../reports/assets/2026-11-24-codex-composer-layout/installation.json)。

[独立复核](../reports/assets/2026-11-24-codex-composer-layout/installation-verification.json)的 12 项检查全部通过：安装版哈希和严格签名匹配已验收包，当前源码仍匹配构建输入；两组补充窗口进程已退出，临时目录已删除。旧版保留于 `.Trash/Dravion-replaced-20261124-231044/`，未清空废纸篓；两个被替代且未运行的本轮构建经身份和摘要核对后删除，[清理回执](../reports/assets/2026-11-24-codex-composer-layout/superseded-build-cleanup.json)保留。最终候选的额外副本由安装器删除，保留既有未提交工作，未提交或推送。

<a id="assistant-history-failures-20261126"></a>

## assistant:personal 历史失败归因（2026-11-26）

按用户要求完成 R18／R57／R58／R82／R96 的只读诊断，未重试业务、修改账号、清除历史或安装应用。[报告](../reports/2026-11-26-assistant-history-failures.md)和[脱敏证据](../reports/assets/2026-11-26-assistant-history-failures/audit.json)分别说明原因、责任边界与已有修复。

94 条消息、51 个分工中存在 25 条失败提示，涉及 17 条原请求，其中 4 条后来成功；最近 4 次调用均 succeeded。3 条 Pi 空回复的原生错误实际为服务商 401，其中一轮存在请求 DeepSeek、实际 GPT 的历史模型覆盖。18 条表现为鉴权、客户端、模型或容量拒绝，其余 7 条为配置、执行、工具或图像数量问题；该划分不是责任百分比。

新增 `scripts/audit-assistant-failures.py`，以 SQLite 只读事务和 Pi owner／调用时间关联错误，输出白名单元数据与指纹。5 项合成测试验证隐私、只读、恢复统计和歧义拒绝，真实库复算及源码指纹见[验证回执](../reports/assets/2026-11-26-assistant-history-failures/verification.json)。本次不修改产品运行代码；当前订阅账号分支仍使用固定总时限的静态风险单独记录，不将其冒充旧失败根因。

<a id="conversation-tabs-20261126"></a>

## 多会话标签与私人 Bot 详情（2026-11-26）

完成 R18／R28／R66／R96 的顶部会话标签补充。复用共享 PanelTabs 与原线程导航，标签按 owner kind、owner ID、thread ID 区分，保留 Bot 胶囊；新建入口移至标签栏。私人 Bot 的头像选择、扩展入口与启动逻辑不再强制打开详情，用户主动展开后的状态沿用原 store。输入框焦点规则保留 tablist 焦点，修复真实窗口中 Home／End 连续操作被打断的问题。[报告](../reports/2026-11-26-conversation-tabs.md)说明行为与复核步骤。

前端聊天套件 778 项、侧栏套件 106 项通过；桌面 `tsc --noEmit` 通过。整仓 `npm run verify` 在 29.106 秒完成，148 个文件通过、3 个文件跳过，1,959 项测试通过、10 项跳过。第一次沙箱执行因清理测试调用 `ps` 被系统拒绝而失败，提升到允许本机进程只读检查后完整重跑通过；不是略过失败测试。详见[验证摘要](../reports/assets/2026-11-26-conversation-tabs/validation.json)与[整仓回执](../reports/assets/2026-11-26-conversation-tabs/verify.json)，原始输出在 `/tmp/dravion-conversation-tabs-verify-full.log`，随临时目录清理。

最终签名包 `20261126005352` 的[标签专项](../reports/assets/2026-11-26-conversation-tabs/packaged/result.json)全部通过，`packaged=true`、`fixture=true`、`usedRealModel=false`。真实操作包含两个独立会话发送、回复归属、草稿往返、后台标签关闭、历史重新打开、群聊、重载、键盘与详情记忆；浅深色各三个窗口宽度均验证无横向溢出，42px 标签栏与 Bot 胶囊不重叠。先前开发窗口验证发现并修正焦点问题；另外两次验收脚本因窄窗口账号入口不可点击与全局减少动态设置为 0.01ms 的口径差异修正后，最终包验收通过。

最终包的[工作区](../reports/assets/2026-11-26-conversation-tabs/release-gates/workspace/result.json)、[输入区](../reports/assets/2026-11-26-conversation-tabs/release-gates/composer/result.json)、[长任务](../reports/assets/2026-11-26-conversation-tabs/release-gates/long-task/result.json)、[历史会话](../reports/assets/2026-11-26-conversation-tabs/release-gates/employee-conversations/result.json)依次通过，耗时 17.053、24.639、20.019、24.330 秒，均完成隔离实例与业务数据清理。

[构建](../reports/assets/2026-11-26-conversation-tabs/build.json)共 4,309 个输入，组合 SHA-256 为 `3cb012703b3da899d3c3be7a80624dab2760504707aaf90363c17da7c2e94b95`。ASAR 为 `16a8f0de73a322aaad36764f4a255a28f56a128da8851a73b51dd562a128d524`，原生宿主为 `7281aa4399daac38c7016e08d786a378ca736862c2076b8b00eefa13658cf0d8`；构建前后输入一致、严格签名通过。没有提交、推送或新建工作树。

通过既有安装器替换 `/Applications/Dravion.app` 并正常重启，[安装记录](../reports/assets/2026-11-26-conversation-tabs/installation.json)为 `passed / verified`，390 条消息、175 条分工、配置、知识、附件均保持摘要一致，`activeOrUnconfirmed=0`、`databaseQuickCheck=ok`。旧应用留在 `.Trash/Dravion-replaced-conversation-tabs-20261126/`，没有清空废纸篓，额外候选副本已删除；安装后摘要、签名、源码与全部本轮隔离端口清理见[最终复核](../reports/assets/2026-11-26-conversation-tabs/final-verification.json)。

<a id="bot-group-settings-20261126"></a>

## 机器人创建与群详情（2026-11-26）

本轮细化 R19／R20／R29／R82／R88／R96，修复合法空模型创建遗漏 modelSelection，复用原入口接入统一创建表单。创建身份、展示分组和项目同事务保存，重复提交幂等，冲突或校验失败保留输入。群详情使用原右侧标签，提供名称、说明、项目、成员、默认回复人与群内职责／模型／供应商／原生等级覆盖，冻结配置不改写全局机器人。用户可读说明见[报告](../reports/2026-11-26-bot-group-settings.md)。

默认回复人、成员与项目变更要求会话空闲；其他群配置从后续新消息生效。并发保存比较群修订及模型连接依赖。项目会话不可改归属，受控协作群与任务显示冻结内容。侧聊 fork 复制 memberSettings，原生记忆准备只比较普通群的权限范围，保留非普通群的原记录指纹与全局权限撤销。

自动验证为 `npm run verify`：149 个文件通过、3 个文件跳过，1,976 项通过、10 项跳过，测试执行 23.71 秒。运行命令、总耗时与退出状态见[最终回执](../reports/assets/2026-11-26-bot-group-settings/repository-verified.json)，完整日志见[整仓输出](../reports/assets/2026-11-26-bot-group-settings/repository-verified.log)。宿主六套件 115 项通过，冻结与记忆修订两套件另有 31 项通过，专用隔离初始化 12 项通过；全部后端测试进程有 60 秒硬超时。

机器人 UI 四套件 60 项、群详情 UI 10 项通过，桌面独立类型检查通过。回执见[界面验证](../reports/assets/2026-11-26-bot-group-settings/ui-validation-final.json)、[宿主验证](../reports/assets/2026-11-26-bot-group-settings/host-final.json)、[冻结验证](../reports/assets/2026-11-26-bot-group-settings/host-freeze-final.json)。初次整仓文案断言失败及开发窗口 fixture 可用性缺失均保留失败记录，没有作为通过证据。

`smoke-electron.mjs --bot-groups` 的真实开发窗口通过创建失败重试、重复点击、空模型保存、自动选择新员工、群设置持久化、重开及重载；深浅色 900×640 几何无重叠、无水平溢出，按钮可命中。[窗口结果](../reports/assets/2026-11-26-bot-group-settings/window-r3/result.json)、[设置与几何](../reports/assets/2026-11-26-bot-group-settings/window-r3/bot-groups.json)及[清理复核](../reports/assets/2026-11-26-bot-group-settings/development-cleanup-review.json)记录完整证据。模型目录为专用合成数据，专项初始化须同时满足 fixture、initialize 和 DRAVION_BOT_GROUPS_FIXTURE，未放开真实探测与推理。

最终包 `0.1.0 / 20261126015749` 在 128.281 秒完成构建，4,321 个输入前后一致，组合 SHA-256 为 `ef56cb068c7f528399a259d97f0054417562792112bfa4ab7be9e28924d6186f`；ASAR 为 `0d796efd766f96e6e52df5c12f6a8851958364fd182b265faa762bfd4ef1177d`，原生宿主为 `dde24e1efadb384c217570dadf51efc17918278778859c7d50457b06a99dece5`。严格签名通过，见[构建回执](../reports/assets/2026-11-26-bot-group-settings/package/build.json)。

包内机器人与群设置、工作区、输入区、长任务和侧栏五组实际窗口通过，耗时分别为 14.946、17.334、23.613、20.510 和 19.210 秒；均为 packaged=true、fixture=true、usedRealModel=false，详见[专项回执](../reports/assets/2026-11-26-bot-group-settings/release-gates.json)。成员配置截图滚动至思考等级，模型、供应商、职责均在实际视口内，见[浅色](../reports/assets/2026-11-26-bot-group-settings/packaged/group-member-settings-light.png)与[深色](../reports/assets/2026-11-26-bot-group-settings/packaged/group-member-settings-dark.png)。

保护安装器已将 `20261126005352` 更新为 `20261126015749`，状态 passed／verified；390 条消息、175 条分工、配置、知识、附件摘要均不变，activeOrUnconfirmed=0、databaseQuickCheck=ok，主进程与原生宿主正常运行，无调试参数。[安装回执](../reports/assets/2026-11-26-bot-group-settings/installation.json)记录旧应用备份与候选副本清理。安装版[专项复测](../reports/assets/2026-11-26-bot-group-settings/installed/result.json)通过，[最终复核](../reports/assets/2026-11-26-bot-group-settings/final-review.json)确认签名、来源、报告链接和九轮隔离资源清理。未提交、推送或新建工作树。

<a id="workbuddy-doubao-stability-20261126"></a>

## WorkBuddy 额度与豆包稳定性（2026-11-26）

本轮细化 R29／R61／R82。额度恢复改为 30 秒起步、最长五分钟退避，手动刷新清退避，身份-only 并发不吞联网请求。IPC 区分安全 HTTP 错误，断连仍可消费已收完整帧。真实 WorkBuddy 5.11.3 用 `--serve`，已修旧发现器仅接受 `--prewarm` 的兼容缺陷。豆包发送结果未知向原工作流传播未确认状态，不重发，回复绑定已确认用户消息，并要求连续两次空闲读数。报告见[稳定性报告](../reports/2026-11-26-workbuddy-doubao-stability.md)。

额度专项三个文件 50 项通过；原生过滤 `WorkBuddyGatewayTests|WorkBuddyAppTests|DoubaoAppTests|doubao` 共 40 项测试通过，含参数用例；单测进程组 60 秒硬超时。桌面类型与生产构建通过。`npm run verify` 44.647 秒退出 0，149 文件通过、3 文件跳过，1,986 项通过、10 项跳过。完整证据在 `docs/reports/assets/2026-11-26-workbuddy-doubao-stability/`。

真实额度三次成功，耗时 382／307／314ms，均一个账号；真实后台 probe 通过，独立合成消息在 6.525 秒完成精确匹配，临时测试数据已删除。豆包 2.37.16 首次 snapshot 因 `E_SCREEN_LOCKED` 阻塞；用户准备好后，于 2026-11-26 09:08（北京时间）使用正式安装包的桥完成真实往返，一条合成消息在 6.145 秒精确匹配，临时数据已清理。续测沙箱内曾返回 `E_ACCESSIBILITY_REQUIRED`，经授权在沙箱外确认权限正常；未更改系统权限或重复发送。见[豆包往返回执](../reports/assets/2026-11-26-workbuddy-doubao-stability/doubao-live-roundtrip.json)。首次整仓字体登记失败及旧 Smoke 员工未注册失败保留，修复后通过；不放宽产品停用检查。

签名包 `20261126024559` 构建 381.408 秒，4,335 个输入一致，组合摘要 `4bfe1cc8c701afdc9f89d23ff00f141bb1c9d95139dedc11719716ff0100379a`。包内工作区、输入区、常规长任务、账号页、统一设置分别为 24.128／22.937／19.157／12.113／9.959 秒通过；均为夹具，无模型调用。额外工作区长任务变体发生 `run.trajectory` 状态变化 409，保留诊断，未将常规模式通过视为该变体已修复。见[回归回执](../reports/assets/2026-11-26-workbuddy-doubao-stability/release-gates.json)和[报告限制](../reports/2026-11-26-workbuddy-doubao-stability.md)。

保护安装器已安装并启动新版本，状态 passed／verified，390 条消息、175 条分工与配置、知识、附件摘要完全保持，activeOrUnconfirmed=0、databaseQuickCheck=ok。ASAR `3a8d08e5c8105c8a98aca021b8aa10e04c5db9829e9a8e04853f648418bbb429`、原生宿主 `b1beaa9b75276778b9cc9442c97e8900e6a1d820a72d17ab3cd10cf9c4577800`。安装后账号页复测通过；[最终检查](../reports/assets/2026-11-26-workbuddy-doubao-stability/final-review.json)核实源码未变化、安装与测试包一致、八轮隔离进程／端口／目录全部回收。旧 App 留废纸篓可恢复，候选副本已删除，无提交或推送。

<a id="translation-settings-layout-20261126"></a>

## 翻译设置布局（2026-11-26）

2026-11-26 后续交付：随 WorkBuddy 稳定性修复安装 `20261126024559`；整仓重新通过，包内 `--settings-consolidation` 9.959 秒通过（packaged=true、fixture=true、usedRealModel=false），安装数据摘要不变。此前失败记录继续保留；最新[安装回执](../reports/assets/2026-11-26-workbuddy-doubao-stability/installation.json)与[设置结果](../reports/assets/2026-11-26-workbuddy-doubao-stability/packaged-settings-consolidation/result.json)为当前交付证据。

本轮细化 R29／R78／R82／R96，将重复标题移除，当前来源、选择项、操作与说明分区；字段间距 24px、选择框高 40px，读取模型按钮放在标签右侧，说明去掉底框。新增配置表单复用 Field／Form，长地址和密钥完整宽度，窄窗单列。未改翻译模型权威、请求和凭据写入，未修改输入框思考滑条。用户说明见[报告](../reports/2026-11-26-translation-settings-layout.md)。

翻译组件 3 文件 55 项通过，统一设置 11 文件 133 项通过，两组存在重叠；桌面类型检查通过，生产前端和宿主 JS 构建通过。证据为[翻译测试](../reports/assets/2026-11-26-translation-settings-layout/translation-tests.txt)、[设置测试](../reports/assets/2026-11-26-translation-settings-layout/settings-tests.txt)和[类型检查](../reports/assets/2026-11-26-translation-settings-layout/desktop-typecheck.json)。

`DRAVION_SMOKE_OUTPUT=.../window-r3 node apps/desktop-client/scripts/smoke-electron.mjs --settings-consolidation` 完整通过，fixture=true、usedRealModel=false；无渲染或服务异常。深浅色常规、736px、390px 及新增配置十种组合的 scrollWidth 不超过 clientWidth，字段间距和高度断言通过，模型刷新、切换、自定义 ID、保存、重载及草稿均验证。完整[窗口结果](../reports/assets/2026-11-26-translation-settings-layout/window-r3/result.json)、[布局数据](../reports/assets/2026-11-26-translation-settings-layout/window-r3/translation-models.json)与[清理记录](../reports/assets/2026-11-26-translation-settings-layout/development-cleanup.json)保留。首轮 Electron null 视口和第二轮过时文档角色定位的测试失败已修正，原证据未删除。

早期 `npm run verify` 为 1,976 项通过、10 跳过。并行实时用量改动后，最新检查为 1,977 项通过、1 失败、10 跳过；失败用例 `updates live call totals from receipts, scopes by conversation, strips API secrets and replaces partial totals on settlement` 在已结束调用写进度时触发 STALE_CALL，单独运行仍复现。见[整仓回执](../reports/assets/2026-11-26-translation-settings-layout/verify-stable.json)、[输出](../reports/assets/2026-11-26-translation-settings-layout/verify-stable.txt)及[单独复测](../reports/assets/2026-11-26-translation-settings-layout/concurrent-usage-test.txt)。未覆盖该并行任务的代码或修改断言。

首次打包 4,325 个输入开始、4,326 个结束，九项变化，已由一致性检查拒绝并清理候选。第二次以组合摘要 `dac85802822d87d472fb127bb045cac1fe85285a005abd1db6d426af3db14fda` 开始，原生宿主 218.83 秒编译完成，但原生桥接检查发现并行构建改写 metadata 而失败。两次[首包拒绝](../reports/assets/2026-11-26-translation-settings-layout/package/rejected.json)、[后次失败](../reports/assets/2026-11-26-translation-settings-layout/package-final/rejected.json)均保留。正式应用仍为 `20261126015749`，没有安装或发布本轮布局；等待并行测试与构建完成。最终范围和资源核对见[记录](../reports/assets/2026-11-26-translation-settings-layout/final-review.json)。

<a id="conversation-welcome-20261126"></a>
### 2026-11-26 新会话时段欢迎页（已完成）

本轮细化 R18／R28／R29／R82／R96，按用户 Claude 截图为私人 Bot 与员工的空白完整会话显示头像、衬线问候、原输入框和话题按钮。问候按本机时间划分六段，22:00–次日04:59 使用“夜猫子”；上午使用实际星期，姓名沿用已有 profile。用 useRelativeNow 的 30 秒可见时钟及唤醒刷新，不新增请求、模型调用或持久状态。

ChatView 统一判断 hydrated、可写、非嵌入、无消息、非 busy、无历史分页、非切换和非加载，再显示 Dravion 欢迎组件；原 Composer 保持唯一。话题按钮追加同一线程草稿并聚焦，不自动发送；首条消息后恢复原布局。来源与补丁登记已更新，用户说明与截图见[报告](../reports/2026-11-26-conversation-welcome.md)。

`node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts` 全量 49 文件、802 项通过，耗时 5.613 秒；专项 3 文件、45 项通过（其中欢迎页17项），耗时3.285秒。时段边界、姓名缺省、星期、跨时段／唤醒、定时器释放、原草稿追加与其他线程隔离均覆盖。见[专项回执](../reports/assets/2026-11-26-conversation-welcome/unit/result.json)、[完整回归](../reports/assets/2026-11-26-conversation-welcome/ui-regression/result.json)。

`python3 scripts/verify-dsh-desktop.py --suite desktop-build` 的桌面类型检查2.538秒、生产构建19.777秒通过，见[构建记录](../reports/assets/2026-11-26-conversation-welcome/build/verification.json)。`--suite repository --repository-shards 2` 覆盖完整 verify 顺序，所有检查通过，两组分别1,091项通过／1项跳过、915项通过，共2,006项通过，耗时20.155秒和35.711秒；每组60秒硬上限未变，见[整库回执](../reports/assets/2026-11-26-conversation-welcome/repository/verification.json)。

`node apps/desktop-client/scripts/smoke-electron.mjs --conversation-welcome` 实际窗口验证00／07／10／12／15／19／23点、浅深色、1280×860／980×760／760×620／760×540尺寸、减少动态效果、私人助手、Claude与Codex草稿恢复及发送后布局。fixture=true、usedRealModel=false，无渲染或接口异常；[窗口结果](../reports/assets/2026-11-26-conversation-welcome/window-r2/result.json)与[几何数据](../reports/assets/2026-11-26-conversation-welcome/window-r2/welcome-geometry.json)保留。首轮主题导航遗漏“设置”导致定位超时，修正测试步骤后通过，失败诊断未删除。

复用共享工作区签名包20261126105443，4,346个输入在构建前后保持一致，组合摘要为`b2a0aef30fd6f1db36a04b8877efc03cc04c02a404e53d2bd2c87ab6f6fc6f2d`，本轮9个实现／测试／接线文件与包内输入一致。构建耗时406.81秒，严格签名通过；[构建回执](../reports/assets/2026-11-26-model-catalog-tabs/package/build.json)和[安装回执](../reports/assets/2026-11-26-model-catalog-tabs/installation.json)保留，安装为passed／verified，10项业务状态保持一致，旧版保留，候选副本移除。

首次包内检查在退出阶段超过既定5秒，原[失败回执](../reports/assets/2026-11-26-conversation-welcome/packaged/bundle-verification.json)和清理记录保留，原因未确定。相同签名包未改代码或超时上限，复验11.176秒完整通过；[正式安装版专项](../reports/assets/2026-11-26-conversation-welcome/installed/result.json)12.252秒通过，验收前后ASAR与原生宿主摘要保持一致。最终源码、签名、正常运行、备份、全部测试临时目录／进程／调试端口回收及报告链接见[交付复核](../reports/assets/2026-11-26-conversation-welcome/delivery-review.json)。

<a id="complete-account-names-20261126"></a>
### 2026-11-26 Codex 与 Claude 完整账号名称（已安装，退出验收限制保留）

本轮细化 R67／R82／R88／R96。宿主保留官方完整邮箱，Claude 只有账号 ID 时显示完整 ID；原身份哈希、绑定版本与运行配置不变。账号管理对旧首字母掩码或 ID 尾号在空闲时通过原检查入口刷新一次，失败可见且可手动重试；Codex 同身份额度刷新更新名称。管理卡片和额度浮卡完整换行，账号与冻结绑定统一支持254字符。需求、源码复用登记和[用户报告](../reports/2026-11-26-complete-account-names.md)已更新。

`node ../../node_modules/vitest/vitest.mjs run --config vitest.config.ts --maxWorkers=3 test/account-identity.test.ts test/claude-login-adoption.test.ts test/workspace-claude-accounts.test.ts test/workspace-codex-accounts.test.ts test/workspace-codex-usage.test.ts` 在桌面目录运行，5文件93项通过，15.384秒；覆盖完整邮箱、完整ID、最大长度、旧记录刷新、身份与绑定不变、凭据清理。账号面板32项、额度组件49项通过，耗时1.095／0.718秒，见[后端回执](../reports/assets/2026-11-26-complete-account-names/accounts-final/result.json)与[界面回执](../reports/assets/2026-11-26-complete-account-names/ui/result.json)。

`python3 scripts/verify-dsh-desktop.py --suite desktop-build` 类型检查2.319秒、生产构建19.431秒通过。`--suite repository --repository-shards 2` 最终检查边界、许可、架构、清理、类型全部通过，两个测试进程组1100项通过／1跳过、918项通过，共2018通过／1跳过，34.147／48.772秒，保持60秒上限。见[构建记录](../reports/assets/2026-11-26-complete-account-names/build/verification.json)与[整库回执](../reports/assets/2026-11-26-complete-account-names/repository-final/verification.json)。

`node apps/desktop-client/scripts/smoke-electron.mjs --provider-quota` 的[开发窗口](../reports/assets/2026-11-26-complete-account-names/window-r2/result.json)完整通过，fixture=true、usedRealModel=false、authority=legacy。新增两供应商长邮箱管理卡片与浮卡，浅深色、760px管理页和900px浮卡八组均验证完整文本、自然换行、无省略和水平溢出。首次旧记录测试夹具漏事务、首次窄窗定位超时修正后通过，原证据保留。

首次打包输入4355变为4356，五个共享文件变化被拒绝，失败候选已清理。第二次资源准备缺少bridgesDirectory字段，现场另有共享工作区打包进程；符合build-native重写共用metadata的表现，没有文件写入追踪，不把并发推断当已证实根因。见[首轮拒绝](../reports/assets/2026-11-26-complete-account-names/package/rejected.json)、[第二轮失败](../reports/assets/2026-11-26-complete-account-names/package-final/rejected.json)。

最终复用共享签名包 `20261126113055`，构建171.875秒、4356输入前后一致，来源组合SHA-256为`1602b405d66b92c987ab1e5d57d87b579c66bea9dba35a941d3db4913ff54e71`。ASAR为`6a44b6f917f8ea468f02c3e3bcf27eb8336d660e92b2de61c86fb136d24e93e0`，原生宿主为`ac7dce1a94fc73ef8d438eb9fb3a3fa0b3253cb4c7ebb68c536a05f8c606fc48`。12个本轮文件全部与构建输入一致，见[来源核对](../reports/assets/2026-11-26-complete-account-names/shared-package.json)和[签名包回执](../reports/assets/2026-11-26-workspace-files/package/build.json)。

包内两轮17.463／16.885秒、安装版18.350秒的账号显示及几何断言完成，但最终五秒正常退出失败，整体回执为failed，不能视为整套通过；各轮强制清理本次进程组与临时数据。候选及原安装版隔离探针均触发will-quit／quit后仍未结束，底层原因未确定。未修改产品退出逻辑或放宽验收。见[包内失败](../reports/assets/2026-11-26-complete-account-names/packaged-r2/bundle-verification.json)、[安装版失败](../reports/assets/2026-11-26-complete-account-names/installed/bundle-verification.json)、[安装版完整账号测量](../reports/assets/2026-11-26-complete-account-names/installed/full-account-names.json)与[旧版对照](../reports/assets/2026-11-26-complete-account-names/quit-probe-installed/result.json)。

保护安装器已更新 `/Applications/Dravion.app` 并正常启动，状态passed／verified，392条消息、176条分工及十项业务状态保持一致，activeOrUnconfirmed=0、databaseQuickCheck=ok。安装前旧正式进程已不在运行；没有将此记录当成退出耗时证明。旧应用保留在`.Trash/Dravion-complete-account-names-20261126-20261126113055/`，候选副本已清理。见[安装记录](../reports/assets/2026-11-26-complete-account-names/installation.json)与[交付复核](../reports/assets/2026-11-26-complete-account-names/delivery-review.json)，后者明确保留退出验收限制，核对签名、源码一致、正常主进程及全部本轮调试资源回收。未提交或推送。

### 2026-11-26 工作空间文件入口与中央标签（R29／R65／R66／R70／R82／R96）

本轮按 requirements §24 接入右上文件夹按钮、当前会话的目录读取和中央文件标签，复用 PanelTabs、ArtifactContent、语法高亮及既有 HTTP 文件流。每个目录惰性展开、每页 200 项、最多 5000 项，敏感文件与符号链接不展示，内容上限 8 MiB；请求前和发送内容前重新验证工作空间绑定。切换目录后旧标签不可见，关闭文件只关闭视图，原聊天组件保留挂载。

目录仍由 WorkspaceComposer 写入既有项目关联。删除启动时强制选择 assistant 的逻辑，将最后会话身份保存到宿主 UI 键 desktop:last-conversation，以支持重启后 HTTP 端口变化；未新增项目、任务或目录状态权威。分支 desktop/scheduler-visuals，保留并行工作，未提交或推送。

针对性 Vitest 结果为前端 6 文件／46 项（3.88 秒）、宿主 3 文件／138 项（1.37 秒），全部通过。日志在 [renderer-tests-final](../reports/assets/2026-11-26-workspace-files/renderer-tests-final.txt) 和 [host-tests-final](../reports/assets/2026-11-26-workspace-files/host-tests-final.txt)，后者保留 Socket 监听数警告。宿主用真实 WorkspaceRuntime 重开验证两次选择、独立会话和上次身份；HTTP 验证认证、只读方法、越界、链接、改根及过大文件。

`npm run typecheck -w @dravion/desktop-client` 与构建通过。`npm run verify` 首次因 p0 架构清单过期失败，执行 architecture:snapshot 后完整通过：151 文件通过／3 跳过，2009 项通过／10 跳过，测试 25.70 秒，[原始记录](../reports/assets/2026-11-26-workspace-files/verify-final.txt)保留。分组脚本另以桌面集成环境通过 2018 项／跳过 1 项，两组 19.859 秒与 52.899 秒，均未延长 60 秒硬上限，[结构化回执](../reports/assets/2026-11-26-workspace-files/repository/verification.json)保留。

实际 Electron 窗口执行 `smoke-window-lifecycle.mjs --workspace-files` 两轮通过。最终覆盖选择文件夹、展开目录、文件标签去重、键盘关闭、返回草稿、换根拒绝旧 URL、浅深色 1440×900 和窄窗 900×680、页面重载以及清空 localStorage 后宿主恢复。fixture=true、usedRealModel=false，无渲染异常；[窗口回执](../reports/assets/2026-11-26-workspace-files/window-final/result.json)记录正常退出、临时数据移除与进程组。截图、说明和安装状态统一见[交付报告](../reports/2026-11-26-workspace-files.md)。

签名版本 `20261126113055` 构建171.875秒，4356项输入前后一致，组合SHA256为 `1602b405d66b92c987ab1e5d57d87b579c66bea9dba35a941d3db4913ff54e71`。ASAR为 `6a44b6f917f8ea468f02c3e3bcf27eb8336d660e92b2de61c86fb136d24e93e0`，原生宿主为 `ac7dce1a94fc73ef8d438eb9fb3a3fa0b3253cb4c7ebb68c536a05f8c606fc48`，严格签名通过；见[构建回执](../reports/assets/2026-11-26-workspace-files/package/build.json)。共享工作区账号名称任务已使用保护安装器安装此候选包，本轮未重复安装；[安装回执](../reports/assets/2026-11-26-complete-account-names/installation.json)为passed／verified，10项业务状态一致，旧包保留，候选副本移除。

候选包的数轮窗口测试功能全通过，但进程退出超过原定5秒，因此整体失败并保留[失败记录](../reports/assets/2026-11-26-workspace-files/packaged-final/result.json)。诊断显示宿主正常退出及应用quit事件均已发生，超时根因尚未确定；25秒诊断不计入验收，也未修改产品退出逻辑。最终以 `DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion` 执行同一 `--workspace-files` 套件，在原5秒退出上限内完整通过，见[安装版专项](../reports/assets/2026-11-26-workspace-files/installed/result.json)。包摘要、输入一致性、进程和临时目录清理见[交付复核](../reports/assets/2026-11-26-workspace-files/delivery-review.json)。

<a id="network-initiator-20261126"></a>
### 2026-11-26 网络发起者名称与来源说明（已安装）

本轮细化R29／R82／R96，将executor来源在列表和详情统一显示为“Dravion”。展开后增加“来源：AI 执行与终端”，说明共用网络采集通道及当前未区分具体进程或会话。底层source、代理、进程环境与其他来源名称保留；原“受管执行器与终端”是内部入口分类，不能当作操作系统识别出的进程名。用户说明与截图见[报告](../reports/2026-11-26-network-initiator.md)。

网络界面26项通过，0.868秒；网络监控、策略及Claude代理47项通过，1.098秒，其中`records a real child process which honors the supplied proxy environment`用真实curl及回环服务器验证executor归类。各进程组60秒硬上限，见[专项回执](../reports/assets/2026-11-26-network-initiator/targeted-verified/result.json)。实际NetworkPanel及原CSS搭配合成连接，在浅深色360px／280px四种组合中无横向溢出、无脚本异常，全部请求在本机；[组件记录](../reports/assets/2026-11-26-network-initiator/component/result.json)保留来源摘要及浏览器／端口清理结果。

桌面类型检查2.421秒、生产构建18.909秒通过，见[构建记录](../reports/assets/2026-11-26-network-initiator/build-final/verification.json)。最终整仓分组验证1,134＋921共2,055项通过、1项跳过，两组18.518秒和33.095秒；边界、许可、架构及类型检查通过，见[整仓回执](../reports/assets/2026-11-26-network-initiator/repository-stable/verification.json)。并行设置测试曾清空getter返回的临时数组而误判历史写入，已改为请求前后精确比较，保持拒绝非法写入的断言；产品保存逻辑不变，架构清单同步刷新。

前两次打包因八项设置文件、两项通知文件在构建中变化而被拒绝，两份候选均未安装并已清理。[首包记录](../reports/assets/2026-11-26-network-initiator/package/rejected.json)与[二次记录](../reports/assets/2026-11-26-network-initiator/package-final/rejected.json)保留。最终包20261126122505耗时165.957秒，4,367项输入前后一致，组合SHA256为`609533d6f5618ddcee333e98e34ab9791d8fb8c1034f6a524e14c37fd7000bc5`；ASAR为`3b59106dc4cee8350485d7e80824b1c569cff1f9f6fd16f6ab35f98d6c7dda1f`，原生宿主为`5480e3a3c308257620bb5368fdd8c499b34cf9600775b72a5beb7410dc76e828`，严格签名通过，见[构建回执](../reports/assets/2026-11-26-network-initiator/package-verified/build.json)。

首次包内窗口测试缺少原生浏览器就绪等待，导航被撤销；补齐与现有右栏测试相同的状态等待后，同一签名包`--request-usage`在17.014秒完整通过，含正常退出和清理；见[候选包验收](../reports/assets/2026-11-26-network-initiator/packaged-verified/bundle-verification.json)。包内资源确认新名称及说明存在、旧名称已移除。打包后七项设置、外观及测试源码变化被精确[登记](../reports/assets/2026-11-26-network-initiator/post-build-changes.json)，保留在工作区但未纳入本次包；本项三个产品文件与包内输入一致。

保护安装器状态passed／verified，正式路径`/Applications/Dravion.app`已启动，392条消息、176条分工及配置、知识、附件摘要均保持；旧应用备份保留，候选副本移除。见[安装记录](../reports/assets/2026-11-26-network-initiator/installation.json)与[最终交付复核](../reports/assets/2026-11-26-network-initiator/delivery-review.json)。

安装后以正式路径运行同一`--request-usage`套件，17.731秒完整通过，正常退出、临时业务数据及缓存清理、运行前后包摘要稳定全部通过；见[安装版回执](../reports/assets/2026-11-26-network-initiator/installed/bundle-verification.json)。本轮最终候选包及安装版均没有复现其他任务此前的5秒退出超时，不据此宣称已修复其根因。

<a id="settings-audit-20261126"></a>
### 2026-11-26 设置功能排查与修复（已验证并随统一版本安装）

本轮细化 R29／R53／R65／R82／R96，逐项检查七类设置，修复资料保存竞态、偏好仅存在临时网页缓存、局部样式与旧迁移覆盖用户选择、知识开关未进入执行、通知列表缺失及已读按钮被摘要工具栏遮挡。已支持入口指向真实账号、插件、浏览器及生图页面；未接入的上游功能明确说明当前边界，不显示可保存的无效控件。代码、截图、原始失败和后续通过记录见[交付报告](../reports/2026-11-26-settings-audit.md)。

宿主偏好采用白名单 schema、串行合并与明确失败重试；资料姓名和邮箱不进入模型背景，主动填写的背景资料与有效知识策略参与会话上下文隔离。通知直接投影现有任务与收件箱，等待真正终态并复用已读存储，不新增执行或通知队列。来源登记及上游补丁摘要已更新，保留共享工作区其他任务的修改。

最终专项 633 项通过，由宿主309项、知识与工作区85项、界面184项、侧栏55项组成，类型检查与生产构建通过；见[专项回执](../reports/assets/2026-11-26-settings-audit/verification-panels/verification.json)。整库验证2,055项通过、1项既有跳过，两个测试组18.685秒与33.133秒，边界、许可、架构和类型检查通过。各测试进程保持60秒硬上限；整库验证早于最终通知避让修改，该修改由后续专项、构建和窗口验收覆盖。

最终[真实窗口验收](../reports/assets/2026-11-26-settings-audit/window-delivery/result.json)通过，七类盘点164个可见控件条目（含重复导航），覆盖资料及照片、背景、偏好503后重试、清空localStorage后恢复、调度保存、功能导航、浅深色及窄窗。隔离执行真正完成后产生通知，实际鼠标点击全部已读成功，未出现渲染异常；fixture=true、usedRealModel=false，正常退出码0，临时工作区已删除。已有设置整合套件同时覆盖翻译与网络配置保存和恢复。

早期签名打包的自动审批两次超时，升级命令均未执行；普通沙箱构建先因用户目录缓存不可写失败，移到项目内缓存后仍被 Swift 的 sandbox-exec 阻止，未绕过限制。两轮[构建日志](../reports/assets/2026-11-26-settings-audit/package-local-cache/package.log)与源码指纹保留；这些尝试没有生成可安装候选。之后统一版本已完成稳定构建与保护安装，当前状态不再受上述失败阻塞。

正式版本 `20261126141101` 的 4,380 个输入构建前后一致，并与当前完整工作区逐项核对一致，包含最终通知避让与并行设置滚动修复。[构建](../reports/assets/2026-11-26-conversation-tab-actions/package-final/build.json)、[安装](../reports/assets/2026-11-26-conversation-tab-actions/installation.json)及[源码核对](../reports/assets/2026-11-26-claude-fast-mode/installation-resolution.json)记录完整摘要与数据保持结果。后续整仓类型与 2,073 项测试通过、1 项既有跳过；本次包内专项为模型布局、Fast 和标签菜单，没有重跑全部设置专项，设置交互结论仍由上述 633 项及最终设置窗口验收支持。

<a id="conversation-tab-actions-20261126"></a>
### 2026-11-26 会话标签操作菜单（已完成并安装）

本轮按用户截图细化 R18／R28／R66／R82／R96，顶部标签新增移至右侧拆分、终端继续、固定／取消固定、复制 ID、关闭、关闭其他、更改标题及默认与九种颜色。复用原菜单、任务 PATCH、侧边聊天与 SwiftTerm；保留图标、草稿、历史与后台任务，操作只影响当前 Bot 或群。报告见[会话标签操作与逐项验收](../reports/2026-11-26-conversation-tab-actions.md)。

关闭和拆分等待真实会话切换；失败保留标签及颜色并取消待处理动作。固定以原 task 为唯一权威，颜色是标签偏好，最后一个标签和固定标签受关闭保护。同 ID 的 Bot／群按 kind 与 owner 组合隔离；文件标签继续原有预览。原生恢复只适用于已有匹配记录的已接入 Codex／Claude 账号，从原生记录创建独立终端分支，不将终端后续消息写回原聊天。

最终界面回归 `npm run test:notices --workspace @dravion/desktop-client` 为 51 个文件、831 项通过，其中会话标签 37 项；`npm test --workspace @dravion/desktop-client -- test/workspace-terminal-continuation.test.ts` 为 6 项通过；原生 `swift test --package-path apps/desktop-client/native --scratch-path platforms/desktop/.build --disable-automatic-resolution --skip-build --filter DesktopServicesTests` 为 10 项通过、用时 2.680 秒。测试进程组硬超时 60 秒；原生编译独立完成，测试未放宽时限。

全仓 `python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4 --evidence-dir .build/conversation-tab-actions/repository-verified` 通过边界、许可、架构、清理、类型检查与分片测试。四组分别 780、364、396、533 项通过，第一组另有 1 项既有跳过；耗时 13.594、8.824、18.864、15.996 秒。该轮先于最终同 ID 群聊修正，后者由随后界面回归、类型检查与包内验收覆盖。[完整回执](../reports/assets/2026-11-26-conversation-tab-actions/repository/verification.json)与测试原文已复制进仓内。

源码真实窗口 `--conversation-tab-actions` 逐项鼠标和键盘验收通过；覆盖十色、重载、保存409失败、固定保护、两份草稿、后台／当前拆分及返回、终端原生 PTY 输入读回与重复点击复用、浅深色1280／760像素、减少动态和快捷键。`--conversation-tabs` 原有功能回归同时通过，包含各Bot子会话隔离、运行中切换、历史重开及群聊归属。两轮均 fixture=true、usedRealModel=false、正常退出码0；本轮终端进程与临时业务数据已清理。证据目录为 `docs/reports/assets/2026-11-26-conversation-tab-actions/window/` 和 `tabs-regression/`。

首份候选包在构建期间加入最终同 ID 修正，被源码指纹检查拒绝安装；[拒绝回执](../reports/assets/2026-11-26-conversation-tab-actions/package/rejected-source-change.txt)明确列出两个变化文件。最终候选包重新从稳定源码生成，4,380 个输入前后一致，签名验证通过。构建号 `20261126141101`，ASAR SHA-256 为 `934319cd7571b10a15fc89243b09ce89114d002a7601745cb341b5c5b9e42acc`，原生宿主为 `6ad675e5f12fa8b1557059ba347dc99af31bab1affcfcb94dd309555617e2844`，源码输入摘要为 `6184d193ac500ee039a16389335d31502e4748cead229cd2f879b7071bdbc57f`。[构建回执](../reports/assets/2026-11-26-conversation-tab-actions/package-final/build.json)包含完整命令与184.118秒构建记录。

候选包与正式安装路径分别执行 `--conversation-tab-actions`，全部操作通过，分别用时33.559秒和22.742秒，外层硬超时60秒。两轮测试前后包摘要一致、正常退出、临时目录和终端PID清理通过；完整回执位于同名证据目录的 `candidate/bundle-verification.json` 与 `installed/bundle-verification.json`，截图也在各目录中。

保护安装到 `/Applications/Dravion.app` 成功，安装后与验收包完全一致，主进程及原生宿主正常且无调试参数。392条消息、176项分配、配置、知识和附件摘要前后相同，数据库 quick_check 为 ok，没有活跃或未确认调用；安装器没有写业务数据。旧版 `20261126125500` 保存在 `/Users/dragonfly/.Trash/Dravion-conversation-tab-actions-20261126/Dravion-replaced-20261126125500-by-20261126141101.app`，未清空废纸篓。[安装记录](../reports/assets/2026-11-26-conversation-tab-actions/installation.json)保留全部核对字段。未提交或推送，保留共享工作区其他改动。

最终[清理及一致性审计](../reports/assets/2026-11-26-conversation-tab-actions/final-audit.json)通过：4,380个源文件摘要与最终构建一致，安装版实测期间正式数据不变，候选及安装实例的临时目录、进程和调试端口全部关闭；被拒绝的首份候选副本删除，旧版备份仍在。

<a id="composer-layout-cleanup-20261126"></a>
### 2026-11-26 欢迎图标与输入区精简（已完成并安装）

本轮细化 R18／R28／R29／R67／R82／R88／R96。欢迎品牌头像移除方形底色，输入区共用默认 896px 最大宽度、至少三行编辑高度；空白与已发送会话宽度一致，紧凑布局和宽版／全宽偏好保留。模型入口外层仅显示模型和等级，供应商保留在点击后的设置卡片内，粗思考滑条、Fast 和保存流程未变。报告见[欢迎图标与输入区优化](../reports/2026-11-26-composer-layout-cleanup.md)。

模型组件 134 项、聊天组件 831 项通过。桌面类型检查 2.458 秒、生产构建 20.506 秒通过；源码欢迎页 12.899 秒、发送与翻译动画 26.542 秒通过，覆盖浅深色、760px 窄窗、540px 矮窗、125% 缩放和减少动态效果。实际默认输入区为 896×171px，文字区 70px；Claude 文字区 77px、紧凑布局 80px，均能容纳三行。宽版 1280px、全宽在 1920px 窗口下为 1542px，原生等级和供应商选择沿原保存路径验证。命令、截图和几何数据位于同名报告的仓内 assets 目录。

整仓首轮因并行模型目录扩展导致旧登录夹具断言过时而失败，更新为逐项核对原生别名和等级，后续 2,088 项通过、1 项既有跳过，边界、许可、架构及类型全部通过。再次合入并行测试更新后 2,089 项通过、1 项跳过；这一轮许可扫描恰逢打包脚本移动临时 resources 目录而报 ENOENT，单独复验许可 10.210 秒、桌面类型检查 2.353 秒通过，原始失败回执保留。没有改变登录或模型目录产品逻辑来使测试通过。

首包在构建期间发生四项模型目录源码变化，被一致性守卫拒绝且未安装。候选 `20261126151824` 的 4,391 项输入在构建前后保持一致，203.133 秒完成；ASAR `ad06da823fe0f99d35e7dd48e4c42ed3e03ebec50fd4ee65953b94b44263a0df`，原生宿主 `d30193d3c12deccab742a3f40d6cfe411a1fde2948e1795881f2000d3ca7148e`，严格签名通过。三组包内验收全部通过：欢迎页 20.684 秒、模型面板 17.600 秒、发送／翻译 26.062 秒，均 fixture=true、usedRealModel=false、退出码 0、临时目录已清理。包摘要前后相同，见[候选验收](../reports/assets/2026-11-26-composer-layout-cleanup/candidate/bundle-verification.json)。

构建后并行任务继续修改 OfficialModels.swift、两个原生模型目录测试及官方目录窗口脚本，本轮等待其完成，并采用最终已安装的 `20261126152750`。该版本的 ASAR 与本轮三组验收候选逐字节相同，原生宿主为 `d6f6fb4505790b1d0d0905bdd2dcecd2465cf00c6e827b2e9a3cb8dbc0ac5a18`，4,391 项构建源码摘要为 `441701cff1d4e5a599d154d7d4b046ca2a796cea5c8bef17cf5a54076b2df6d7`；当前源码已核对一致。安装由并行模型目录任务完成，本轮未重复替换或绕过保护。[安装说明](../reports/assets/2026-11-26-composer-layout-cleanup/installation-resolution.json)和[安装回执](../reports/assets/2026-11-26-composer-layout-cleanup/installation.json)已复制进本轮证据目录。

正式路径的隔离欢迎页验收在 13.084 秒通过。模型面板首次所有功能检查通过，但测试窗口退出超过 5 秒而整体失败；保持原时限复验在 17.132 秒完整通过，包括正常退出、目录清理及包摘要一致。通过证据为 `installed/welcome/result.json`、`installed-codex-verified/result.json` 与 `installed-codex-verified/run.json`；原退出失败保留在 `installed/codex/result.json`，未修改产品退出逻辑或宣称偶发延迟根因已解决。

安装前后保持 398 条消息、179 项分配、0 项运行中或未确认调用，数据库 quick_check 为 ok，配置、知识、附件摘要一致。主进程及原生宿主启动正常，无调试参数；旧版 `20261126141101` 备份到 `/Users/dragonfly/.Trash/Dravion-official-model-catalog-20261126/Dravion-replaced-20261126141101-by-20261126152750.app`。未提交、推送或覆盖其他会话改动。

最终 `delivery-review.json` 核对正式包和 4,391 项源码一致，最终测试进程、目录和已记录调试端口均退出清理；`delivery-cleanup.json` 记录本轮生成副本的移除。消息、分配、知识、附件仍与安装时相同，配置摘要在安装完成后变化，原因未判定；安装事务前后配置保持的结论不扩展到后续使用期间。

<a id="official-models-20261126"></a>
### 2026-11-26 官方模型目录与模型品牌图标

用户要求内置官方默认模型，再用本机官方接口刷新，并在模型列表与输入框名称前显示对应品牌图标。本轮细化 R67／R82／R88／R96，共享 JSON 收录本机 Codex 的 11 项可见模型与 Claude 控制响应的 4 项具体模型；Swift 和 TypeScript 共用数据，界面明确区分 builtin 与 client，不声称账号调用权限。报告见[官方目录修复](../reports/2026-11-26-official-model-catalog.md)。

原供应商 API 失败阻断官方读取，Claude 普通连接读取为空；现通过 allSettled 独立刷新，成功结果先保存、错误继续显式显示。Codex 仅发送 initialize／model/list，Claude 仅发送 list_models 控制帧，具有 15 秒上限、字段与数量校验。配置模型数组不由读取覆盖；供应商 scoped 能力、显式空等级、连接限制和原路由保留，默认目录也进入实际执行校验。

账号目录读取按连接配置与账号版本合并，切换绑定不复用旧 promise。账号身份、配置、登录状态变化在既有保存入口清除目录，读取完成再次核对原版本。宿主专项最终 4 文件 121 项通过，用时 16.39 秒；UI 专项 5 文件 134 项通过，用时 1.96 秒。原生 4 套件 60 项通过，执行 9.410 秒，外层 16.85 秒；所有测试进程组硬超时 60 秒。原生编译与测试分开，首次标准测试因其他任务占用 SwiftPM 构建锁触发时限，锁释放后按标准入口重测通过，没有延长上限。

完整仓库检查执行 `python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 4`，边界、许可、架构、清理、类型检查通过；分片分别 789／364／402／533 项通过，第一片有 1 项既有跳过，耗时 16.487／9.278／21.110／19.131 秒。该轮先于最后新增的 Codex 账号用例及依赖数组修订，随后由上述最终宿主、UI 与独立类型检查覆盖。证据全部复制到 `docs/reports/assets/2026-11-26-official-model-catalog/repository/`。

窗口 `--official-models` 验证默认目录在两个请求失败时仍可保存；供应商 HTTP 503 时官方目录独立更新；API 恢复后两个页签来源分离；Codex 和 Claude 品牌图标、深色、900 像素窄窗无横向溢出。`fixture=true`、`usedRealModel=false`，正常退出与临时业务数据、进程清理通过，见同名证据目录 `window-final/`。窗口及协议夹具不代表真实供应商鉴权成功；实际供应商只读诊断两次在自动审批阶段超时未执行，未归责供应商。

交付前补充旧缓存回归：独立官方查询成功时，官方列表使用新全局目录，不被供应商上次的 scoped 库存遮挡；scoped 等级限制和历史模型验证仍保留。新增原生测试后最终 61 项通过，执行 7.708 秒，记录为 `native-tests-current.txt`。窗口脚本同时补入“已有供应商目录，供应商再次503，官方新增模型仍显示”的步骤；首份签名包没有安装，最终候选包从包含此修正的源码重新生成。

最终签名包构建号 `20261126152750`，4,391 个构建输入前后一致，源码 SHA-256 为 `441701cff1d4e5a599d154d7d4b046ca2a796cea5c8bef17cf5a54076b2df6d7`；ASAR 为 `ad06da823fe0f99d35e7dd48e4c42ed3e03ebec50fd4ee65953b94b44263a0df`，原生宿主为 `d6f6fb4505790b1d0d0905bdd2dcecd2465cf00c6e827b2e9a3cb8dbc0ac5a18`。构建 415.708 秒，严格签名验证通过，见[最终构建回执](../reports/assets/2026-11-26-official-model-catalog/package-final/build.json)。

候选包执行 `--official-models` 用时 18.810 秒、外层硬超时 60 秒，全部流程通过，测试前后 ASAR 与原生宿主摘要一致。新增旧缓存步骤和预期错误白名单均通过；仅存在明确注入的供应商503与客户端退出1，页面没有异常。见[候选验收](../reports/assets/2026-11-26-official-model-catalog/candidate/bundle-verification.json)、`candidate/result.json`及清理记录。

保护安装到 `/Applications/Dravion.app` 完成，版本 `20261126152750`。398 条消息、179 项分配及配置、知识、附件摘要前后相同，数据库 quick_check 为 ok，活跃与未确认调用均为 0；安装器未写业务数据。旧版 `20261126141101` 保留于 `/Users/dragonfly/.Trash/Dravion-official-model-catalog-20261126/Dravion-replaced-20261126141101-by-20261126152750.app`，未清空废纸篓。主进程和原生宿主正常、无调试参数，见[安装记录](../reports/assets/2026-11-26-official-model-catalog/installation.json)。

安装路径复测 `--official-models` 全部通过，用时 10.715 秒，测试前后包摘要保持一致。临时目录与业务数据、进程退出均通过，见[安装版验收](../reports/assets/2026-11-26-official-model-catalog/installed/bundle-verification.json)。未提交或推送，保留共享工作区其他改动。

最终[一致性与清理审计](../reports/assets/2026-11-26-official-model-catalog/final-audit.json)通过：4,391 个源码摘要仍与构建相同，正式应用与已测包一致，四轮窗口验收的临时进程、目录及调试端口已全部关闭。首份被最终修正取代的候选副本已按摘要核实后删除，旧应用备份仍在。

<a id="composer-translation-toolbar-20261126"></a>
### 2026-11-26 输入框底部翻译工具栏（已完成并安装）

本轮细化 R18／R28／R29／R67／R88／R96。翻译统一放在输入框底部、“完全访问”等权限按钮右侧，删除仅 Claude 启用的 inlineTranslation 分支；紧凑布局在编辑区下方显示同一组件。文字区最低高度为 128px，五行文字空间；标准桌面框 196px，Claude 紧凑内边距下 176px。保留 896px 宽度、宽版／全宽偏好、单行模型等级、原滑条和 Fast。报告见[底部翻译工具栏](../reports/2026-11-26-composer-translation-toolbar.md)。

翻译配置组件 55 项、聊天组件 838 项通过，分别 1.253 秒、3.825 秒，进程硬上限 60 秒。桌面类型检查 2.584 秒、生产构建 19.759 秒通过，命令和原始回执在 `docs/reports/assets/2026-11-26-composer-translation-toolbar/unit/` 与 `build/`。

整仓 `python3 scripts/verify-dsh-desktop.py --suite repository --repository-shards 2` 两片分别 1,154 项与 935 项通过，前者有 1 项既有跳过，耗时 21.125 秒和 36.751 秒。边界、许可、类型及基础脚本检查通过；架构清单首次提示过期，`npm run architecture:snapshot` 刷新后 `npm run check:architecture` 0.527 秒退出 0。原失败记录与补充复验均保留于同名证据目录 `repository/`。

实际 Electron 验收 `--conversation-welcome` 确认翻译只存在一个入口、在文字区下方、权限按钮右侧间距小于 16px且中心对齐；浅深色、760px 窄窗、540px 矮窗、宽度偏好及草稿切换通过。初次测量发生在响应式更新之前，保持断言不变，等待字体就绪与两个渲染帧后完整通过。原几何和失败截图位于 `window/welcome/`，通过的截图、逐项测量和清理位于 `window-verified/welcome/`。

`--composer-motion` 验证 Enter／按钮发送、500 毫秒翻译保存延迟、快速反向切换、失败回滚和提示、125% 缩放与减少动态效果，通过回执位于 `window-verified/motion/result.json`。所有窗口 fixture=true、usedRealModel=false、退出码 0，临时数据与进程已清理。本轮限定差异存于 `task-diff.patch`，OpenMausBot 两个文件补丁摘要已经登记。

首包 `20261126155926` 因四项并行预览源文件在构建期间更新，被一致性守卫拒绝，未安装且按摘要清理。等待预览任务完成后，复用其最终 `20261126163320` 签名包与保护安装，4,398 项源码摘要为 `f5adb87b2a7bdc3c2a3836cb874d86cc2ba7c0cac11193c9da3df3278da581cf`；构建 178.305 秒，严格签名通过。安装 ASAR 为 `05f1dd7392a3dd0bfeefc78617d9f2611e370d7c81b3b12972373e09e8c7c84d`，原生宿主为 `b139a6b3ef9e627a9f5c69280588e77b37790f444cbb0c71ef0f1922d644d4b8`，构建身份与安装记录已复制到本轮证据目录。

安装事务前后 398 条消息、179 项分配和配置、知识、附件摘要一致，activeOrUnconfirmed=0、databaseQuickCheck=ok。旧版保留在 `/Users/dragonfly/.Trash/Dravion-summary-preview-card-20261126/Dravion-replaced-20261126152750-by-20261126163320.app`。本轮未重复覆盖安装或绕过源码保护。

正式路径 `DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion` 启动隔离窗口，欢迎布局 12.875 秒、发送／翻译交互 26.206 秒通过；两组测试前后包摘要一致、进程正常退出，详见 `installed/bundle-verification.json` 及各目录的原始回执与截图。最终 4,398 项源码仍与安装包一致，本轮临时数据、进程和调试端口清理完成，见 `delivery-review.json`。未提交或推送。
