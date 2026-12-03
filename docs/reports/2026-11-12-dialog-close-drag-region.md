# 连接扩展关闭按钮修复报告

日期：2026-11-12
范围：R94、ADR-068；连接扩展原生对话框的关闭点击
结论：真实鼠标点击 X 已能正常关闭

## 1. 一句话结论

连接扩展右上角的 X 已修复。问题不是 React 点击事件没有执行，而是按钮位于 macOS 窗口的 52px 拖拽区里，真实鼠标按下被窗口拖动层截获。修复已进入安装版，并用实际鼠标坐标重新验证通过。

## 2. 做完了什么

**原生对话框不再继承窗口拖拽区域。** 共享样式现在把 HTML `<dialog>` 与已有的显式 `role="dialog"`、菜单和浮层一起排除在窗口拖拽区域之外。这样连接扩展、其他原生弹窗以及以后复用的 `<dialog>` 都能收到真实鼠标点击。

**关闭行为保持原路径。** X 仍通过原来的 `togglePlugins` 状态关闭，没有增加第二套关闭状态、事件穿透或定时器。关闭后焦点回到“连接应用”，主聊天输入框重新出现。

**回归测试覆盖了原生 dialog。** 拖拽边界测试原先只检查显式 `[role="dialog"]`，因此没有发现 `<dialog>` 的隐式角色不会匹配 CSS 属性选择器。测试现在同时要求 `dialog` 元素得到 `-webkit-app-region: no-drag`。

修复位于 `third_party/openmausbot-ui/src/styles.css`，回归位于 `third_party/openmausbot-ui/src/components/window-drag-regions.test.ts`。连接界面冒烟脚本也改为用鼠标坐标点击关闭按钮，而不再只依赖 locator 的默认点击。

## 3. 没做完什么

本轮没有发现新的未完成项。GitHub 真实连接仍需按上一份报告完成账号安全确认和公开 Client ID，与本轮关闭按钮问题无关。

## 4. 证据

### 真实鼠标验证

修复前，辅助功能动作可以关闭弹窗，但用真实鼠标点击 X 的可视中心没有反应，焦点仍停在“关闭连接扩展”。修复后，同一个坐标点击让弹窗消失，辅助功能树返回“连接应用”和 Bot 输入框。

![用户反馈的无法关闭界面](assets/2026-11-12-dialog-close-drag-region/before-user-report.png)

完整前后对照见 [真实点击记录](assets/2026-11-12-dialog-close-drag-region/real-pointer-verification.txt)。

### 自动验证

拖拽边界专项 16 项通过，根仓 51 个文件、576 项测试通过。安装版的 GitHub 连接界面冒烟 6 组通过，关闭按钮现在由 `page.mouse.click` 点击中心坐标。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --root . --config apps/desktop-client/vite.config.ts \
  third_party/openmausbot-ui/src/components/window-drag-regions.test.ts
npm run verify
```

日志见 [拖拽边界测试](assets/2026-11-12-dialog-close-drag-region/drag-region-tests.log)、[根验证](assets/2026-11-12-dialog-close-drag-region/root-verify.log)和[安装版连接界面冒烟](assets/2026-11-12-dialog-close-drag-region/installed-github-smoke.log)。

### 安装版

构建号 `20261112194150` 已替换 `/Applications/Dravion.app`，深度签名校验通过。上一版 `20261112184644` 保留为可恢复备份。

版本、哈希、进程和备份位置见 [安装摘要](assets/2026-11-12-dialog-close-drag-region/install.json)。安装后主程序与原生宿主均正常运行，未携带调试参数。

![安装版连接扩展界面](assets/2026-11-12-dialog-close-drag-region/github-unconnected-light.png)

报告链接、截图、测试计数、安装构建号和真实点击前后结果核对见 [validation.json](assets/2026-11-12-dialog-close-drag-region/validation.json)。

## 5. 怎么自己复核

打开安装版，点击“连接应用”，再用鼠标点击右上角 X。弹窗应直接关闭，连接应用按钮恢复焦点，聊天输入框重新可用。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-dialog-close-recheck \
node apps/desktop-client/scripts/smoke-electron.mjs --github-connector
```

## 6. 参考

- 需求：`docs/requirements.md` 的 R94。
- 决策：`docs/decisions.md` 的 ADR-068。
- 阶段记录：`docs/milestones/U-universal-desktop.md` 的 GitHub 连接扩展完成记录。
- 呈现规范：`docs/reporting.md`。

代码和证据保留在 `desktop/scheduler-visuals` 工作区，未提交、未推送；其他未提交改动保持原样。
