# Tavro 品牌统一交付报告

## 一句话结论

产品界面、账户页、名称和图标已统一为 Tavro，新版已安装并通过真实安装包的隐藏验收。现在已打开新版的 Tavro 账户页面，窗口、顶部系统菜单和设置中的版本均已现场确认。

## 做完了什么

**名称和设计。** 账户设置、首页、导航、Code 工作台、系统菜单、通知、权限说明、引导、CLI 文案，以及桌面和移动端的翻译资源都使用 Tavro。新增深灰底白色 T 标志，桌面、移动端和内联品牌图形复用同一 SVG 路径。

**兼容原有资料。** 显示名称与存储身份分离，保留原数据目录、协议、扩展 ID、bundle ID 和 macOS 加密身份。macOS 的主程序显示 Tavro；Electron 辅助程序的内部路径与旧加密身份一致，避免改名后无法启动。显式数据目录和测试隔离目录优先级不变。

**系统菜单。** 可见检查发现 macOS 顶部菜单仍读旧名称，已补齐 220 份系统语言资源并正常重启确认 Tavro。原生检查同时确认本地化名为 Tavro、原始加密名仍为 Dravion；功能包 ASAR 哈希未变。

**独立 App。** 已安装 `/Applications/Tavro.app`，版本为 `1.4.214-local.20261129.tavro`，arm64 本机签名和资源一致性检查通过。旧 `/Applications/Dravion.app` 完整保留，安装器没有复制、修改或删除用户账号、密钥及会话资料。

**来源说明。** 真正的上游域名、许可证、历史报告和内部兼容标识保留原值；关联入口标为上游项目。没有把真实第三方网址替换成未经验证的 Tavro 网址。新增图标为本仓库 SVG 实现，没有引入新的运行依赖。

## 没做完什么

**旧版退出。** 新版可见窗口已打开，但旧 Dravion 收到标准 Quit 后仍有主进程。界面工具将旧路径解析到另一历史 bundle ID，无法定位其退出提示，且 Dock 查询超时；没有强制结束旧进程。若 Dock 中仍有旧 Dravion，请处理其保存提示并正常退出。

**平台与账号边界。** 真实窗口验收仅覆盖本机 macOS arm64，使用隔离 HOME、模拟 Keychain 和合成 CCS 账号；没有声称验证真实账号解密、在线登录或模型回复。Windows、Linux、iOS、Android 的名称和资源已同步，但没有相应实机。远端部署模板因访问 nodejs.org 返回 ENOTFOUND 未重建，本机 App 沿用本地开发包允许省略该模板的规则。上述边界不需要用户追加授权。

**整仓门禁。** 临时索引门禁运行了 49 类检查，当时 34 类通过、15 类失败，包含既有规则基线、沙箱监听限制、整仓扫描与 60 秒超时；没有宣称整仓全绿。此次涉及的格式和 lint 分 48 批检查通过，类型、导入边界、回归、移动端文案覆盖与技能生成一致性均已有独立通过证据。

## 证据

本轮证据存放在仓库内，下面的截图来自最终安装包的真实隐藏 Electron 窗口。它们证明实际 UI、连接和本地状态恢复，不证明真实线上账号能力。

| 检查             | 结果与证据                                                                                                                                                                                                                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 品牌审计         | 318,661 个翻译值无旧产品标签，页面标题、SVG、移动端及权限提示检查通过：[结果](assets/2026-11-29-tavro-brand/verification/brand-finalized.txt)                                                                                                                                                                                                            |
| 回归测试         | 401 个文件，2,540 项通过、3 项跳过；并行 Gemini 模块补齐后重验受影响批次：[合并明细](assets/2026-11-29-tavro-brand/verification/regression-combined.json)                                                                                                                                                                                                |
| 兼容修复         | 7 项启动身份测试、3 项 Helper 路径测试、5 项扩展保留名称测试通过：[身份](assets/2026-11-29-tavro-brand/verification/final-identity-unit.txt)、[Helper](assets/2026-11-29-tavro-brand/verification/helper-unit-final.txt)、[扩展](assets/2026-11-29-tavro-brand/verification/reserved-name-unit.txt)                                                      |
| 类型与静态检查   | [类型检查](assets/2026-11-29-tavro-brand/verification/final-typecheck-confirmed.txt)、[48 批格式/lint](assets/2026-11-29-tavro-brand/verification/final-scoped-check.txt)、[移动端文案](assets/2026-11-29-tavro-brand/verification/mobile-localization-final.txt)、[技能生成](assets/2026-11-29-tavro-brand/verification/guides-finalized.txt)           |
| 构建             | 桌面、CLI、Web 和移动 Web 完整构建通过，移动 Web 共 19 个路由、221 个资源：[结果](assets/2026-11-29-tavro-brand/verification/release-javascript-finalized.txt)                                                                                                                                                                                           |
| 包内一致性       | arm64、签名、图标、四个 Helper、1,342 个 renderer、468 个 main 和 1 个 preload 文件一致：[结果](assets/2026-11-29-tavro-brand/package-result.json)                                                                                                                                                                                                       |
| 隐藏验收         | 首页、账户深浅色、窄窗、Code 连接、草稿切换与重载、14 个 Codex 和 18 个 Claude 合成来源；零页面异常，进程及临时资料已清理：[结果](assets/2026-11-29-tavro-brand/packaged-finalized/result.json)                                                                                                                                                          |
| 系统安装         | 新版已复制到 Applications 并验签，已打开 Tavro 账户页面并确认版本；旧版未替换：[回执](assets/2026-11-29-tavro-brand/installation.json)                                                                                                                                                                                                                   |
| 最后系统菜单修正 | 4 项名称／Helper 测试、格式和 lint 通过；原生名称检查、重新验签、11.908 秒包内隐藏复验及安装后可见菜单确认通过：[封装](assets/2026-11-29-tavro-brand/native-name-finalization.json)、[原生名称](assets/2026-11-29-tavro-brand/verification/localized-bundle-name-native.txt)、[隐藏复验](assets/2026-11-29-tavro-brand/packaged-native-name/result.json) |

ASAR SHA256 为 `01702332143acdef0befb5cad4a661fb118310c5cc6e9bb5cadde134a0b47bbb`。图标 SHA256 为 `7de69efc69b5cad1b9493c74d2ebfa7f2b425905a841bee1cbd0fca29092fcb2`。App 为本机 ad-hoc 签名，没有公证或发布到外部分发渠道。

### 账户页

标题、侧栏、面包屑、按钮和说明全部显示 Tavro；深浅主题及较窄窗口均已截图。

![浅色 Tavro 账户页](assets/2026-11-29-tavro-brand/packaged-finalized/02-account-light.png)

![深色 Tavro 账户页](assets/2026-11-29-tavro-brand/packaged-finalized/03-account-dark.png)

### Code 工作台

Code 与 Tavro 模式切换、内嵌会话及本地草稿恢复通过；截图使用测试项目，不含真实对话或密钥。

![Tavro Code 工作台](assets/2026-11-29-tavro-brand/packaged-finalized/05-code-mode.png)

### 新图标

新 T 图形已生成 SVG、PNG、ICO 和 ICNS，像素与文件格式检查通过。

![Tavro 应用图标](assets/2026-11-29-tavro-brand/tavro-app-icon.png)

## 怎么自己复核

新版已经打开，可直接查看设置中的“Tavro 账户”，再切换 Code 模式。以后从 Finder 的应用程序目录中打开 Tavro；如果旧 Dravion 仍在 Dock 中运行，先处理其保存或退出提示并正常退出。

以下只读检查在仓库根运行；需要现有 Node 24 工具链。隐藏验收脚本需要本机窗口系统及回环监听权限，不会使用真实账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-tavro-brand/run-check.py --name brand-review --timeout 60 -- node config/scripts/desktop-distribution/branding/check-product-brand.mjs
codesign --verify --deep --strict /Applications/Tavro.app
```

可复用的包内检查、隐藏验收、安装步骤及所有失败记录均在[证据目录](assets/2026-11-29-tavro-brand/)。`install-verified.py` 为最初组合流程；实际采用的安全拆分安装以 `installation.json` 为准。

## 参考

本任务对应 R97，采用 ADR-081，并复用既有 UI、翻译和打包管线。阶段完成记录列出技术证据；源码差异是本轮起始快照与当前文件的对照，少量同文件的 Gemini 并行改动单独注明。

- [需求](../requirements.md#r97-tavro-brand-20261129)、[阶段记录](../milestones/OT-desktop.md#tavro-brand-20261129)、[ADR-081](../decisions.md#adr-081)、[来源登记](../source-provenance.md#tavro-brand-20261129)。
- [源码快照](assets/2026-11-29-tavro-brand/source-changes.json)、[差异](assets/2026-11-29-tavro-brand/source-changes.diff)、[并行变动说明](assets/2026-11-29-tavro-brand/concurrent-overlap.json)、[门禁原始结果](assets/2026-11-29-tavro-brand/scoped-gate-output.txt)。

工作留在原分支 `desktop/scheduler-visuals`，未暂存、提交或推送；保留了此前迁移与其他会话改动。
