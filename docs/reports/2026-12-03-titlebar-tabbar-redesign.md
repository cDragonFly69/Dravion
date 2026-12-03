# 顶部标题栏与标签栏 UI 重构（方案 A：悬浮胶囊标签）

- **日期**：2026-12-03
- **状态**：已完成（代码、静态检查与双主题组件截图验收通过）
- **原型参考**：[titlebar-redesign-prototype.html](file:///Users/dragonfly/.gemini/antigravity/brain/db3efcbc-74b3-42c8-9161-b5b846fe2db8/titlebar-redesign-prototype.html)

## 摘要

按确认通过的方案 A（悬浮胶囊标签栏）重构了顶部标题栏与标签栏。本次改动消除了左侧灰底与右侧白底之间的硬切缝和旧式直角标签边框，统一整条标题栏的原生 macOS 质感，将「Code 模式」收拢为紧凑轻胶囊按钮，并把标签状态图标移至右侧以对齐侧边栏的四维状态规范。

## 改动清单

| 文件 | 变更说明 |
| --- | --- |
| [main.css](../../src/renderer/src/assets/main.css) | 将 `--color-tab-bar`、`.titlebar` 与 `.titlebar-left-floating` 的默认底色统一为 `var(--worktree-sidebar)`，彻底消除左侧控制区与标签区之间的灰白硬切缝。 |
| [CodeModeToggle.tsx](../../src/renderer/src/components/code-mode/CodeModeToggle.tsx) | 将松散的 `h-9` 文本按钮升级为 `h-7` 圆角轻胶囊选择器，补充柔和背景、悬停描边和 `aria-pressed` 选中态。 |
| [TitlebarLeftControls.tsx](../../src/renderer/src/app-shell/chrome/TitlebarLeftControls.tsx) | 收紧前进/后退历史按钮间距与图标尺寸（`14px`），并在左侧控制区尾部增加 `16px` 细竖线自然过渡到标签区。 |
| [drop-indicator.ts](../../src/renderer/src/components/tab-bar/strip/drop-indicator.ts) | 将所有标签（会话、文件、浏览器）统一为 `rounded-lg` 悬浮胶囊形态；激活态通过纯净背景、细描边与轻阴影浮起，隐藏旧式底部横条。 |
| [use-tab-strip-slot-props.ts](../../src/renderer/src/components/tab-bar/strip/use-tab-strip-slot-props.ts) | 为标签槽位增加 `py-[5px]` 上下留白，使悬浮胶囊在标题栏中垂直居中呈现 `28px` 精致高度。 |
| [tab-bar-surface.tsx](../../src/renderer/src/components/tab-bar/strip/tab-bar-surface.tsx) | 移除标签条右侧多余竖线，增加 `gap-1 px-1.5` 呼吸间距，并将 `+` 新建按钮统一为 `28×28px` 圆角图标热区。 |
| [tab-width-rules.ts](../../src/renderer/src/components/tab-bar/strip/tab-width-rules.ts) | 将标签内边距与字号调整为紧凑的 `pl-2.5 pr-1.5 text-xs`，匹配 macOS 原生标签密度。 |
| [SortableTabCloseButton.tsx](../../src/renderer/src/components/tab-bar/terminal-tabs/SortableTabCloseButton.tsx) | 将关闭按钮收拢为 `20×20px` 圆角热区与 `14px` 图标，激活态保持低对比度、悬停增强，非激活态仅悬停显现。 |
| [TerminalTabLeadingIcon.tsx](../../src/renderer/src/components/tab-bar/terminal-tabs/TerminalTabLeadingIcon.tsx) & [SortableTab.tsx](../../src/renderer/src/components/tab-bar/terminal-tabs/SortableTab.tsx) | 左侧只保留干净的模型/应用图标（`15px`）；将运行中/失败/待审状态与未读蓝点移至标题右侧，未读标签改用标题加粗与右侧蓝点，移除全标签琥珀色底纹。 |

## 验证记录

全部改动均通过静态检查、类型检查与双主题组件截图核验：

- 格式化与 Lint：`oxfmt --write` 与 `oxlint` 对全部 9 个改动文件 0 警告、0 错误。
- 规则扫描：`ast-grep scan --config config/sgconfig.yml --min-severity warning` 0 违例。
- 类型检查：`tsc -p config/tsconfig.web.json --noEmit` 改动文件 0 类型错误。
- 组件截图：`fixtures-shot.mjs` 生成 `TitlebarSpacing` 与 `TabBar` 的暗色/亮色 2x 截图并逐张人工复核，确认切缝消除、胶囊浮起与多标签间距均符合设计草图。

## 视觉证据

亮色主题下的完整标题栏（左侧控制区与标签区底色完全统一，胶囊标签柔和浮起）：

![亮色标题栏](./assets/2026-12-03-titlebar-tabbar-redesign/app-shell__chrome__TitlebarSpacing--sidebar.light.png)

暗色主题下的完整标题栏：

![暗色标题栏](./assets/2026-12-03-titlebar-tabbar-redesign/app-shell__chrome__TitlebarSpacing--sidebar.dark.png)

多标签与混合类型标签（对话、浏览器、文件）在亮暗主题下的层次与间距：

![双标签亮色](./assets/2026-12-03-titlebar-tabbar-redesign/tab-bar__TabBar--twoTabs.light.png)

![双标签暗色](./assets/2026-12-03-titlebar-tabbar-redesign/tab-bar__TabBar--twoTabs.dark.png)

![混合标签亮色](./assets/2026-12-03-titlebar-tabbar-redesign/tab-bar__TabBar--mixedTypes.light.png)
