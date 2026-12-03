# 浏览器右栏验证记录

本轮将浏览器从居中模态框改为主窗口右侧面板。安装版构建号为 `20261111183649`，应用签名、包内专项、基础 smoke、旧缺陷回归和仓库总验证均通过。

## 自动化结果

- 包内 Mac 功能专项：19 项检查通过，包含“浏览器以无模态、可调整宽度的右栏打开”“贴齐窗口右侧”“主内容让出宽度”“关闭时撤销页面授权”和“无渲染异常”。
- 包内基础 smoke：10 项检查通过，包含右侧浏览器标签、关闭和正常进程退出。
- 包内旧缺陷回归：7 项检查通过，浏览器地址栏仍保留中文占位、可见边界和左对齐。
- 仓库总验证：44 个测试文件、536 项测试通过。
- 桌面工作区单测：15 个测试文件、288 项测试通过。
- 验证使用隔离 fixture，没有调用真实模型，也没有修改用户业务数据。

## 界面证据

- [浅色右栏](browser-light.png)：浏览器贴齐窗口右侧，左侧聊天区保持可见。
- [深色会话右栏](session-browser-dark.png)：员工会话浏览器保留会话作用域和接管状态。
- [深色独立浏览器](browser-standalone-dark.png)：从 Dravion 功能进入时同样是右侧栏，没有背板和居中弹窗。

## 安装状态

`/Applications/Dravion.app` 为版本 `0.1.0`、构建号 `20261111183649`。`codesign --verify --deep --strict` 通过；`app.asar` 的 SHA-256 为 `9a19b37230ee7e64efc50e2089626cb419705bfd132142887282ec37adb2913d`，原生宿主为 `3fab35d398ba6017dee451bebb1f1899c0a733c5d606f399dea3e7c639fc89ee`。

安装后应用已实际打开，当前停留在浏览器右栏可见的状态。旧应用位于 `/Users/dragonfly/.Trash/Dravion-browser-right-panel-install-20261111-183839/Dravion-before-browser-right-panel.app`，本轮约 2.6 GB 的 `release`、`dist`、`resources` 和 SwiftPM `.build` 位于 `/Users/dragonfly/.Trash/Dravion-browser-right-panel-build-artifacts-20261111-1841`，两者均可恢复。

## 边界

本轮没有重新验收 Windows 实机、公证、系统小组件实际添加或真实模型调用。右侧空白页是隔离 fixture 的新标签页，不冒充已经加载外部网站；浏览器适配器自身的页面读取、接管和撤权逻辑沿用上一轮已验证实现。
