# Claude 默认代理开关

Claude 默认代理开关已安装并可用，订阅账号与原生调用都使用同一设置；应用已正常重开，原消息和配置保留。

## 做完了什么

网络设置顶部新增 Claude 代理开关，默认开启。首次启动优先探测 7897，再检测其他常见本机代理，实际选中的地址直接显示在输入框；用户保存过的地址和关闭状态保持不变。开关、已保存状态、未保存修改分别可辨认，保存失败不会冒充已生效。

旧账号代理不再覆盖统一设置，刷新模型目录也不会自动补回清空的账号代理。Claude 启动时统一设置大小写 HTTP、HTTPS、ALL 代理及本机绕过规则；关闭时清除这些变量。传输代理不再改写 Anthropic API 地址，显式配置的本地登录端点仍由原登录流程管理。

订阅账号执行器与 Swift 原生执行器共用同一份网络设置。原生版本检测、登录检测、普通执行和独立文本调用在每次启动前读取最新选择，不保留另一份缓存；损坏配置明确报错。不存在设置文件的旧独立原生入口保持继承环境，桌面应用启动时会初始化默认设置。

本轮确实使用了 REA 6.8.0 和 CraftAnything 0.6.1 分析本机 Muyu 2.0.4。其启动链也使用代理环境变量，网络监控代理与 API 地址配置分开。Muyu 关闭接管仍可能使用已发现代理；Dravion 的关闭明确表示直连，符合本次开关要求。

正式版本为 `20261123234952`，于 2026 年 11 月 24 日 00:05（Asia/Shanghai）安装。应用首次初始化保存为开启，实际探测并选中 `http://127.0.0.1:7890`，可在“设置 → 网络”修改；本次同时包含已冻结的额度卡和队列交互。

## 403 的原因与验证边界

原代码有两处不一致：先注入全局网络设置，后被账号保存的旧代理覆盖；同时额外改写 API 基址，依赖自制的 Anthropic 转发器。用户在 CLI 中使用的方式没有这些额外覆盖。本轮把启动路径恢复为代理环境变量，并移除账号自动补回逻辑。

2026 年 11 月 23 日现场无凭据网络检查：直连 Anthropic 返回 403，经过 7890 返回 401，7897 当时没有监听。401 只说明请求到达认证检查，不代表账号已可用。默认首次发现会选择当时有效的本机端口；这不否定用户此前在 7897 成功的反馈。

本机 Claude 2.1.319 在隔离 HOME、假测试凭据下，仅设置 HTTP_PROXY 和 HTTPS_PROXY 就向测试代理发出 Anthropic CONNECT。测试代理立即拒绝转发，上游请求数为零，证实当前 CLI 支持这两个变量。没有用真实账号生成内容，因此不把本次验证描述为账号所有 403 已消失。

## 证据

以下证据进入仓库，可以复核；UI 截图来自隔离 Electron 工作区，显示的是示例配置。

- [Muyu 研究摘要](assets/2026-11-23-claude-proxy-toggle/muyu-study/summary.md)：19 个工具命令、函数定位及静态断言。
- [本机 Claude 真实进程探针](assets/2026-11-23-claude-proxy-toggle/installed-cli-proxy.json)：真实 CLI 读取代理，未转发到上游。
- [无凭据网络检查](assets/2026-11-23-claude-proxy-toggle/unauthenticated-network.json)：同日直连和本机端口的结果。
- [代理与网络回归](assets/2026-11-23-claude-proxy-toggle/proxy-targeted.json)：36 项通过，覆盖最终环境、旧账号覆盖、关闭重启、首次发现及持久化。
- [设置组件](assets/2026-11-23-claude-proxy-toggle/ui-tests.json)：9 项通过，覆盖默认、未保存、失败和重新读取。
- [窗口回执](assets/2026-11-23-claude-proxy-toggle/window/claude-proxy-window.json)：开关、磁盘保存、重挂载、并发保存失败及恢复。
- [原生回归](assets/2026-11-23-claude-proxy-toggle/native-proxy-tests.log)：4 项测试、12 个场景通过，覆盖配置校验、继承环境清除、普通和独立文本进程读取最新开关。
- [共享运行时增量](assets/2026-11-23-claude-proxy-toggle/runtime-integration.json)：两行代理接入变化，撤销这两行后的摘要精确匹配队列任务基线。
- [冻结后整库验证](assets/2026-11-23-claude-proxy-toggle/verify-frozen.json)：1795 项通过，10 项既有跳过，26.513 秒。
- [正式包构建](assets/2026-11-23-claude-proxy-toggle/package/build.json)与[候选核验](assets/2026-11-23-claude-proxy-toggle/candidate-proof.json)：4200 个输入前后一致、严格签名通过，275 个提取页面资源与 ASAR 逐字节一致。队列交接中的两份文档登记不属于构建输入，另核当前摘要；没有排除产品源码。
- [包内代理开关](assets/2026-11-23-claude-proxy-toggle/packaged-window/claude-proxy-window.json)：8 项保存状态断言通过，属于 [15 项设置窗口](assets/2026-11-23-claude-proxy-toggle/packaged-window/result.json)的一部分；[额度 20 项](assets/2026-11-23-claude-proxy-toggle/packaged-quota/result.json)、[队列 9 组](assets/2026-11-23-claude-proxy-toggle/packaged-queue-final/checks.json)、[导航 11 组](assets/2026-11-23-claude-proxy-toggle/packaged-navigation/checks.json)通过，各目录保留清理回执。
- [安装回执](assets/2026-11-23-claude-proxy-toggle/installation.json)与[安装后复核](assets/2026-11-23-claude-proxy-toggle/installed-proof.json)：正式程序与已测候选相同，主进程及原生宿主正常，无调试参数；362 条消息、161 项分工及配置、知识、附件摘要一致。旧版本移至废纸篓保留，额外候选副本已清理。

包内队列首轮暴露测试时钟竞态：脚本在点击前越出开放时段，宿主每秒检查先自动停止，原失败保留在 [packaged-queue](assets/2026-11-23-claude-proxy-toggle/packaged-queue/failure.json)。补充脚本在真实停止请求到达后才推进时钟，全部原断言保留；[停止回执](assets/2026-11-23-claude-proxy-toggle/packaged-queue-final/manual-stop-proof.json)确认 HTTP 200、目标轮次与队列项匹配、单次取消、下一项未执行。修改仅在证据目录，详见[变更记录](assets/2026-11-23-claude-proxy-toggle/queue-fixture-amendment.json)。资源核验脚本的两次路径／登记范围失败也保留，未改产品或重建包。

![默认开启的 Claude 代理，隔离包内示例地址](assets/2026-11-23-claude-proxy-toggle/packaged-window/claude-proxy-on.png)

![已保存关闭状态](assets/2026-11-23-claude-proxy-toggle/packaged-window/claude-proxy-off.png)

## 用户怎么复核

安装后打开“设置 → 网络”，查看顶部 Claude 代理和地址。关闭后点击“保存网络设置”，再回到此页或重启，应仍显示关闭；打开后保存，对之后启动的 Claude 进程生效。代理程序必须实际监听所选端口，未连通时不自动切直连。

开发验证在仓库根目录执行，依赖本机已安装的 npm 依赖和 Claude CLI。探针使用临时配置与测试凭据，不执行远程模型请求。

```sh
node apps/desktop-client/scripts/probe-claude-proxy.mjs
npm run test -w @dravion/desktop-client -- test/claude-proxy.test.ts test/network-monitor.test.ts test/network-policy.test.ts
npm run verify
```

## 参考

需求见 [R18／R29／R82 细化](../requirements.md#claude-proxy-toggle-20261123)，来源见[源码登记](../source-provenance.md)，阶段记录见 [U](../milestones/U-universal-desktop.md#claude-proxy-toggle-20261123)。实现复用 `apps/desktop-client/electron/network-settings-store.ts`、`network-service.ts`、`host/claude-launch.ts` 和 `renderer/network-settings.tsx`。
