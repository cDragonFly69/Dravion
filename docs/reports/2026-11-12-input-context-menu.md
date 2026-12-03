# 输入框右键菜单修复

日期：2026-11-12
范围：统一桌面输入框、Electron 主进程、上下文菜单测试

## 1. 结论

输入框右键现在会显示中文编辑菜单，包含撤销、重做、剪切、复制、粘贴、删除和全选。菜单项会按当前文本、选区和剪贴板状态启用或禁用，不再依赖 Chromium 本不自动提供的默认菜单。

## 2. 根因

Electron 桌面壳只注册了窗口顶部“编辑”菜单，没有监听 `webContents` 的 `context-menu` 事件。Electron 不会因为页面里出现 `textarea` 或 `contenteditable` 就自动弹出浏览器右键菜单，所以原生窗口和页面控件都没有收到任何操作。

## 3. 修复

新增 `apps/desktop-client/electron/context-menu.ts`，由纯函数生成菜单模板；`main.ts` 在主窗口 `webContents` 的 `context-menu` 事件中构建并弹出原生菜单。

可编辑区域显示完整编辑操作。非编辑区域只有在存在选中文字时才提供复制和全选，空区域不会弹出空菜单。所有操作使用 Electron 自带 role，因此会作用于当前焦点输入框和选区，不复制第二套编辑状态。

## 4. 实际验证

安装版构建号 `20261112132033`，严格签名校验通过。真实输入框右键已出现菜单；选中“右键菜单测试：复制粘贴全选”后，通过菜单复制、清空输入框，再用菜单粘贴，内容完整恢复。

![输入框右键菜单](assets/2026-11-12-input-context-menu/context-menu.jpg)

定向测试 3 项通过，客户端类型检查通过；`npm run verify` 为 48 个测试文件、553 项测试通过；最终安装包 smoke 11 项通过，且无 renderer 异常。验证结果见 [packaged-smoke/result.json](assets/2026-11-12-input-context-menu/packaged-smoke/result.json)。

## 5. 构建与回滚

| 内容 | 最终值 |
| --- | --- |
| 版本与构建号 | 0.1.0 / 20261112132033 |
| app.asar SHA-256 | `4c34700f23f03831cd6cca96819169916917fa601803c1ada44ba0203130c699` |
| 原生宿主 SHA-256 | `c77eaa4fa5dc68120d719ee77641f73fe24f47d696ab977adabfcbc38146d17b` |
| 代码签名 | `codesign --verify --deep --strict` 通过 |
| 安装位置 | `/Applications/Dravion.app` |

安装前版本保存在 `/Users/dragonfly/.Trash/Dravion-context-menu-previous-20261112-1321.app`，可恢复。应用已保持打开。本轮没有提交、切分支、创建 worktree、推送或部署。
