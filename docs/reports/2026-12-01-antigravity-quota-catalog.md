# Antigravity 额度、模型目录与调用验证

## 当前结论

模型持久缓存、系统代理继承和额度界面已随新版安装并打开，旧版已正常退出。真实账号仍被官方要求完成资格验证，因此没有取得真实额度，也未证明正常生成可用。

## 做完了什么

底栏可显示 Antigravity 官方报告的每个模型组及其额度窗口，紧凑模式也保留组名，避免把一组比例误读为整个账号。旧版本漏掉的入口只恢复一次，后续手动隐藏仍会保存。切换账号取消旧请求，没有可靠账号归属时不显示旧额度。

模型目录复用已有 SQLite 缓存，重启直接读取，24 小时后后台复查，也支持手动刷新。刷新失败保留列表，相同目录只更新检查元数据；缓存不代表账号调用权限。账号与执行主机隔离保持生效。

Antigravity 子进程在没有显式代理变量时，读取执行主机的 macOS 固定 HTTP/HTTPS 系统代理。显式配置优先；PAC、分域规则和无法转换的策略会报告限制。聊天、目录与额度沿用同一启动路径，没有硬编码本机代理端口。

已安装本地开发签名版 `1.4.214-local.1796137551731.c276d0b22a8a`，桌面快捷方式仍指向 `/Applications/Tavro.app`。旧版正常退出，新进程 PID 为 50283，观察到一个可见窗口稳定运行 10.58 秒。此次没有公证，也没有修改账号或清理用户数据。

官方 agy 1.5.21 在 2026 年 12 月 1 日返回 8 个系列、20 个含思考档位的变体。下表来自实际 ACP `session/new`，没有推断额外型号。思考档位由当前型号的官方配置决定，不为所有型号统一加档。

| 模型系列 | 返回的变体档位 |
| --- | --- |
| Gemini 4 Neon | Low、Medium、High、XHigh |
| Gemini 4 Carbon | Low、Medium、High |
| Gemini 4 Hydrogen | Low、Medium、High、XHigh |
| Orchestrator Neon | 单一变体 |
| Orchestrator Carbon | 单一变体 |
| Orchestrator Argon | 单一变体 |
| Claude Opus 5.5 | Low、Medium、High |
| Claude Sonnet 5.5 | Low、Medium、High |

这是该官方运行时本次实际报告的目录，不是所有 Google 产品或账号的可用权限清单。[完整型号和配置回执](assets/2026-12-01-antigravity-quota-catalog/official-antigravity-models.json)保留每个 ID、名称、版本和获取时间。

## 真实调用与未完成部分

未继承代理的生产启动环境中，ACP 握手完成，但创建会话超时，没有发送提示。主机只读检查后来确认 FClash 已在系统启用 HTTP、HTTPS、SOCKS 代理，CLI 原环境没有对应变量。

临时给测试子进程使用同一个 FClash 代理后，创建会话和列出 20 个型号成功。该轮发送过一条最小提示，返回了非预期的 25 字符文本；诊断未保留原文，因此不能区分有效生成与错误回复，不能宣称调用通过。后续目录复核没有发送任何提示。

官方 `/usage` 明确返回：`Your current account is not eligible for Antigravity. Verify your account to continue.` 需要用户在官方 Antigravity 完成账号资格验证，或选择符合条件的账号，之后重新读取额度。此时界面显示验证提示，不生成虚假额度，也不持续自动重试此资格拒绝。

## 证据

真实官方回执与合成界面验证分别保存。截图中的比例是组件验证数据，不是用户账号的实际余额。

最终针对性验证有 4 个文件、23 项测试通过，覆盖目录持久保存、重启、失败保留及账号切换竞态。完整原生与生产构建通过；首次 Swift 链接失败后，使用已安装 Xcode 工具链构建成功。

最终增量门禁共 42 项，通过 26 项、失败 16 项。格式、lint、changed-code quality、关联单元测试通过；剩余失败涉及更新器类型、迁移及阻塞调用基线、其他页面本地化和 React Compiler 等，不能宣称整仓检查通过。

- [23 项测试回执](assets/2026-12-01-antigravity-quota-catalog/verification/delivery-catalog-account-tests.result.json)、[完整构建](assets/2026-12-01-antigravity-quota-catalog/verification/final-release-build.result.json)和[最终资源构建](assets/2026-12-01-antigravity-quota-catalog/verification/delivery-release-build.result.json)记录实际命令与退出码。
- [门禁输出](assets/2026-12-01-antigravity-quota-catalog/scoped-gate-output.txt)和[门禁回执](assets/2026-12-01-antigravity-quota-catalog/scoped-gate-result.json)保留失败明细，真实 Git 索引未被门禁修改。
- [签名及包内容](assets/2026-12-01-antigravity-quota-catalog/package-result.json)、[冻结清单](assets/2026-12-01-antigravity-quota-catalog/build-manifest.json)核对 2,224 个构建与许可文件及 78 个源码文件。
- [安装回执](assets/2026-12-01-antigravity-quota-catalog/installation.json)证明退出旧版、原子替换、打开新版和窗口稳定。该观察不证明所有 Electron 功能或线上调用通过。

第一次安装随旧 App 退出而中断，未替换安装；改为独立安装进程后完成。独立任务随后重复启动时因候选包已移走而明确失败，没有再次替换；该临时任务已移除。原始[中断回执](assets/2026-12-01-antigravity-quota-catalog/interrupted-installation.json)及[错误记录](assets/2026-12-01-antigravity-quota-catalog/installation-worker-error.txt)保留供追溯。

- [真实调用诊断](assets/2026-12-01-antigravity-quota-catalog/live-cli-verification.json)与[临时代理诊断](assets/2026-12-01-antigravity-quota-catalog/proxied-live-cli-verification.json)：进程阶段、退出回执及错误分类；不含 token、邮箱或授权 URL。
- [主机系统代理检查](assets/2026-12-01-antigravity-quota-catalog/host-system-proxy.json)：获批主机上下文只读检查；沙箱里空的 `scutil` 结果不能说明系统未启用代理。
- [旧安装目录审计](assets/2026-12-01-antigravity-quota-catalog/installed-model-catalog-audit.json)：旧安装包未包含官方目录启动快照与 renderer 预加载修复，因此 Google 空缓存会继续出现。
- [持久设置验证](assets/2026-12-01-antigravity-quota-catalog/verification/persistence.result.json)：恢复默认入口一次、RPC 保存及用户手动隐藏后不再添加。

![额度分组组件，合成数据](assets/2026-12-01-antigravity-quota-catalog/quota-groups-light.png)

![模型菜单，组件验证数据](assets/2026-12-01-antigravity-quota-catalog/models-google-light.png)

## 如何复核

使用 Node 24 和 pnpm 12.18.0，在仓库根执行。以下命令只渲染离线组件，不读取真实账号，不发送模型请求，结束时关闭浏览器与本地服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
python3 docs/reports/assets/2026-12-01-antigravity-quota-catalog/run-check.py --name quota-menu-ui --timeout 60 -- node docs/reports/assets/2026-12-01-antigravity-quota-catalog/verify-quota-ui.mjs
```

## 参考

需求归属 [R97 Antigravity 额度与目录](../requirements.md#antigravity-quota-catalog-20261201)。复用 Tavro 现有额度轮询、主机模型目录、SQLite 行缓存、账号解析与进程工具，没有新建账号库或模型目录服务。

官方额度解析参考本机 Pulse 的 Apache-2.0 实现，许可证与来源已登记到 [source-provenance](../source-provenance.md)，随应用保留在 `resources/licenses/pulse/`。此前 [Google 登录报告](2026-12-01-antigravity-google-sign-in.md)记录登录状态机与持久保存验证。
