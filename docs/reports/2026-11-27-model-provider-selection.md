# 模型菜单顺序与 API 提供商选择修复

日期：2026-11-27。范围：R97，模型菜单排列、提供商切换与下次发送的配置。

## 1. 一句话结论

菜单已改为模型品牌、API 提供商、模型三列，支持的提供商可以选择并保存，重新打开会保留选择。源码与开发构建已完成，安装版尚未替换；已有历史的 Codex 会话跨客户端配置与 CC Switch 仍须新建会话，界面会说明原因。

## 2. 做完了什么

**提供商放在中间。** 第一列选模型品牌，中间列选 API 提供商，第三列只展示该来源提供的模型。提供商有明确的选中背景与 32 像素点击高度，切换品牌时保留当前浏览的来源。点击模型后才保存来源和模型，并打开推理等级设置；再次点击当前模型也能调整推理等级。

**预热和空闲会话可切换。** 原逻辑把历史启动句柄和累计发送记录当成永久锁，连仅预热的会话也无法选择。现在依据当前消息、队列与后台工作判断；结束空闲旧进程并确认租约释放后再保存，下次发送使用新配置。

**失败有明确反馈。** 保存期间禁止重复提交，迟到的查询不会覆盖新选择。运行中、不兼容 API、配置变化及历史来源限制都会显示原因；保存失败保留已应用配置，恢复客户端来源与目标模型一起保存。

这些改动复用原生模型菜单、CC Switch 配置入口、会话串行通道和空闲进程停止逻辑，没有引入第二套会话调度。[菜单源码](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx) · [来源切换](../../src/main/cc-switch/cc-switch-session-selection.ts) · [会话状态检查](../../src/main/native-chat/agent-session-wire/options/structured-agent-session-launch-change.ts)

## 3. 没做完什么与适用边界

**Codex 历史跨来源不能直接恢复。** 本机 CLI 对已有历史的 `thread/resume` 拒绝更换 `modelProvider`。因此客户端配置与 CC Switch 之间切换时，菜单会提示新建会话，主进程也在保存前拒绝；如需使用另一种来源，应新建会话后选择。

Claude 空闲历史可在这些来源间切换；Codex 新会话与无消息预热可切换，已有 CC Switch 历史可以更换 CC 提供商。协议探索确认 fork 能跨来源，但它会产生新线程并涉及历史映射，本轮没有把它隐式加入切换操作。

**未验证真实供应商请求，也未替换安装版。** 此次证据覆盖组件、持久化、下次发送配置与真实 CLI 协议，未使用真实凭据或请求付费模型。当前交付为仓库源码及开发构建；使用已打包的旧 App 时，须在包含本修复的构建中查看变化。

**全仓增量门禁仍有既有失败。** 42 项检查中 37 项通过；同步文件操作、阻塞 API、阻塞 helper、重复定时器和 React 编译五类旧问题仍在。修改前后对照未发现本轮新增超限，没有提高基线；这些不影响本次完整测试和构建通过的事实，也不能据此宣称所有门禁通过。

## 4. 证据

### 测试与构建

最终 `npm run verify` 通过四个桌面类型项目、导入边界、原生运行时检查与 173 个文件／989 项用例。九批测试每进程上限 60 秒，最长一批 18.774 秒。定向三文件／22 项用例通过，包含新增九项生命周期回归，覆盖空闲历史、预热、保存、继续发送、并发工作和失败时不改配置。[完整结果](assets/2026-11-27-model-provider-selection/verification/verify-result.json) · [定向结果](assets/2026-11-27-model-provider-selection/verification/lifecycle-tests-final.txt)

Electron 主进程、preload 与 renderer 的生产构建通过，输出位于 `out/`，随构建目录清理。preload 验证仅导入 Electron，renderer 启动图为 435 个块、压缩后 11,185.2 KB；本轮没有生成新的安装包。[永久构建日志](assets/2026-11-27-model-provider-selection/verification/build-final.txt)

最终增量检查耗时 54.7 秒，格式、lint、变更代码质量、类型、单测、导入边界和本地化均通过。五类既有失败的对照和源码指纹永久保存；本轮菜单与 hook 还消除了两处原有 React 编译诊断，最终代码审查未发现阻断问题。[门禁日志](assets/2026-11-27-model-provider-selection/verification/check-changed-final.txt) · [既有问题复核](assets/2026-11-27-model-provider-selection/verification/ratchet-baseline-review.json) · [最终审查](assets/2026-11-27-model-provider-selection/verification/review-final.json) · [本轮源码差异](assets/2026-11-27-model-provider-selection/verification/source-changes.diff)

### 菜单截图与交互

截图来自真实 renderer 组件及明确的示例提供商，使用隐藏浏览器测试 600／360 像素宽和浅／深色四组环境。列位置、点击区域、保存后重开、模型目录隔离、跨品牌、键盘推理调节与错误提示均通过，无 JavaScript pageerror；这些证明界面行为，不证明示例 API 能调用模型。[交互记录](assets/2026-11-27-model-provider-selection/verification/model-picker-interactions.json)

下图中“开发 API”的背景表示当前浏览来源，“官方／客户端配置”旁的勾表示仍在应用的来源。点击右侧模型后才提交选择。

![浅色菜单：模型品牌在左、API 提供商居中、模型在右](assets/2026-11-27-model-provider-selection/ui/provider-selected-600-light.png)

窄窗保持同样顺序和可点击范围；已有历史的 Codex 会话跨来源时给出新建会话提示。

![深色窄窗的提供商与模型菜单](assets/2026-11-27-model-provider-selection/ui/provider-selected-360-dark.png)

![已有历史的 Codex 会话跨来源时显示明确说明](assets/2026-11-27-model-provider-selection/ui/saved-native-restriction-light.png)

### 真实 CLI 与失败记录

Codex CLI 0.172.0 的十项协议检查通过，使用合成历史、全新临时目录且禁止网络与真实用户目录读取。实际执行了生产线程打开与配置解析代码，验证无消息预热线程替换、同 provider ID 更换 endpoint、跨 ID 恢复拒绝；另两项 fork 为协议探索。没有发送 `turn/start`，八个进程均退出并清理。[协议结果](assets/2026-11-27-model-provider-selection/verification/codex-provider-smoke.json)

初次完整测试因沙箱禁止监听回环端口失败，允许后重跑通过。截图工具冷启动曾报资源 404，最终独立页面交互通过；早期生命周期夹具未等待启动完成也曾失败，补齐等待后通过。失败记录保留，未将这些早期命令登记为成功；最终浏览器及 fixture 服务已关闭。[端口失败](assets/2026-11-27-model-provider-selection/verification/verify-sandbox-listen-failure.txt) · [截图工具记录](assets/2026-11-27-model-provider-selection/verification/fixture-shots-final.txt) · [夹具时序失败](assets/2026-11-27-model-provider-selection/verification/lifecycle-tests-fixture-startup-failure.txt)

## 5. 怎么自己复核

在仓库根目录使用已安装的 Node 24.22.3、pnpm 12.18 和项目锁定依赖。完整验证须允许本机回环端口；验证脚本已为每个测试进程设置 60 秒硬超时。下面的构建只生成开发产物。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
npm run verify
pnpm run build:electron-vite
```

界面复核要求已安装 Chrome；脚本只启动 headless 浏览器。进入子 shell 后设置退出清理，再启动组件服务并运行交互脚本，退出时会关闭本次 fixture 服务。

```sh
(
  trap 'pnpm fixtures:shot --stop' EXIT
  pnpm fixtures:shot --list >/dev/null &&
    node docs/reports/assets/2026-11-27-model-provider-selection/verification/model-picker-interactions.mjs
)
```

真实协议脚本仅适用于带 `sandbox-exec` 的 macOS，第二个参数可指定实际 Codex 原生可执行文件。当前证据记录了 CLI 0.172.0 与执行时的 Node 版本；复核不会请求模型，也不会读取真实账号配置。

```sh
node docs/reports/assets/2026-11-27-model-provider-selection/verification/codex-provider-smoke.mjs "$PWD" /opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex
```

## 6. 参考

对应 [R97 需求](../requirements.md#r97) 与 [OT 完成记录](../milestones/OT-desktop.md#model-provider-selection-20261127)。本轮复用仓内 Orca 组件与生命周期代码，没有新增外部源码来源；原来源见[源码登记](../source-provenance.md)。

源码范围为 25 个文件，其中新增三个；中英文目录中的并发 Code 工作台改动已从本轮差异排除。[源码指纹](assets/2026-11-27-model-provider-selection/verification/source-changes.json)绑定最终门禁日志与差异，原分支 `desktop/scheduler-visuals` 和真实 Git 索引保留，未提交或推送。
