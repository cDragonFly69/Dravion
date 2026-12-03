# Dravion 全量验收与真实数据交互报告

日期：2026-11-28。范围：R97 当前桌面源码、完整桌面自动化清单，以及仓库现有移动端共享逻辑和云端协议测试。

## 1. 一句话结论

本机常用流程已完成验收并修复了真实调用中的两个问题，但尚未达到“每个接口、所有功能全部通过”。当前 Codex 来源调用失败，整机网络采样出现过一次未定位的解析错误；需要其他账号、数据库或设备的功能也仍有验收空缺。

## 2. 做完了什么

**真实聊天与翻译。** 使用本机 CCS 的 Claude API 来源完成发送、流式回复、历史落盘和重新加载。真实翻译现在能正确处理 Anthropic 协议中的思考与签名事件，只把正文作为译文；修复了 API 会话成功回复后仍被官方 CLI 目录错误标记为“尚未登录”的问题。官方账号的登录检查和供应商真实报错继续保留。

实际成功来源为 `DeepSeek commpany`，模型为 `deepseek-v4-pro[1M]`。它通过 Claude 客户端链路运行，不代表官方 Claude 订阅已验收。翻译“早上好。”得到“Good morning.”，证据仅保留正文与事件类型，不保留思考正文或凭据。

**代码与项目。** 验证了添加普通文件夹、Git 项目、工作树、文件编辑保存、外部变更、全项目搜索、差异、暂存提交、真实终端、Node 断点、VSIX 安装、目录切换、崩溃恢复和退出回收。额外直接调用语言补全服务，确认 TypeScript 能返回临时文件中定义的属性。

**模型与界面。** 复验 Claude／Codex 三列选择器的来源列表、官方与自定义配置、鼠标键盘选择、搜索、刷新、重载和尾部来源。账户切换、收纳恢复、图标点击范围、首页、翻译设置入口、完全访问颜色及模型品牌图标也完成了隐藏窗口验证。来源选择成功不代表该账号实际有接口权限。

**本机数据。** 知识库完成创建、检索、修订、旧版本冲突拒绝、历史读取、导入去重和原始来源核对。翻译补测了本机 SSE、缓存、取消后连接关闭、再次请求、接收回复的真实 journal 读取和过期修订拒绝。Bot 与禁用状态的 automation 完成增删改查；内嵌浏览器完成本机页面加载、表单脚本操作和关闭。

**测试可复跑。** 既有验证器现在支持全量发现、清单、分批、失败继续和逐步证据。保持每个单元测试子进程 60 秒硬上限；四个需要真实等待的队列用例分别运行，没有删断言或放宽时限。修正了隔离 HOME、旧引导夹具、隐藏窗口焦点、CSS 过渡采样和过时模型目录夹具。

## 3. 没做完什么

下面是实际失败与缺少验收条件的项目。它们没有计入通过数；成功复验也没有覆盖掉原始失败记录。

| 项目                    | 当前结果与原因                                                                                        | 继续所需条件                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Codex 真实调用          | 当前 CCS 来源 `xsj-1000` 的聊天未成功；同源翻译返回权限错误，对应 HTTP 403                            | 提供一个已确认可用的 CCS 来源名称，或修复现有来源权限；不需要发送密钥                                          |
| 整机网络采样            | 扩展数据流中出现一次 `Unrecognized system network connection or process.`；网络 UI 的真实回环采样通过 | 保留为未解决问题；需要再次捕获失败时的匿名行结构才能针对根因修改。后续 90 次行结构探测未复现，不能据此抹去失败 |
| 官方订阅及其他 API 来源 | 官方和自定义来源能展示、选择、保存；没有逐个登录和真实调用                                            | 对应账号登录及可用服务；现有一次成功不能推广到所有来源                                                         |
| 生图                    | 账号、任务空状态和底层存储／轮换单测通过；未执行真实生成、取消或图片读取的完整 IPC 流程               | 隔离环境中需有符合该功能要求的可用账号                                                                         |
| PostgreSQL              | 13 项条件测试跳过；未连接真实测试数据库                                                               | 提供专用测试数据库，不使用生产数据库                                                                           |
| 跨版本协议              | 8 项在准备阶段未执行；缺少原版 Orca 发布标签与基线                                                    | 在独立上游检出中准备实际 release tags，不向本仓伪造标签                                                        |
| 其他平台与远端          | Windows／WSL、Linux 实机、手机实机、远程主机未完整验收                                                | 对应隔离设备与测试主机；移动端逻辑单测不等于手机验收                                                           |
| 后台执行与第三方消息    | 验证了禁用任务 CRUD、Bot 配置及现有调度单测，没有真实触发定时任务或向他人发消息                       | 对应服务与明确的测试接收方授权                                                                                 |
| Code 数据库浏览         | 本轮没有实现或验证数据库浏览器                                                                        | 这是尚未交付的功能，SQL 文件编辑和数据库协议测试不能替代                                                       |
| 每一个 RPC              | 已逐项生成清单和测试引用，但没有为所有方法执行真实业务流                                              | 需继续补齐逐接口的场景、资源和外部条件；源码引用不是通过证明                                                   |

Code 的诊断日志仍保留 TypeScript 浏览器扩展重复注册／404 等信息。针对性验证证明全局语言补全可用；早期检查错误地要求测试扩展所在的 Node 宿主必须直接看到 TypeScript 扩展，已经纠正，没有给用户配置添加宿主覆盖。

本轮使用独立验收构建，没有生成或安装新的生产 App。之前的 `Dravion-20261128-models` 安装包不包含这两个新增产品修复，不能把它当作本轮通过的构建。

## 4. 证据

### 自动化结果

下表按测试类别分别计数，不把重复运行累加成新的功能数量。完整摘要见 [验收结果](assets/2026-11-28-full-acceptance/acceptance-summary.json)。

| 验证范围           | 结果                                                                   | 口径与证据                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 桌面单元／协议     | 1,478 个文件，7,954 项通过，73 项条件跳过，0 项最终失败，0 文件遗漏    | [逐项清单](assets/2026-11-28-full-acceptance/unit-cases.json)、[汇总及跳过项](assets/2026-11-28-full-acceptance/unit-summary.json)                                                                             |
| 项目必需验证       | 4 组类型、导入边界、原生运行时和 226 个相关测试文件通过，合计约 179 秒 | [每步命令、耗时、退出码](assets/2026-11-28-full-acceptance/required-gate.json)                                                                                                                                 |
| 桌面 E2E           | 22 个 macOS 适用流程最终通过，4 个 Windows／WSL 流程跳过               | [用例与每次尝试](assets/2026-11-28-full-acceptance/e2e-summary.json)                                                                                                                                           |
| Code 完整工作台    | 18 项通过，含真实 TypeScript 属性补全                                  | [操作回执](assets/2026-11-28-full-acceptance/code-language-commands/verification/full-workbench.json)、[补全结果](assets/2026-11-28-full-acceptance/code-language-commands/verification/language-service.json) |
| Code 运行时        | 8 项通过                                                               | [结果](assets/2026-11-28-full-acceptance/suites/code-runtime.json)、[输出](assets/2026-11-28-full-acceptance/logs/code-runtime.log)                                                                            |
| 云端协议与服务逻辑 | 182 项通过，13 项 PostgreSQL 条件跳过                                  | [分服务摘要](assets/2026-11-28-full-acceptance/supplemental-suites.json)                                                                                                                                       |
| 移动端共享逻辑     | 226 项通过                                                             | [用例](assets/2026-11-28-full-acceptance/suites/mobile.json)，不是实机结论                                                                                                                                     |
| 原生 SQLite 文件锁 | 真实两个进程互斥、源文件字节不变及退出释放通过                         | [命令与回执](assets/2026-11-28-full-acceptance/unit-runs/native-lock-final.json)                                                                                                                               |

最后一轮完整 E2E 为 21 通过、1 个 Code 焦点失败、4 跳过。随后修正隐藏 iframe 的焦点模拟，原 Code 用例连续 3 次通过；表格按唯一流程合并，不声称最后一轮整套一次通过。原始回执保留于 [整轮](assets/2026-11-28-full-acceptance/e2e/e2e-final.json)与[三次复验](assets/2026-11-28-full-acceptance/e2e/e2e-code-focus.json)。

本轮的必需验证及针对性 lint 已通过，不能替代全仓 `check:changed` 的所有历史基线。此前同步 I/O、定时器、React 编译等工作区级失败仍按各专项报告登记，本轮没有放宽那些门禁。

### 真实数据与接口

真实供应商轮次的 11 个步骤通过；其中“生图账号可用性”仅证明空状态可读。额外本机流程补齐导入和翻译生命周期，但其中一次系统采样失败，因此该扩展轮次整体仍为失败。

- [真实聊天、翻译与落盘](assets/2026-11-28-full-acceptance/data-flows-final/result.json)与[原始 Codex 失败](assets/2026-11-28-full-acceptance/data-flows-1/result.json)。
- [补充本机流程](assets/2026-11-28-full-acceptance/data-flows-extended-verified/result.json)，保留网络采样失败及其余步骤的结果。
- [模型菜单 12 组操作](assets/2026-11-28-full-acceptance/model-menu/ui-result.json)、[图标与账户](assets/2026-11-28-full-acceptance/icon-accounts/ui-result.json)、[首页](assets/2026-11-28-full-acceptance/homepage/ui-result.json)、[翻译设置](assets/2026-11-28-full-acceptance/translation-settings/ui-result.json)。
- [网络与权限控件](assets/2026-11-28-full-acceptance/network-controls-ui/ui-result.json)。只有本机回环连接来自真实系统采样；代理／未知路线、错误恢复及刷新生命周期用明确标记的合成数据验证。
- [1,206 个 RPC 清单](assets/2026-11-28-full-acceptance/rpc-inventory.json)与[29 个新增／迁入 IPC 清单](assets/2026-11-28-full-acceptance/custom-ipc-inventory.json)。RPC 的测试源码引用不等于端到端验收；补充数据流明确记录了 26 个 RPC 方法。

真实 CCS 数据库仅通过只读读取复用，每次真实数据流前后哈希一致。临时项目、用户目录、数据库和系统选择器均隔离；测试没有发送第三方消息。最终清理另有[进程核对](assets/2026-11-28-full-acceptance/cleanup.json)。

### 构建与截图

独立 E2E 构建位于 `.dravion/full-acceptance/app/out`，开发标识为 Dravion Dev 1.4.214。构建目录会随清理消失，关键日志已复制进[永久证据](assets/2026-11-28-full-acceptance/logs/build-fixed.log)，两个产品修复的[源码哈希](assets/2026-11-28-full-acceptance/source-manifest.json)与[本轮差异](assets/2026-11-28-full-acceptance/source.diff)可复核。

以下截图来自真实隐藏 Electron 窗口；它们证明渲染和测试操作结果，不证明前台焦点、真实其他账号或未测试的平台。Code 的 Node 断点和供应商回复均另有结构化回执。

![真实 Claude API 回复](assets/2026-11-28-full-acceptance/data-flows-final/claude-reply.png)

![Code 真实 Node 断点](assets/2026-11-28-full-acceptance/code-language-commands/debug-breakpoint.png)

![真实本机回环连接](assets/2026-11-28-full-acceptance/network-controls-ui/network-real-dark.png)

## 6. 用户怎么自己复核

本机前置条件是 Node 24 工具链、已安装的根及 cloud 依赖、固定版本 Code runtime，以及允许隐藏 Electron 与本机回环连接。使用隔离数据；不要给测试环境注入生产数据库地址。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
npm run verify
node config/scripts/native-build/build-journal-file-lock.mjs
ORCA_JOURNAL_NATIVE_LOCK_TEST=1 node docs/reports/assets/2026-11-28-full-acceptance/run-full-unit-suite.mjs .dravion/full-acceptance/recheck
```

全量脚本复用同一个验证器，把耗时队列用例拆为独立进程。最初的完整运行和复验命令均保存在 `assets/2026-11-28-full-acceptance/unit-runs/`，不是靠延长单测时限获得通过。

本机补充数据流复用本轮独立构建，默认不调用真实模型。以下命令会留下临时项目并在结束时清理，结果写入永久证据的独立子目录。

```sh
node_modules/.bin/esbuild docs/reports/assets/2026-11-28-full-acceptance/verify-data-flows.ts --bundle --platform=node --format=cjs --packages=external --outfile=.dravion/full-acceptance/recheck-flows.cjs
DRAVION_ACCEPTANCE_RUN=recheck-local node .dravion/full-acceptance/recheck-flows.cjs .dravion/full-acceptance/app --extended
```

真实模型验收需当前 CCS 来源可用；`--live` 会产生实际供应商请求，与 `--extended` 合成模式分开运行。不要把 UI 菜单的合成来源数量或成功选择当成实际调用成功。

```sh
DRAVION_ACCEPTANCE_RUN=recheck-live DRAVION_ACCEPTANCE_AGENTS=claude DRAVION_ACCEPTANCE_TRANSLATION_APP=claude node .dravion/full-acceptance/recheck-flows.cjs .dravion/full-acceptance/app --live
```

完整 E2E、云端和 Code 操作见[复核命令](assets/2026-11-28-full-acceptance/commands.md)，汇总脚本同在证据目录中。长测试日志和 Playwright trace 仍在 `.dravion/full-acceptance/`，随构建目录清理；永久的逐项结果、关键截图和失败摘要不依赖该目录。

## 7. 参考

本轮对应 [R97 验收补充](../requirements.md#full-acceptance-20261128)与 [OT 完成记录](../milestones/OT-desktop.md#full-acceptance-20261128)。Code 的边界沿用 [ADR-077](../decisions.md#adr-077)，报告格式沿用[呈现规范](../reporting.md)。

产品修改位于 `src/main/dravion-tools/translation/translation-stream.ts` 与 `src/main/native-chat/agent-session-wire/options/structured-agent-session-catalog-reads.ts`。复用了本仓现有验证器、Electron 隔离夹具、协议桩和 Code 操作脚本，没有新建调度引擎。

工作保留在 `desktop/scheduler-visuals`，未提交、未推送、未替换系统安装版。仓库存在源码迁移与并发 Bots 工作；本轮保留了这些已有修改，测试结论限于已记录的构建与源码快照。
