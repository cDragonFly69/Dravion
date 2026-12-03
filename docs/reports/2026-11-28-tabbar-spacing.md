# 顶部标签栏间距与可点击性修复

截图中返回按钮被挤到边界的问题已修复。顶部按实际控件宽度为标签让位，会话、文件和浏览器标签统一放大文字与图标，Code 模式使用同一个切换入口。

## 改了什么

原来模式切换和放大后的导航按钮超过了侧栏宽度，父容器仍裁切内容；标签还沿用 12px 字体与 6px 左边距。现在测量左侧控件和侧栏的实时宽度，溢出的部分仅占用顶部空间，不挤宽侧栏。

顶部总高为 48px，标签行由 40px 增至 44px，文字为 14px，前置图标为 18px，左边距为 12px。关闭按钮增至 32px 点击区，新建与模式切换按钮为 36px；触控下限为 44px。父行同步增高，Code 右侧会话不继承主窗口的左侧留白。

参考来自本机 Muyu 2.0.6 的只读样式检查，借鉴顶部功能分区与间距。Muyu 自身采用更紧凑的 36px 顶栏；本轮结合用户要求采用更大的点击区域，没有复制私有实现或读取其账户和会话。[参考参数](assets/2026-11-28-tabbar-spacing/reference.json)

## 效果

下面是使用真实组件生成的浅色预览；完整应用截图来自独立新版 App 的隔离测试项目，没有发送模型消息。

![顶部标签栏组件预览](assets/2026-11-28-tabbar-spacing/header-light-sidebar.png)

![新版 App 的浅色界面](assets/2026-11-28-tabbar-spacing/packaged-light.png)

[窄窗口深色界面](assets/2026-11-28-tabbar-spacing/packaged-dark-narrow.png)与 [Code 会话栏](assets/2026-11-28-tabbar-spacing/packaged-code-dock.png)可单独查看。

[新版 Dravion.app](../../.dravion/tabbar-spacing/package/mac-arm64/Dravion.app) 已构建，版本为 `1.4.214-local.20261128.tabbar-spacing`，适用于本机 Apple Silicon。系统安装版未被替换；App 构建产物会随构建目录清理，本报告的截图、脚本与结果保留在仓库内。

## 验证结果

组件验收覆盖明暗主题、长标题、多标签溢出、Bot 标签，以及新旧侧栏的展开、收起和实时缩窄。完整应用验证新建菜单、关闭非当前标签、保持当前会话、重载和模式往返，并等待 Code 编辑器实际加载。

| 检查                               | 结果                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| 顶部栏相关测试                     | 7 个文件，44 项通过                                              |
| `npm run verify`                   | 类型、导入边界及 245 个文件的 1,409 项测试通过；每批硬超时 60 秒 |
| 组件验收                           | 28 张截图，按钮尺寸、遮挡及键盘新建菜单检查通过                  |
| 隐藏完整应用                       | 通过，零页面异常，零真实模型请求                                 |
| 定向格式、lint、前端类型、生产构建 | 通过                                                             |
| 独立 App 静态检查                  | 名称、原图标、arm64、本机签名及 1,339 个 renderer 资源一致性通过 |
| 独立 App 隐藏验收                  | 通过，Code 工作台就绪、模式往返和标签操作正常，零页面异常        |

证据分别见[单测](assets/2026-11-28-tabbar-spacing/verification/target-tests.txt)、[迁移验证](assets/2026-11-28-tabbar-spacing/verification/migration/result.json)、[组件结果](assets/2026-11-28-tabbar-spacing/fixture-result.json)、[源码构建应用结果](assets/2026-11-28-tabbar-spacing/electron-result.json)、[包内容检查](assets/2026-11-28-tabbar-spacing/package-result.json)和[包内交互结果](assets/2026-11-28-tabbar-spacing/packaged-result.json)。Code 完整就绪以最后一项为准；截图中编辑器已加载，刷新按钮可用。

浏览器、Vite、隐藏 App 及观察到的 Code 子进程均已清理，隔离资料已删除。新包通过本机 ad-hoc 签名检查，未进行分发公证。

初次迁移测试受沙箱回环端口权限阻止，允许本机监听后原命令通过。验收脚本早期的 Provider、语言匹配、模块格式、退出句柄及测试 Code 运行时配置问题均已修正，失败日志保留。未修改产品行为来绕过失败。

本轮不证明 Windows／Linux 实机、远程设备及真实模型服务可用；也未把迁移专项验证当作所有整仓门禁全绿。现有系统安装版未被替换。

## 如何复核

下面的命令使用本机仓库中已安装的 Node／pnpm 工具链和依赖，组件检查需要已安装 Chrome，界面验收需要允许本机回环监听及隐藏 Electron。脚本与截图都保存在报告目录内；界面脚本结束时自行关闭测试进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export ORCA_PNPM_GLOBAL_VIRTUAL_STORE=0
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
export ORCA_BACKGROUND_LAUNCH=1
npm run verify
node docs/reports/assets/2026-11-28-tabbar-spacing/verify-fixtures.mjs
node_modules/.bin/tsx docs/reports/assets/2026-11-28-tabbar-spacing/verify-app.ts .dravion/tabbar-spacing/package/mac-arm64/Dravion.app
```

工作保留在已有分支，没有提交或推送。对应 [R97](../requirements.md#r97-tabbar-spacing-20261128)及 [OT 完成记录](../milestones/OT-desktop.md#tabbar-spacing-20261128)，源码差异见[本轮补丁](assets/2026-11-28-tabbar-spacing/task-changes.diff)，文件指纹见[修改清单](assets/2026-11-28-tabbar-spacing/source-changes.json)。
