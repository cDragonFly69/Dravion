# 模型与思考等级英文规范显示交付报告

本次改动将聊天输入区、思考强度滑杆、Bot 模型选择器和源代码管理模型设置中的全部思考等级统一规范为对应的英文档位名称，并已完成 macOS ARM64 重建、签名与替换安装。

## 变更明细

此前简体与繁体中文词典中存在中英文混排（如 `none` 显示为「无」、`off` 显示为「关闭」、`ultra` 显示为「极致」，繁体中文全档位为中文），且 Bot 模型下拉直接展示原始小写键值。本次全部收束为标准英文档位。

- **标准英文映射与大小写归一化**：在 [native-chat-session-option-labels.ts](../../src/shared/native-chat/input/session-options/native-chat-session-option-labels.ts) 对档位值做去空格与小写归一化，使 `none` / `off` / `minimal` / `low` / `medium` / `high` / `xhigh` / `max` / `ultra` / `ultracode` 及其大小写变体稳定映射到对应英文（`None`、`Off`、`Minimal`、`Low`、`Medium`、`High`、`Extra high`、`Max`、`Ultra`、`Ultracode` 与简写 `Min`、`Med`、`XHigh`）。
- **简体与繁体中文词典对齐**：在 [zh.json](../../src/renderer/src/i18n/locales/zh.json) 与 [zh-Hant.json](../../src/renderer/src/i18n/locales/zh-Hant.json) 将 `components.native-chat.composer.optionValue`、`optionValueShort` 以及 `sourceControl.thinking` 下的所有思考等级键全部改为对应英文。
- **Bot 模型选择器格式化**：在 [BotApiModelPicker.tsx](../../src/renderer/src/components/bots/BotApiModelPicker.tsx) 接入 `nativeChatSessionChoiceLabel`，不再直接暴露原始小写 `xhigh` / `medium` 等字符串。

## 验证证据

单元测试、静态检查与组件夹具深浅色截图全部通过。

![模型触发器英文思考等级（深色）](assets/2026-12-02-english-thinking-levels/native-chat__session__options__controls__NativeChatSessionOptionPickers--routedEffortSlider.dark.png)

![模型触发器英文思考等级（浅色）](assets/2026-12-02-english-thinking-levels/native-chat__session__options__controls__NativeChatSessionOptionPickers--routedEffortSlider.light.png)

![Claude 思考等级触发器（深色）](assets/2026-12-02-english-thinking-levels/native-chat__session__options__controls__NativeChatSessionOptionPickers--claudeEffortSlider.dark.png)

- **单测与 Lint**：[native-chat-session-option-labels.test.ts](../../src/shared/native-chat/input/session-options/native-chat-session-option-labels.test.ts) 2 项测试通过，`oxfmt` 与 `oxlint` 0 错误 0 警告。
- **安装回执**：已安装版本 `1.4.214-local.1796215752510.c276d0b22a8a`，ASAR SHA-256 为 `41761d28786446ee614f48489017981978a231638614f8378d3e8aec2bd1dfc8`，深度严格签名校验通过，前台主进程 PID `88570`，`dist/` 与 `out/` 已清理。详见 [installation.json](assets/2026-12-02-english-thinking-levels/installation.json)。
