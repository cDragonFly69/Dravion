# Antigravity 实时模型目录对齐与 Antigravity 图标落地交付报告

本轮彻底打通了 Tavro 与本机 `agy 1.5.23` 的实时模型目录并落地 Antigravity 图标，解决此前在 Antigravity 会话中只能看到旧的 Google 官方静态列表（`gemini-3.1-flash-lite`、`gemma-4-31b-it` 等）且仍显示旧版四角星图标的问题。新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app` 并启动运行。

## 根因与修复要点

实测本机内嵌的 `agy 1.5.23`（`agy models`）已能直接返回 `Gemini 4 Neon`、`Gemini 4 Carbon`、`Gemini 4 Hydrogen`、`Orchestrator`、`Claude Opus 5.5` 与 `Claude Sonnet 5.5` 等 20 项实时模型；此前未能展示是因为 Antigravity 会话的弹窗路由仍被 `ccSwitch.available` 门控，且 `NativeChatModelIcon.tsx` 的 Antigravity 图标改动尚未重新打包安装。

- **打通 Antigravity 会话实时模型目录**：在 `NativeChatSessionOptionPopover.tsx` 中，将 `client`、`availableBrands`、`onBrowseBrand`、`onBrowseSources` 与 `onRefresh` 的门控由 `ccSwitch.available` 改为 `canBrowseSources`（包含 `currentClientApp === 'antigravity'`），使 `NativeChatModelRoutePicker.tsx` 正确命中 `usesAntigravityCatalog` 并展示实时 `agy` 模型清单与对应思考等级滑杆。
- **修复 Antigravity 模型点选与跨端浏览容错**：在 `NativeChatModelRoutePicker.tsx` 中放通 `usesAntigravityCatalog ? props.canUseNative` 以支持在 Antigravity 会话内直接点选切换模型；在 `use-native-chat-model-browser.ts` 中放开从 Antigravity 会话浏览其他客户端提供方，并在 `use-cc-switch-providers.ts` 中为返回结果增加 `Array.isArray` 保护避免空接口导致渲染崩溃。
- **全链路落地 Antigravity 图标**：确认 `NativeChatModelIcon.tsx` 与 `NativeChatProviderField.tsx` 统一采用 `shared/agent-icons/antigravity.png`，覆盖输入框触发器、左侧品牌栏、模型列表行与左下角提供商按钮，并完整打包进新版桌面应用。

## 视觉验收证据

以下浅色与深色截图由生产组件夹具 `native-chat/session/options/controls/AntigravityModelCatalog:openMenu` 实时渲染并归档，展示展开态的 Antigravity 图标、实时模型清单与思考等级滑杆。

![Antigravity 模型菜单与图标浅色](./assets/2026-12-03-antigravity-models-and-icon/native-chat__session__options__controls__AntigravityModelCatalog--openMenu.light.png)

![Antigravity 模型菜单与图标深色](./assets/2026-12-03-antigravity-models-and-icon/native-chat__session__options__controls__AntigravityModelCatalog--openMenu.dark.png)

## 验证与安装记录

本轮改动全部通过格式、静态检查、全量前端类型检查、单元测试与明暗双主题截图核验，并已完成 ARM64 签名打包与正式替换安装。

- **静态检查与单测**：修改文件 `oxfmt`、`oxlint` 均 0 警告 0 错误，全量 `pnpm tc:web` 0 错误；`use-antigravity-provider-sources.test.ts`（3/3）与 `native-chat-model-settings.test.ts`（4/4）共 7/7 通过。
- **构建与安装**：完成 ARM64 打包签名与 `codesign --verify --deep --strict` 深度校验，原子替换至 `/Applications/Tavro.app`（版本 `1.4.214-local.1796287484983.c276d0b22a8a`，ASAR SHA-256 `8b2f333596976e9c2bcca6c5762f4f570f8b9acbb360a2b272207643156b3fa8`，前台运行 PID `44854`），临时 `dist/`、`out/` 与旧备份已清理，详见 [installation.json](./assets/2026-12-03-antigravity-models-and-icon/installation.json)。
