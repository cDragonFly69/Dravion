# OT 菜单与隐私功能清理

日期：2026-11-27  
范围：R97，用户截图中的账号／帮助菜单与隐私页

## 1. 一句话结论

截图中的无用入口已移除，隐私页改为仅保留本地诊断，主进程也阻止向 Orca 上传遥测、反馈和诊断。Claude／Codex 聊天继续使用 Orca 原有的 CLI 执行链路。源码与开发构建已更新；这次清理没有进行真实模型调用。

## 2. 做完了什么

**菜单更简洁。** 账号／帮助菜单删除里程碑、入门引导、反馈、Orca 文档、变更日志、GitHub、Discord、X 和检查更新，保留设置、快捷键与“重启 Dravion”。应用菜单、托盘和设置中的发布更新入口同时关闭，语言选择器不再提供必然失败的“请求添加语言”。主要代码位于 `src/renderer/src/components/sidebar/chrome/help-menu-controller.tsx` 与 `src/renderer/src/components/app-rail/AppRailAccountMenu.tsx`。

**诊断文件留在本机。** 隐私页可创建脱敏诊断文件、打开查看或丢弃，不再提供遥测开关和上传操作。首次遥测提示、Star 提示和崩溃报告上传弹窗不再挂载。统一策略位于 `src/shared/product/orca-publisher-services.ts`，主进程在服务入口明确拒绝上传与应用更新，已有 `optedIn: true` 配置也不能绕过。

**保留仍有用途的账号。** Orca 云账号用于原生分享、Relay 等功能，登录与退出继续保留。它与 Claude／Codex 的模型账号分别管理，模型 CLI 的安装、账号配置和 CLI 更新不受这轮清理影响。

**消息交给会话所在主机的 CLI。** 默认优先使用该主机已有的 CLI；没有用户安装时，可使用已经安装的托管副本。显式配置的自定义命令会被校验，失败会报错。远程会话在目标主机执行，本机 CLI 的存在不能证明某个远程会话使用了它。

| 会话 | 实际发送方式 | 本机命令检查 |
| --- | --- | --- |
| Claude | Claude Agent SDK 驱动已解析的 Claude Code 可执行文件，通过消息队列传入用户消息 | `/opt/homebrew/bin/claude` |
| Codex | 启动已解析的 `codex app-server`，经标准输入／输出发送 JSON RPC，例如 `turn/start` | `/opt/homebrew/bin/codex` |

CLI 在所选主机运行，模型请求仍由配置的模型服务处理。本轮只检查源码和命令可发现性，没有读取私人账号配置，也没有启动付费模型回合。可复查 [消息链路与源码指纹](assets/2026-11-27-dravion-product-cleanup/verification/agent-message-routing.json)。

## 3. 没做完什么

全仓 `check:changed` 共 44 项，38 项通过、6 项失败。其中 5 项是迁入功能的既有问题：同步文件操作、阻塞 SQLite 调用、阻塞辅助函数、周期轮询和 React Compiler 兼容性。已在修改前的独立源码中复现，对应 3、7、17、1、8 个文件；本轮未提高容忍基线。

另 1 项是并发 Code 模式任务中 3 个文件的未本地化文字；本轮 18 个生产 renderer 文件单独检查，无新增未本地化文字。这些问题须在对应任务中处理后复跑全仓检查，本轮没有覆盖其他会话的代码。上述结果意味着定向验证通过，整个仓库门禁尚未全部通过。[门禁结果及修改前复现记录](assets/2026-11-27-dravion-product-cleanup/verification/check-changed-result.json)。

上轮记录的真实供应商翻译和登录账号生图验收仍未进行；当前报告不把本地测试当作这些外部服务成功的证据。继续这两项验收需要可用账号及实际调用场景，本轮菜单清理不依赖它们。

## 4. 证据

自动检查使用真实应用代码和独立测试配置。永久证据保存在本报告同名的 assets 目录，临时构建与测试目录不作为唯一交付。

### 测试与构建

`npm run verify` 通过四个桌面类型项目、导入边界和 126 个测试文件、697 项用例。每个后端测试进程硬超时 60 秒，最长一批为 40.061 秒。[验证摘要](assets/2026-11-27-dravion-product-cleanup/verification/verify.txt)与[分批原始结果](assets/2026-11-27-dravion-product-cleanup/verification/verify-result.json)记录本轮运行。

隐藏 Electron 的完整界面用例在 5.9 秒通过，覆盖精简菜单、快捷键导航、本地诊断创建／丢弃、深色窄窗、语言列表与空搜索结果、上传／更新 IPC 拒绝，以及 reload 后的遥测禁用。测试使用隔离 HOME 和 profile，未显示或激活用户桌面窗口，结束后回收测试应用。[界面测试结果](assets/2026-11-27-dravion-product-cleanup/verification/electron-e2e.txt)。

普通生产构建和 E2E 构建均通过。另用独立输出目录验证生产构建启动，避免共享构建目录被并发任务替换；确认精简菜单可用、测试 store 不暴露、遥测为 `product_disabled`、无 pageerror。全部窗口保持隐藏，应用进程退出、临时 profile 已删除。构建检查同时确认 sandbox preload 仅导入 `electron`。[普通构建](assets/2026-11-27-dravion-product-cleanup/verification/build-production.txt) · [独立构建](assets/2026-11-27-dravion-product-cleanup/verification/build-isolated-production.txt) · [启动结果](assets/2026-11-27-dravion-product-cleanup/verification/production-smoke.json)。

本地化同步删除 76 个失效 key，覆盖 11 个语言包的 832 个文案条目及对应 runtime／override 项；保留 Dravion 新增文案。修正提取配置对嵌套 `node_modules` 的扫描后，官方提取与 runtime catalog 检查通过。[本地化验证](assets/2026-11-27-dravion-product-cleanup/verification/i18n-verification.json)。

本轮源码差异共 55 个文件，新增 648 行、删除 2,111 行；文档与证据不计入这个口径。保存了修改前后指纹和仅属于本轮的差异，便于从整体迁移与并发工作中独立核对。[源码指纹](assets/2026-11-27-dravion-product-cleanup/verification/source-changes.json) · [源码差异](assets/2026-11-27-dravion-product-cleanup/verification/source-changes.diff)。

交付前再次核对了源码指纹、报告链接与证据中的常见密钥格式，未发现不一致、缺失链接或命中项；只扫描本报告证据，没有读取私人账号配置。按本次任务路径筛选的进程已全部退出。[交付检查](assets/2026-11-27-dravion-product-cleanup/verification/final-delivery-review.json) · [进程清理结果](assets/2026-11-27-dravion-product-cleanup/verification/process-cleanup.json) · [preload 检查](assets/2026-11-27-dravion-product-cleanup/verification/preload-output.txt)。

### 截图

以下图片来自真实 Electron renderer 的隐藏窗口，证明界面呈现与上述交互，不代表原生窗口焦点、账号登录或在线模型服务已验收。

![精简后的菜单](assets/2026-11-27-dravion-product-cleanup/ui/menu-light.png)

![本地诊断文件已创建](assets/2026-11-27-dravion-product-cleanup/ui/privacy-local.png)

![深色窄窗口中的本地诊断](assets/2026-11-27-dravion-product-cleanup/ui/privacy-dark-narrow.png)

## 6. 怎么自己复核

前置条件是仓库已有锁定依赖和可用的 Node 24、pnpm 12 工具链。当前机器可使用以下环境；测试使用本机回环端口，受限沙箱需要允许运行本地测试服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export PNPM_CONFIG_STORE_DIR=/private/tmp/dravion-orca-pnpm-store
export ORCA_BACKGROUND_LAUNCH=1
npm run verify
node config/scripts/desktop-build/execution/run-electron-vite-build.mjs
```

正常启动开发版后，打开左下角账号／设置菜单，检查精简项；进入“隐私与本地诊断”，创建并丢弃一个诊断文件。已有开发版窗口需要重新启动才能加载新构建；本轮未替换系统中另行安装的应用。检查消息执行路径时，应以该会话的主机、CLI 设置和模型账号为准。

## 7. 参考

本次工作对应 [R97](../requirements.md#r97) 和 [OT 完成记录](../milestones/OT-desktop.md)，延续 [ADR-076](../decisions.md#adr-076) 的原生会话方案。

- CLI 选择：`src/main/native-chat/agent-launch/structured-agent-command-resolution.ts`
- Claude SDK 与进程：`src/main/claude/claude-stream-json-connection.ts`
- Codex 启动：`src/main/codex/structured/launch/codex-structured-launch-resolution.ts`
- Codex 消息：`src/main/codex/structured/turns/codex-structured-turn-start.ts`
- 统一禁用策略：`src/shared/product/orca-publisher-services.ts`
- 界面回归：`tests/e2e/golden-journeys/golden-dravion-privacy.spec.ts`

工作保留在原分支 `desktop/scheduler-visuals`，未提交或推送；本轮使用独立 Git 元数据分析差异，没有改动实际仓库索引，也没有覆盖上轮迁移和其他会话的改动。
