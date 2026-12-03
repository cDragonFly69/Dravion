# OT 翻译错误提示的设置入口

日期：2026-11-27。范围：R97，聊天翻译错误的恢复入口。

## 1. 结论

翻译错误提示右侧已增加“设置”按钮，点击直接定位聊天设置中的翻译 API 配置。返回聊天后保留原草稿，关闭提示也不清空输入。源码与真实隐藏窗口验证已完成；此前打开的安装包尚未替换。

## 2. 做完了什么

**原地进入设置。** 按钮位于错误文字右侧、关闭按钮左侧，沿用原提示条的操作组件和小号描边按钮。它打开现有聊天翻译配置区，可以添加独立 API 或选择 CC Switch 来源。

**保留原操作状态。** 复用设置导航的返回路径、原会话和草稿保存。翻译失败仍中止发送，原始错误和关闭入口保留。

**按错误来源提供操作。** 翻译发送层把设置操作传给原错误提示状态；没有按中文文案匹配，也没有新建另一套提示条或设置向导。只有翻译发送失败提供此入口，普通错误行为保持原流程。

## 3. 交付边界

本次构建用于隐藏窗口验证，没有重新打包或替换此前的 Dravion App。正在运行的旧版不会自动加载源码变化；日常使用需要安装包含本次改动的新包。

仓库增量门禁仍有十类失败，涉及其他改动的格式、lint、同步调用、定时器、React Compiler 和临时 Git 基线内的路径／历史测试文件。没有为通过检查而修改这些文件或放宽基线，本次四个产品文件没有对应诊断；明细见下面的验证记录。

## 4. 证据

真实 Electron 窗口使用隔离 profile、1280×860 和 900×640 视口。会话使用仓库已有假 Claude CLI，缺少翻译来源的错误走真实本机 IPC；没有调用模型供应商。验证覆盖按钮位置、设置区进入视口、返回后草稿、键盘 Enter、窄窗、关闭提示和阻止失败内容发送。所有测试窗口与临时 profile 已清理。[窗口验证回执](assets/2026-11-27-translation-settings-shortcut/ui-result.json)

![错误提示中的设置按钮](assets/2026-11-27-translation-settings-shortcut/settings-button.png)

![点击后定位翻译配置](assets/2026-11-27-translation-settings-shortcut/translation-settings.png)

`npm run verify` 通过四个类型项目、导入边界、173 个测试文件与 989 项用例，每个测试进程硬超时 60 秒，最长测试批次为 18.138 秒。源码定向 lint／格式检查和独立 E2E 构建通过。增量门禁运行 44 项，其中 34 项通过、10 项失败。[完整项目验证](assets/2026-11-27-translation-settings-shortcut/project-verify.json) · [增量门禁与源码指纹](assets/2026-11-27-translation-settings-shortcut/verification.json)

完整构建和门禁日志位于 `/private/tmp/dravion-translation-settings-build.log`、`/private/tmp/dravion-translation-settings-gate.log`，会随临时目录清理；可长期复核的结论已保存到报告资产中。

## 6. 自己复核

在仓库根、现有依赖已安装的条件下执行以下命令。脚本创建隔离窗口，使用假 CLI，不需要真实账号或 API Key，结束后自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
node node_modules/electron-vite/bin/electron-vite.js build --mode e2e --outDir .cache/translation-settings/out
node node_modules/esbuild/bin/esbuild docs/reports/assets/2026-11-27-translation-settings-shortcut/verify-ui.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/translation-settings/verify-ui.cjs
node config/scripts/native-build/node-addons/ensure-native-runtime.mjs --runtime=electron
node .cache/translation-settings/verify-ui.cjs
```

## 7. 参考

需求记录在 [R97](../requirements.md#r97)，完成记录在 [OT 阶段](../milestones/OT-desktop.md#translation-settings-shortcut-20261127)。代码复用现有 `NativeChatActionButton`、`useNativeChatComposerError` 和 `openSettingsTarget`，未引入外部源码或依赖。

产品代码修改位于 `src/renderer/src/components/native-chat/translation/native-chat-translated-transport.ts`，以及 `composer/controls/` 下的 `native-chat-composer-notice.ts`、`native-chat-composer-error-detail.ts`、`use-native-chat-composer-notice.ts`。未提交或推送，保留当前分支和其他会话的工作。
