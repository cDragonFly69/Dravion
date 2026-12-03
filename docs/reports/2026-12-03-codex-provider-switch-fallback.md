# Codex 切换官方账号后 `tavro_cc_switch` 未配置报错修复交付报告

用户在 API 提供方（`Kernex`，使用自定义 `tavro_cc_switch` 提供方）请求失败后，将对话切换到官方订阅账号（`c1762035794@gmail.com`，使用 `openai`）并点击重试，触发了 `Codex couldn't start: This chat uses model provider "tavro_cc_switch", which is no longer configured.` 报错。本轮修复了 `thread/fork` 同样因旧提供方缺失被 Codex 拒绝时的回退逻辑，并已完成新版 ARM64 签名安装。

## 根因分析

当对话此前运行在 API 提供方时，Codex 会在本地线程 rollout 中记录 `model_provider = "tavro_cc_switch"`。切换到官方订阅账号后，新进程只配置 `openai` 而不注入 `model_providers.tavro_cc_switch`。

此前 `openCodexThread` 在 `thread/resume` 报「旧提供方未配置」时会尝试 `thread/fork` 保留历史续接，但部分 Codex CLI 在执行 `thread/fork` 加载源 rollout 时同样校验源线程的 `model_provider` 是否存在于当前配置中，导致 `thread/fork` 抛出完全相同的错误并直接阻断重试。

## 修复要点

- **同时识别 `thread/resume` 与 `thread/fork` 的缺失提供方错误**：在 `codex-resume-provider-configuration-missing.ts` 中新增 `codexForkProviderConfigurationMissing`，并放宽对 JSON-RPC 错误码的硬编码限制（保留精确的文案模式与方法匹配），同时将 `isCodexNoRolloutError`、`isCodexArchivedThreadError` 归整到同一错误分类模块以控制单文件行数。
- **显式切换新提供方时的安全回退**：在 `codex-structured-thread-open.ts` 中，当用户已明确选定新 `modelProvider`（例如切换到官方订阅账号或其他提供方），先尝试 `thread/fork` 保留上下文；若 Codex 对 `thread/fork` 仍报旧提供方未配置，则标记 `supersededThreadId = resumeThreadId` 并调用 `startThread()` 在新选定的提供方上启动续接线程，同时继续校验返回结果的 `modelProvider` 与用户选择完全一致。若用户未指定新提供方，仍按原规则报错不猜测替换。

## 验证与安装记录

3 个修改文件通过 `oxfmt`、`oxlint`（0 错误 0 警告）与定向 Node 类型检查（0 错误），`codex-route-thread-open.test.ts` 共 12 项单元测试全部通过（含新增的 `thread/resume` + `thread/fork` 双双报错 `tavro_cc_switch` 后安全切换至 `openai` 回归用例）。

- **单元测试回执**：详见 [tests.txt](./assets/2026-12-03-codex-provider-switch-fallback/tests.txt)。
- **构建与签名**：执行 `build:desktop:assets`、`ensure:electron-runtime` 与 `build-mac-local.mjs --arm64 --dir`，`codesign --verify --deep --strict` 通过。
- **正式安装**：版本 `1.4.214-local.1796262153780.c276d0b22a8a` 已原子替换至 `/Applications/Tavro.app`，ASAR SHA-256 为 `dc2eb54f573f638405ea0b76c811e3ce793b8b2d3c7310c684ea464690c8992e`，前台进程 PID `70991` 正常运行，`dist/`、`out/` 与旧备份包已清理。详见 [installation.json](./assets/2026-12-03-codex-provider-switch-fallback/installation.json)。
