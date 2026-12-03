# 选择提供商弹窗账号不可点击修复交付报告

用户反馈在「选择提供商」弹窗中无法点击切换账号。根因是当前会话处于运行或重试中（`canChange = false`）时，弹窗将当前客户端（如 Codex）下的所有账号按钮整体禁用为半透明不可点击状态，且把原因文案放在滚动列表最底部导致不可见。本轮修复后，所有可用账号均可直接点击选择，并在弹窗顶部明确展示运行态提示。

## 变更要点

修复保留了会话运行期间不得直接覆盖正在执行回合的底层保护，同时打通了空闲直接切换与运行中点选浏览的交互闭环。

- **解除账号列表整组锁死**：在 `NativeChatModelSources.tsx` 中移除 `(current && !props.control.selection?.canChange)` 对整组账号按钮的禁用条件，仅在真实提交写入中或提供方不可用时禁用按钮。
- **顶部常驻状态说明**：将运行中锁定提示从滚动列表底部移至弹窗标题下方固定区域，打开弹窗即可清晰看到当前原因。
- **区分空闲切换与运行中浏览**：在 `use-native-chat-model-browser.ts` 的 `selectSource` 中，会话空闲（`canChange === true`）时点选账号立即切换本会话来源；会话运行中（`canChange === false`）时点选账号切换为浏览该账号目录，并同步在 `NativeChatSessionOptionPopover.tsx` 中更新左下角提供方按钮名称与弹窗选中态（当前生效来源仍保留勾选标记）。

## 视觉验收证据

以下浅色与深色截图由 `NativeChatModelSources.fixture.tsx`（`busySelectable`）渲染生成，验证运行态下所有账号均保持正常对比度与可点击状态，且顶部提示清晰可见。

![选择提供商浅色](./assets/2026-12-03-provider-picker-selectable/native-chat__session__options__controls__NativeChatModelSources--busySelectable.light.png)

![选择提供商深色](./assets/2026-12-03-provider-picker-selectable/native-chat__session__options__controls__NativeChatModelSources--busySelectable.dark.png)

## 验证与安装记录

修改的 4 个文件通过 `oxfmt`、`oxlint`（0 错误 0 警告）与定向前端类型检查（0 错误），新版 ARM64 签名包已完成替换与前台启动验证。

- **构建与签名**：执行 `build:desktop:assets`、`ensure:electron-runtime` 与 `build-mac-local.mjs --arm64 --dir`，`codesign --verify --deep --strict` 通过。
- **正式安装**：版本 `1.4.214-local.1796261643278.c276d0b22a8a` 已原子替换至 `/Applications/Tavro.app`，ASAR SHA-256 为 `c719b90674ab1e9adadc67e018d84b314cb487d97ad3896ad57d04e634344aac`，前台进程 PID `58269` 正常运行，`dist/`、`out/` 与旧备份包已清理。详见 [installation.json](./assets/2026-12-03-provider-picker-selectable/installation.json)。
