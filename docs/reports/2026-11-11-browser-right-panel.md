# Dravion 浏览器右栏修复

用户要求浏览器打开后显示在主界面右侧，参考 OpenMausBot 的电脑／浏览器面板，而不是覆盖在居中的模态层里。最新构建已经替换安装，应用当前保持打开，浏览器右栏可见。

## 根因

OpenMausBot 原版把电脑面板作为主内容旁的 `aside`：默认宽度 400px，左侧可拖动，右上角关闭。Dravion 的浏览器虽然使用真实的 Electron `WebContentsView`，但页面容器仍被放进 `dialog`，所以视觉上变成了单独一层。

本次没有改浏览器权限、会话作用域或 Agent 接管逻辑，只修正宿主布局。右栏继续使用原版共享的宽度状态和拖动方式，避免另外维护一套尺寸规则。

## 实现

浏览器从 Dravion 导航或会话中的“会话浏览器”打开时，会关闭功能模态框并在窗口右侧显示面板。主内容按面板实际宽度收缩，不再被模态背板遮住。

右栏默认 400px，可在 360–960px 范围内拖动或用方向键调整，宽度保存在原版面板共用的本地设置中。关闭浏览器会卸载网页视图并撤销已有授权；切换到其他 Dravion 页面、参考文档或轨迹面板时也会关闭右栏。

浏览器代码位于 [browser.tsx](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/browser.tsx:9)，页面切换和模态关闭位于 [DravionExtension.tsx](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/DravionExtension.tsx:152)，右栏和主区让宽样式位于 [styles.css](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/styles.css:64)。

窗口布局回归还暴露了一个终端销毁竞态：xterm 首次视口同步定时器可能在渲染器销毁后才执行。终端现在等该定时器结束后再销毁，避免右栏打开或页面刷新时产生 `dimensions` 渲染异常，见 [terminal.tsx](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/terminal.tsx:168)。

## 验证

包内 Mac 功能专项验证了右栏贴齐窗口右侧、主内容让出宽度、键盘调整宽度、员工会话作用域、关闭撤权、独立浏览器不继承作用域，以及没有渲染异常。包内基础 smoke 和 7 项旧缺陷回归也通过。

仓库总验证为 44 个测试文件、536 项测试全部通过；桌面工作区 15 个文件、288 项测试通过。验证全部使用隔离数据和本地 fixture，没有调用真实模型。

## 安装

最新安装版为 `/Applications/Dravion.app`，版本 `0.1.0`，构建号 `20261111183649`。代码签名检查通过；`app.asar` SHA-256 为 `9a19b37230ee7e64efc50e2089626cb419705bfd132142887282ec37adb2913d`，原生宿主为 `3fab35d398ba6017dee451bebb1f1899c0a733c5d606f399dea3e7c639fc89ee`。

安装前正常退出旧应用，旧包已移动到废纸篓中的 `Dravion-browser-right-panel-install-20261111-183839`，可恢复。安装没有移动或改写用户数据目录。本轮约 2.6 GB 的打包目录已移动到 `Dravion-browser-right-panel-build-artifacts-20261111-1841`，仓库不再保留被 gitignore 的构建产物。

## 限制

Windows 实机、Mac 公证、系统小组件实际添加和真实外部网站的人工浏览仍未在本轮重新验收。截图中的空白页是隔离 fixture 的新标签页，只用于验证面板位置和宿主行为。

机器可读结果与截图见[验证记录](assets/2026-11-11-browser-right-panel/validation.md)。
