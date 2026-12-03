# 模型选择器参考图样式调整

已在现有选择器上调整视觉样式，尚未完成整体验收，也未安装到桌面应用。

## 做完了什么

复用现有品牌侧栏、真实模型列表和思考等级滑轨，增加浅紫面板、圆角卡片、搜索胶囊与选中背景。扩大模型文字，并让列表利用剩余高度。没有更换模型来源或等级保存逻辑。

## 没做完什么

组件截图出现资源 404，图标资源完整性尚未确认。完整 gate 在 `git merge-base origin/main HEAD` 失败，未执行后续检查。当前没有实际应用交互验证或安装证据；无需用户批准，但交付状态仍为未完成。

## 证据

以下为隔离组件截图，不证明真实会话调用成功。

![浅色](assets/2026-11-30-picker-reference-polish/native-chat__session__options__controls__NativeChatModelReference--wide.light.png)

![深色](assets/2026-11-30-picker-reference-polish/native-chat__session__options__controls__NativeChatModelReference--wide.dark.png)

## 复核

在安装依赖的仓库根执行 `TAVRO_BACKGROUND_LAUNCH=1 node config/scripts/component-fixtures/fixtures-shot.mjs native-chat/session/options/controls/NativeChatModelReference:wide --theme both`，随后执行 `node config/scripts/component-fixtures/fixtures-shot.mjs --stop`。本轮启动的截图服务已停止。

## 参考

需求属于 R97 原生模型控件范围，视觉以本轮用户提供的图片及两份组件附件为准。实现复用仓库 `src/renderer/src/components/ui/model-picker.tsx` 和 `effort-slider.tsx`，新增样式在同目录 `model-picker.module.css`。
