# 模型选择器配色、无边框触发按钮与官方自适应思考等级交付报告

- **日期**：2026-12-02
- **对应需求**：[R97 模型选择器与思考等级补充需求](../requirements.md#r97-model-picker-palette-effort-20261202)
- **对应阶段**：[OT 桌面应用完成记录](../milestones/OT-desktop.md#model-picker-palette-effort-20261202)
- **源码基线**：分支 `desktop/scheduler-visuals`，基线提交 `c276d0b22a8afa28490083d9a300300216298abc`
- **结论**：已完成模型选择弹层配色收敛、未点击触发按钮去边框、各厂商官方思考等级自适应、选择供应商留在弹层不跳转、拖动滑条零帧跟手与异步防回弹、全档位 Codex 风格着色与最高档流光特效，并已重新签名构建、替换安装并启动 `/Applications/Tavro.app`（`1.4.214-local.1796202898401.c276d0b22a8a`）。

## 1. 这件事解决什么问题

用户在实测新版亮色桌面端时指出三处体验缺口。第一，模型选择弹层里大面积的亮紫色与 Tavro 整体黑白克制界面脱节。第二，输入框底部已选模型按钮在未点击状态下带有边框和卡片阴影，显得突兀。第三，思考等级滑条未按各厂商官方档位自适应，内嵌标题始终固定显示静态文字而看不到当前等级名称，普通档位切换也缺少触感反馈动画。

本次修改把三项问题连同重新打包安装一次收口。在打包阶段还同步排查并修复了本地签名脚本未向 `@electron/osx-sign` 逐文件选项透传 `timestamp: 'none'` 的缺陷，避免本地签名受 Apple 时间戳服务偶发不可用阻塞。

## 2. 做了什么改变

### 2.1 模型选择器配色收敛

弹层内原本绑定亮紫色的焦点元素统一改用 `main.css` 中的中性语义令牌，与浅色和深色主界面保持一致。各品牌官方图标继续保留原有色彩，最高思考档位继续保留流光高亮作为视觉区分。

- 左侧品牌栏激活态改为中性浮起胶囊，取消整块亮紫底色，见 [NativeChatModelRouteSidebar.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRouteSidebar.tsx)。
- 模型列表已选卡片改为低对比中性边框与柔和高亮底色，右侧播放圆钮改为浅色黑底白图标、深色白底黑图标，见 [command-list-variants.ts](../../src/renderer/src/components/ui/command-list-variants.ts) 与 [model-picker.tsx](../../src/renderer/src/components/ui/model-picker.tsx)。
- 能力标签图标统一为中性前景色，仅保留 Fast 的克制琥珀色；滑条常规填充与波纹改为中性色，最高档位保留流光紫，见 [NativeChatModelCapabilities.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCapabilities.tsx) 与 [effort-slider.module.css](../../src/renderer/src/components/ui/effort-slider.module.css)。

### 2.2 未点击模型触发按钮去边框

输入框底部的已选模型触发按钮在未展开状态下不再绘制边框、背景和阴影，融入工具栏。悬停时仅出现轻量底色提示，点击展开（`aria-expanded="true"`）或按下时才显现细边框与浅阴影，见 [main.css](../../src/renderer/src/assets/main.css)。

### 2.3 官方自适应思考等级与切换动画

新增官方型号思考档位解析模块，并与模型路由选择、提示文案及模型能力标识统一对齐。如果供应商 `/v1/models` 接口或 CC Switch 配置已显式声明档位，仍以显式声明为准；缺省时按厂商官方档位自动适配，不再统一落成固定三档。

| 厂商与模型系列 | 自动适配档位 | 说明 |
|---|---|---|
| OpenAI GPT-5.2+ / GPT-6+ | 5 档（none、low、medium、high、xhigh） | Codex 变体不含 none，为 4 档 |
| OpenAI GPT-5 / 5.1 | 4 档（minimal、low、medium、high） | Codex 变体为 3 档；o1/o3/o4 为 3 档 |
| Anthropic Claude Opus 4.6+ / 5+ | 4 档（low、medium、high、max） | Sonnet 4+/5+ 与 3.7 Sonnet 为 3 档；Haiku 4.5 为 4 档（含 off） |
| Google Gemini 2.5 / 3 / 4 Flash | 4 档（minimal、low、medium、high） | Pro 系列为 3 档；Image/2.0/1.5 标记无思考档位 |
| DeepSeek R1 / V3 / Chat / Reasoner | 2 档（off、high） | DeepSeek Flash / V4 为 3 档（low、high、max） |
| 智谱 GLM 4.5+ / 5+、xAI Grok 3-mini / 4+ | 2 档（GLM 为 off/high，Grok 为 low/high） | Alibaba Qwen3 / QwQ 为 4 档（off、low、medium、high） |

内嵌滑条标题恢复渲染动态 `<LevelName>`，配合原有 3D 垂直翻滚动画实时显示当前档位名称（如 `思考  Max`）。每次在任意档位间切换时，新增的 `playEffortSliderStepChange` 会触发旋钮轻微回弹与单环扩散波纹；切到最高档位继续保留原有流光闪烁、三环波纹与像素点阵尾迹。所有动画均遵循系统的减少动态效果设置。

- 官方档位解析与测试：[official-model-reasoning-levels.ts](../../src/shared/cc-switch/official-model-reasoning-levels.ts)、[official-model-reasoning-levels.test.ts](../../src/shared/cc-switch/official-model-reasoning-levels.test.ts)。
- 路由接入与能力联动：[native-chat-model-settings.ts](../../src/renderer/src/components/native-chat/session/options/controls/native-chat-model-settings.ts)、[use-native-chat-model-effort.ts](../../src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort.ts)、[NativeChatModelRoutePicker.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx)。
- 动态标题与切换动效：[effort-slider.tsx](../../src/renderer/src/components/ui/effort-slider.tsx)、[NativeChatReasoningCard.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatReasoningCard.tsx)、[effort-slider-arrival.ts](../../src/renderer/src/components/ui/effort-slider-arrival.ts)、[use-effort-slider-motion.ts](../../src/renderer/src/components/ui/use-effort-slider-motion.ts)。

### 2.4 选择供应商留在弹层内、滑条丝滑跟手与 Codex 全档位着色

用户在二次实测中反馈三处细节：选中供应商后会关闭弹层退回页面、拖动滑条不跟手且松手时会被拉回旧位置、常规档位轨道缺乏 Codex 风格的彩色反馈。本轮一并完成修复。

- **选择供应商不关闭模型弹层**：移除 [NativeChatSessionOptionPopover.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx) 中选中同客户端供应商后调用 `close()` 的逻辑，并拦截嵌套供应商弹层（[NativeChatProviderField.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatProviderField.tsx) 的 `data-source-picker`）触发的外层 `onInteractOutside`；选中供应商后仅收起供应商下拉并留在当前模型选择器中。同时将供应商按钮与列表选中态收束为中性单色（[NativeChatModelSourceList.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatModelSourceList.tsx)）。
- **丝滑跟手与防回弹**：[effort-slider.tsx](../../src/renderer/src/components/ui/effort-slider.tsx) 改为在轨道直接捕获指针并阻止与 Radix 默认指针逻辑竞争，[use-effort-slider-motion.ts](../../src/renderer/src/components/ui/use-effort-slider-motion.ts) 在拖动期间同步写入 `translate3d` 与 `--effort-fill-width` 实现零帧延迟跟手；松手时建立乐观提交态 `pendingCommit` 并把弹簧目标设为新档位，彻底消除异步保存期间被拉回旧档位的问题，仅在宿主明确拒绝时平滑回退。拆分 [effort-slider-level-name.tsx](../../src/renderer/src/components/ui/effort-slider-level-name.tsx) 保持单文件长度达标。
- **Codex 全档位色彩与最高档特效**：[effort-slider.module.css](../../src/renderer/src/components/ui/effort-slider.module.css) 将 `--effort-fill-width` 延伸至包裹白色旋钮右侧，任意档位均呈现完整胶囊蓝渐变与对应蓝色等级名称、蓝色轻波纹；滑至最高档时升级为流光蓝紫渐变、点阵能量尾迹、闪光、三环扩散波纹与 110 颗粒子火花爆发。

### 2.5 本地 macOS 签名时间戳修复

本地打包期间发现 `@electron/osx-sign` 仅读取 `optionsForFile` 返回的逐文件 `timestamp` 选项，导致本地非发布构建仍请求 Apple 在线时间戳服务并偶发报错。已在 [sign-mac-app.mjs](../../config/scripts/desktop-distribution/macos/sign-mac-app.mjs) 中把非发布构建的 `timestamp: 'none'` 同步传入 `optionsForFile`，并在 [sign-mac-app.test.mjs](../../config/scripts/desktop-distribution/macos/sign-mac-app.test.mjs) 补充回归断言；正式发布构建仍保留 Apple TSA 时间戳。

## 3. 结果与证据

浅色与深色组件截图已通过 `fixtures:shot` 实拍并人工逐张查看，确认配色协调、未展开按钮无边框、内嵌滑条标题正确展示动态等级且与左侧供应商选择框无重叠。

### 亮色与暗色模型选择器（展开态）

![亮色模型选择器展开态](assets/2026-12-02-model-picker-palette-effort/model-picker-open.light.png)

![暗色模型选择器展开态](assets/2026-12-02-model-picker-palette-effort/model-picker-open.dark.png)

### 亮色与暗色已选模型触发按钮（未点击态）

![亮色无边框触发按钮](assets/2026-12-02-model-picker-palette-effort/trigger-idle-borderless.light.png)

![暗色无边框触发按钮](assets/2026-12-02-model-picker-palette-effort/trigger-idle-borderless.dark.png)

### 供应商下拉与 Codex 全档位 / 最高档流光特效对比

![供应商下拉中性配色](assets/2026-12-02-model-picker-palette-effort/provider-sources-open.light.png)

![常规档位 Codex 胶囊蓝填充](assets/2026-12-02-model-picker-palette-effort/effort-slider-normal-codex.light.png)

![亮色最高档流光与点阵能量尾迹](assets/2026-12-02-model-picker-palette-effort/effort-slider-ultracode.light.png)

![暗色最高档流光与点阵能量尾迹](assets/2026-12-02-model-picker-palette-effort/effort-slider-ultracode.dark.png)

### 无头 Chrome 真实交互实测

通过 Playwright 驱动真实 Chrome 对组件夹具执行拖动与选供应商验证，结果保存于 [interaction-verification.json](assets/2026-12-02-model-picker-palette-effort/interaction-verification.json)。

- 选择供应商 `Second API` 后，供应商下拉关闭（`sourceDropdownClosed: true`），外层模型选择器保持打开（`modelPickerStayedOpen: true`），底部按钮即时更新为 `Second API`。
- 在 200ms 异步延迟保存夹具上拖动滑条，旋钮位置从 `33px` 逐帧递增至 `147.84px`；松手后 60ms（异步保存仍处于 `disabled`）稳定停在 `133.494px`（`Extra`），无任何回弹，保存完成后收敛于 `132px`（`xhigh`）。
- 在宿主拒绝写入的夹具上拖动松手后，滑条在等待确认超时后平滑回退回 `Medium`。

### 本机签名构建与安装核验

新版应用已使用项目固定的 Apple Development 证书打包并通过严格深度签名验证，原子替换至 `/Applications/Tavro.app`，旧版移入废纸篓，临时打包目录已清理，且保留了 `/Applications/Orca.app` 与桌面快捷链接。完整回执见 [installation.json](assets/2026-12-02-model-picker-palette-effort/installation.json)。

| 检查项 | 结果 |
|---|---|
| 安装版本 | `1.4.214-local.1796202898401.c276d0b22a8a` |
| `app.asar` SHA-256 | `ad6b4cce9913b886bc7de44c38f6eb48cb8432b77daffd9df9b2930def81be86` |
| 签名身份与严格校验 | `Apple Development: 8615085084938 (AMS33SRKPH)`，Team `GLW4LC32UW`，`codesign --verify --deep --strict` 通过 |
| 旧版清理与临时产物清理 | 旧版 `1.4.214-local.1796201600931.c276d0b22a8a` 已移至废纸篓；`dist/mac-arm64/Tavro.app` 已删除 |
| 启动后进程校验 | 主进程 `Tavro` PID `99367` 运行中 |

## 4. 验证口径与结果

本次验证覆盖格式化、静态检查、前端类型检查、官方档位与目录单测、本地签名脚本单测、离线双主题组件渲染以及本机签名打包与启动。

| 检查项 | 结果 | 说明 |
|---|---|---|
| `oxfmt` 与 `oxlint`（13 个变更源码文件） | 通过 | 0 警告、0 报错 |
| 官方思考档位与目录单测 | 通过（5 / 5） | 覆盖 GPT/Claude/Gemini/DeepSeek/GLM/Grok/Qwen 档位与显式优先规则 |
| macOS 本地签名脚本单测 | 通过（4 / 4） | 覆盖本地构建禁用 TSA 与发布构建保留 TSA |
| 前端类型检查 `pnpm tc:web` | 通过 | 退出码 0 |
| 双主题组件夹具截图 | 通过（6 张拍摄，4 张归档） | 夹具服务已关闭 |
| 本机 ARM64 打包、签名、安装与启动 | 通过 | 见 [installation.json](assets/2026-12-02-model-picker-palette-effort/installation.json) |

## 5. 验证边界与未测项

本报告仅陈述实际执行并取得结果的部分，以下范围未纳入本次实测。

- 真实远端 API 供应商的在线模型切换与思考等级实际扣费请求未在本轮发起，仅验证了模型目录解析、官方档位映射与本地状态流转。
- 动态翻滚与旋钮波纹动画为运行时交互效果，静态截图只展示稳态画面，动画逻辑通过代码路径、类型检查与本地新启动应用可供直接拖动体验。
- 主进程整仓类型检查 `pnpm tc:node` 存在 3 处本任务之前既有的 updater 文件类型错误，未在本轮修改；本次改动未引入新错误。

## 6. 遗留风险与后续建议

如果第三方中转站对某官方型号自行魔改了允许的参数值且未在 `/v1/models` 返回 `effort.supported_levels`，仍以供应商显式配置为准；用户也可在 CC Switch 供应商模型配置中手动声明 `reasoningLevels` 覆盖默认官方档位。当前分支的工作区改动尚未执行 `git commit`，如确认体验满意可统一提交。

## 7. 如何复现实验

以下命令均在仓库根目录 `/Users/dragonfly/codeproject/Dravion` 执行。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1

pnpm test src/shared/cc-switch/official-model-reasoning-levels.test.ts src/main/cc-switch/cc-switch-model-catalog.test.ts --maxWorkers=2
node --test config/scripts/desktop-distribution/macos/sign-mac-app.test.mjs
pnpm tc:web

pnpm fixtures:shot \
  'native-chat/session/options/controls/NativeChatSessionOptionPickers:providerBesideEffort' \
  'native-chat/session/options/controls/NativeChatSessionOptionPickers:deepseekEffortSlider' \
  'native-chat/session/options/controls/NativeChatSessionOptionPickers:claudeEffortSlider' \
  --theme both
pnpm fixtures:shot --stop

pnpm run build:desktop:assets
pnpm run ensure:electron-runtime
node config/scripts/desktop-distribution/macos/build-mac-local.mjs --arm64 --dir
```
