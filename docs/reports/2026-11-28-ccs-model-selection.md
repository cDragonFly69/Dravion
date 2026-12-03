# R97 模型选择与 CC Switch 来源修复

日期：2026-11-28。范围：本机 Claude、Codex 聊天的来源与模型选择，以及账户设置中的 CC Switch 目录。

## 1. 一句话结论

第二列供应商、第三列模型的选择与保存已修复，官方来源和自定义来源能够完整显示。修复已打入新的 Dravion 应用，并用实际生产包完成隔离窗口验收；当前已打开的旧应用不会自动更新。

## 2. 做完了什么

**完整显示来源。** 原来官方订阅配置没有 API 密钥，被当成无效 API 配置；界面又过滤掉空模型目录，导致官方入口整行消失。现在按 CC Switch 的官方分类识别登录来源，配置异常的条目也保留并显示原因。本机 Claude 的 18 个来源、Codex 的 14 个来源与数据库逐项核对一致，包括 Claude Official 和 OpenAI Official。

**恢复两列操作。** 浏览品牌与供应商不再被模型保存状态锁住。原生模型目录尚未返回时，明确展示客户端内置目录；本机会话通过原有串行保存通道选择模型。供应商、模型和支持的思考等级一起保存，重新打开和重载仍能恢复选择。

**补齐模型配置。** 增加 Claude 的 Fable、Reasoning 模型与自定义名称读取，启动时保留已有默认模型映射。账户设置与聊天菜单复用同一份来源读取逻辑，并增加刷新入口；刷新保留已有列表，不会清空正在浏览的供应商。

**保持作用域。** 本机 CC Switch 来源只用于本机支持的会话。官方来源继续使用原有 CLI 账户选择，API 来源仍由宿主读取凭据；不改写 CC Switch 当前启用项，不把官方订阅当成翻译 API 密钥。

## 3. 没做完什么

本轮没有发送真实模型消息，因此不证明账号余额、订阅资格或某个 API 实际支持全部展示模型。来源目录来自本机配置与客户端内置目录，没有新增远端模型接口抓取。用户无需为本次界面修复补充操作，实际调用仍使用原有账户与权限。

官方入口复用当前选定的 CLI 登录，没有把 CC Switch 独立 OAuth 文件批量迁入 Dravion 的账户库，也没有复制其凭据。Claude 的已有全局／项目路由覆盖检查继续保留，出现冲突时会明确报错，不自动修改用户设置。

已有历史的 Codex 会话仍受 CLI 的来源限制：客户端配置、官方登录和 CC Switch API 之间跨类切换需要新会话；同类来源内可以换模型和供应商。运行中或有排队消息时仍等待工作完成，不能绕过状态校验。

## 4. 证据

### 实际目录与窗口

真实配置只做只读核对，证据不包含密钥、地址或数据库副本。下表的可用表示配置能够解析，不代表已执行付费调用。[本机目录核对](assets/2026-11-28-ccs-model-selection/local-catalog-audit.json)

| 客户端 | 数据库来源 | 完整显示 | 官方来源 |
| --- | ---: | ---: | ---: |
| Claude | 18 | 18 | 1 |
| Codex | 14 | 14 | 1 |

以下为生产应用的真实隐藏窗口，使用合成的 18／14 项配置。验证覆盖鼠标与键盘切换、模型保存、搜索、重载、列表底部、异常配置、刷新、账户设置和 1000 × 700 窗口。没有替用户登录或发送消息；结束时进程、daemon 和隔离 profile 均已清理。[生产包回执](assets/2026-11-28-ccs-model-selection/packaged-ui-result.json)

![Claude 自定义模型已选中并可搜索](assets/2026-11-28-ccs-model-selection/packaged-claude-custom-model.png)

![Codex 官方来源，浅色紧凑窗口](assets/2026-11-28-ccs-model-selection/packaged-codex-sources-light-compact.png)

### 检查与构建

`npm run verify` 通过桌面类型、导入边界与 183 个测试文件，各测试子进程硬超时 60 秒。后续新增的官方来源持久化、认证边界与模型映射回归随定向测试一起通过，共 2 文件／12 项；最终改动另经增量类型、lint、格式、翻译及相关测试检查。[验证摘要](assets/2026-11-28-ccs-model-selection/verification-summary.json)

最终增量检查 44 项中 38 项通过。仍有 6 项工作区级规则失败：同步文件读取、同步 SQLite、阻塞辅助调用、过时路径基线、生图定时器与其他模块的 React 编译跳过项。CC Switch 沿用的同步读取也在其中；新 API／官方解析包装增加一个辅助引用，但没有增加一次数据库读取。没有修改或放宽这些规则。[门禁摘要](assets/2026-11-28-ccs-model-selection/gate-summary.txt)

新应用位于 `dist/Dravion-20261128-models/mac-arm64/Dravion.app`，版本 `1.4.214-local.1795809093835.c276d0b22a8a`。Dravion 名称、D 图标、包内资源与本地 ad-hoc 签名已核对，深度严格签名检查通过；19 个本轮源码文件在最终构建期间保持不变。没有覆盖系统安装版。[包身份](assets/2026-11-28-ccs-model-selection/app-package.json) · [完整性核对](assets/2026-11-28-ccs-model-selection/package-integrity.json) · [源码差异](assets/2026-11-28-ccs-model-selection/source.diff)

生产包不携带源码映射，因此另将包内 1,796 个主进程、preload 与界面编译文件逐字节和最终构建输出比较，全部一致。[编译产物核对](assets/2026-11-28-ccs-model-selection/packaged-source-check.json)

## 6. 怎么自己复核

先退出当前 Dravion，再打开修复包，避免 macOS 将新启动请求转给仍在运行的旧窗口。进入本机 Claude 或 Codex 会话，打开模型菜单，选择第二列来源及第三列模型，再关闭重开检查勾选。账户设置中切换 Claude／Codex，可看到各自完整的 CC Switch 来源。

```sh
open /Users/dragonfly/codeproject/Dravion/dist/Dravion-20261128-models/mac-arm64/Dravion.app
```

开发者可在已安装依赖、Node 24 的本机环境运行同一份隔离验证。脚本使用临时项目与合成数据库，窗口保持隐藏，结束自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" node_modules/.bin/esbuild \
  docs/reports/assets/2026-11-28-ccs-model-selection/verify-ui.ts \
  --bundle --platform=node --format=cjs --packages=external \
  --outfile=.dravion/ccs-selection/verify-ui.cjs
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" ORCA_BACKGROUND_LAUNCH=1 \
  node .dravion/ccs-selection/verify-ui.cjs \
  dist/Dravion-20261128-models/mac-arm64/Dravion.app
```

## 7. 参考

本轮扩展既有 CC Switch 读取器、原生模型选择器和账户设置，没有引入新的外部实现。[R97 需求](../requirements.md)与[阶段完成记录](../milestones/OT-desktop.md#ccs-model-selection-20261128)保留范围和验收口径。

主要源码为 `src/main/cc-switch/`、`src/shared/cc-switch/cc-switch-types.ts`、`src/renderer/src/components/native-chat/session/options/controls/` 和 `src/renderer/src/components/settings/accounts/CcSwitchAccountsSection.tsx`。[源码指纹](assets/2026-11-28-ccs-model-selection/source-manifest.json)记录交付状态。

改动留在原分支 `desktop/scheduler-visuals`，未提交或推送。原始构建与检查日志在 `.dravion/ccs-selection/`，随构建目录清理；关键结果和截图已保留在本报告目录。
